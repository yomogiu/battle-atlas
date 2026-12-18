import { renderMap, shadowMap } from '../engine/index.js';

// Keep just the most recent static image and depth buffer for each study.
// Worlds, shadows, labels and moving figures stay local to the current visit.
export function createMapCache(byteLimit = 24 * 1024 * 1024, initialFrame) {
  const frames = new Map();
  let bytes = 0;
  function remove(battle) {
    const entry = frames.get(battle);
    if (entry) {
      frames.delete(battle);
      bytes -= entry.size;
    }
    return entry;
  }

  return function mapFrame({ battle, world, staticLength, cam, step, geometry, weather, contours }) {
    // A Workshop revision may reuse the ID, so key by compiled object.
    const previous = remove(battle);
    const { w, h, scale, c, s, a, b, x, z, y, cx, cy } = cam;
    const key = [w, h, scale, c, s, a, b, x, z, y, cx, cy, step, geometry, weather, contours];
    let entry = previous;
    if (!previous || !key.every((value, i) => value === previous.key[i])) {
      // Sampling may already have added scene geometry (e.g. a moving bridge).
      // Only the permanent faces cast shadows, just as on an initial build.
      const initial =
        initialFrame && !battle.local && initialFrame.id === battle.id && initialFrame.step === step
          ? initialFrame
          : null;
      initialFrame = undefined;
      let base = initial?.read(key);
      if (!base) {
        if (!world.shadows) shadowMap(world, staticLength);
        base = renderMap(world, cam, weather, contours);
        initial?.save(key, base);
      }
      entry = { key, base, size: base.pixels.byteLength + base.depth.buffer.byteLength };
    }
    if (entry.size > byteLimit) return entry.base;
    frames.set(battle, entry);
    bytes += entry.size;
    while (frames.size > 6 || bytes > byteLimit) remove(frames.keys().next().value);
    return entry.base;
  };
}
