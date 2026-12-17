import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { landDepth } from '../src/engine/terrain/coast.js';
import { fieldPalette, sand, shadeGrass, water } from '../src/engine/rendering/materials.js';

const west = [[-31, -8], [-15, -11], [-4, -9], [-4, 14], [-20, 17], [-29, 8]];
const east = [[4, -10], [20, -9], [21, 7], [7, 14]];

test('two ponds leave a dry causeway with field plots, grassy banks and level water', () => {
  const terrain = {
    seed: 17940601,
    lakes: [west, east],
    hills: [[0, 0, 25, 18, 9]],
    roads: [[3, [0, -28], [0, 28]]],
    farms: [[-13, 2, 1]],
    woods: [[13, 0, 2, 2, 10]],
  };
  const b = compile(JSON.stringify({ ...draft(), terrain }));
  assert.deepEqual(b.pack.terrain, terrain);
  const world = b.build();
  assert.equal(landDepth(terrain, 0, 0), 4);
  assert.ok(world.terrain(0, 0) > 5);
  assert.equal(world.terrain(-13, 2), 0.1);
  assert.equal(world.terrain(12, -3), 0.1);
  assert.equal(world.trees.length, 0);
  assert(world.faces.some(f => f.tex === shadeGrass));
  assert(world.faces.some(f => fieldPalette.includes(f.tex)));
  const wet = world.faces.filter(f => f.tex === water);
  assert(wet.some(f => f.p[0][0] < 0) && wet.some(f => f.p[0][0] > 0));
  for (const face of wet)
    for (const [x, , h] of face.p) {
      assert(Math.abs(x) >= 4 - 1e-8);
      assert.equal(h, 0.1);
    }
});

test('lakes cut the mainland of a sea chart and can contain islands in either setting', () => {
  const coasts = [[[-50, -50], [50, -50], [50, 50], [-50, 50]]];
  for (const background of [{}, { sea: true, coasts }]) {
    const terrain = { ...background, lakes: [[...west].reverse()], islands: [[-18, 0, 4, 3]] };
    const b = compile({ ...draft(), terrain });
    assert.equal(landDepth(b.pack.terrain, -18, 0), 3);
    assert(landDepth(terrain, -11, 0) < 0);
    assert(landDepth(terrain, 32, 0) > 0);
    assert.equal(landDepth(terrain, 70, 0) < 0, !!background.sea);
  }
});

test('lakes and coasts share the vertex limit and validate each ring', () => {
  const invalid = (terrain, message) => assert.throws(() => compile({ ...draft(), terrain }), message);
  invalid({ lakes: [[...west, west[0]]] }, /repeated/);
  invalid({ lakes: [[[3, 4], [5, 6], [7, 8]]] }, /enclose/);
  invalid({ lakes: Array(25).fill(east) }, /entries/);
  invalid({ sea: true, coasts: Array(20).fill([...west, ...east]), lakes: Array(21).fill(west) }, /total/);
  invalid({ lakes: [], islands: [[0, 0, 5, 4]] }, /sea or lake/);
});

test('exposed sand uses the same shoreline as an ordinary island', () => {
  const island = [-17, 1, 8, 7];
  for (const base of [{ lakes: [west, east] }, { sea: true }]) {
    function render(surface) {
      const terrain = { ...base, islands: [[...island, ...surface]] };
      return compile({ ...draft(), terrain }).build();
    }
    const plain = render([]);
    const bar = render(['sand']);
    const innermost = world => world.faces.filter(f => f.p.every(([x, z]) => Math.hypot(x + 17, z - 1) < 4.5));
    assert.ok(innermost(plain).some(f => f.tex !== sand));
    assert.ok(innermost(bar).every(f => f.tex === sand));
    const wet = world => world.faces.filter(f => f.tex === water).map(f => f.p);
    assert.deepEqual(wet(bar), wet(plain));
    if (base.lakes) assert.ok(bar.faces.some(f => f.tex === shadeGrass && f.p[0][0] > 0));
    assert.throws(() => render(['fields']), /must be sand/);
    assert.throws(() => render(['sand', 1]), /entries/);
  }
});
