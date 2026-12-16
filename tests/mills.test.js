import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { draft } from './fixtures.js';

function field(terrain) {
  const battle = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(battle.pack.terrain, terrain);
  return battle.build();
}

test('a windmill follows the crest and leaves the surrounding landscape intact', () => {
  const ground = { hills: [[12, 9, 10, 10, 7]], woods: [[-30, 4, 6, 7, 15]] };
  const plain = field(ground);
  const world = field({ ...ground, mills: [[12, 9]] });
  assert.deepEqual(world.trees, plain.trees);
  const added = world.faces.slice(plain.faces.length);
  const hub = world.terrain(12, 9) + 8.5;
  const sails = added.filter(f => f.p.every(([, z]) => z === 12.6) && f.f === 1);
  assert.equal(sails.length, 4);
  assert.equal(sails.filter(f => f.p.every(([, , h]) => h > hub)).length, 2);
  assert.ok(added.every(f => Number.isFinite(f.f)));
});

test('rivers and ponds exclude mill bases', () => {
  const wet = { rivers: [[5, [-30, -12], [30, -12]]], lakes: [[[-5, 6], [12, 8], [1, 23]]] };
  const baseline = field(wet).faces.length;
  assert.equal(field({ ...wet, mills: [[0, -12], [1, 11]] }).faces.length, baseline);
});

test('mill positions require two bounded coordinates', () => {
  for (const p of [[12], [1, 3, 4], [0, 151], [null, 0]]) {
    assert.throws(() => field({ mills: [p] }), /mills/);
  }
});
