import { clamp, cos, randomSource, round, sin } from '../math.js';
import { materialTools } from '../rendering/materials.js';

// A separate generator keeps the existing field art, buildings and tree
// placements identical when an author changes the ground cover.
let ramp;
let winter;
let floodplain;
let desert;
function warmGround(surface) {
  const { noise } = materialTools(randomSource(17980713));
  if (surface === 'delta') {
    floodplain ??= ['#b6b160', '#c9ae73', '#b4a26a', '#a3a35a', '#929755', '#c8b87c', '#aba764']
      .map(c => noise(c, 36, 1950, 2));
    // Plot boundaries follow the field grid. Sample by centroid so the same
    // ground also works on the triangles cut off by a lake or a shoreline.
    return ([a, b, c]) => {
      const x = Math.floor((a[0] + b[0] + c[0]) / (3 * 20));
      const z = Math.floor((a[1] + b[1] + c[1]) / (3 * 15));
      return floodplain[Math.abs((x * 41 ^ z * 107) % floodplain.length)];
    };
  }
  desert ??= ['#d1ae74', '#d6b37a', '#dbb981', '#dfbe87', '#e2c18e', '#d1b480', '#bda074', '#a88c6f']
    .map(c => noise(c, 32, 2200));
  return ([a, b, c]) => {
    const x = (a[0] + b[0] + c[0]) / 3, z = (a[1] + b[1] + c[1]) / 3;
    const h = (a[2] + b[2] + c[2]) / 3;
    const tone = 2 + sin(x * 0.08 + z * 0.16) + cos(x * 0.12 - z * 0.05) + 0.4 * h;
    return desert[round(clamp(tone, 0, desert.length - 1))];
  };
}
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
  if (surface === 'delta' || surface === 'arid') return warmGround(surface);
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
