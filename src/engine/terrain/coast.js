import { clamp, max, min } from '../math.js';

// Positive inland, zero on shore. Measure to the nearest segment, including
// the closing edge. A half-open ray test counts a shared vertex only once.
function shoreDistance(points, x, z) {
  let inside = false;
  let nearest = Infinity;
  let [a, b] = points.at(-1);
  for (const [u, v] of points) {
    const dx = u - a;
    const dz = v - b;
    if ((b > z) !== (v > z) && x < a + ((z - b) * dx) / dz) inside = !inside;
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
    nearest = min(nearest, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2);
    a = u;
    b = v;
  }
  return (inside ? 1 : -1) * Math.sqrt(nearest);
}

// Land is the union of the charts' polygons and ellipse islands. The latter
// retain their original short-axis approximation for the beach width.
export function landDepth(spec, x, z) {
  let depth = -Infinity;
  for (const [a, b, w, d] of spec.islands || [])
    depth = max(depth, (1 - Math.hypot((x - a) / w, (z - b) / d)) * min(w, d));
  for (const coast of spec.coasts || []) depth = max(depth, shoreDistance(coast, x, z));
  return depth;
}

// Split a terrain triangle at a depth contour. Both faces share every
// intersection, even when a vertex falls exactly on the contour.
function divide(points, depth) {
  const low = [];
  const high = [];
  let a = points.at(-1);
  for (const b of points) {
    if ((a[2] - depth) * (b[2] - depth) < 0) {
      const t = (depth - a[2]) / (b[2] - a[2]);
      const p = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), depth];
      low.push(p);
      high.push(p);
    }
    if (b[2] <= depth) low.push(b);
    if (b[2] >= depth) high.push(b);
    a = b;
  }
  return [low, high];
}

// Trace the waterline and the inland edge of the beach through the mesh.
// Cache the depths once per grid point. Only mixed triangles need clipping.
export function coastMesh(spec, stops, draw, water, sand, grass) {
  function triangle(a, b, c) {
    const lo = min(a[2], b[2], c[2]);
    const hi = max(a[2], b[2], c[2]);
    const p = [a, b, c];
    if (hi <= 0) return draw(p, water);
    if (lo >= 3) return draw(p, grass);
    if (lo >= 0 && hi <= 3) return draw(p, sand);
    const [sea, land] = divide(p, 0);
    const [beach, interior] = divide(land, 3);
    if (sea.length >= 3) draw(sea, water);
    if (beach.length >= 3) draw(beach, sand);
    if (interior.length >= 3) draw(interior, grass);
  }
  let row;
  for (const x of stops) {
    const next = stops.map((z) => [x, z, landDepth(spec, x, z)]);
    if (row) {
      for (let j = 1; j < stops.length; j++) {
        triangle(row[j - 1], next[j - 1], next[j]);
        triangle(row[j - 1], next[j], row[j]);
      }
    }
    row = next;
  }
}
