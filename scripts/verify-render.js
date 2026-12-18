import assert from 'node:assert/strict';
import {
  camera,
  positionAt,
  shadowMap,
  renderMap,
  drawBattle,
  drawRoutes,
  drawActors,
} from '../src/engine/index.js';

function hasColors(pixels, minimum) {
  const found = new Set();
  for (const pixel of pixels) {
    found.add(pixel);
    if (found.size >= minimum) return true;
  }
  return false;
}

// Exercise every scene and the same renderers used by the browser. Rebuild the
// static geometry once per scene and sample several times within that scene.
export function verifyRender(atlas, log = console.log) {
  const ids = new Set();
  for (const b of atlas) {
    assert(!ids.has(b.id));
    ids.add(b.id);
    assert(b.stages.length >= 2);
    let list = b.sides.flatMap((s) => s.units);
    assert.equal(new Set(list.map((u) => u.id)).size, list.length);
    for (let u of list) {
      assert.equal(u.pos.length, b.stages.length);
      assert(u.pos.some(Boolean));
      assert(u.locations.length);
      for (let p of u.pos) if (p) assert(p.length >= 2 && p.every(Number.isFinite));
    }
    let W = b.build();
    assert(W.faces.length);
    shadowMap(W);
    let n = W.faces.length;
    for (const i of b.stages.keys()) {
      W.faces.length = n;
      let state = b.actors(W, i, b);
      for (let f of state.figures) {
        assert([f.x, f.z, f.h].every(Number.isFinite));
        assert(list.find((u) => u.id === f.id)?.pos[i]);
      }
      for (let u of list)
        if (u.pos[i]) {
          assert(state.figures.some((f) => f.id === u.id));
          (u.children || []).forEach((_, k) =>
            assert(state.figures.some((f) => f.id === u.id && f.sub === k))
          );
        }
      const [x, z, y, yaw, tilt] = b.view;
      const c = camera(288, 180, 1.55, yaw, i % 2 ? 1.52 : tilt, x, z, y);
      const frame = renderMap(W, c, state.weather, !!W.hasRelief);
      assert(!frame.depth.some((p) => p < -9000));
      assert(hasColors(frame.pixels, 36));
      const ctx = {
        fillRect(x, y, w, h) {
          assert([x, y, w, h].every(Number.isFinite));
        },
      };
      const noop = () => {};
      for (const key of [
        'scale',
        'translate',
        'rotate',
        'lineTo',
        'moveTo',
        'setLineDash',
        'save',
        'restore',
        'stroke',
        'beginPath',
        'closePath',
        'fill',
      ])
        ctx[key] = noop;
      if (b.story) {
        const lesson = b.story[i];
        const [cx, cz, cy, heading, pitch, zoom] = lesson.camera ?? [...b.view.slice(0, 5), 1];
        const shot = camera(
          268,
          164,
          Math.min(268 / b.view[5], 164 / b.view[6]) * zoom,
          heading,
          pitch,
          cx,
          cz,
          cy
        );
        const view = renderMap(W, shot, lesson.mist, !!W.hasRelief);
        assert(hasColors(view.pixels, 35), b.id + ' scene ' + (i + 1) + ' has too little terrain in view.');
        assert(lesson.seconds > 0);
        assert.equal(lesson.cues[0][0], 0);
        for (const [id] of lesson.keys) assert(list.some((u) => u.id === id && u.pos[i]));
        const count = W.faces.length;
        for (const key of Object.keys(lesson.paths)) {
          const route = lesson.paths[key];
          assert(route.length >= 2);
          assert(
            route.every(
              ([t, x, z], j) =>
                [t, x, z].every(Number.isFinite) && t >= 0 && t <= 1 && (!j || t > route[j - 1][0])
            )
          );
          const u = list.find((u) => u.id === key);
          assert.deepEqual(positionAt(W, b, i, u, 1).slice(0, 2), u.pos[i].slice(0, 2));
        }
        for (let fraction of [0, 0.16, 0.19, 0.35, 0.5, 0.71, 0.9, 1]) {
          const cast = b.actors(W, i, b, fraction, false);
          assert.equal(W.faces.length, count);
          for (const unit of list) {
            if (!unit.pos[i]) continue;
            assert(positionAt(W, b, i, unit, fraction).every(Number.isFinite));
            assert(
              cast.figures.some((f) => f.id === unit.id),
              b.id + ' missing ' + unit.id + ' in scene ' + (i + 1)
            );
          }
          assert(cast.figures.every((f) => [f.x, f.z, f.h].every(Number.isFinite)));
          const sec = lesson.seconds * fraction;
          drawRoutes(ctx, c, W, b, i, fraction, sec, null);
          drawActors(ctx, frame, c, cast, sec, null, null, true, true);
          drawBattle(ctx, c, frame, cast, sec, true, true);
        }
      }
      drawActors(ctx, frame, c, state, 1, null, null, true, true);
    }
    const seconds = b.story.reduce((n, s) => n + s.seconds, 0);
    log(
      b.id +
        ' ✓ ' +
        b.campaign +
        ' · ' +
        b.stages.length +
        ' scenes · ' +
        list.length +
        ' units · ' +
        seconds +
        ' seconds · ' +
        b.sources.length +
        ' sources'
    );
    if (!b.sources.length) log('Draft only. No historical references supplied.');
  }
}
