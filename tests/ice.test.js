import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { frozen, terrainPhase } from '../src/engine/terrain/changes.js';
import { ice, shoal, water } from '../src/engine/rendering/materials.js';
import { draft } from './fixtures.js';

const rivers = [[6, [-40, -10], [40, -10]], [8, [-40, 15], [40, 15]]];
const study = terrain => compile(JSON.stringify({ ...draft(), terrain }));
const surface = field => field.faces.filter(f => f.tex === water || f.tex === ice);

test('a freeze, thaw and second freeze change only the named channel, in either direction', () => {
  const terrain = {
    rivers, ice: [[1, 1, 1], [1, 3, 3], [2, 2, 2]],
    bridges: [[-12, 8, -12, 22, 4, { 1: 'pontoon', 2: 'absent' }]],
    earthworks: [[3, [-15, -22], [15, -24]]],
  };
  const b = study(terrain);
  const field = b.build();
  const channels = surface(field);
  const first = channels.filter(f => f.p[0][1] < 0);
  const second = channels.filter(f => f.p[0][1] > 0);
  assert.ok(first.length && second.length);
  assert.ok(first.every(f => f.tex === ice) && second.every(f => f.tex === water));
  const initial = field.faces.length;
  assert.equal(field.setTerrainScene(1), true);
  assert.ok(field.faces.length < initial);
  assert.ok(first.every(f => f.tex === water) && second.every(f => f.tex === ice));
  assert.equal(field.setTerrainScene(1), false);
  assert.equal(field.setTerrainScene(2), true);
  assert.ok(first.every(f => f.tex === ice) && second.every(f => f.tex === water));
  assert.deepEqual(surface(field), surface(b.build(2)));
  assert.equal(field.setTerrainScene(0), true);
  assert.equal(field.faces.length, initial);
});

test('sea and lake ice preserve the shoreline through direct jumps and rewinds', () => {
  for (const base of [
    { sea: true, coasts: [[[-90, 35], [-30, 1], [90, 35]]] },
    { lakes: [[[-9, -6], [9, -6], [9, 8], [-9, 8]]] },
  ]) {
    const terrain = { ...base, ice: [[0, 2, 3]] };
    const field = study(terrain).build();
    const faces = surface(field);
    assert.ok(faces.length && faces.every(f => f.tex === water));
    assert.notDeepEqual(terrainPhase(terrain, 0), terrainPhase(terrain, 1));
    assert.ok(field.setTerrainScene(1) && faces.every(f => f.tex === ice));
    assert.equal(field.setTerrainScene(2), false);
    assert.ok(frozen(terrain, 0, 2));
    assert.ok(field.setTerrainScene(0) && faces.every(f => f.tex === water));
    assert.equal(field.faces.filter(f => f.tex === water).length, faces.length);
  }
});

test('ice intervals must name existing water and inclusive whole scenes', () => {
  for (const row of [[1, 0, 1], [1, 2, 1], [1, 1, 4], [1, 1.5, 2], [1, 1], [0, 1, 2], [3, 1, 3]])
    assert.throws(() => study({ rivers, ice: [row] }), /ice/);
  assert.throws(() => study({ ice: [[1, 1, 3]] }), /ice/);
  assert.throws(() => study({ rivers, ice: Array(41).fill([1, 1, 3]) }), /ice/);
});

test('submerged banks follow the shore and return after ice melts', () => {
  const shoals = [[[-22, -35], [32, -35], [32, 35], [-22, 35]]];
  for (const basin of [
    { sea: true, coasts: [[[-55, -50], [2, -50], [2, 50], [-55, 50]]] },
    { lakes: [[[2, -45], [66, -45], [66, 45], [2, 45]]] },
  ]) {
    const field = study({ ...basin, shoals, ice: [[0, 2, 2]] }).build();
    const banks = field.faces.filter(f => f.tex === shoal);
    const deep = field.faces.filter(f => f.tex === water);
    assert(banks.length && deep.length);
    for (const { p } of banks)
      for (const [x, z, h] of p) assert(x >= 2 - 1e-8 && x <= 32 + 1e-8 && Math.abs(z) <= 35 && h === 0.1);
    field.setTerrainScene(1);
    assert(banks.every(f => f.tex === ice) && deep.every(f => f.tex === ice));
    field.setTerrainScene(2);
    assert(banks.every(f => f.tex === shoal) && deep.every(f => f.tex === water));
  }
  assert.throws(() => study({ shoals }), /sea or lake/);
  assert.throws(() => study({ sea: true, shoals: Array(25).fill(shoals[0]) }), /shoals/);
});
