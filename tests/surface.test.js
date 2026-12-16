import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { water, sand, shadeGrass } from '../src/engine/rendering/materials.js';
import { mountainSurface } from '../src/engine/terrain/surface.js';

test('mountain cover follows the slope and only alpine ground gets a snow cap', () => {
  const bare = mountainSurface('upland');
  const snow = mountainSurface('alpine');
  const patch = (h, rise) => [[0, 0, h], [2, 0, h + rise], [2, 2, h + rise]];
  assert.equal(bare(patch(1, 0)), snow(patch(1, 0)));
  assert.notEqual(bare(patch(1, 0)), bare(patch(1, 2)));
  assert.notEqual(bare(patch(19, 0)), snow(patch(19, 0)));
  assert.equal(snow(patch(19, 0)), mountainSurface('alpine')(patch(19, 0)));
});

test('mountain surfaces survive import and preserve elevations, tree placement and crossings', () => {
  const spec = {
    seed: 351, hills: [[7, 13, 15, 12, 16]], woods: [[20, 10, 10, 10, 8]],
    rivers: [[4, [-84, 0], [84, 0]]], roads: [[3, [0, -65], [0, 65]]],
    bridges: [[0, -6, 0, 6, 4]],
  };
  const make = (terrain) => {
    const battle = compile(JSON.stringify({ ...draft(), terrain }));
    assert.deepEqual(battle.pack.terrain, terrain);
    return battle.build();
  };
  const count = (w, tile) => w.faces.filter(f => f.tex === tile).length;
  const plain = make(spec);
  for (const surface of ['alpine', 'upland']) {
    const mountains = make({ ...spec, surface });
    assert.deepEqual(mountains.trees, plain.trees);
    assert.equal(mountains.faces.length, plain.faces.length);
    assert.equal(mountains.terrain(7, 13), plain.terrain(7, 13));
    for (const tile of [water, sand, shadeGrass]) {
      assert.ok(count(plain, tile) > 0);
      assert.equal(count(mountains, tile), count(plain, tile));
    }
  }
  for (const surface of ['rock', true, 1, null, ['alpine']])
    assert.throws(() => make({ ...spec, surface }), /surface/);
});

test('mountain textures stay on land in both forms of sea chart', () => {
  for (const geometry of [
    { islands: [[0, 0, 40, 40]] },
    { coasts: [[[-35, -40], [40, -40], [30, 40], [-37, 39]]] },
  ]) {
    const terrain = { sea: true, hills: [[0, 0, 25, 25, 24]], surface: 'alpine', ...geometry };
    const map = compile({ ...draft(), terrain }).build();
    const textures = new Set(map.faces.map(f => f.tex));
    assert(textures.has(water));
    assert(textures.has(sand));
    assert(textures.has(mountainSurface('alpine')([[0, 0, 24], [2, 0, 24], [2, 2, 24]])));
  }
});
