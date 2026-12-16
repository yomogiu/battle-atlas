import { test } from 'node:test';
import assert from 'node:assert/strict';
import { camera, renderMap, shadowMap } from '../src/engine/index.js';
import { loadCatalog } from '../scripts/catalog.js';

test('visiting a different study cannot change a map on replay', () => {
  const { atlas } = loadCatalog();
  const valmy = atlas.find((b) => b.id === 'valmy');
  const bastille = atlas.find((b) => b.id === 'bastille');
  function pixels(b, i, t) {
    const w = b.build();
    shadowMap(w);
    b.actors(w, i, b, t);
    const [x, z, y, yaw, tilt] = b.view;
    const cam = camera(288, 180, 1.55, yaw, tilt, x, z, y);
    return renderMap(w, cam, 0, !!w.hasRelief).pixels;
  }
  const first = pixels(valmy, 0, 0);
  const bridge = pixels(bastille, 2, 0.1);
  pixels(bastille, 5, 0.7);
  assert.deepEqual(pixels(valmy, 0, 0), first);
  assert.deepEqual(pixels(bastille, 2, 0.1), bridge);
});
