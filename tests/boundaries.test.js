import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { draft } from './fixtures.js';

function study(terrain) {
  const b = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(b.pack.terrain, terrain);
  return b;
}

test('adding a hedgerow preserves the grove, follows the hill and leaves a gap over water', () => {
  const ground = {
    seed: 12,
    rivers: [[6, [0, -30], [0, 30]]],
    woods: [[28, 22, 4, 5, 12]],
    hills: [[11, 0, 7, 10, 4]],
  };
  const grove = study(ground).build().trees;
  const b = study({ ...ground, hedges: [[-19, 0, 19, 0]] });
  const map = b.build();
  assert.deepEqual(map.trees.slice(0, grove.length), grove);
  const row = map.trees.slice(grove.length);
  assert.ok(row.some(t => t.x < 0 && t.h < 0));
  assert.ok(row.some(t => t.x > 0 && t.h > 3));
  assert.ok(row.every(t => t.z === 0 && Math.abs(t.x) >= 4 && t.size < 2.9));
  assert.deepEqual(map.trees, b.build().trees);
});

test('the sides of each drain sit above its bed and stop short of the channel', () => {
  const map = study({ rivers: [[6, [-20, 0], [20, 0]]], ditches: [[1, -12, 1, 12]] }).build();
  const parts = map.faces.filter(f => f.p.length === 4 && f.p[0][2] > 0);
  assert.ok(parts.some(f => f.p[0][1] < 0));
  assert.ok(parts.some(f => f.p[0][1] > 0));
  assert.ok(parts.flatMap(f => f.p).every(([, z]) => Math.abs(z) >= 3));
  for (const side of [0, 4]) {
    const bank = parts[side].p.map(p => p[2]);
    assert.ok(Math.max(...bank) > parts[2].p[0][2]);
  }
});

test('field boundaries require bounded segments with distinct endpoints', () => {
  for (const key of ['hedges', 'ditches']) {
    for (const row of [[1, 2, 1, 2], [1, 2, 3], [0, 0, 0, 10, 5], [0, 0, 301, 0]])
      assert.throws(() => study({ [key]: [row] }), new RegExp(key));
    assert.throws(() => study({ [key]: Array(8).fill([-150, 0, 150, 0]) }), /total length/);
  }
});
