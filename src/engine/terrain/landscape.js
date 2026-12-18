import { floor, max, min, randomSource } from '../math.js';
import { paint } from '../rendering/color.js';

class Landscape {
  constructor(seed) {
    this.r = randomSource(seed);
    this.faces = [];
    this.trees = [];
    this.flags = [];
    this.smoke = [];
    this.terrain = () => 0;
    this.sun = [-0.94, -0.34, 1.25];
    this.shadowSize = 330;
  }
  pick(a) {
    return a[floor(this.r() * a.length)];
  }
  light(a, b, c) {
    let x = b[0] - a[0],
      z = b[1] - a[1],
      h = b[2] - a[2],
      u = c[0] - a[0],
      v = c[1] - a[1],
      w = c[2] - a[2];
    let i = z * w - h * v,
      j = h * u - x * w,
      k = x * v - z * u;
    // Face normals on vertical walls are defined by clockwise edges in a plan view.
    if (k <= 0) {
      i = -i;
      j = -j;
      k = -k;
    }
    let [sx, sz, sh] = this.sun;
    let lambert = (i * sx + j * sz + k * sh) / Math.hypot(i, j, k) / Math.hypot(sx, sz, sh);
    return 0.715 + 0.43 * max(0, lambert) + 0.07 * min(0, lambert);
  }
  face(points, material, uv, shade) {
    const f = shade ?? this.light(points[0], points[1], points[2]);
    let mat = paint(material),
      tex = typeof mat === 'object' ? mat : null;
    this.faces.push({ p: points, tex, c: tex ? 0 : mat, f, uv: uv || [0, 0, 1, 0, 1, 1, 0, 1] });
  }
  ground(x, z, w, d, h, c, tx = 1, tz = 1) {
    this.face(
      [
        [x, z, h],
        [x + w, z, h],
        [x + w, z + d, h],
        [x, z + d, h],
      ],
      c,
      [0, 0, tx, 0, tx, tz, 0, tz]
    );
  }
  wall(x, z, u, v, h, y, c, tx = 1, ty = 1) {
    this.face(
      [
        [x, z, y],
        [u, v, y],
        [u, v, h],
        [x, z, h],
      ],
      c,
      [0, 0, tx, 0, tx, ty, 0, ty]
    );
  }
  block(x, z, w, d, h, y, c, top = c) {
    this.wall(x, z, x + w, z, h, y, c);
    this.wall(x + w, z, x + w, z + d, h, y, c);
    this.wall(x + w, z + d, x, z + d, h, y, c);
    this.wall(x, z + d, x, z, h, y, c);
    this.ground(x, z, w, d, y, top);
  }
  rod(x, z, u, v, width, h, y, col, top = col) {
    let t = (width * 0.5) / Math.hypot(u - x, v - z),
      a = (v - z) * t,
      b = (x - u) * t;
    let p = [
      [x + a, z + b, y],
      [u + a, v + b, y],
      [u - a, v - b, y],
      [x - a, z - b, y],
    ];
    for (let i = 0; i < 4; i++) {
      let A = p[i],
        B = p[(i + 1) % 4];
      this.wall(A[0], A[1], B[0], B[1], h, y, col);
    }
    this.face(p, top);
  }
  tree(x, z, size = 7, h = this.terrain(x, z)) {
    this.trees.push({ x, z, h, size, id: floor(this.r() * 12) });
    this.block(x - 0.23, z - 0.23, 0.46, 0.46, h, h + size * 0.65, '#56402e');
  }
  flag(x, z, h, style, size = 1) {
    this.flags.push({ x, z, h, style, size });
  }
  chimney(x, z, h) {
    this.smoke.push({ x, z, h });
  }
}

export { Landscape };
