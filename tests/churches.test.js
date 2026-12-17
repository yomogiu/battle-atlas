import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { draft } from './fixtures.js';

function field(terrain) {
  const battle = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(battle.pack.terrain, terrain);
  return battle.build();
}

test('a chapel sits on the ridge without changing other terrain or the random sequence', () => {
  const ground = {
    hills: [[10, 14, 18, 15, 8]],
    farms: [[-18, -5]],
    hedges: [[-9, -14, 23, -14]],
  };
  const plain = field(ground);
  const chapel = field({ ...ground, churches: [[10, 14]] });
  assert.deepEqual(chapel.trees, plain.trees);
  assert.equal(chapel.terrain(10, 14), plain.terrain(10, 14));
  const faces = chapel.faces;
  assert.ok(faces.length > plain.faces.length);
  assert.ok(faces.every(f => Number.isFinite(f.f)));
  const top = faces.reduce((max, f) => Math.max(max, ...f.p.map(p => p[2])), -Infinity);
  assert.equal(top, plain.terrain(10, 14) + 17.7);
});

test('a church stays clear of channels, lakes and the sea', () => {
  const ground = { rivers: [[4, [-24, 6], [21, 6]]], lakes: [[[-8, 15], [8, 15], [0, 33]]] };
  const wet = field({ ...ground, churches: [[0, 1], [0, 18]] });
  assert.equal(wet.faces.length, field(ground).faces.length);
  assert.equal(field({ sea: true, churches: [[-10, 15]] }).faces.length, field({ sea: true }).faces.length);
});

test('a church requires two map coordinates', () => {
  for (const p of [[2], [7, 12, 5], [-151, 0], [4, 'north']]) {
    assert.throws(() => field({ churches: [p] }), /churches/);
  }
});
