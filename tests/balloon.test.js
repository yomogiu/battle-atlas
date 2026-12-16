import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile, headcount } from '../src/engine/index.js';
import { drawActors } from '../src/engine/actors/render.js';
import { portrait } from '../src/ui/icons.js';

function balloonStudy() {
  const p = draft();
  const west = p.orderOfBattle.sides[0].units[0];
  west.icon = 'balloon';
  delete west.children;
  delete west.rows;
  delete west.columns;
  delete p.scenes[0].move;
  p.scenes[0].paths = {
    west: [
      [0, -47, -8],
      [0.3, -47, -8, 8],
      [0.7, -47, -8, 8],
      [1, -47, -8],
    ],
  };
  return p;
}

test('a tethered balloon uses one marker, takes its height from the path and keeps its anchor', () => {
  const p = balloonStudy();
  const battle = compile(p);
  const world = battle.build();
  const anchor = world.terrain(-47, -8);
  const sample = (t) => {
    const { figures, flags, shipCount } = battle.actors(world, 0, battle, t);
    const group = figures.filter((f) => f.id === 'west');
    assert.equal(group.length, 1);
    assert.equal(flags.length, 1);
    assert.equal(shipCount, 0);
    assert.equal(group[0].anchor, anchor);
    return group[0];
  };
  assert.equal(headcount(battle.sides[0]), headcount(compile(draft()).sides[0]));
  assert.ok(Math.abs(sample(0.5).h - anchor - 8.27) < 1e-8);
  assert.ok(Math.abs(sample(0.15).h - anchor - 4.27) < 1e-8);
  assert.deepEqual(sample(0), sample(1));
  p.orderOfBattle.sides[0].units[0].rows = 2;
  assert.throws(() => compile(p), /one balloon/);
});

test('the balloon portrait and canvas share a silk envelope, clickable above its tether', () => {
  const battle = compile(balloonStudy());
  const world = battle.build();
  const base = { w: 180, h: 160, depth: new Float32Array(180 * 160) };
  const cam = { scale: 8, point: (x, z, h) => [90, 138 - h * 5, 10] };
  const paint = (t) => {
    const calls = [];
    const ctx = { fillRect(...args) { calls.push([this.fillStyle, ...args]); } };
    const figure = battle.actors(world, 0, battle, t).figures.find((f) => f.id === 'west');
    const actors = { figures: [figure], flags: [], guns: [], clouds: [] };
    drawActors(ctx, base, cam, actors, 0, null, null, true, false);
    assert.ok(figure.visible);
    assert.ok(calls.some(([colour]) => colour === '#efb34e'));
    return { y: figure.screen[1], rope: calls.filter(([colour]) => colour === '#4c3326').length };
  };
  const low = paint(0);
  const high = paint(0.5);
  assert.equal(low.y - high.y, 40);
  assert.ok(high.rope > low.rope);
  assert.deepEqual(paint(1), low);
  assert.match(portrait('balloon'), /#efb34e/);
  assert.notEqual(portrait('balloon', 0), portrait('balloon', 1));
});
