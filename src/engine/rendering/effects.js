import { PI, TAU, clamp, cos, max, min, mix, randomSource, round, sin } from '../math.js';

const gunColors = {
  d: '#211d2c',
  m: '#41405a',
  s: '#8b91a1',
  g: '#ffcf6f',
  b: '#aa5f28',
  t: '#75402b',
  y: '#f1ac3f',
};
const gunPixels = [
  '                   dddd',
  '                dddgggd',
  '            ddddsssgyyd',
  '        ddddssmmmmmbbbd',
  '       dgsmmmmmddddddd',
  '       dgmmdddddddd',
  '    dddddddtyyyybd',
  '   dyyyyybdgdddddgdd',
  ' ddbttttddgdttbttdgd',
  'dyyyyybddydbgygybdyd',
  'dttttdddydttdgdtbdyd',
  ' dddd  ddydbgygybdyd',
  '        ddgdttbttdgd',
  '          dgdddddgdd',
  '           dyyyyyd',
  '            ddddd',
];
// Clear silhouettes remain legible at field scale, including on a small screen.
function cannon(ctx, u, v, k, flip, side) {
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  ctx.save();
  ctx.translate(round(u), round(v));
  ctx.scale(flip ? -k : k, k);
  rect(-11, -2, 24, 3, '#30203077');
  rect(-9, 1, 19, 1, '#30203044');
  rect(-8, -11, 6, 4, '#211d2c');
  rect(-7, -10, 4, 2, side ? '#ed493c' : '#2f76ff');
  for (let i = 0; i < gunPixels.length; i++) {
    const row = gunPixels[i];
    for (let x = 0; x < row.length; x++) {
      let v = row[x];
      if (!gunColors[v]) continue;
      let j = x + 1;
      while (row[j] === v) j++;
      rect(x - 11, i - 15, j - x, 1, gunColors[v]);
      x = j - 1;
    }
  }
  ctx.restore();
}
function particles(ctx, x, y, age, size, seed, kind) {
  if (age < 0 || age >= 1) return;
  let r = randomSource(5317 + seed * 259);
  let cross = (a, b, l, c) => {
    ctx.fillStyle = c;
    let s = max(1, round(l));
    ctx.fillRect(round(a - s), round(b - s * 0.51), 2 * s, s);
    ctx.fillRect(round(a - 0.52 * s), round(b - s), s, s * 2);
  };
  let heavy = kind === 'blast',
    dust = kind === 'dirt';
  let amplitude = heavy ? 2.25 : dust ? 0.88 : 1;
  if (age < 0.22) {
    let t = age / 0.22,
      d = size * amplitude * (1 - t * 0.75);
    ctx.globalAlpha = 1 - t * t;
    cross(x, y, d * 1.55, '#882c1d');
    cross(x, y, d * 1.28, '#ff6c22');
    cross(x, y, d * 0.94, '#ffc631');
    cross(x, y, d * 0.5, '#fff6bd');
    for (let i = 0; i < 7; i++) {
      let s = (i * TAU) / 7 + 0.37,
        b = (1 + t) * size * amplitude * (1 + r() * 0.63);
      cross(x + cos(s) * b, y + sin(s) * b, 1.2, '#ffdc61');
    }
  }
  r = randomSource(9234 + 17 * seed);
  for (let i = 0; i < (heavy ? 36 : 17); i++) {
    let a = age - r() * 0.12,
      u = r() - 0.5,
      v = r() - 0.5,
      k = r(),
      ink = r();
    if (a <= 0 || a > 0.92) continue;
    let b = size * amplitude,
      drift = (u * 4 * a - a * a * 2.8) * b,
      up = (v * 2.7 - 4.2 - k) * b * a;
    let color = dust
      ? ink > 0.48
        ? '#e4bf83'
        : '#8f6646'
      : heavy
        ? ink > 0.5
          ? '#393444'
          : '#8a7667'
        : ink > 0.46
          ? '#fffbed'
          : '#b7a599';
    ctx.globalAlpha = min(1, a * 9) * (0.96 - a * 0.91);
    cross(x + drift, y + up, (0.27 + k * 0.55 + a * 0.49) * b, color);
  }
  ctx.globalAlpha = 1;
}
function drawBattle(ctx, cam, base, actors, clock, motion = true, showFire = true) {
  const S = cam.scale;
  for (let [j, g] of (actors.guns || []).entries()) {
    const [u, v, d] = cam.point(g.x, g.z, g.h);
    if (u < -50 || u > base.w + 50 || v < -50 || v > base.h + 50) continue;
    const index = clamp(round(v), 0, base.h - 1) * base.w + clamp(round(u), 0, base.w - 1);
    if (base.depth[index] - d > 5 && !g.small) continue;
    const [tx, ty] = cam.point(...g.target);
    const flip = g.facing ? cam.c * g.facing[0] + cam.s * g.facing[1] < 0 : tx < u;
    const k = clamp(S * 0.365, 1.08, 2.5),
      x = u + (g.small ? 0 : (flip ? -11 : 11) * k),
      y = v - (g.small ? 0 : 12 * k);
    if (!g.small) cannon(ctx, u, v, k, flip, g.side);
    if (!g.firing || !showFire) continue;
    const cycle = 3.15,
      delay = j * 1.18 + 0.13,
      tm = motion ? (clock + delay) % cycle : j % 2 ? 0.93 : 0.72;
    const t = tm / (g.small ? 0.46 : 1.12),
      power = g.small ? 4.1 : 7.25 * k;
    // A warm dotted trail distinguishes a cannon exchange from a marching route.
    if (motion && t < 1.17) {
      for (let m = 13; m >= 0; m--) {
        const q = t - m * 0.023;
        if (q < 0 || q > 1) continue;
        let X = round(mix(x, tx, q)),
          Y = round(mix(y, ty, q) - sin(q * PI) * (g.small ? 4 : 14 * k));
        ctx.globalAlpha = (14 - m) * 0.071;
        let a = m < 2 ? 3 : m < 7 ? 2 : 1;
        ctx.fillStyle = '#aa3810';
        ctx.fillRect(X - a, Y - a, 2 * a + 1, 2 * a + 1);
        ctx.fillStyle = m ? '#ffb638' : '#fffed9';
        ctx.fillRect(X - a + 1, Y - a + 1, a * 2 - 1, a * 2 - 1);
      }
      ctx.globalAlpha = 1;
    }
    particles(ctx, x, y, tm / 3.13, power, j, 'smoke');
    particles(ctx, tx, ty, (tm - (g.small ? 0.46 : 1.12)) / 1.81, power * 0.98, j + 20, 'dirt');
  }
  if (actors.blast && showFire) {
    const [x, y] = cam.point(...actors.blast);
    let a = (clock - 2.55) / 8.5;
    particles(ctx, x, y, motion ? a : a >= 0 && a <= 1 ? 0.52 : 2, clamp(2.4 * S, 6, 18), 42, 'blast');
  }
}

export { drawBattle };
