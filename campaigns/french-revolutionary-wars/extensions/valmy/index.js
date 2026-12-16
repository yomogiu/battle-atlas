import { PI, abs, cos, floor, mix, randomSource, sin } from '../../../../src/engine/math.js';
import { grass, materialTools, sand, slate, water } from '../../../../src/engine/rendering/materials.js';
import { Landscape } from '../../../../src/engine/terrain/landscape.js';

// A compressed relief model of the opposing ridges and the valley of the Coupré.
function valmy() {
  // Keep the original tile pattern independent of the order of visits.
  const { bricks, noise } = materialTools(randomSource(2958397460));
  let W = new Landscape(1792),
    r = W.r;
  W.hasRelief = true;
  const peak = (x, z, a, b, w, h) => Math.exp(-(((x - a) / w) ** 2 + ((z - b) / h) ** 2));
  const brook = (z) => -3 + 4 * sin(z * 0.081) + 1.2 * sin(z * 0.19);
  const road = (x) => 39 - x * 0.12 + sin(x * 0.05) * 1.9;
  const H = (W.terrain = (x, z) =>
    1 +
    14 * peak(x, z, 26, 0, 20, 32) +
    13 * peak(x, z, -45, 26, 28, 42) +
    14 * peak(x, z, 10, -54, 29, 20) +
    5 * peak(x, z, -71, -22, 43, 69) +
    3 * sin(z * 0.037 + x * 0.035) -
    2.2 * peak(x, z, brook(z), 0, 4, 130));
  const fields = [
    '#a2b857',
    '#aebc62',
    '#c2b45d',
    '#98ae4f',
    '#9bac57',
    '#d6b260',
    '#c5bf6c',
    '#b6b758',
    '#cda454',
    '#88a14c',
  ].map((col) => noise(col, 28, 1875));
  let plots = Array.from({ length: 36 }, () => Array.from({ length: 36 }, () => W.pick(fields)));
  function tile(a, b, c, d, m, dy = 0, k = 6) {
    let P = [a, b, c, d].map(([x, z]) => [x, z, H(x, z) + dy]);
    let uv = [0, 0, k / 16, 0, k / 16, k / 16, 0, k / 16];
    W.face(P.slice(0, 3), m, uv);
    W.face([P[0], P[2], P[3]], m, [0, 0, k / 16, k / 16, 0, k / 16]);
  }
  const fine = (x, z) => abs(x - brook(z)) < 13 || abs(z - road(x)) < 7;
  for (let x = -300; x < 300; x += 6)
    for (let z = -300; z < 300; z += 6) {
      let m = plots[16 + floor(x / 24)][16 + floor(z / 18)];
      if (abs(x - brook(z)) < 7) m = grass;
      // Subdivide the banks and verges so the stream and roadway follow the relief.
      const resolution = fine(x, z) ? 2 : 6;
      const split = [fine(x, z - 6), fine(x + 6, z), fine(x, z + 6), fine(x - 6, z)];
      if (resolution === 6 && split.some(Boolean)) {
        // Match the elevations along each neighbour's subdivided edge.
        const corners = [
          [0, 0],
          [6, 0],
          [6, 6],
          [0, 6],
        ];
        const P = (a, b) => [x + a, z + b, H(x + a, z + b)],
          center = P(3, 3);
        for (let i = 0; i < 4; i++) {
          const [a, b] = corners[i],
            [c, d] = corners[(i + 1) % 4],
            count = split[i] ? 3 : 1;
          for (let t = 0; t < count; t++) {
            const u = mix(a, c, t / count),
              v = mix(b, d, t / count);
            const q = mix(a, c, (t + 1) / count),
              s = mix(b, d, (t + 1) / count);
            W.face([center, P(u, v), P(q, s)], m, [3 / 16, 3 / 16, u / 16, v / 16, q / 16, s / 16]);
          }
        }
        continue;
      }
      for (let a = x; a < x + 6; a += resolution)
        for (let b = z; b < z + 6; b += resolution) {
          let k = resolution;
          tile([a, b], [a + k, b], [a + k, b + k], [a, b + k], m, 0, k);
        }
    }
  for (let i = -200; i < 200; i += 2) {
    let x = brook(i),
      u = brook(i + 2),
      z = road(i),
      v = road(i + 2);
    tile([x - 1, i], [x + 1, i], [u + 1, i + 2], [u - 1, i + 2], water, 0.46, 2);
    tile([i, z - 1.1], [i + 2, v - 1.1], [i + 2, v + 1.1], [i, z + 1.1], sand, 0.45, 2);
    if (r() < 0.27 && abs(i - 39) > 4) W.tree(x + (r() > 0.5 ? 2 : -2), i, 1.9 + r() * 2);
    if (i % 8 === 0 && r() > 0.2) W.tree(i, z + 2, 2.5 + r() * 2);
  }
  for (let x = -5; x <= 5; x += 2)
    W.rod(x, road(x), x + 2, road(x + 2), 3, H(0, 39) + 0.4, H(0, 39) + 0.7, '#78513b', '#a5774c');
  for (let j = 0; j < 63; j++) {
    let x = r() * 270 - 142,
      z = r() * 221 - 110;
    if (x > -95 && x < 75 && abs(z) < 75) continue;
    for (let i = 0; i < 58; i++) W.tree(x + r() * 14, z + r() * 12, 2.4 + r() * 4);
  }
  for (let [x, z, n] of [
    [57, 1, 5],
    [75, 47, 3],
    [-46, 40, 1],
    [35, 63, 3],
    [-68, -32, 2],
  ]) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let a = x + 4 * i,
          b = z + 4 * j,
          h = H(a, b);
        W.block(a, b, 3, 2.8, h - 2, h + 1.88, '#e6c08b');
        W.face(
          [
            [a - 0.25, b - 0.2, h + 1.88],
            [a + 3.25, b - 0.2, h + 1.88],
            [a + 3.25, b + 1.4, h + 3],
            [a - 0.25, b + 1.4, h + 3],
          ],
          '#874634'
        );
        W.face(
          [
            [a - 0.25, b + 3, h + 1.88],
            [a + 3.25, b + 3, h + 1.88],
            [a + 3.25, b + 1.4, h + 3],
            [a - 0.25, b + 1.4, h + 3],
          ],
          '#ae5941'
        );
        W.wall(a + 1.3, b + 2.82, a + 0.5, b + 2.82, h, h + 1.5, '#543534');
        if (i === j) W.chimney(a + 1, b + 1, h + 3);
        if (r() > 0.5) W.tree(a - 0.4, b + 3, 3 + r() * 2);
      }
  }
  // Timber post mill. Sails are fixed to the west-facing hub.
  let x = 27,
    z = -6,
    h = H(x, z);
  W.block(x - 1.3, z - 1.3, 2.6, 2.6, h - 0.48, h + 4, '#6e422b');
  W.block(x - 2.4, z - 2.3, 4.8, 4.6, h + 3, h + 10, bricks('#a87248', 32, 32, 32, 3, 22));
  W.wall(x - 2.45, z + 0.7, x - 2.45, z - 0.7, h + 5, h + 6.7, '#403039');
  W.block(x - 2.8, z - 2.65, 5.6, 5.3, h + 10, h + 10.8, slate[0]);
  W.block(x - 2.5, z - 1.9, 5, 3.8, h + 10.8, h + 11.6, slate[2]);
  W.block(x - 3.5, z - 0.45, 1.4, 0.9, h + 8, h + 9, '#69422b');
  for (let j = 0; j < 4; j++) {
    let t = (j * PI) / 2 + 0.65;
    let p = (a, b) => [x - 3.6, z + a * cos(t) - b * sin(t), h + 8.5 + a * sin(t) + b * cos(t)];
    W.face([p(0, -0.2), p(8, -0.2), p(8, 0.22), p(0, 0.22)], '#542f23', null, 0.9);
    W.face([p(2, 0.2), p(8, 0.2), p(8, 1.55), p(2, 1.55)], '#f9e0a6', null, 1);
    for (let a = 2; a <= 8; a++) W.face([p(a, 0), p(a + 0.13, 0), p(a + 0.13, 1.6), p(a, 1.6)], '#865639');
  }
  return W;
}

export default {
  build: valmy,
  prepare(battle) {
    battle.hintsBelow = ['La Lune'];
  },
};
