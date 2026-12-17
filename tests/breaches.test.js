import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { terrainPhase } from '../src/engine/terrain/changes.js';
import { cap } from '../src/engine/rendering/materials.js';
import { draft } from './fixtures.js';

const map = terrain => compile(JSON.stringify({ ...draft(), terrain }));
const tops = field => field.faces.filter(f => f.tex === cap).map(f => f.p);

test('a breach changes only the specified wall segment and follows direct jumps and rewinds', () => {
  const terrain = { walls: [[-36, 0, -12, 0, 3], [-9, 0, 9, 0, 2], [12, 0, 36, 0]] };
  const battle = map(terrain);
  const field = battle.build();
  const original = tops(field);
  assert.ok(original.length && original.every(p => p[0][2] > 1));
  assert.notDeepEqual(terrainPhase(terrain, 0), terrainPhase(terrain, 1));
  assert.equal(field.setTerrainScene(2), true);
  const end = tops(field);
  assert.deepEqual(end, tops(battle.build(2)));
  assert.ok(end.some(p => p[0][0] < -10 && p[0][2] < 1));
  assert.ok(end.every(p => p[0][0] > 10 || p[0][2] < 1));
  assert.deepEqual(end.filter(p => p[0][0] > 10), original.filter(p => p[0][0] > 10));
  assert.equal(field.setTerrainScene(2), false);
  assert.equal(field.setTerrainScene(1), true);
  assert.ok(tops(field).every(p => (Math.abs(p[0][0]) < 11) === (p[0][2] < 1)));
  assert.equal(field.setTerrainScene(0), true);
  assert.deepEqual(tops(field), original);
});

test('breaching a wall does not move scenery or interfere with earthworks and bridge changes', () => {
  const terrain = {
    walls: [[0, 4, 8, 4, 2]],
    woods: [[14, 19, 6, 6, 10]],
    earthworks: [[2, [1, 10], [9, 10]]],
    bridges: [[-30, 2, -20, 2, 4, { 1: 'stone', 3: 'broken' }]],
  };
  const before = map({ ...terrain, walls: [[0, 4, 8, 4]] }).build();
  const battle = map(terrain), field = battle.build(2);
  assert.deepEqual(field.trees, before.trees);
  for (const step of [0, 1, 2, 1, 0]) {
    assert.equal(field.setTerrainScene(step), true);
    const direct = battle.build(step);
    assert.equal(field.faces.length, direct.faces.length);
    assert.deepEqual(tops(field), tops(direct));
  }
});

test('wall breaches require a whole scene number after the first scene', () => {
  for (const scene of [0, 1, 1.5, 4, '2', null, {}])
    assert.throws(() => map({ walls: [[0, 4, 8, 4, scene]] }), /breach scene/);
  assert.throws(() => map({ walls: [[0, 4, 8, 4, 2, 3]] }), /walls/);
});
