import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { water, sand, shadeGrass, winterBank, ice, palmArt, silt } from '../src/engine/rendering/materials.js';
import { groundSurface } from '../src/engine/terrain/surface.js';

test('mountain cover follows the slope and only alpine ground gets a snow cap', () => {
  const bare = groundSurface('upland');
  const snow = groundSurface('alpine');
  const patch = (h, rise) => [[0, 0, h], [2, 0, h + rise], [2, 2, h + rise]];
  assert.equal(bare(patch(1, 0)), snow(patch(1, 0)));
  assert.notEqual(bare(patch(1, 0)), bare(patch(1, 2)));
  assert.notEqual(bare(patch(19, 0)), snow(patch(19, 0)));
  assert.equal(snow(patch(19, 0)), groundSurface('alpine')(patch(19, 0)));
});

test('ground covers survive import and preserve elevations, tree placement and crossings', () => {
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
  for (const surface of ['alpine', 'upland', 'snow']) {
    const field = make({ ...spec, surface });
    assert.deepEqual(field.trees, plain.trees);
    assert.equal(field.faces.length, plain.faces.length);
    assert.equal(field.terrain(7, 13), plain.terrain(7, 13));
    for (const tile of [water, sand, shadeGrass]) {
      assert.ok(count(plain, tile) > 0);
      assert.equal(count(field, surface === 'snow' && tile === shadeGrass ? winterBank : tile), count(plain, tile));
    }
  }
  for (const surface of ['rock', true, 1, null, ['alpine']])
    assert.throws(() => make({ ...spec, surface }), /surface/);
});

test('Nile fields and sand use palms and flat roofs without moving the trees or the banks', () => {
  const terrain = {
    farms: [[-16, 2, 3], [28, 10]], woods: [[15, 12, 6, 8, 12]],
    rivers: [[6, [-45, 24], [45, 24]]],
  };
  const make = spec => compile({ ...draft(), terrain: spec }).build();
  const plain = make(terrain);
  const patch = [[0, 0, 0.1], [2.5, 0, 0.1], [2.5, 2.5, 0.1]];
  assert.notEqual(groundSurface('delta')(patch), groundSurface('arid')(patch));
  for (const surface of ['delta', 'arid']) {
    const map = make({ ...terrain, surface });
    assert.deepEqual(map.trees, plain.trees);
    assert.equal(map.canopy, palmArt);
    assert.ok(map.trees.every(t => map.canopy[t.id].a.some(Boolean)));
    assert.equal(map.smoke.length, 0);
    assert.equal(map.faces.filter(f => f.tex === silt).length, plain.faces.filter(f => f.tex === shadeGrass).length);
    assert.deepEqual(map.faces.filter(f => f.tex === water), plain.faces.filter(f => f.tex === water));
    assert.ok(map.faces.some(f => f.tex === groundSurface(surface)(patch)));
  }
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
    assert(textures.has(groundSurface('alpine')([[0, 0, 24], [2, 0, 24], [2, 2, 24]])));
  }
});

test('winter snow reaches flat land and leaves freezing to the ice calendar', () => {
  const flat = [[0, 0, 0.1], [2.5, 0, 0.1], [2.5, 2.5, 0.1]];
  const snow = groundSurface('snow')(flat);
  assert.notEqual(snow, groundSurface('alpine')(flat));
  assert.notEqual(snow, ice);
  const terrain = {
    surface: 'snow',
    rivers: [[6, [-45, 24], [45, 24]]],
    ice: [[1, 2, 2]],
  };
  const field = compile({ ...draft(), terrain }).build();
  const has = tile => field.faces.some(f => f.tex === tile);
  assert.ok(has(snow) && has(winterBank) && has(water) && !has(ice));
  field.setTerrainScene(1);
  assert.ok(has(snow) && has(winterBank) && !has(water) && has(ice));
  field.setTerrainScene(0);
  assert.ok(has(snow) && has(water) && !has(ice));
});
