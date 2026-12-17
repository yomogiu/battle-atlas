import { clamp, cos, randomSource, round, sin } from '../math.js';
import { materialTools } from '../rendering/materials.js';

// A separate generator keeps the existing field art, buildings and tree
// placements identical when an author changes the ground cover.
let ramp;
let winter;
function mountainTiles() {
  const { noise } = materialTools(randomSource(6512));
  return [
    '#829a5b', '#8ca061', '#929f65', '#97a16b', '#9da473', '#a1a47c',
    '#a2a183', '#a29f8a', '#a09d90', '#9f9d96', '#9e9e9d', '#a3a4a4',
    '#acaeae', '#b6bbbd', '#c0c8cb', '#cbd3d7', '#d6dfe2', '#e2e8e9',
  ].map((c, i) => noise(c, i < 6 ? 38 : i < 13 ? 53 : 21, 2500));
}

// Use actual face heights and grade. Break up bands slightly to read as
// a continuous slope even at the change in grid spacing outside the field.
export function groundSurface(surface) {
  const snowfield = surface === 'snow';
  if (snowfield) {
    if (!winter) {
      const { noise } = materialTools(randomSource(17950116));
      winter = [
        '#898580', '#a39e93', '#b1ada1', '#c2beb4', '#cfcdc3',
        '#d7d6cd', '#dfdfd8', '#e6e6df', '#ecece6', '#f1f1ee',
      ].map((color, i) => noise(color, i < 4 ? 42 : 25, 2200));
    }
  } else ramp ??= mountainTiles();
  const alpine = surface === 'alpine';
  return ([a, b, c]) => {
    const x = (a[0] + b[0] + c[0]) / 3;
    const z = (a[1] + b[1] + c[1]) / 3;
    const h = (a[2] + b[2] + c[2]) / 3;
    const dx = b[0] - a[0], dz = b[1] - a[1], dh = b[2] - a[2];
    const ux = c[0] - a[0], uz = c[1] - a[1], uh = c[2] - a[2];
    const area = Math.abs(dx * uz - dz * ux);
    const slope = area ? Math.hypot(dh * uz - dz * uh, dx * uh - dh * ux) / area : 0;
    const variation = sin(x * 0.34 + z * 0.15) + cos(z * 0.38) * sin(x * 0.51);
    if (snowfield) {
      // Snow reaches the low ground. Keep steep faces and exposed ridges legible.
      const cover = 7 + 0.7 * variation + sin(0.13 * x - 0.17 * z) - 4 * slope;
      return winter[round(clamp(cover, 0, winter.length - 1))];
    }
    const rock = clamp(1 + h * 0.51 + slope * 5 + variation, 0, 11);
    const snow = (h - 6) * 1.75 + 9 - slope * 4 + variation;
    return ramp[round(alpine ? clamp(snow, rock, ramp.length - 1) : rock)];
  };
}
