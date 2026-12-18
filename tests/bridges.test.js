import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { slate, stoneFloor, water } from '../src/engine/rendering/materials.js';

function crossing(...type) {
  const terrain = { rivers: [[4, [-50, 0], [50, 0]]], bridges: [[0, -5, 0, 5, 4, ...type]] };
  const battle = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(battle.pack.terrain, terrain);
  const field = battle.build();
  // On this otherwise empty, triangulated field the crossing is the only
  // collection of elevated quadrilaterals.
  const deck = field.faces.filter(f => f.p.length === 4 && f.p[0][2] > 0);
  const points = deck.flatMap(f => f.p);
  return {
    deck,
    points,
    level: field.faces.find(f => f.tex === water).p[0][2],
    height: Math.max(...points.map(p => p[2])),
  };
}

test('legacy deck and explicit timber agree while submerged planks stay just above the river', () => {
  const timber = crossing();
  const wet = crossing('flooded');
  assert.deepEqual(timber.deck, crossing('timber').deck);
  assert.ok(timber.height > timber.level + 1);
  assert.ok(wet.height > wet.level && wet.height < wet.level + 0.1);
});

test('a ford is a strip of shallow water with ripples and no elevated structure', () => {
  const { level, points, deck } = crossing('ford');
  assert.ok(points.length);
  assert.ok(points.every(([x, z, h]) => Math.abs(x) <= 2 && Math.abs(z) <= 5 && h > level && h < level + 0.1));
  assert.equal(new Set(deck.map(face => face.c)).size, 3);
  assert.deepEqual(deck, crossing({ 1: 'ford' }).deck);
  const wakes = crossing('swim').deck;
  assert.deepEqual(wakes, deck.filter((_, i) => i % 2));
});

test('a ferry leaves water on both sides of the boat before a pontoon bridge goes in', () => {
  const { deck, points, level, height } = crossing('ferry');
  assert.ok(points.length && height > level);
  assert.ok(points.every(([x, z]) => Math.abs(x) <= 2 && Math.abs(z) < 2.1));
  assert.deepEqual(deck, crossing({ 1: 'ferry' }).deck);
  assert.ok(crossing('pontoon').points.some(([, z]) => Math.abs(z) >= 5));
});

test('masonry has a paved deck and the boats extend beyond both edges of a pontoon bridge', () => {
  const paved = crossing('stone');
  assert.equal(paved.deck.filter(f => f.tex === stoneFloor).length, 1);
  const { points } = crossing('pontoon');
  assert.ok(points.some(([x]) => x < -3));
  assert.ok(points.some(([x]) => x > 3));
});

test('the roof and frame survive removal of the deck on a covered bridge', () => {
  const full = crossing('covered');
  const stripped = crossing('covered-beams');
  const roof = full.deck.filter(face => face.tex === slate[7]);
  assert.equal(roof.length, 2);
  assert.ok(roof.every(face => face.p.every(p => p[2] > full.level + 3)));
  assert.deepEqual(stripped.deck.filter(face => face.tex === slate[7]), roof);
  assert.ok(full.deck.length > stripped.deck.length);
  const beams = crossing('beams').deck;
  assert.deepEqual(stripped.deck.slice(-beams.length), beams);
});

test('a constant bridge type is an optional final string from a closed list', () => {
  for (const type of [0, false, null, {}, ['stone'], 'river'])
    assert.throws(() => crossing(type), /bridges/);
  assert.throws(() => crossing('timber', 'stone'), /bridges/);
});

test('a stripped deck leaves three beams while a broken span has an open middle', () => {
  const { deck } = crossing('beams');
  assert.equal(deck.filter(f => f.p.every(p => p[2] === f.p[0][2])).length, 3);
  const broken = crossing('broken');
  assert.ok(broken.points.length);
  assert.ok(broken.points.every(([, z]) => Math.abs(z) >= 2.5));
  assert.equal(crossing('absent').deck.length, 0);
});

test('scene changes update only variable spans and support jumps, holding and rewinding', () => {
  const p = draft();
  p.terrain = {
    rivers: [[4, [-50, 0], [50, 0]]],
    bridges: [
      [-10, -5, -10, 5, 4, 'stone'],
      [0, -5, 0, 5, 4, { 1: 'timber', 2: 'broken', 3: 'beams' }],
      [10, -5, 10, 5, 4, { 1: 'absent', 3: 'pontoon' }],
    ],
  };
  const b = compile(p);
  const field = b.build();
  const initial = [...field.faces];
  const stone = field.faces.find(f => f.tex === stoneFloor);
  assert.ok(stone);
  assert.equal(field.setTerrainScene(0), false);
  assert.equal(field.setTerrainScene(2), true);
  assert.equal(field.setTerrainScene(2), false);
  assert.equal(field.faces.find(f => f.tex === stoneFloor), stone);
  const direct = b.build(2);
  assert.equal(field.faces.length, direct.faces.length);
  assert.deepEqual(field.faces.slice(-24), direct.faces.slice(-24));
  assert.equal(field.setTerrainScene(1), true);
  assert.ok(field.faces.length < initial.length);
  assert.equal(field.setTerrainScene(0), true);
  assert.equal(field.faces.length, initial.length);
  assert.deepEqual(field.faces.slice(-24), initial.slice(-24));
  p.terrain.bridges[1][5] = { 1: 'timber', 3: 'broken' };
  assert.equal(compile(p).build().setTerrainScene(1), false);
});

test('bridge schedules start at scene one and accept only real scenes and supported types', () => {
  for (const value of [
    {}, { 2: 'stone' }, { 1: 'bogus' }, { 1: ['stone'] }, { 1: 'stone', 0: 'timber' },
    { 1: 'stone', 4: 'timber' }, { 1: 'beams', '02': 'absent' }, { 1: 'stone', '2.5': 'broken' },
  ]) assert.throws(() => crossing(value), /bridges/);
});
