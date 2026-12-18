import { test } from 'node:test';
import assert from 'node:assert/strict';
import { camera, compile, renderMap, shadowMap } from '../src/engine/index.js';
import { draft } from './fixtures.js';

test('mistaken cannon fire requires two distinct allies and preserves the reply cue', () => {
  const p = draft();
  const side = p.orderOfBattle.sides[0];
  side.units.push({ ...structuredClone(side.units[0]), name: 'Left wing', id: 'left', at: [-32, 15] });
  side.people *= 2;
  const scene = p.scenes[0];
  for (const pair of [['west', 'left'], ['west', 'left', 'cannon'], ['west', 'left', 'small']]) {
    scene.exchange = [pair];
    assert.throws(() => compile(p), /opposing sides/);
  }
  for (const id of ['east', 'west']) {
    scene.exchange = [['west', id, 'friendly-fire']];
    assert.throws(() => compile(p), /two units on the same side/);
  }
  scene.exchange = [['west', 'left', 'friendly-fire', 0.25]];
  const b = compile(p), world = b.build();
  const guns = (t) => b.actors(world, 0, b, t).guns;
  assert.deepEqual(guns(0.2).map((g) => g.firing), [true, false]);
  assert.deepEqual(guns(0.25).map((g) => [g.side, g.small, g.firing]), [[0, false, true], [0, false, true]]);
});

test('fire against a surrendered ship stays one-sided on the final frame', () => {
  const p = draft();
  p.scenes[0].exchange = [['west', 'east', 'cannon', 1]];
  const b = compile(p);
  const guns = b.actors(b.build(), 0, b, 1).guns;
  assert.deepEqual(guns.map((g) => g.firing), [true, false]);
});

test('night shades only the selected map and clears on replay', () => {
  const p = draft();
  for (const value of [-0.01, 1.1, 'dark']) {
    p.scenes[0].night = value;
    assert.throws(() => compile(p), /night/);
  }
  p.scenes[0].night = 1;
  const b = compile(p), w = b.build();
  shadowMap(w);
  const [x, z, y, yaw, tilt] = b.view;
  const cam = camera(120, 96, 1.1, yaw, tilt, x, z, y);
  const frame = (i) => renderMap(w, cam, 0, false, b.actors(w, i, b, 0).night).pixels;
  const day = renderMap(w, cam).pixels;
  const night = frame(0);
  const red = (p) => p.reduce((n, c) => n + (c & 255), 0);
  assert.ok(red(night) < red(day) / 2);
  assert.deepEqual(frame(1), day);
  assert.deepEqual(frame(0), night);
});
