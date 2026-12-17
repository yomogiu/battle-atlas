import { clamp, max, min } from '../math.js';

// Positive inland, zero on shore. Measure to the nearest segment, including
// the closing edge. A half-open ray test counts a shared vertex only once.
export function shoreDistance(points, x, z) {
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

// Inland maps start dry. A sea chart starts under water and adds mainland
// polygons. Cut out the lakes before adding islands, including lake islands.
export function landDepth(spec, x, z) {
  let depth = spec.lakes?.length && !spec.sea && !spec.coasts?.length ? Infinity : -Infinity;
  for (const coast of spec.coasts || []) depth = max(depth, shoreDistance(coast, x, z));
  for (const lake of spec.lakes || []) depth = min(depth, -shoreDistance(lake, x, z));
  for (const [a, b, w, d] of spec.islands || [])
    depth = max(depth, (1 - Math.hypot((x - a) / w, (z - b) / d)) * min(w, d));
  return depth;
}

// Split a terrain triangle at a depth contour. Both faces share every
// intersection, even when a vertex falls exactly on the contour.
export function divide(points, depth) {
  const low = [];
  const high = [];
  let a = points.at(-1);
  for (const b of points) {
    if ((a[2] - depth) * (b[2] - depth) < 0) {
      const t = (depth - a[2]) / (b[2] - a[2]);
      const p = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), depth];
      // A ground-cover boundary also carries the original triangle elevation.
      if (a.length === 4) p.push(a[3] + t * (b[3] - a[3]));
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
export function coastMesh(spec, stops, draw, water, sand, grass, plot) {
  function triangle(a, b, c, ground) {
    const lo = min(a[2], b[2], c[2]);
    const hi = max(a[2], b[2], c[2]);
    const p = [a, b, c];
    if (hi <= 0) return draw(p, water);
    if (lo >= 3) return draw(p, ground);
    if (lo >= 0 && hi <= 3) return draw(p, sand);
    const [sea, land] = divide(p, 0);
    const [beach, interior] = divide(land, 3);
    if (sea.length >= 3) draw(sea, water);
    if (beach.length >= 3) draw(beach, sand);
    if (interior.length >= 3) draw(interior, ground);
  }
  let row;
  for (const x of stops) {
    const next = stops.map((z) => [x, z, landDepth(spec, x, z)]);
    if (row) {
      for (let j = 1; j < stops.length; j++) {
        const corner = row[j - 1];
        const ground = plot ? plot(corner[0], corner[1]) : grass;
        triangle(corner, next[j - 1], next[j], ground);
        triangle(corner, next[j], row[j], ground);
      }
    }
    row = next;
  }
}
