import assert from 'node:assert/strict';
import { test } from 'node:test';
import { camera, renderMap, shadowMap } from '../src/engine/index.js';
import { Landscape } from '../src/engine/terrain/landscape.js';
import { createMapCache } from '../src/viewer/map-cache.js';

const view = (yaw = 0) => camera(32, 24, 1, yaw, 1, 0, 0, 0);
function scene() {
  const world = new Landscape(1);
  world.ground(-100, -100, 200, 200, 0, '#847052');
  return world;
}

test('revisits reuse only matching terrain, including the camera and scene geometry', () => {
  const frame = createMapCache();
  const options = {
    battle: { id: 'one' },
    cam: view(),
    step: 2,
    geometry: false,
    weather: 0,
    contours: false,
    staticLength: 1,
  };
  const initial = frame({ ...options, world: scene() });
  const world = scene();
  assert.equal(frame({ ...options, world, cam: view() }), initial);
  assert.equal(world.shadows, undefined);
  let previous = initial;
  for (const change of [
    { cam: view(0.1) },
    { weather: 0.2 },
    { contours: true },
    { geometry: true },
    { step: 3 },
    { battle: { id: 'one' } },
  ]) {
    Object.assign(options, change);
    const updated = frame({ ...options, world });
    assert.notEqual(updated, previous);
    assert.equal(updated, frame({ ...options, world }));
    previous = updated;
  }
});

test('a deferred shadow pass excludes geometry added during scene sampling', () => {
  const before = scene(),
    after = scene();
  const staticLength = before.faces.length;
  shadowMap(before);
  for (const world of [before, after]) world.block(-2, -4, 5, 8, 0, 10, '#955828');
  const cam = view();
  const result = createMapCache()({ battle: {}, world: after, staticLength, cam });
  assert.deepEqual(result, renderMap(before, cam));
  assert.deepEqual(after.shadows.depth, before.shadows.depth);
});

test('a private or superseded opening never reads or writes the persistent frame', () => {
  const world = scene();
  shadowMap(world);
  const cam = view();
  const published = { battle: { id: 'one' }, step: 2 };
  for (const first of [
    { battle: { id: 'one', local: true }, step: 2 },
    { battle: { id: 'two' }, step: 2 },
    { battle: published.battle, step: 1 },
  ]) {
    const map = createMapCache(undefined, {
      id: 'one',
      step: 2,
      read: () => assert.fail('Unexpected persistent read'),
      save: () => assert.fail('Unexpected persistent write'),
    });
    map({ world, cam, ...first });
    // Changing back to the bookmarked scene is now in-app navigation.
    map({ world, cam, ...published });
  }
});

test('terrain cache evicts the least recently visited map within the buffer budget', () => {
  const cam = view();
  const world = scene();
  shadowMap(world);
  const base = renderMap(world, cam);
  // Include the guard rows retained by the visible depth view.
  const bytes = base.pixels.buffer.byteLength + base.depth.buffer.byteLength;
  const small = createMapCache(bytes - 1);
  const inputs = { battle: {}, world, cam };
  assert.notEqual(small(inputs), small(inputs));
  const frame = createMapCache(2 * bytes);
  const load = (battle) => frame({ battle, world, cam });
  const a = {},
    b = {},
    c = {};
  const first = load(a),
    second = load(b);
  assert.equal(load(a), first);
  load(c);
  assert.equal(load(a), first);
  assert.notEqual(load(b), second);
});
