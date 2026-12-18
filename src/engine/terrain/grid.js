import { floor, min } from '../math.js';
import { fieldPalette, grass, sand, water } from '../rendering/materials.js';

// A fine central mesh and coarse apron keep off-axis views covered. Share
// each corner between adjacent cells instead of materializing 53,138 faces.
const stops = [];
for (let i = -460; i < 460; i += i < -120 || i >= 120 ? 10 : 2.5) stops.push(i);

export function fieldGrid(world, { sea, islands }, backdrop) {
  function coast(x, z) {
    let distance = Infinity;
    for (const [a, b, w, d] of islands ?? [])
      distance = min(distance, (Math.hypot((x - a) / w, (z - b) / d) - 1) * min(w, d));
    return distance > 0 ? water : distance > -3 ? sand : grass;
  }

  let lowest = Infinity;
  const points = stops.map((x) =>
    stops.map((z) => {
      const h = world.terrain(x, z);
      lowest = min(lowest, h);
      return [x, z, h];
    })
  );
  const tiles = [];
  const palette = sea ? null : fieldPalette();
  for (let i = 0; i < stops.length - 1; i++) {
    const x = stops[i];
    // Visit each 20 × 16 plot once, in the same order as the seeded scenery.
    if (!sea && i && floor(x / 20) === floor(stops[i - 1] / 20)) {
      tiles.push(tiles[i - 1]);
      continue;
    }
    const row = [];
    for (let j = 0; j < stops.length - 1; j++) {
      const z = stops[j];
      if (sea) row.push(coast((x + stops[i + 1]) / 2, (z + stops[j + 1]) / 2));
      else if (j && floor(z / 16) === floor(stops[j - 1] / 16)) row.push(row[j - 1]);
      else row.push(world.r() < 0.31 ? grass : world.pick(palette));
    }
    tiles.push(row);
  }
  return { points, tiles, lowest, backdrop };
}
