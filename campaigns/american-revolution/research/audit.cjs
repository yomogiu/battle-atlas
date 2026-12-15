// Run alongside atlas.cjs check and the renderer verification. This audit is
// specific to the published Revolution studies, not a limit on Workshop packs.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { compile, isVessel } = require('../../../src/engine/index.js');
const { withShips, chronology } = require('../../../src/library/catalog.js');
const { jsonFiles, readJson } = require('../../../scripts/catalog.js');
const manifest = require('../campaign.json');
const dir = path.join(__dirname, '../battles');
const files = new Map();
const studies = jsonFiles(dir)
  .map((file) => {
    const pack = readJson(file);
    assert.equal(pack.campaign, manifest.name, file + ' unexpected campaign');
    assert.equal(path.basename(file), pack.id + '.json');
    files.set(pack.id, path.relative(__dirname, file).split(path.sep).join('/'));
    return pack;
  })
  .sort(chronology([manifest]));
const units = (p) => (p.orderOfBattle ?? p).sides.flatMap((s) => s.units);
const index = new Map(studies.map((p) => [p.id, p]));
const wiki = (url) => new URL(url).hostname.endsWith('.wikipedia.org');
const sum = (f) => studies.reduce((n, p) => n + f(p), 0);
const stats = {
  studies: studies.length,
  withShips: studies.filter(withShips).length,
  navalCharts: studies.filter((p) => p.terrain.sea).length,
  fleetComparisons: studies.filter((p) => p.orderOfBattle.fleetAt).length,
  theaters: new Set(studies.map((p) => p.theater)).size,
  peopleComparisons: studies.filter((p) => p.orderOfBattle.sides.every((s) => s.people)).length,
  relatedPairs: sum((p) => p.related?.length || 0) / 2,
  scenes: sum((p) => p.scenes.length),
  groups: sum((p) => units(p).length),
  children: sum((p) => units(p).reduce((n, u) => n + (u.children?.length || 0), 0)),
  rosterEntries: sum((p) => units(p).reduce((n, u) => n + (u.roster?.length || 0), 0)),
  citations: sum((p) => p.sources.length),
  sources: new Set(studies.flatMap((p) => p.sources.map((s) => s[1]))).size,
  review: studies.filter((p) => p.review).length,
};
// Segment distance handles stationary points, diagonals and every bend in a path.
function distance([x, y], [a, b], [c, d]) {
  const u = c - a,
    v = d - b;
  const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - u * t, y - b - v * t);
}
let segments = 0,
  landStops = 0;
// Land formations may cross water by ford, boat, ice or bridge. Check where
// each marker comes to rest, including every offset company and regiment.
function landCheck(pack, battle) {
  const { islands = [], rivers = [], bridges = [], sea } = pack.terrain;
  for (const unit of units(battle).filter((u) => !isVessel(u.icon))) {
    for (const [i, position] of unit.pos.entries()) {
      if (!position) continue;
      for (const {
        name,
        offset: [east, south],
      } of unit.children || [{ name: unit.name, offset: [0, 0] }]) {
        const point = [position[0] + east, position[1] + south];
        const where = pack.id + ' scene ' + (i + 1) + ' · ' + name + ' at ' + point;
        landStops++;
        if (sea)
          assert(
            islands.some(([x, y, rx, ry]) => Math.hypot((point[0] - x) / rx, (point[1] - y) / ry) <= 1),
            'Off island in ' + where
          );
        const water = rivers.some(([width, ...line]) =>
          line.slice(1).some((b, j) => distance(point, line[j], b) < width / 2)
        );
        if (water)
          assert(
            bridges.some(([x, y, u, v, w]) => distance(point, [x, y], [u, v]) <= w / 2),
            'In river in ' + where
          );
      }
    }
  }
}
function routeCheck(pack, battle) {
  const { islands = [], rivers = [], sea } = pack.terrain;
  if (!withShips(pack)) return;
  const inChannel = (point) =>
    rivers.some(([width, ...line]) =>
      line.slice(1).some((b, i) => distance(point, line[i], b) <= width / 2 + 0.01)
    );
  for (const unit of units(battle).filter((u) => isVessel(u.icon))) {
    for (const [i, scene] of battle.story.entries()) {
      if (!unit.pos[i]) continue;
      const path = scene.paths[unit.id]?.map(([, x, y]) => [x, y]) || [unit.pos[i], unit.pos[i]];
      for (const {
        name,
        offset: [east, south],
      } of unit.children || [{ name: unit.name, offset: [0, 0] }]) {
        const route = path.map(([x, y]) => [x + east, y + south]);
        for (let j = 1; j < route.length; j++) {
          const a = route[j - 1],
            b = route[j];
          const where = pack.id + ' scene ' + (i + 1) + ' · ' + name + ' from ' + a + ' to ' + b;
          segments++;
          if (sea) {
            // Scale the ellipse to a unit circle. Check the whole straight segment.
            for (const [x, y, rx, ry] of islands) {
              const local = ([u, v]) => [(u - x) / rx, (v - y) / ry];
              assert(distance([0, 0], local(a), local(b)) > 1, 'Ship crosses island in ' + where);
            }
          } else {
            // For rivers, sample at most half a map unit apart along the center track.
            const n = Math.max(1, Math.ceil(2 * Math.hypot(a[0] - b[0], a[1] - b[1])));
            for (let k = 0; k <= n; k++) {
              const p = a.map((v, l) => v + ((b[l] - v) * k) / n);
              assert(inChannel(p), 'Ship leaves river in ' + where + ' near ' + p);
            }
          }
        }
      }
    }
  }
}
assert(studies.length && studies.length === index.size, 'Check the study IDs');
for (const p of studies) {
  const b = compile(p);

  assert(p.start && p.theater, p.id + ' needs a date and theater');
  const firstDay = p.date.match(/^(\d{1,2})(?:\s*[–-]| [A-Z])/);
  if (firstDay)
    assert.equal(+firstDay[1], +p.start.slice(-2), p.id + ' start disagrees with its date label');
  assert(p.related?.length, p.id + ' needs a related study');
  for (const id of p.related) {
    assert(index.has(id), p.id + ' links to missing study ' + id);
    assert(index.get(id).related?.includes(p.id), id + ' should link back to ' + p.id);
  }
  assert(
    p.sources.some((s) => wiki(s[1])) && p.sources.filter((s) => !wiki(s[1])).length >= 2,
    p.id + ' needs both Wikipedia and external evidence'
  );
  assert.equal(new Set(p.sources.map((s) => s[1])).size, p.sources.length, p.id + ' duplicate source');
  for (const side of p.orderOfBattle.sides) {
    if (!side.people) continue;
    assert(p.orderOfBattle.strengthAt, p.id + ' needs a strength reference');
    const included = side.units.reduce((n, u) => n + (u.separate ? 0 : u.people || 0), 0);
    assert(included <= side.people, p.id + ' check overlapping counts on ' + side.name);
  }
  assert(
    units(b).every((u) => u.pos.some(Boolean)),
    p.id + ' has a unit that never appears'
  );
  landCheck(p, b);
  routeCheck(p, b);
}
console.log({ ...stats, landStops, shipSegments: segments });
// The original aliases are also used by the archived draft helper. Rebuild
// the ref: entries from the current packs so retired links disappear.
function sourceIndex() {
  const file = path.join(__dirname, 'sources.json');
  const previous = JSON.parse(fs.readFileSync(file, 'utf8'));
  const aliases = Object.fromEntries(Object.entries(previous).filter(([key]) => !key.startsWith('ref:')));
  const listed = new Set(Object.values(aliases));
  const links = new Set(studies.flatMap((p) => p.sources.map((s) => s[1])));
  for (const link of [...links].sort()) {
    if (listed.has(link)) continue;
    const { hostname, pathname } = new URL(link);
    const fragment = pathname.split('/').filter(Boolean).at(-1) || 'index';
    const prefix = hostname.replace(/^www\./, '').split('.')[0];
    const base =
      'ref:' +
      prefix +
      ':' +
      decodeURIComponent(fragment)
        .replace(/\.html?$/i, '')
        .replaceAll('_', '-');
    let alias = base;
    for (let n = 2; Object.hasOwn(aliases, alias); n++) alias = base + '-' + n;
    aliases[alias] = link;
  }
  return JSON.stringify(aliases, null, 2) + '\n';
}
function reviewQueue() {
  const years = [...new Set(studies.filter((p) => p.review).map((p) => p.start.slice(0, 4)))];
  const lines = [
    '# American Revolution review queue',
    '',
    'Open **Battles → For review** in the atlas to filter these questions or export the matching entries. Expand **Sources** under a result to see which claims each reference supports. The [coverage notes](HANDOFF.md) explain how to read the rosters.',
    '',
    years.map((year) => '[' + year + '](#' + year + ')').join(' · '),
    '',
  ];
  for (const year of years) {
    const rows = studies.filter((p) => p.start.startsWith(year) && p.review);
    if (rows.length) lines.push('## ' + year, '');
    for (const p of rows) {
      const link = '[' + p.name + '](' + files.get(p.id) + ')';
      const sources = p.sources.map(([title, url]) => '[' + title + '](<' + url + '>)').join(' · ');
      lines.push(
        '### ' + link,
        '',
        p.date +
          ' · ' +
          p.place +
          ' · ' +
          p.theater +
          (p.terrain.sea ? ' · Naval chart' : withShips(p) ? ' · With ships' : ''),
        '',
        p.review,
        '',
        sources,
        ''
      );
    }
  }
  return lines.join('\n');
}
for (const [name, body] of [
  ['sources.json', sourceIndex()],
  ['REVIEW.md', reviewQueue()],
]) {
  const file = path.join(__dirname, name);
  if (process.argv.includes('--write')) fs.writeFileSync(file, body);
  else
    assert(
      fs.existsSync(file) && fs.readFileSync(file, 'utf8') === body,
      'Update ' + name + ' with node campaigns/american-revolution/research/audit.cjs --write'
    );
}
