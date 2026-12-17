import { paintBalloon, paintRider, paintShip, paintWagon } from './sprites.js';
import { abs, clamp, floor, max, round, sin } from '../math.js';
import { isVessel } from '../order-of-battle.js';

const uniforms = {
  guard: '#254894',
  swiss: '#c7352b',
  veteran: '#244875',
  prussian: '#293853',
  officer: '#253b6a',
};
const people = ['#e7c298', '#c94026', '#2056ad', '#995335', '#4e758e', '#f8e5b8', '#694649', '#245f80'];
// Keep crowded anchorages legible, including fleets of individually selectable ships.
function shipScale(scale, figure, actors) {
  const k = clamp(scale * 0.295 * figure.scale, 0.42, 3.5);
  return figure.squadron || actors.shipCount > 10 ? max(0.51, k * 1.13) : max(0.7, k * 1.7);
}
function drawActors(ctx, base, cam, actors, time, active, hover, showTroops, showEffects, child = -1) {
  const { w, h, depth } = base,
    S = cam.scale;
  const rect = (x, y, a, b, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(round(x), round(y), max(1, round(a)), max(1, round(b)));
  };
  const show = (p, d) =>
    p[0] > -40 &&
    p[0] < w + 40 &&
    p[1] > -40 &&
    p[1] < h + 80 &&
    depth[clamp(round(p[0]), 0, w - 1) + clamp(round(p[1]), 0, h - 1) * w] < p[2] + d;
  if (showTroops) {
    for (let f of actors.figures) {
      const { x, z, h, icon, id, seed } = f;
      let p = cam.point(x, z, h),
        y = p[1],
        u = p[0],
        k = clamp(S * 0.295 * (f.scale || 1), 0.42, 3.5);
      f.screen = [u, y - 5 * k];
      f.visible = show(p, 2.5) || show(cam.point(x, z, h + 2.45), 1.2);
      if (!f.visible) continue;
      let selected = (hover || active) === id && (child === -1 || child === f.sub);
      if (active && !selected) ctx.globalAlpha = 0.46;
      if (icon === 'balloon') {
        k = max(0.72, k * 0.92);
        const [, ground] = cam.point(x, z, f.anchor);
        const span = max(0, ground - y);
        const sway = showEffects ? sin(time * 1.4 + seed * 6) * clamp(span * 0.07, 0, k * 2) : 0;
        rect(u - 4 * k, ground - k, 8 * k, k, '#38283a66');
        // The basket follows the path height. Keep its tether attached to the terrain during seeks.
        for (let dy = 0; dy < span && y + dy < base.h; dy++) {
          const t = dy / span;
          rect(u + sway * (1 - t) + k * 1.5 * t * (1 - t), y + dy, 1, 1, '#4c3326');
        }
        f.screen = [u + sway, y - 14 * k];
        paintBalloon(
          (a, b, c, d, color) => rect(u + sway + (a - 10) * k, y + (b - 23) * k, c * k, d * k, color),
          f.side,
          selected
        );
        ctx.globalAlpha = 1;
        continue;
      }
      if (icon === 'rider' || icon === 'wagon') {
        const wagon = icon === 'wagon', center = wagon ? 18 : 10;
        const paint = wagon ? paintWagon : paintRider;
        const bearing = f.direction ? f.direction[0] * cam.c + f.direction[1] * cam.s : 0;
        const left = abs(bearing) < 0.01 ? !!f.side : bearing < 0;
        const trot = f.walking && showEffects ? sin(time * 12 + seed * 6) : 0;
        k = wagon ? max(0.56, k * 0.82) : max(0.58, k);
        f.screen = [u, y - 8 * k];
        paint(
          (a, b, c, d, color) =>
            rect(u + (left ? center - a - c : a - center) * k, y + (b - 18) * k, c * k, d * k, color),
          f.side,
          selected,
          trot
        );
        ctx.globalAlpha = 1;
        continue;
      }
      if (isVessel(icon)) {
        // Match the pixel miniature in the roster. Pennants indicate the atlas side.
        k = shipScale(S, f, actors);
        f.screen = [u, y - 7 * k];
        paintShip(
          (a, b, c, d, color) => rect(u + (a - 10) * k, y + (b - 19) * k, c * k, d * k, color),
          f.side,
          selected,
          icon,
          f.shipState
        );
        ctx.globalAlpha = 1;
        continue;
      }
      rect(u - k * 3, y - k, 7 * k, 2 * k, selected ? '#ffda62' : '#3e302aa6');
      let civilian = icon === 'citizen',
        jacket = uniforms[icon] || people[floor(seed * people.length)];
      let hat = civilian ? (seed < 0.45 ? '#ad281c' : seed > 0.87 ? '#ebc292' : '#422831') : '#211f32';
      let stride = f.walking && showEffects ? sin(time * 12 + seed * 6) : 0;
      let Y = round(y - 11 * k - abs(stride) * k * 0.9 - (sin(time * 2 + seed * 13) > 0.76 ? 0.5 : 0));
      const R = (a, b, c, d, color) => rect(u + (a - 3) * k, Y + b * k, c * k, d * k, color);
      R(1, 4, 5, 5, '#322633');
      R(1 - stride, 9, 2, 2, '#241f32');
      R(4 + stride, 9, 2, 2, '#2b2431');
      R(1, 5, 4, 3, jacket);
      R(2, 5, 1, 3, '#f4deaf');
      R(1, 7, 4, 1, civilian ? jacket : '#e7c69d');
      R(1, 1, 5, 4, '#33253a');
      R(2, 2, 3, 3, '#ef9d5f');
      R(2, 2, 1, 2, '#ffda96');
      R(1, 0, 4, 2, hat);
      R(0, 1, 6, 1, hat);
      if (!civilian) {
        R(0, 0, 1, 1, '#ffe0a0');
        R(4, 0, 1, 1, '#e54a38');
      }
      if (selected) R(1, -2, 4, 1, '#ffdb44');
      ctx.globalAlpha = 1;
    }
    for (let { x, z, h, style, size } of actors.flags) {
      let p = cam.point(x, z, h);
      if (!show(p, 3.5)) continue;
      let X = round(p[0]),
        Y = round(p[1]),
        l = S * size,
        high = round(Y - l * 9.6),
        width = round(6.15 * l);
      rect(X - 1, high, 2, 9.6 * l, '#392a2c');
      rect(X, high, 1, 9.6 * l, '#c68b44');
      rect(X - 1, high - 2, 3, 3, '#ffce44');
      for (let i = 1; i <= width; i++) {
        let t = i / width,
          d = round(l * (0.29 * sin(t * 6 - time * 2.6) + 0.16 * t)),
          top = high + d + 1,
          hei = round(3.83 * l);
        let col =
          style === 'blue'
            ? '#2b59b6'
            : style === 'red'
              ? '#d5422d'
              : style === 'king'
                ? '#fff2cf'
                : style === 'eagle'
                  ? '#f2e6c3'
                  : style === 'france'
                    ? t < 0.34
                      ? '#2053b4'
                      : t < 0.66
                        ? '#fff6d9'
                        : '#d53921'
                    : style === 'guards'
                      ? '#17429a'
                      : t < 0.5
                        ? '#1847ad'
                        : '#e12a1b';
        rect(X + i, top, 1, hei + 2, '#5b4038');
        rect(X + i, top + 1, 1, hei, col);
        if (style === 'king' || style === 'eagle') {
          let k = (t * 17) | 0,
            pattern = [
              '00000000100000000',
              '00000001110000000',
              '00000100100100000',
              '00001110101110000',
              '00001011111010000',
              '00000001110000000',
              '00000011111000000',
              '00000000100000000',
            ];
          for (let j = 0; j < 8; j++)
            if (pattern[j][k] === '1')
              rect(
                X + i,
                top + 1 + ((j + 1) * hei) / 10,
                1,
                Math.ceil(hei / 10),
                style === 'king' ? '#cb8715' : '#201a2b'
              );
        }
        if (style === 'guards') {
          rect(X + i, top + hei * 0.41, 1, hei * 0.22, '#fff7dc');
          if (abs(t - 0.5) < 0.08) rect(X + i, top, 1, hei, '#fff7dc');
        }
        if (t > 0.58 && t < 0.74) rect(X + i, top + 1, 1, hei, '#3013402b');
      }
    }
  }
  if (showEffects)
    for (let { x, z, h, big } of actors.clouds) {
      let p = cam.point(x, z, h);
      if (!show(p, 3)) continue;
      for (let i = 0; i < (big ? 12 : 6); i++) {
        let q = (i / (big ? 12 : 6) + time * 0.108 + abs(x + z) * 0.37) % 1,
          l = S * (big ? 1.28 : 0.78);
        ctx.globalAlpha = (1 - q) * 0.43;
        let a = p[0] - q * q * l * 6 + sin(q * 7 + x) * l,
          b = p[1] - q * l * 10;
        rect(a, b, (2 + q) * l, (1 + q) * l, '#f8e9ce');
        rect(a + l * 0.5, b - 0.6 * l, (1 + q) * l, 2 * l, '#ffefd9');
      }
    }
  ctx.globalAlpha = 1;
}

export { drawActors, shipScale };
