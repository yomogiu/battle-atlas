import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';

function study(relief, features = {}) {
  return compile(JSON.stringify({ ...draft(), terrain: { relief, ...features } }));
}

test('elevation grids preserve compass directions and interpolate all four samples', () => {
  const relief = [[0, 4], [8, 20]];
  const battle = study(relief);
  assert.deepEqual(battle.pack.terrain.relief, relief);
  const field = battle.build();
  assert.equal(field.hasRelief, true);
  const h = field.terrain;
  assert.equal(h(-150, -150), 0.1);
  assert.equal(h(150, -150), 4.1);
  assert.equal(h(-150, 150), 8.1);
  assert.equal(h(150, 150), 20.1);
  assert.equal(h(0, 0), 8.1);
  assert.equal(h(0, -75), 5.1);
  assert.equal(h(-200, 0), 4.1);
  assert.equal(h(350, 350), 20.1);
});

test('relief, hills and lake clipping use the same ground as units and landmarks', () => {
  const relief = Array.from({ length: 61 }, () => Array(61).fill(5));
  relief[30][30] = 9;
  const field = study(relief, {
    hills: [[0, 0, 10, 10, 4]],
    lakes: [[[24, -15], [50, -15], [50, 15], [24, 15]]],
    surface: 'alpine',
  }).build();
  assert.equal(field.terrain(0, 0), 13.1);
  assert(field.terrain(5, 0) < 9.1);
  assert.equal(field.terrain(35, 0), 0.1);
  assert(field.terrain(21, 0) > 0.1 && field.terrain(21, 0) < 5.1);
  assert(field.faces.some(({ p }) => p.some(([x, z, y]) => x === 0 && z === 0 && y === 13.1)));
});

test('grid size, shape and heights are bounded during import', () => {
  for (const invalid of [null, 'Alps', [], [[0]], [[], []], [[1, 2], [3]], Array(62).fill(Array(62).fill(0))])
    assert.throws(() => study(invalid), /relief/);
  for (const h of [null, false, '1', -1, 36, {}, []])
    assert.throws(() => study([[1, 2], [3, h]]), /relief/);
});
