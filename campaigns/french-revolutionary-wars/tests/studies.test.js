import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headcount } from '../../../src/engine/index.js';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas } = loadCatalog(new URL('../', import.meta.url));
const valmy = atlas.find((b) => b.id === 'valmy');

test('Valmy preserves its effect timing and replay', () => {
  const b = valmy,
    world = b.build();
  assert.deepEqual(b.sides.map(headcount), ['≈36,000', '≈34,000']);
  const a = b.actors(world, 4, b, 0.37);
  b.actors(world, 1, b, 0.6);
  assert.deepEqual(b.actors(world, 4, b, 0.37), a);
  for (const t of [0, 0.16, 0.19, 0.35, 0.5, 0.71, 0.9, 1]) {
    const exchange = b.actors(world, 2, b, t);
    assert.deepEqual(new Set(exchange.guns.filter((g) => g.firing).map((g) => g.side)), new Set([0, 1]));
    assert(!b.actors(world, 6, b, t).guns.some((g) => g.firing));
  }
  const lull = b.actors(world, 4, b, 0.35);
  assert(lull.blast && !lull.guns.some((g) => g.firing));
});
