import { check, count, list, obj, str } from './values.js';

// A citation is a one-based index into this study's source list. Never
// silently transfer evidence across a change of strength, roster or command.
const minimum = {
  corroborated: 2,
  documented: 1,
  limited: 1,
  disputed: 2,
  illustrative: 0,
  unverified: 0,
};

export function validateEvidence(order, sources) {
  const review = order.verification;
  if (review === undefined) return;
  function references(refs, path, min = 1, max = sources.length) {
    list(refs, path + ' references', min, max);
    for (const ref of refs) count(ref, path + ' source number', 1, sources.length);
    const urls = new Set(refs.map((n) => sources[n - 1][1]));
    check(urls.size === refs.length, path + ' repeats a source.');
  }
  function claim(item, path, extra = '') {
    obj(item, path, 'rating sources ' + extra);
    const { rating } = item;
    check(
      typeof rating === 'string' && Object.hasOwn(minimum, rating),
      path + ' needs an evidence rating.'
    );
    references(item.sources, path, minimum[rating], rating === 'unverified' ? 0 : sources.length);
  }
  function force(entry, assessment, path) {
    obj(assessment, path, 'name identity participation commanders people vessels children roster note');
    check(entry.name === assessment.name, path + ' no longer matches the name.');
    for (const key of ['identity', 'participation']) claim(assessment[key], path + ' ' + key);
    if ('note' in assessment) str(assessment.note, path + ' note');
    for (const key of ['people', 'vessels', 'commanders', 'children', 'roster']) {
      const label = path + ' ' + key;
      check(
        Object.hasOwn(entry, key) === Object.hasOwn(assessment, key),
        label + ' needs matching evidence.'
      );
      if (!Object.hasOwn(entry, key)) continue;
      const data = assessment[key];
      if (key === 'people' || key === 'vessels') {
        claim(data, label, 'value');
        check(entry[key] === data.value, label + ' has a stale count.');
      } else {
        list(data, label, entry[key].length).forEach((item, i) => {
          const target = entry[key][i],
            who = label + ' ' + (i + 1);
          const named = key === 'commanders';
          claim(item, who, named ? 'name' : 'name role');
          check(
            named ? item.name === target : item.name === target.name && item.role === target.role,
            who + ' no longer matches the roster.'
          );
        });
      }
    }
  }

  obj(review, 'verification', 'checked nafziger summary sources sides units');
  const date = str(review.checked, 'Review date', 10);
  check(
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().startsWith(date),
    'Review date needs YYYY-MM-DD.'
  );
  str(review.summary, 'Verification summary');
  references(review.sources, 'Verification summary');
  const { coverage, sources: crossCheck } = obj(review.nafziger, 'Nafziger comparison', 'coverage sources');
  check(['direct', 'context', 'none'].includes(coverage), 'Unknown Nafziger coverage.');
  if (coverage === 'none') references(crossCheck, 'Nafziger', 0, 0);
  else references(crossCheck, 'Nafziger');
  list(review.sides, 'Side assessments', 2);
  obj(review.units, 'Unit assessments');
  let total = 0;
  order.sides.forEach((side, i) => {
    force(side, review.sides[i], 'Side ' + (i + 1) + ' evidence');
    for (const unit of side.units) {
      force(unit, review.units[unit.id], unit.id + ' evidence');
      total++;
    }
  });
  check(Object.keys(review.units).length === total, 'Unexpected unit in verification.');
}
