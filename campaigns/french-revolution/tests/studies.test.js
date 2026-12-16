import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas, compile } = loadCatalog(new URL('../', import.meta.url));
const bastille = atlas.find((b) => b.id === 'bastille');

test('the Bastille garrison relies on contemporary and historical accounts', () => {
  const siege = bastille.pack.orderOfBattle.verification;
  assert.deepEqual(siege.nafziger, { coverage: 'none', sources: [] });
  assert.equal(siege.units.veterans.people.value + siege.units.swiss.people.value, 114);
  assert.equal(siege.sides[1].people.value, 114);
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
