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

test('vine rows and their stakes follow the slope without crossing the water or moving trees', () => {
  const terrain = {
    hills: [[12, 0, 8, 11, 6]], rivers: [[6, [0, -20], [0, 20]]],
    woods: [[-35, 5, 9, 7, 6]], hedges: [[10, -12, 20, -12]],
  };
  const base = study(terrain).build();
  const field = study({ ...terrain, vines: [[-20, 0, 20, 0]] }).build();
  assert.deepEqual(field.trees, base.trees);
  const points = field.faces.slice(base.faces.length).flatMap(face => face.p);
  assert.ok(points.every(([x]) => Math.abs(x) > 3));
  assert.ok(points.some(([x, , y]) => x < 0 && y > 1.5 && y < 2));
  assert.ok(points.some(([x, , y]) => x > 0 && y > 7));
});

test('field boundaries and vines require bounded segments with distinct endpoints', () => {
  for (const key of ['hedges', 'ditches', 'vines']) {
    for (const row of [[1, 2, 1, 2], [1, 2, 3], [0, 0, 0, 10, 5], [0, 0, 301, 0]])
      assert.throws(() => study({ [key]: [row] }), new RegExp(key));
    assert.throws(() => study({ [key]: Array(8).fill([-150, 0, 150, 0]) }), /total length/);
  }
});

test('earthworks appear by scene and rewind with bridge changes, including out-of-order rows', () => {
  const base = {
    seed: 41, hills: [[16, 16, 15, 15, 8]], woods: [[-40, -40, 8, 8, 4]],
    rivers: [[5, [-60, 0], [60, 0]]],
    bridges: [[-12, -5, -12, 5, 5, { 1: 'broken', 2: 'stone' }]],
  };
  const b = study({ ...base, earthworks: [
    [3, [11, 19], [17, 21], [35, 18]],
    [2, [-28, -24], [6, -24]],
  ] });
  const field = b.build();
  const initial = [...field.faces];
  assert.deepEqual(initial, study(base).build().faces);
  const second = b.build(1), last = b.build(2);
  assert.ok(second.faces.length > initial.length);
  assert.ok(last.faces.length > second.faces.length);
  for (const [index, expected] of [[2, last.faces], [1, second.faces], [0, initial]]) {
    assert.equal(field.setTerrainScene(index), true);
    assert.deepEqual(field.faces, expected);
    assert.deepEqual(field.trees, last.trees);
    assert.equal(field.setTerrainScene(index), false);
  }
});

test('earthworks alone update the scene and leave a gap in water', () => {
  const field = study({
    rivers: [[6, [-20, 0], [20, 0]]],
    earthworks: [[2, [1, -20], [1, 20]]],
  }).build();
  const start = field.faces.length;
  assert.equal(field.setTerrainScene(1), true);
  const work = field.faces.slice(start);
  assert.ok(work.length > 0);
  assert.ok(work.flatMap(f => f.p).every(([, z]) => Math.abs(z) >= 3));
  assert.equal(field.setTerrainScene(2), false);
  assert.equal(field.setTerrainScene(0), true);
  assert.equal(field.faces.length, start);
});

test('earthworks require a real start scene, bounded length and valid successive points', () => {
  for (const v of [0, -1, 1.5, '2', 4]) {
    assert.throws(() => study({ earthworks: [[v, [0, 0], [5, 8]]] }), /earthworks/);
  }
  for (const line of [[1, [1, 2]], [1, [0, 0], [0, 0]], [1, [1, 2], [8, 200]]])
    assert.throws(() => study({ earthworks: [line] }), /earthworks/);
  assert.throws(() => study({ earthworks: Array(7).fill([1, [-150, 0], [150, 0]]) }), /total length/);
});
