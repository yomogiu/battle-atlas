import { camera } from '../engine/index.js';
import { clamp, max, min } from '../engine/math.js';

// Fit the entire movement, not the instantaneous positions. A stable camera
// during playback also makes the same view reproducible when seeking.
export function fitScene({ battle, step, tab, customView, prefs, units, world, usable, available, scale }) {
  const s = battle.story[step];
  if (!battle.pack?.fitScenes || tab !== 'story' || customView || prefs.overhead || s.camera) return;
  const [, , , angle, tilt] = battle.view;
  const projection = camera(0, 0, 1, angle, tilt, 0, 0, 0);
  const watched = new Set(s.keys.map(([id]) => id));
  const action = [],
    rest = [];
  for (const u of units) {
    const end = u.pos[step];
    if (!end) continue;
    const path = s.paths[u.id],
      points = !step || path || watched.has(u.id) ? action : rest;
    for (const [, x, z, h = 0] of path || [[0, ...end]]) {
      points.push(projection.point(x, z, world.terrain(x, z) + h));
      for (const {
        offset: [a, b],
      } of u.children || [])
        points.push(projection.point(x + a, z + b, world.terrain(x + a, z + b) + h));
    }
  }
  for (const cue of s.cues) if (cue.length > 2) action.push(projection.point(...cue.slice(3)));
  const fit = (points) => {
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const l = min(...xs),
      r = max(...xs),
      t = min(...ys),
      b = max(...ys);
    return {
      x: (l + r) / 2,
      y: (t + b) / 2,
      k: min((usable - 28) / (r - l + 12), (available - 64) / (b - t + 14), scale * 2.35),
    };
  };
  const whole = fit(action.concat(rest)),
    detail = fit(action);
  // Keep nearby stationary groups in context. Only leave out distant groups
  // when they would substantially reduce the scale of the scene.
  const { x, y, k } = detail.k > whole.k * 1.33 ? detail : whole;
  const zoom = clamp(k / scale, 0.58, 2.35);
  const [east, south] = projection.unproject(x, y - 22 / (scale * zoom));
  return { view: [east, south, 0, angle, tilt], zoom };
}
