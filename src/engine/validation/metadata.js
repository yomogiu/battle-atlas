import { cameraCheck, check, list, num, obj, point, slug, str, tuple } from './values.js';

function validateMetadata(pack) {
  obj(
    pack,
    'Battle',
    'version id name campaign date place overview accuracy sources terrain places orderOfBattle scenes view bounds phoneSpan symbols theater review start related fitScenes'
  );
  if ('fitScenes' in pack) check(typeof pack.fitScenes === 'boolean', 'fitScenes must be true or false.');
  if ('theater' in pack) str(pack.theater, 'Theater', 60);

  if ('review' in pack) str(pack.review, 'review');
  if ('start' in pack)
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(str(pack.start, 'start', 10)) &&
        Number.isFinite(Date.parse(pack.start)) &&
        new Date(pack.start).toISOString().startsWith(pack.start),
      'Use YYYY-MM-DD for start.'
    );

  check(pack.version === 2, 'Expected Battle Atlas version 2.');
  slug(pack.id);
  if (pack.related !== undefined) {
    const otherIds = new Set([pack.id]);
    for (const id of list(pack.related, 'related', 1, 12)) {
      slug(id, 'Related study');
      check(!otherIds.has(id), 'Related studies must have distinct IDs and exclude this battle.');
      otherIds.add(id);
    }
  }
  for (const k of ['name', 'campaign', 'date', 'place']) str(pack[k], k, 90);
  str(pack.accuracy, 'accuracy');
  const overview = typeof pack.overview === 'string' ? [pack.overview] : pack.overview;
  list(overview, 'overview', 1, 12).forEach((x) => str(x, 'overview'));
  for (const ref of list(pack.sources, 'sources', 0, 40)) {
    list(ref, 'source', 3);
    str(ref[0], 'Source title');
    str(ref[1], 'Source URL', 2000);
    str(ref[2], 'Source scope');
    check(/^https:\/\/[^\s"'<>]+$/i.test(ref[1]), 'Sources need a public HTTPS link.');
    const url = new URL(ref[1]);
    check(!url.username && !url.password && url.hostname, 'Use an HTTPS source without credentials.');
  }
  const view = pack.view ?? [0, 0, 3, 0.32, 0.72, 165, 105],
    bounds = pack.bounds ?? [-120, 120, -120, 120];
  cameraCheck(view, 'view');
  tuple(bounds, 'bounds', 4);
  check(bounds[0] < bounds[1] && bounds[2] < bounds[3], 'Check the map bounds.');
  num(pack.phoneSpan ?? 150, 'phoneSpan', 50, 250);

  return { overview, view, bounds };
}
function compilePlaces(pack) {
  const landmarks = obj(pack.places ?? {}, 'places');
  check(Object.keys(landmarks).length <= 100, 'Limit places to 100.');
  const places = Object.entries(landmarks).map(([key, p]) => [
    str(key, 'Place name', 70),
    ...tuple(p, key, 2, 3),
  ]);
  function resolve(p, k) {
    if (typeof p !== 'string') return point(p, k);
    check(Object.hasOwn(landmarks, p), k + ' references unknown place “' + p + '”.');
    return landmarks[p].slice(0, 2);
  }

  return { landmarks, places, resolve };
}

export { compilePlaces, validateMetadata };
