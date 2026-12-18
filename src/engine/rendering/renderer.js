import { abs, clamp, floor, max, min, mix, round } from '../math.js';
import { camera } from './camera.js';
import { rgb } from './color.js';
import { drawScene } from './raster.js';

function shadowMap(world, staticLength) {
  let [x, z, h] = world.sun,
    n = 1536;
  let cam = camera(n, n, n / world.shadowSize, Math.atan2(-x, z), Math.atan2(h, Math.hypot(x, z)), 0, 0, 0);
  world.shadows = { cam, depth: drawScene(world, cam, true, staticLength).depth };
}
function renderMap(world, cam, weather = 0, contours = false) {
  let { w, h, scale, c, s, a, b, x, z, y, cx, cy } = cam;
  let { pixels, depth, light } = drawScene(world, cam, false);
  let { cam: L, depth: sh } = world.shadows;
  let ss = L.scale,
    C = c * L.c + s * L.s,
    S = c * L.s - s * L.c;
  const [lx, ly, lz] = L.point(x, z, y),
    range = 1 / scale;
  const samples = new Float32Array(depth.buffer);
  const offset = depth.byteOffset / Float32Array.BYTES_PER_ELEMENT;
  const near = 1.9 * range,
    diagonal = 4.5 * range,
    far = 7.5 * range,
    edge = -(2 + 2 * range);
  // One long scan lets a cold renderer optimize the entire pass, even
  // when the first rows have no geometry or depth samples above them.
  let v = 0,
    t = -cy * range;
  for (let u = 0, i = 0; i < pixels.length; u++, i++) {
    if (u === w) {
      u = 0;
      t = (++v - cy) * range;
    }
    let color = pixels[i],
      d = depth[i];
    if (!color) {
      pixels[i] = 0xff9db9aa;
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
    // The four nearest samples also detect outlines. Keep the three
    // radii explicit to avoid a kernel lookup and branches per sample.
    const k = i + offset;
    const east = samples[k + 1] - d,
      west = samples[k - 1] - d,
      south = samples[k + w] - d,
      north = samples[k - w] - d;
    let ink = east < edge || west < edge || south < edge || north < edge ? 0.15 : 0;
    let f = light[i],
      oc = 0;
    if (east > near) oc += 0.044;
    if (west > near) oc += 0.044;
    if (south > near) oc += 0.044;
    if (north > near) oc += 0.044;
    if (samples[k + 2 * w + 2] - d > diagonal) oc += 0.024;
    if (samples[k - 2 * w + 2] - d > diagonal) oc += 0.024;
    if (samples[k + 2 * w - 2] - d > diagonal) oc += 0.024;
    if (samples[k - 2 * w - 2] - d > diagonal) oc += 0.024;
    if (samples[k + 5] - d > far) oc += 0.024;
    if (samples[k - 5] - d > far) oc += 0.024;
    if (samples[k + 5 * w] - d > far) oc += 0.024;
    if (samples[k - 5 * w] - d > far) oc += 0.024;
    if (shaded) f = min(f, 0.87) * 0.755;
    if (contours && world.hasRelief && i > w) {
      const band = floor((Y + y) / 2.75),
        left = samples[k - 1],
        above = samples[k - w];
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
    pixels[i] = rgb(mix(R, 212, mist), mix(G, 210, mist), mix(B, 183, mist));
  }
  return { pixels, depth, w, h };
}

export { renderMap, shadowMap };
