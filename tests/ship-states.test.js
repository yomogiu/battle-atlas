import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { paintShip } from '../src/engine/actors/sprites.js';

function setup() {
  const pack = draft();
  pack.orderOfBattle.sides[1].units[0].icon = 'ship';
  return pack;
}

test('a ship keeps its identity, track and selection through changes of rig', () => {
  const pack = setup();
  pack.scenes[0].shipState = { east: 'furled' };
  pack.scenes[1].shipState = { east: 'damaged' };
  const b = compile(pack);
  const world = b.build();
  function at(i) {
    return b.actors(world, i, b, 1).figures.find((f) => f.id === 'east');
  }
  const damaged = at(1);
  assert.equal(damaged.icon, 'ship');
  assert.equal(damaged.shipState, 'damaged');
  assert.equal(at(2).shipState, undefined);
  const furled = at(0);
  assert.equal(furled.shipState, 'furled');
  assert.deepEqual([damaged.x, damaged.z], [furled.x, furled.z]);
  assert.deepEqual(at(1), damaged);
});

test('ship states apply only to ships present in the scene', () => {
  for (const state of [null, [], 'wreck', { east: [] }, { east: 'lost' }, { west: 'damaged' }]) {
    const pack = setup();
    pack.scenes[0].shipState = state;
    assert.throws(() => compile(pack), /shipState|ship state/);
  }
  const p = setup();
  p.scenes[0].shipState = { east: 'wreck' };
  const unit = p.orderOfBattle.sides[1].units[0];
  unit.icon = 'boat';
  assert.throws(() => compile(p), /ship marker/);
  unit.icon = 'ship';
  delete unit.at;
  assert.throws(() => compile(p), /needs east on the map/);
  p.scenes[0].shipState = { unknown: 'furled' };
  assert.throws(() => compile(p), /unknown unit/);
});

test('each ship silhouette is distinct, fits its sprite and preserves the side and selection marks', () => {
  for (const [side, stripe] of ['#234bac', '#ce3224'].entries()) {
    const sprites = new Set();
    for (const state of [undefined, 'furled', 'damaged', 'dismasted', 'wreck', 'burning']) {
      const grid = Array(400).fill('');
      paintShip((x, y, w, h, color) => {
        assert.ok(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= 20 && y + h <= 20);
        for (let j = y; j < y + h; j++) grid.fill(color, j * 20 + x, j * 20 + x + w);
      }, side, true, 'ship', state);
      assert.ok(grid.includes(stripe));
      assert.ok(grid.includes('#ffe34c'));
      sprites.add(grid.join(' '));
    }
    assert.equal(sprites.size, 6);
  }
});
