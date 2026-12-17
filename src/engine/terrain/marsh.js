import { floor, randomSource } from '../math.js';
import { texture, tint } from '../rendering/color.js';

// Patchy pools with short strokes for rushes. A private seed preserves the
// layout of farms, trees and fields when a marsh is added to an existing map.
function marshTile() {
  const r = randomSource(17961115);
  return texture(192, 192, paint => {
    paint(0, 0, 192, 192, '#7e995a');
    for (let i = 0; i < 205; i++) {
      const x = r() * 192, z = r() * 192;
      const w = 3 + 21 * r(), h = 1 + 6 * r();
      const pool = r() < 0.37;
      const color = tint(pool ? '#659987' : '#a19e56', 29 * r() - 14);
      for (let j = 0; j < 5; j++)
        paint(x + r() * w * 0.6, z + r() * h, w * (0.5 + r()), h * 0.7 + 1, tint(color, r() * 11 - 6));
      if (pool) paint(x + w * 0.35, z + h, w * 0.7, 1, '#a2baa3');
    }
    for (let i = 0; i < 360; i++) {
      const x = floor(r() * 192), z = floor(r() * 192);
      paint(x, z, 5, 1, '#54764c');
      for (let j = 0; j < 3; j++) {
        const h = 1 + floor(r() * 4);
        paint(x + j * 2, z - h, 1, h, j === 1 ? '#c8b966' : '#637637');
      }
    }
  });
}

let reeds;
export function marshMaterial() {
  return reeds ??= marshTile();
}
