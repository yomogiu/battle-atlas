import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headcount, isVessel } from '../../../src/engine/index.js';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas } = loadCatalog(new URL('../', import.meta.url));
const valmy = atlas.find((b) => b.id === 'valmy');

test('Valmy preserves its effect timing and replay', () => {
  const b = valmy,
    world = b.build();
  assert.deepEqual(b.sides.map(headcount), ['≈36,000', '≈34,000']);
  const a = b.actors(world, 4, b, 0.37);
  b.actors(world, 1, b, 0.6);
  assert.deepEqual(b.actors(world, 4, b, 0.37), a);
  for (const t of [0, 0.16, 0.19, 0.35, 0.5, 0.71, 0.9, 1]) {
    const exchange = b.actors(world, 2, b, t);
    assert.deepEqual(new Set(exchange.guns.filter((g) => g.firing).map((g) => g.side)), new Set([0, 1]));
    assert(!b.actors(world, 6, b, t).guns.some((g) => g.firing));
  }
  const lull = b.actors(world, 4, b, 0.35);
  assert(lull.blast && !lull.guns.some((g) => g.firing));
});

const studies = new Map(atlas.map((b) => [b.id, b]));
const unit = (battle, id) => battle.sides.flatMap((s) => s.units).find((u) => u.id === id);
const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);

test('the French campaign can be followed from Valmy using only the related studies', () => {
  const visited = new Set(['valmy']);
  for (const id of visited) {
    const b = studies.get(id);
    assert.equal(b.campaign, 'French Revolutionary Wars');
    assert(new Set(b.sources.map((source) => source[1])).size >= 2, id);
    assert(b.pack.theater && b.pack.start && b.accuracy, id);
    for (const next of b.pack.related) {
      assert(studies.get(next)?.pack.related.includes(id), id + ' → ' + next);
      visited.add(next);
    }
  }
  assert.deepEqual(visited, new Set(studies.keys()));
});

test('the first withdrawal from La Croix precedes Chazot’s return to the pass', () => {
  const b = studies.get('croix-aux-bois');
  const post = unit(b, 'post');
  const fourth = unit(b, 'fourth');
  const chazot = unit(b, 'chazot');
  assert.deepEqual(post.pos[0], b.pack.places['La Croix']);
  assert.deepEqual(fourth.pos[1], fourth.pos[0]);
  assert.equal(chazot.pos[1], null);
  assert.equal(post.pos[2], null);
  assert(distance(chazot.pos[3], b.pack.places['La Croix']) < 10);
  assert(distance(chazot.pos.at(-1), b.pack.places.Vouziers) < 5);
});

test('the capitulation at Mainz precedes occupation and Harville stays short of Mont Panisel', () => {
  const mainz = studies.get('mainz-1792');
  const body = unit(mainz, 'body');
  assert(distance(body.pos.at(-2), mainz.pack.places.Mainz) > 20);
  assert(distance(body.pos.at(-1), mainz.pack.places.Mainz) < 6);
  const mons = studies.get('jemappes');
  const harville = unit(mons, 'harville');
  assert(harville.pos.every((p) => distance(p, mons.pack.places.Ciply) < 10));
  assert.equal(unit(mons, 'turn').pos[3], null);
  assert(unit(mons, 'turn').pos[4][1] < mons.pack.places.Jemappes[1]);
});

test('the Maastricht wings retire on different banks and the Breda expedition stays south', () => {
  const maas = studies.get('maastricht-1793');
  assert.deepEqual(unit(maas, 'diet').pos.at(-1), maas.pack.places.Haccourt);
  assert.deepEqual(unit(maas, 'lev').pos.at(-1), maas.pack.places.Visé);
  const breda = studies.get('breda-1793');
  assert(unit(breda, 'flers').separate);
  assert(unit(breda, 'breda').pos[1][0] > breda.pack.places.Breda[0]);
  assert(unit(breda, 'right').pos[1][0] < unit(breda, 'breda').pos[1][0]);
  for (const u of breda.sides[0].units)
    assert(u.pos.every((p) => !p || p[1] > breda.pack.places['Hollands Diep'][1]));
});

test('Champmorin’s scouts precede both lines and the centre remains beyond the Gete overnight', () => {
  const b = studies.get('neerwinden');
  assert.deepEqual(b.sides.map(headcount), ['≈44,500', '≈39,000']);
  assert(distance(unit(b, 'scout').pos[0], b.pack.places.Léau) < 3);
  for (const id of ['eight', 'keating']) {
    const u = unit(b, id);
    assert.deepEqual(u.pos[3], u.pos[0]);
    assert(u.pos[4][0] > b.pack.places.Helen[0]);
  }
  assert(distance(unit(b, 'six').pos.at(-2), b.pack.places.Tienen) < 3);
  assert(distance(unit(b, 'five').pos.at(-2), b.pack.places.Laar) < 8);
  for (const id of ['one', 'two', 'three', 'four', 'five'])
    assert(unit(b, id).pos.at(-1)[0] < b.pack.places.Neerheylissem[0]);
});

// The renderer draws channels as strips and islands as ellipses. Sample the
// actual legs between scene waypoints, including fast crossings between cues.
function onStrip(x, z, [a, b], [c, d], width) {
  const dx = c - a;
  const dz = d - b;
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a - t * dx, z - b - t * dz) < width / 2;
}

function wet({ sea, islands = [], rivers = [] }, x, z) {
  if (sea && !islands.some(([a, b, w, d]) => Math.hypot((x - a) / w, (z - b) / d) <= 1))
    return true;
  return rivers.some(([width, ...line]) =>
    line.some((q, i) => i && onStrip(x, z, line[i - 1], q, width))
  );
}

function* track(path) {
  yield path[0].slice(1);
  for (let i = 1; i < path.length; i++) {
    const [, x, z] = path[i - 1];
    const [, u, v] = path[i];
    const samples = Math.ceil(2 * Math.hypot(u - x, v - z));
    for (let n = 1; n <= samples; n++) yield [x + (n * (u - x)) / samples, z + (n * (v - z)) / samples];
  }
}

// Crossings without a drawn bridge still have to pass the named site.
const crossings = new Map([
  ['montcheutin', ['Termes', 'Mouron ford']],
  ['chemille', ['Upper passage', 'Road passage']],
  ['thouars', ['Gué-au-Riche']],
  ['saumur', ['Chacé ford']],
  ['viree-de-galerne', ['First crossing', 'Ancenis passage']],
  ['entrammes', ['Upper passage']],
]);

test('land routes use mapped crossings and ships stay afloat throughout their tracks', () => {
  for (const b of atlas) {
    const terrain = b.pack.terrain;
    if (!terrain.rivers && !terrain.sea) continue;
    const { bridges = [] } = terrain;
    for (const u of b.sides.flatMap((s) => s.units)) {
      for (const [i, pos] of u.pos.entries()) {
        if (!pos) continue;
        const path = b.story[i].paths[u.id] ?? [[0, ...pos]];
        // Test the centre of a land symbol and the centre of each vessel.
        const offsets = isVessel(u.icon) && u.children ? u.children.map((c) => c.offset) : [[0, 0]];
        for (const [east, south] of track(path)) {
          for (const [dx, dz] of offsets) {
            const x = east + dx;
            const z = south + dz;
            if (wet(terrain, x, z) === isVessel(u.icon)) continue;
            if (!isVessel(u.icon)) {
              if (bridges.some(([x1, z1, x2, z2, w]) => onStrip(x, z, [x1, z1], [x2, z2], w))) continue;
              if (crossings.get(b.id)?.some((key) => distance([x, z], b.pack.places[key]) < 4))
                continue;
            }
            assert.fail(b.id + ' scene ' + (i + 1) + ' · ' + u.id + ' at ' + [x, z]);
          }
        }
      }
    }
  }
});
