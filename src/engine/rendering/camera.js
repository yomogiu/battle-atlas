import { cos, sin } from '../math.js';

function camera(w, h, scale, angle, tilt, x, z, y, cx = w / 2, cy = h / 2) {
  let c = cos(angle),
    s = sin(angle),
    a = cos(tilt),
    b = sin(tilt);
  return {
    w,
    h,
    scale,
    c,
    s,
    a,
    b,
    x,
    z,
    y,
    cx,
    cy,
    point(X, Z, Y = 0) {
      X -= x;
      Z -= z;
      Y -= y;
      let along = Z * c - X * s;
      return [cx + (X * c + Z * s) * scale, cy + (along * b - Y * a) * scale, along * a + Y * b];
    },
    unproject(u, v) {
      u = (u - cx) / scale;
      v = (v - cy) / scale / b;
      return [x + u * c - v * s, z + u * s + v * c];
    },
  };
}

export { camera };
