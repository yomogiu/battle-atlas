import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { coastMesh, landDepth } from '../src/engine/terrain/coast.js';

const headlands = [
  [-30, -30], [30, -30], [30, 20], [10, 20],
  [10, 0], [-10, 0], [-10, 20], [-30, 20],
];

test('a bay stays open between headlands whichever way the shore is traced', () => {
  for (const coast of [headlands, [...headlands].reverse()]) {
    const sea = { sea: true, coasts: [coast] };
    assert.equal(landDepth(sea, 0, 6), -6);
    assert.equal(landDepth(sea, 0, -8), 8);
    assert.equal(landDepth(sea, 22, 0), 8);
    assert.equal(landDepth(sea, -25, 15), 5);
    assert.equal(Math.abs(landDepth(sea, -30, 0)), 0);
    assert.equal(Math.abs(landDepth(sea, -10, 20)), 0);
    assert.equal(landDepth(sea, 18, 22), -2);
    assert.equal(landDepth(sea, 7, 24), -5);
    assert.equal(landDepth({ ...sea, islands: [[0, 6, 4, 3]] }, 0, 6), 3);
  }
});

test('coasts round-trip and only traced charts taper relief to the beach', () => {
  const p = draft();
  const terrain = { sea: true, hills: [[0, 0, 40, 40, 10]] };
  p.terrain = terrain;
  const original = compile(p).build().terrain;
  assert(original(0, 6) > 9);
  terrain.coasts = [headlands];
  const b = compile(JSON.stringify(p));
  assert.deepEqual(b.pack.terrain, terrain);
  const world = b.build();
  assert.equal(world.terrain(0, 6), 0.1);
  assert.equal(world.terrain(0, 0), 0.1);
  assert.equal(world.terrain(0, -6), original(0, -6));
  assert(Math.abs(world.terrain(0, -3) - (original(0, -3) + 0.1) / 2) < 1e-8);
});

test('malformed shorelines and excessive detail are rejected before rendering', () => {
  const p = draft();
  const triangle = [[0, 0], [10, 0], [0, 10]];
  for (const [sea, coasts, error] of [
    [false, [triangle], /sea/],
    [true, [[[0, 0], [10, 0]]], /entries/],
    [true, [[[0, 0], [10, 0], [12, 0]]], /enclose/],
    [true, [[...triangle, [0, 0]]], /repeated/],
    [true, [[...triangle, [0, 160]]], /between/],
    [true, Array(25).fill(triangle), /entries/],
    [true, [Array(121).fill([0, 0])], /entries/],
    [true, Array(24).fill(Array.from({ length: 16 }, (_, i) => [Math.cos(i), Math.sin(i)])), /total/],
  ]) {
    p.terrain = { sea, coasts };
    assert.throws(() => compile(p), error);
  }
});

test('shore and beach clips partition mixed triangles without losing area or drawing twice', () => {
  // A vertical shore through one set of vertices and a horizontal coast
  // through a second set exercise both a corner and a narrow beach.
  const coast = [[-40, -40], [2, -40], [2, 8], [-40, 8]];
  const areas = { water: 0, beach: 0, inland: 0 };
  const draw = (polygon, material) => {
    const [x, z] = polygon[0];
    for (let i = 2; i < polygon.length; i++) {
      const [u, v] = polygon[i - 1];
      const [s, t] = polygon[i];
      const area = ((u - x) * (t - z) - (v - z) * (s - x)) / 2;
      assert(area > 0);
      areas[material] += area;
    }
  };
  coastMesh({ coasts: [coast] }, [-10, -1, 2, 6, 8, 10], draw, 'water', 'beach', 'inland');
  assert(areas.water > 0 && areas.beach > 0 && areas.inland > 0);
  assert(Math.abs(areas.water + areas.beach + areas.inland - 400) < 1e-7);
});
