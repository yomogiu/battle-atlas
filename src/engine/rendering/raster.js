import { abs, floor, max, min } from '../math.js';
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
  const z0 = A[2],
    z1 = B[2] - z0,
    z2 = C[2] - z0;
  // The opaque shadow pass only needs the nearest depth. For wide
  // triangles intersect each row with the three barycentric half-planes
  // first, then step depth linearly across just the covered span.
  if (shadow && !face.mask && r - l > 32) {
    const dz = sx * z1 + tx * z2;
    for (let j = t; j <= b; j++, s0 += sy, t0 += ty) {
      let from = 0,
        to = r - l;
      if (sx < 0) to = min(to, (-0.00001 - s0) / sx);
      else if (sx > 0) from = max(from, (-0.00001 - s0) / sx);
      else if (s0 < -0.00001) continue;
      if (tx < 0) to = min(to, (-0.00001 - t0) / tx);
      else if (tx > 0) from = max(from, (-0.00001 - t0) / tx);
      else if (t0 < -0.00001) continue;
      if (sx + tx > 0) to = min(to, (1.00001 - s0 - t0) / (sx + tx));
      else if (sx + tx < 0) from = max(from, (1.00001 - s0 - t0) / (sx + tx));
      else if (s0 + t0 > 1.00001) continue;
      from = Math.ceil(from);
      const row = w * j + l,
        end = row + floor(to);
      let d = z0 + (s0 + from * sx) * z1 + (t0 + from * tx) * z2;
      for (let index = row + from; index <= end; index++, d += dz) if (d > depth[index]) depth[index] = d;
    }
    return;
  }
  const u1 = B[3] - A[3],
    u2 = C[3] - A[3],
    v1 = B[4] - A[4],
    v2 = C[4] - A[4];
  const m = face.tex;
  const width = r - l;
  const depthOnly = shadow && !face.mask;
  for (let j = t; j <= b; j++, s0 += sy, t0 += ty) {
    // Stop at the first outgoing edge on wide rows. Start at the original
    // sample so texture coordinates keep the same floating-point rounding.
    let to = width;
    if (width > 32) {
      if (sx < 0) to = min(to, (-0.00001 - s0) / sx);
      if (tx < 0) to = min(to, (-0.00001 - t0) / tx);
      if (sx + tx > 0) to = min(to, (1.00001 - s0 - t0) / (sx + tx));
      to = Math.ceil(to);
    }
    let s = s0,
      k = t0,
      index = w * j + l;
    for (let i = 0; i <= to; i++, s += sx, k += tx, index++) {
      if (s < -0.00001 || k < -0.00001 || s + k > 1.00001) continue;
      let d = z0 + s * z1 + k * z2;
      if (d <= depth[index]) continue;
      if (depthOnly) {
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
const empty = -1e4;

function project(cam, v, p, u, t) {
  const X = p[0] - cam.x,
    Z = p[1] - cam.z,
    H = p[2] - cam.y,
    V = Z * cam.c - X * cam.s;
  v[0] = cam.cx + (X * cam.c + Z * cam.s) * cam.scale;
  v[1] = cam.cy + (V * cam.b - H * cam.a) * cam.scale;
  v[2] = V * cam.a + H * cam.b;
  v[3] = u;
  v[4] = t;
}

// On a level field, every point along a row of an orthographic shadow
// map has the same depth. Only use that shortcut when the entire view
// falls inside the grid. Buildings, trees and strips still cast shadows.
function flatShadow(depth, grid, cam) {
  const { w, h, a, b, cy, scale } = cam;
  if (b <= 0) return false;
  const height = grid.lowest - cam.y;
  const [left, top] = grid.points[0][0];
  const [right, bottom] = grid.points.at(-1).at(-1);
  for (const u of [0, w - 1]) {
    for (const v of [0, h - 1]) {
      const [x, z] = cam.unproject(u, v + height * a * scale);
      if (x < left || x > right || z < top || z > bottom) return false;
    }
  }
  for (let v = 0; v < h; v++) {
    const d = (((v - cy) / scale) * a + height) / b;
    depth.fill(d, v * w, (v + 1) * w);
  }
  return true;
}

// Project a shared vertex once. Only the two columns bordering the current
// strip are live, even when the whole field is in view.
function drawGrid(out, world, cam, shadow) {
  const { points, tiles } = world.grid;
  const { w, h } = cam;
  const face = { tex: null, f: 1 };
  let prev = points[0].map(() => [0, 0, 0, 0, 0]),
    next = points[0].map(() => [0, 0, 0, 0, 0]);
  for (let i = 0; i < points.length; i++) {
    const row = points[i];
    for (let j = 0; j < row.length; j++) {
      const p = row[j];
      project(cam, next[j], p, p[0] / 15, p[1] / 15);
    }
    if (i) {
      const last = points[i - 1];
      for (let j = 1; j < row.length; j++) {
        const A = prev[j - 1],
          B = next[j - 1],
          C = next[j],
          D = prev[j];
        if (
          min(A[0], B[0], C[0], D[0]) >= w ||
          max(A[0], B[0], C[0], D[0]) < 0 ||
          min(A[1], B[1], C[1], D[1]) >= h ||
          max(A[1], B[1], C[1], D[1]) < 0
        )
          continue;
        face.tex = tiles[i - 1][j - 1];
        if (!shadow) face.f = world.light(last[j - 1], row[j - 1], row[j]);
        triangle(out, A, B, C, face, shadow);
        if (!shadow) face.f = world.light(last[j - 1], row[j], last[j]);
        triangle(out, A, C, D, face, shadow);
      }
    }
    [prev, next] = [next, prev];
  }
}
export function drawScene(world, cam, shadow, faceCount = world.faces.length) {
  const { w, h, scale } = cam;
  // Five padding rows keep every neighbor in bounds during lighting. A
  // missing sample compares false just as it would beyond the array.
  const guard = shadow ? 0 : 5 * w;
  const samples = new Float32Array(w * h + 2 * guard);
  if (guard) samples.fill(NaN, 0, guard).fill(NaN, -guard);
  const out = {
    w,
    h,
    depth: samples.subarray(guard, guard + w * h).fill(empty),
    light: shadow ? null : new Float32Array(w * h),
    pixels: shadow ? null : new Uint32Array(w * h),
  };
  // The distant floor is usually entirely hidden by the field. Keep it
  // for extreme views and for terrain that descends through the floor.
  const { grid } = world;
  const above = grid && grid.lowest > grid.backdrop.p[0][2];
  const flat = above && shadow && world.hasRelief === false && flatShadow(out.depth, grid, cam);
  if (above && !flat) drawGrid(out, world, cam, shadow);
  let corners = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
  for (let i = 0; i < faceCount; i++) {
    const face = world.faces[i];
    if (above && face === grid.backdrop && (flat || !out.depth.includes(empty))) continue;
    let { p, uv } = face,
      left = w,
      right = 0,
      top = h,
      bottom = 0;
    for (let n = 0; n < p.length; n++) {
      const v = corners[n];
      project(cam, v, p[n], uv[2 * n], uv[2 * n + 1]);
      left = min(left, v[0]);
      right = max(right, v[0]);
      top = min(top, v[1]);
      bottom = max(bottom, v[1]);
    }
    if (left < w && top < h && right >= 0 && bottom >= 0) {
      for (let n = 2; n < p.length; n++)
        triangle(out, corners[0], corners[n - 1], corners[n], face, shadow);
    }
    if (grid && !above && face === grid.backdrop) drawGrid(out, world, cam, shadow);
  }
  for (let tree of world.trees) {
    let { x, z, h, size, id } = tree,
      [u, v, d] = cam.point(x, z, h + size * 0.65);
    let r = size * scale * 0.52;
    if (u + r < 0 || v + r < 0 || u - r >= w || v - r >= cam.h) continue;
    let f = { tex: leafArt[id], c: 0, f: 1, mask: true };
    let p = [u - r, v - r, d, 0, 0],
      q = [u + r, v - r, d, 1, 0],
      j = [u + r, v + r, d, 1, 1],
      k = [u - r, v + r, d, 0, 1];
    triangle(out, p, q, j, f, shadow);
    triangle(out, p, j, k, f, shadow);
  }
  return out;
}
