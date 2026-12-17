import { abs, floor, max, min } from '../math.js';

// Use the rendered triangles for both the crown and sloping sides. This also
// works at a bend or a fork where two embankments can overlap. A small grid
// limits the triangles examined per figure or route point during playback.
export function raisedSurface(ground, faces) {
  const cells = new Map();
  const cell = n => floor(n / 8);
  for (const { p: [a, b, c] } of faces) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const ux = c[0] - a[0], uz = c[1] - a[1];
    const det = dx * uz - dz * ux;
    if (abs(det) < 1e-8) continue;
    const tri = { a, b, c, dx, dz, ux, uz, det };
    const x1 = cell(min(a[0], b[0], c[0])), x2 = cell(max(a[0], b[0], c[0]));
    const z1 = cell(min(a[1], b[1], c[1])), z2 = cell(max(a[1], b[1], c[1]));
    for (let x = x1; x <= x2; x++)
      for (let z = z1; z <= z2; z++) {
        const k = 1024 * x + z;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(tri);
      }
  }
  return (x, z) => {
    let h = ground(x, z);
    const nearby = cells.get(1024 * cell(x) + cell(z));
    if (nearby)
      for (const { a, b, c, dx, dz, ux, uz, det } of nearby) {
        const v = ((x - a[0]) * uz - (z - a[1]) * ux) / det;
        const w = ((z - a[1]) * dx - (x - a[0]) * dz) / det;
        if (v >= -1e-8 && w >= -1e-8 && v + w <= 1 + 1e-8)
          h = max(h, (1 - v - w) * a[2] + v * b[2] + w * c[2]);
      }
    return h;
  };
}
