import { abs, clamp, floor, max, min, mix, round } from '../math.js';
import { camera } from './camera.js';
import { rgb } from './color.js';
import { leafArt } from './materials.js';

// An orthographic, depth-buffered renderer. World coordinates are [east, south, up].
// A camera pass fills the static framebuffer. A second, cheap pass adds moving sprites.
// Affine rasterization deliberately samples a single texel at a time.
function triangle(buf, A, B, C, face, shadow) {
  const { w, h, depth, pixels, light } = buf;
  let x = A[0],
    y = A[1],
    dx1 = B[0] - x,
    dy1 = B[1] - y,
    dx2 = C[0] - x,
    dy2 = C[1] - y;
  let det = dx1 * dy2 - dx2 * dy1;
  if (abs(det) < 0.0001) return;
  let l = max(0, Math.ceil(min(x, B[0], C[0]))),
    r = min(w - 1, floor(max(x, B[0], C[0]))),
    t = max(0, Math.ceil(min(y, B[1], C[1]))),
    b = min(h - 1, floor(max(y, B[1], C[1])));
  if (l > r || t > b) return;
  let sx = dy2 / det,
    sy = -dx2 / det,
    tx = -dy1 / det,
    ty = dx1 / det;
  let s0 = (l - x) * sx + (t - y) * sy,
    t0 = (l - x) * tx + (t - y) * ty;
  let z1 = B[2] - A[2],
    z2 = C[2] - A[2],
    u1 = B[3] - A[3],
    u2 = C[3] - A[3],
    v1 = B[4] - A[4],
    v2 = C[4] - A[4];
  const m = face.tex;
  for (let j = t; j <= b; j++, s0 += sy, t0 += ty) {
    let s = s0,
      k = t0,
      index = w * j + l;
    for (let i = l; i <= r; i++, s += sx, k += tx, index++) {
      if (s < -0.00001 || k < -0.00001 || s + k > 1.00001) continue;
      let d = A[2] + s * z1 + k * z2;
      if (d <= depth[index]) continue;
      if (shadow && !face.mask) {
        depth[index] = d;
        continue;
      }
      let color = face.c;
      if (m) {
        let u = A[3] + s * u1 + k * u2,
          v = A[4] + s * v1 + k * v2;
        color = m.a[floor((u - floor(u)) * m.w) + floor((v - floor(v)) * m.h) * m.w];
        if (!color) continue;
      }
      depth[index] = d;
      if (!shadow) {
        pixels[index] = color;
        light[index] = face.f;
      }
    }
  }
}
function buffer(w, h) {
  return {
    w,
    h,
    depth: new Float32Array(w * h).fill(-1e4),
    light: new Float32Array(w * h),
    pixels: new Uint32Array(w * h),
  };
}
function drawScene(world, cam, shadow) {
  const { w, h, scale, c, s, a, b, x, z, y, cx, cy } = cam;
  let out = buffer(w, h);
  let corners = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
  for (let face of world.faces) {
    let { p, uv } = face,
      left = w,
      right = 0,
      top = h,
      bottom = 0;
    for (let n = 0; n < p.length; n++) {
      let P = p[n],
        v = corners[n],
        X = P[0] - x,
        Z = P[1] - z,
        H = P[2] - y,
        V = Z * c - X * s;
      v[0] = cx + (X * c + Z * s) * scale;
      v[1] = cy + (V * b - H * a) * scale;
      v[2] = V * a + H * b;
      v[3] = uv[2 * n];
      v[4] = uv[2 * n + 1];
      left = min(left, v[0]);
      right = max(right, v[0]);
      top = min(top, v[1]);
      bottom = max(bottom, v[1]);
    }
    if (left >= w || top >= h || right < 0 || bottom < 0) continue;
    for (let n = 2; n < p.length; n++) triangle(out, corners[0], corners[n - 1], corners[n], face, shadow);
  }
  const canopy = world.canopy ?? leafArt;
  for (let tree of world.trees) {
    let { x, z, h, size, id } = tree,
      [u, v, d] = cam.point(x, z, h + size * 0.65);
    let r = size * scale * 0.52;
    if (u + r < 0 || v + r < 0 || u - r >= w || v - r >= cam.h) continue;
    let f = { tex: canopy[id], c: 0, f: 1, mask: true };
    let p = [u - r, v - r, d, 0, 0],
      q = [u + r, v - r, d, 1, 0],
      j = [u + r, v + r, d, 1, 1],
      k = [u - r, v + r, d, 0, 1];
    triangle(out, p, q, j, f, shadow);
    triangle(out, p, j, k, f, shadow);
  }
  return out;
}
function shadowMap(world) {
  let [x, z, h] = world.sun,
    n = 1536;
  let cam = camera(n, n, n / world.shadowSize, Math.atan2(-x, z), Math.atan2(h, Math.hypot(x, z)), 0, 0, 0);
  world.shadows = { cam, depth: drawScene(world, cam, true).depth };
}
function renderMap(world, cam, weather = 0, contours = false, night = 0) {
  let { w, h, scale, c, s, a, b, x, z, y, cx, cy } = cam;
  let { pixels, depth, light } = drawScene(world, cam, false);
  let { cam: L, depth: sh } = world.shadows;
  let ss = L.scale,
    C = c * L.c + s * L.s,
    S = c * L.s - s * L.c;
  const [lx, ly, lz] = L.point(x, z, y),
    range = 1 / scale;
  const offsets = [1, -1, w, -w, 2 * w + 2, -2 * w + 2, 2 * w - 2, -2 * w - 2, 5, -5, 5 * w, -5 * w];
  const kernel = offsets.map((off, i) => (i < 4 ? 1.9 : i < 8 ? 4.5 : 7.5) * range);
  // Tint the map and haze together. Figures, gun flashes and labels are drawn later.
  const shade = night
    ? (r, g, b) => rgb(mix(r, 9, night * 0.7), mix(g, 22, night * 0.56), mix(b, 48, night * 0.4))
    : rgb;
  for (let v = 0, i = 0; v < h; v++) {
    let t = (v - cy) * range;
    for (let u = 0; u < w; u++, i++) {
      let color = pixels[i],
        d = depth[i];
      if (!color) {
        pixels[i] = shade(170, 185, 157);
        continue;
      }
      let U = (u - cx) * range,
        V = t * b + d * a,
        Y = d * b - t * a;
      let su = round(lx + ss * (U * C + V * S)),
        along = V * C - U * S;
      let sv = round(ly + ss * (along * L.b - Y * L.a)),
        sd = lz + along * L.a + Y * L.b;
      let shaded = su >= 0 && su < L.w && sv >= 0 && sv < L.h && sh[sv * L.w + su] > sd + 0.29;
      let f = light[i],
        oc = 0,
        ink = 0;
      for (let j = 0; j < 12; j++) {
        let diff = depth[i + offsets[j]] - d;
        if (diff > kernel[j]) oc += j < 4 ? 0.044 : 0.024;
        if (j < 4 && diff < -(2 + 2 * range)) ink = 0.15;
      }
      if (shaded) f = min(f, 0.87) * 0.755;
      if (contours && world.hasRelief && i > w) {
        const band = floor((Y + y) / 2.75),
          left = depth[i - 1],
          above = depth[i - w];
        if (
          band !== floor((left * b - t * a + y) / 2.75) ||
          band !== floor((above * b - (t - range) * a + y) / 2.75)
        ) {
          const X = x + U * c - V * s,
            Z = z + U * s + V * c;
          if (abs(world.terrain(X, Z) - Y - y) < 0.35) ink += 0.28;
        }
      }
      f *= 1 - oc - ink;
      let cold = max(0, 1 - f);
      let mist = clamp((-V - 36) / 271, 0, 0.45) + weather;
      let R = (color & 255) * (f - 0.11 * cold) + cold * 9,
        G = ((color >> 8) & 255) * (f - 0.04 * cold) + cold * 13,
        B = ((color >> 16) & 255) * (f + 0.16 * cold) + cold * 43;
      pixels[i] = shade(mix(R, 212, mist), mix(G, 210, mist), mix(B, 183, mist));
    }
  }
  return { pixels, depth, w, h };
}

export { renderMap, shadowMap };
