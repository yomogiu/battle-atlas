import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';

function setup(columns = 4) {
  const pack = draft();
  const unit = pack.orderOfBattle.sides[0].units[0];
  unit.columns = columns;
  unit.rows = 2;
  pack.scenes[1].squares = [unit.id];
  return pack;
}

test('infantry form and leave hollow squares around each child without adding figures', () => {
  for (let width = 4; width <= 16; width += 2) {
    const battle = compile(setup(width));
    const world = battle.build();
    const sample = (step, t) => battle.actors(world, step, battle, t).figures.filter((f) => f.id === 'west');
    const ranks = sample(0, 1);
    const square = sample(1, 1);
    const xy = (figures) => figures.map((f) => [f.x, f.z]);
    assert.equal(square.length, 2 * width * 2);
    assert.deepEqual(xy(sample(1, 0)), xy(ranks));
    assert.deepEqual(xy(sample(2, 0)), xy(square));
    assert.deepEqual(square.map((f) => f.seed), ranks.map((f) => f.seed));
    assert.notDeepEqual(xy(sample(1, 0.2)), xy(square));
    assert.deepEqual(xy(sample(1, 0.5)), xy(square));
    for (const sub of [0, 1]) {
      const pts = xy(square.filter((f) => f.sub === sub));
      const xs = pts.map(([x]) => x);
      const zs = pts.map(([, z]) => z);
      assert.equal(new Set(pts.map(String)).size, width * 2);
      assert.equal(new Set(xs).size, width / 2 + 1);
      assert.equal(new Set(zs).size, width / 2 + 1);
      for (const [x, z] of pts)
        assert.ok(x === Math.min(...xs) || x === Math.max(...xs) || z === Math.min(...zs) || z === Math.max(...zs));
    }
  }
});

test('a square persists when repeated and returns to ranks when omitted', () => {
  const pack = setup();
  pack.scenes[0].squares = ['west'];
  const battle = compile(pack);
  const world = battle.build();
  const count = (step, t) => new Set(battle.actors(world, step, battle, t).figures
    .filter((f) => f.id === 'west' && f.sub === 0).map((f) => f.x)).size;
  assert.equal(count(0, 0), 3);
  assert.equal(count(1, 0.2), 3);
  assert.equal(count(2, 1), 2);
});

test('squares require present infantry markers and compatible scene effects', () => {
  for (const width of [2, 5, 18]) assert.throws(() => compile(setup(width)), /square needs/);
  for (const changes of [
    { squares: ['west', 'west'] },
    { trim: ['west', 0, 2] },
    { scatter: ['west', 0] },
    { squares: 'west' },
  ]) {
    const pack = setup();
    Object.assign(pack.scenes[1], changes);
    assert.throws(() => compile(pack), /square/);
  }
  const p = setup();
  p.orderOfBattle.sides[0].units[0].icon = 'rider';
  assert.throws(() => compile(p), /square needs/);
  p.scenes[1].squares = ['absent'];
  assert.throws(() => compile(p), /unknown unit/);
});
