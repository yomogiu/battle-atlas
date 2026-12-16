import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { stoneFloor, water } from '../src/engine/rendering/materials.js';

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

test('masonry has a paved deck and the boats extend beyond both edges of a pontoon bridge', () => {
  const paved = crossing('stone');
  assert.equal(paved.deck.filter(f => f.tex === stoneFloor).length, 1);
  const { points } = crossing('pontoon');
  assert.ok(points.some(([x]) => x < -3));
  assert.ok(points.some(([x]) => x > 3));
});

test('the bridge type is an optional final string from a closed list', () => {
  for (const type of [0, false, null, {}, ['stone'], 'river'])
    assert.throws(() => crossing(type), /bridges/);
  assert.throws(() => crossing('timber', 'stone'), /bridges/);
});
