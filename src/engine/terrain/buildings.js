import { PI, cos, min, round, sin } from '../math.js';
import { door, plaster, slate, towerSlot } from '../rendering/materials.js';

function house(W, x, z, w, d, floors = 3, base = 0, roofStyle = -1, low = false) {
  const r = W.r,
    top = base + floors * 3.25 + 0.65;
  const walls = W.pick(plaster),
    roof = roofStyle < 0 ? W.pick(slate) : slate[roofStyle];
  const wood = '#675044',
    eave = '#e3c596';
  W.wall(x, z, x + w, z, base, top, walls, round(w / 3), floors);
  W.wall(x + w, z, x + w, z + d, base, top, walls, round(d / 3), floors);
  W.wall(x + w, z + d, x, z + d, base, top, walls, round(w / 3), floors);
  W.wall(x, z + d, x, z, base, top, walls, round(d / 3), floors);
  let mid = x + w * 0.5,
    zz = z + d * 0.5;
  W.wall(mid - 1.1, z - 0.08, mid + 1.1, z - 0.08, base, base + 3.8, door);
  W.wall(mid + 1.1, z + d + 0.08, mid - 1.1, z + d + 0.08, base, base + 3.8, door);
  W.wall(x - 0.08, zz + 1, x - 0.08, zz - 1, base, base + 3.8, door);
  W.wall(x + w + 0.08, zz - 1, x + w + 0.08, zz + 1, base, base + 3.8, door);
  W.block(x - 0.24, z - 0.24, w + 0.48, d + 0.48, top - 0.4, top, eave);
  W.block(x - 0.36, z - 0.36, w + 0.72, d + 0.72, top, top + 0.37, wood);
  let y = top + 0.38,
    high = y + min(w, d) * (low ? 0.25 : 0.42);
  let a = min(w, d) * 0.36,
    b = min(w, d) * 0.36;
  if (w > d) a *= 0.72;
  else b *= 0.72;
  let p = [
    [x - 0.38, z - 0.38, y],
    [x + w + 0.38, z - 0.38, y],
    [x + w + 0.38, z + d + 0.38, y],
    [x - 0.38, z + d + 0.38, y],
  ];
  let q = [
    [x + a, z + b, high],
    [x + w - a, z + b, high],
    [x + w - a, z + d - b, high],
    [x + a, z + d - b, high],
  ];
  for (let i = 0; i < 4; i++) {
    let j = (i + 1) % 4,
      t = i % 2 ? d : w,
      k = i % 2 ? b : a;
    W.face([q[i], q[j], p[j], p[i]], roof, [k / 8, 0, (t - k) / 8, 0, t / 8, 0.93, 0, 0.93]);
  }
  W.ground(x + a, z + b, w - 2 * a, d - 2 * b, high, roof);
  if (!low) {
    let cx = x + w * (r() > 0.5 ? 0.28 : 0.72),
      cz = z + d * (0.34 + r() * 0.35),
      ch = high + 0.75 + r() * 1.4;
    W.block(cx - 0.65, cz - 0.45, 1.3, 0.9, high - 2.7, ch, '#ae7053');
    W.block(cx - 0.77, cz - 0.56, 1.54, 1.12, ch - 0.36, ch, '#e1b086', '#554037');
    if (r() < 0.21) W.chimney(cx, cz, ch);
    if (w * d > 92) {
      for (let n = 0; n < 2; n++) {
        let X = x + w * (0.3 + 0.4 * n),
          Z = z + 0.46;
        W.block(X - 0.83, Z, 1.66, 1.8, y, y + 1.8, '#e6c59c');
        W.wall(X - 0.41, Z - 0.05, X + 0.41, Z - 0.05, y + 0.11, y + 1.6, towerSlot);
        W.block(X - 1, Z - 0.2, 2, 2, y + 1.8, y + 2.13, '#4e4540', roof);
      }
    }
  }
}

// The original Valmy study has a west-facing hub. On the general field
// the fixed sails face south so they remain visible in the starting view.
function postMill(W, x, z, siding = '#a87248', west = false) {
  const h = W.terrain(x, z);
  W.block(x - 1.3, z - 1.3, 2.6, 2.6, h - (west ? 0.48 : 3), h + 4, '#6e422b');
  W.block(x - 2.4, z - 2.3, 4.8, 4.6, h + 3, h + 10, siding);
  W.wall(x - 2.45, z + 0.7, x - 2.45, z - 0.7, h + 5, h + 6.7, '#403039');
  W.block(x - 2.8, z - 2.65, 5.6, 5.3, h + 10, h + 10.8, slate[0]);
  W.block(x - 2.5, z - 1.9, 5, 3.8, h + 10.8, h + 11.6, slate[2]);
  if (west) W.block(x - 3.5, z - 0.45, 1.4, 0.9, h + 8, h + 9, '#69422b');
  else W.block(x - 0.45, z + 2.1, 0.9, 1.4, h + 8, h + 9, '#69422b');
  for (let j = 0; j < 4; j++) {
    const t = (j * PI) / 2 + 0.65;
    const p = (a, b) => {
      const y = h + 8.5 + a * sin(t) + b * cos(t);
      return west ? [x - 3.6, z + a * cos(t) - b * sin(t), y] : [x + a * cos(t) - b * sin(t), z + 3.6, y];
    };
    W.face([p(0, -0.2), p(8, -0.2), p(8, 0.22), p(0, 0.22)], '#542f23', null, 0.9);
    W.face([p(2, 0.2), p(8, 0.2), p(8, 1.55), p(2, 1.55)], '#f9e0a6', null, 1);
    for (let a = 2; a <= 8; a++) W.face([p(a, 0), p(a + 0.13, 0), p(a + 0.13, 1.6), p(a, 1.6)], '#865639');
  }
}

export { house, postMill };
