import { test } from 'node:test';
import assert from 'node:assert/strict';
import { camera, headcount, renderMap, shadowMap } from '../../../src/engine/index.js';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas, compile } = loadCatalog(new URL('../', import.meta.url));
const valmy = atlas.find((b) => b.id === 'valmy');
const bastille = atlas.find((b) => b.id === 'bastille');

test('Valmy distinguishes four returns and the Bastille relies on other accounts', () => {
  const french = valmy.pack.orderOfBattle.verification.nafziger;
  assert.equal(french.coverage, 'direct');
  assert.deepEqual(
    french.sources.map((n) => valmy.pack.sources[n - 1][0].split(' · ')[1]),
    ['792IAC', '792IAD', '792IAI', '792IAJ']
  );
  const siege = bastille.pack.orderOfBattle.verification;
  assert.deepEqual(siege.nafziger, { coverage: 'none', sources: [] });
  assert.equal(siege.units.veterans.people.value + siege.units.swiss.people.value, 114);
  assert.equal(siege.sides[1].people.value, 114);
});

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

test('Bastille hooks apply only to the built-in study', () => {
  const b = bastille;
  assert.equal(b.editable, false);
  assert.equal(b.story[2].geometryAt, 0.15);
  assert.equal(b.story[5].geometryAt, 0.14);
  const garrison = b.sides[1].units.find((u) => u.id === 'veterans');
  assert.equal(garrison.pos[4][2], 22);
  assert.equal(garrison.pos[5][2], 1);
  assert.deepEqual(b.labelPosition(garrison, 5, 0.33), garrison.pos[4]);
  assert.equal(b.labelPosition(garrison, 5, 0.4), null);
  assert(!b.story[5].paths.veterans);
  const copy = compile(b.pack);
  assert.notEqual(copy.actors, b.actors);
  assert(!copy.labelPosition);
  assert(copy.story[5].paths.veterans);
  assert.equal(copy.sides[1].units[0].pos[4].length, 2);
  assert.deepEqual(copy.pack, b.pack);
  const world = b.build();
  const initial = world.faces.length;
  b.actors(world, 5, b, 0);
  const closed = world.faces.length;
  world.faces.length = initial;
  b.actors(world, 5, b, 0.5);
  assert(world.faces.length < closed);
});

test('visiting a different study cannot change a map on replay', () => {
  function pixels(b, i, t) {
    const w = b.build();
    shadowMap(w);
    b.actors(w, i, b, t);
    const [x, z, y, yaw, tilt] = b.view;
    const cam = camera(288, 180, 1.55, yaw, tilt, x, z, y);
    return renderMap(w, cam, 0, !!w.hasRelief).pixels;
  }
  const first = pixels(valmy, 0, 0);
  const bridge = pixels(bastille, 2, 0.1);
  pixels(bastille, 5, 0.7);
  assert.deepEqual(pixels(valmy, 0, 0), first);
  assert.deepEqual(pixels(bastille, 2, 0.1), bridge);
});
