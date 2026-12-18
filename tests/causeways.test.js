import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { marshMaterial } from '../src/engine/terrain/marsh.js';
import { sand, shadeGrass, water } from '../src/engine/rendering/materials.js';

const marsh = [[-27, -8], [2, -15], [21, -9], [17, 22], [-13, 17]];
function field(terrain) {
  const battle = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(battle.pack.terrain, terrain);
  return battle.build();
}

test('figures follow the raised crown, the sides and the higher surface at a fork', () => {
  const w = field({
    marshes: [marsh],
    causeways: [[4, [-45, 0], [0, 0], [0, 45]], [4, [-18, -30], [-18, 0]]],
  });
  const near = (x, z, h) => assert.ok(Math.abs(w.terrain(x, z) - h) < 1e-7, [x, z, w.terrain(x, z), h]);
  near(-18, 0, 1.35);
  near(-12, -1, 1.35);
  near(0, 0, 1.35);
  near(0, 27, 1.35);
  near(2.75, 23, 0.76);
  near(-45, 0, 0.29);
  near(4, 22, 0.1);
  near(0, 45, 0.29);
  near(0, 46, 0.1);
  const crown = w.faces.filter(f => f.tex === sand);
  assert.ok(crown.length > 12 && w.faces.some(f => f.tex === shadeGrass));
  for (const { p } of crown)
    for (const [x, z, h] of p) assert.ok(w.terrain(x, z) >= h - 1e-8);
});

test('wet ground stops at open water and preserves the ordinary road and bridge approaches', () => {
  const terrain = {
    seed: 14, lakes: [[[-15, 4], [-7, 4], [-7, 12], [-15, 12]]],
    rivers: [[4, [0, -50], [0, 50]]], bridges: [[-5, 0, 5, 0, 4]],
    roads: [[3, [-5, 0], [5, 0]]],
    causeways: [[3, [-33, 0], [-5, 0]], [3, [5, 0], [45, 0]]],
    woods: [[-8, -13, 12, 13, 9]],
  };
  const base = field(terrain);
  const w = field({ ...terrain, marshes: [marsh] });
  const wet = w.faces.filter(f => f.tex === marshMaterial());
  assert.ok(wet.length > 10);
  for (const f of wet)
    for (const [x, z] of f.p) assert.ok(x <= -15 || x >= -7 || z <= 4 || z >= 12);
  const geometry = w => w.faces.filter(f => f.tex === water || f.tex === sand).map(f => f.p);
  assert.deepEqual(geometry(w), geometry(base));
  assert.deepEqual(w.trees, base.trees);
  assert.equal(w.terrain(0, 0), 0.1);
  assert.ok(w.terrain(9, 0) > 1);
  assert.ok(w.terrain(-9, 0) > 1);
});

test('marshes respect the sea and the relief without creating new water', () => {
  const terrain = { sea: true, coasts: [[[-45, -55], [5, -55], [5, 52], [-45, 52]]], hills: [[-8, 0, 22, 13, 6]] };
  const w = field({ ...terrain, marshes: [marsh] });
  const wet = w.faces.filter(f => f.tex === marshMaterial());
  assert.ok(wet.length > 0);
  assert.ok(wet.some(f => f.p.some(([, , h]) => h > 4)));
  for (const { p } of wet)
    for (const [x, , h] of p) assert.ok(x <= 2 + 1e-8 && Number.isFinite(h));
});

test('causeways and marshes reject malformed or excessive geometry', () => {
  for (const line of [[3, [0, 0]], [4, [3, 4], [3, 4]], [40, [-12, 0], [10, 0]]])
    assert.throws(() => field({ causeways: [line] }), /causeways/);
  assert.throws(() => field({ marshes: [[...marsh, marsh[0]]] }), /repeated point/);
  assert.throws(() => field({ marshes: [[[0, 0], [1, 1], [2, 2]]] }), /area/);
  assert.throws(() => field({ marshes: Array(25).fill(marsh) }), /marshes/);
});

test('dune sand follows the slopes up from the beach and leaves the hollows wet', () => {
  const coast = [[-30, -45], [24, -45], [24, 45], [-30, 45]];
  const dunes = [[-45, -25], [8, -25], [8, 25], [-45, 25]];
  const hollow = [[-12.5, -10], [-2.5, -10], [-2.5, 10], [-12.5, 10]];
  const terrain = { sea: true, coasts: [coast], hills: [[-20, 2, 6, 13, 6]] };
  const w = field({ ...terrain, dunes: [dunes], marshes: [hollow] });
  const highSand = w.faces.filter(f => f.tex === sand && f.p.some(([, , h]) => h > 4));
  assert.ok(highSand.length > 0);
  assert.ok(w.faces.some(f => f.tex === marshMaterial()));
  for (const f of w.faces.filter(f => f.tex === sand)) {
    for (const [x, z] of f.p) {
      assert.ok(x >= -30 - 1e-8);
      assert.ok(x <= -12.5 || x >= -2.5 || z <= -10 || z >= 10);
    }
  }
  const plain = field(terrain);
  assert.equal(w.terrain(-20, 2), plain.terrain(-20, 2));
  assert.deepEqual(w.faces.filter(f => f.tex === water), plain.faces.filter(f => f.tex === water));
});

test('dune outlines also work inland and share the limits on ground cover', () => {
  const w = field({ dunes: [marsh] });
  assert.ok(w.faces.some(f => f.tex === sand));
  assert.throws(() => field({ dunes: [[[0, 0], [1, 1]]] }), /dunes/);
  assert.throws(() => field({ dunes: Array(25).fill(marsh) }), /dunes/);
  const loop = Array.from({ length: 20 }, (_, i) => [Math.cos(i), Math.sin(i)]);
  assert.throws(() => field({ dunes: Array(17).fill(loop) }), /dune points/);
});
