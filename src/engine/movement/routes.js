import { clamp, cos, max, mix, sin } from '../math.js';

// Project all overlays through the map camera. These graphics are illustrative
// symbols. Timing is relative to the scene so pausing and dragging are exact.
function projectRoute(cam, W, path) {
  const pts = [];
  for (let i = 1; i < path.length; i++) {
    let a = path[i - 1],
      b = path[i],
      n = max(2, Math.ceil(Math.hypot(a[1] - b[1], a[2] - b[2]) / 3));
    for (let j = 0; j < n + (i === path.length - 1); j++) {
      const q = j / n,
        x = mix(a[1], b[1], q),
        z = mix(a[2], b[2], q);
      const [X, Y] = cam.point(x, z, W.terrain(x, z) + mix(a[3] || 0, b[3] || 0, q) + 0.66);
      pts.push([X, Y]);
    }
  }
  return pts;
}
function routeArrow(ctx, pts, side, clock) {
  if (pts.length < 2) return;
  let col = side ? '#d32e26' : '#1d60d8',
    end = pts.at(-1),
    start = pts.at(-2),
    first = pts[0];
  let a = Math.atan2(end[1] - start[1], end[0] - start[0]),
    c = cos(a),
    s = sin(a);
  let k = clamp(Math.hypot(first[0] - end[0], first[1] - end[1]) / 55, 0.62, 1);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  function line(width, color) {
    ctx.beginPath();
    pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width * k;
    ctx.stroke();
  }
  line(8, '#23192ecc');
  line(6, '#fff0be');
  line(4.3, col);
  ctx.setLineDash([2, 10]);
  ctx.lineDashOffset = -clock * 13;
  line(1.7, '#fffbdf');
  ctx.setLineDash([]);
  ctx.translate(...end);
  ctx.rotate(a);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-9, -7);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-9, 7);
  ctx.closePath();
  ctx.strokeStyle = '#392a2e';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff6cc';
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}
function drawRoutes(ctx, cam, W, battle, step, phase, clock, active) {
  const lesson = battle.story?.[step];
  if (!lesson) return;
  const busy = !active && battle.pack?.fitScenes && Object.keys(lesson.paths).length > 5;
  for (let [i, side] of battle.sides.entries())
    for (let u of side.units) {
      const path = lesson.paths[u.id];
      if (!path || (active && active !== u.id)) continue;
      // For the two return movements, change the arrow at the turning point.
      let reversed = path.length === 4 && path[1][1] === path[2][1] && path[1][2] === path[2][2];
      const run = reversed ? (phase < path[2][0] ? path.slice(0, 2) : path.slice(2)) : path;
      if (phase < path[0][0] - 0.16) continue;
      ctx.globalAlpha = phase > path.at(-1)[0] ? 0.35 : 0.98;
      if (busy && !lesson.keys.some(([id]) => id === u.id)) ctx.globalAlpha *= 0.48;
      routeArrow(ctx, projectRoute(cam, W, run), i, clock);
    }
  ctx.globalAlpha = 1;
}

export { drawRoutes };
