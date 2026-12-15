import { TAU, abs, cos, floor, mix, round, sin, sqrt } from '../../../../src/engine/math.js';
import {
  cap,
  cobble,
  grass,
  limestone,
  sand,
  shadeGrass,
  slate,
  standard,
  stoneFloor,
  towerSlot,
  water,
} from '../../../../src/engine/rendering/materials.js';
import { house } from '../../../../src/engine/terrain/buildings.js';
import { Landscape } from '../../../../src/engine/terrain/landscape.js';

// Scaled from Palloy's plan. Approximate metres, with north along -z.
// The west approach turns east in the outer court, then north over the bridge.
function paris() {
  let W = new Landscape(1789),
    r = W.r;
  const trim = '#edd7af',
    sill = '#b4a182',
    dark = '#574443',
    oak = '#88583a';
  const deck = 21.3;
  const path = (x, z, w, d, material = sand, y = 0.06) => W.ground(x, z, w, d, y, material, w / 13, d / 13);
  const fence = (x, z, u, v, h = 1.8, b = 0) => {
    let n = Math.ceil(Math.hypot(x - u, z - v) / 3);
    W.rod(x, z, u, v, 0.2, b + h - 0.21, b + h, dark);
    W.rod(x, z, u, v, 0.17, b + h * 0.4, b + h * 0.51, oak);
    for (let j = 0; j <= n; j++)
      W.block(mix(x, u, j / n) - 0.15, mix(z, v, j / n) - 0.15, 0.3, 0.3, b, b + h + 0.25, oak, sill);
  };
  function masonry(x, z, u, v, y = -7, top = 1.4) {
    let d = Math.hypot(u - x, v - z);
    W.wall(x, z, u, v, y, top, limestone, d / 13, (top - y) / 13);
    W.rod(x, z, u, v, 1.1, top - 0.38, top + 0.05, sill, cap);
  }
  function wall(x, z, u, v) {
    let len = Math.hypot(u - x, v - z),
      count = round(len / 2.5);
    let X = (v - z) / len,
      Z = (x - u) / len;
    W.rod(x, z, u, v, 4.8, -7, deck, limestone, stoneFloor);
    for (let sign of [1, -1]) {
      let a = x + X * 2.44 * sign,
        b = z + Z * 2.44 * sign,
        c = u + X * 2.44 * sign,
        d = v + Z * 2.44 * sign;
      W.wall(a, b, c, d, -7, deck, limestone, len / 13, 2.5);
      for (let [h, width] of [
        [-1, 0.45],
        [5, 0.14],
        [17.4, 0.32],
        [19.85, 0.52],
        [21.4, 0.58],
      ])
        W.rod(a, b, c, d, width * 2, h, h + 0.35, sill, trim);
      W.rod(a, b, c, d, 1.12, 20, 22, cap, trim);
      for (let j = 0; j < count; j++) {
        let ax = mix(a, c, j / count),
          az = mix(b, d, j / count),
          bx = mix(a, c, (j + 0.55) / count),
          bz = mix(b, d, (j + 0.55) / count);
        W.rod(ax, az, bx, bz, 1.14, 22, 23.45, sill, trim);
        W.rod(ax, az, mix(ax, bx, 0.55), mix(az, bz, 0.55), 1.08, 18.3, 20, sill);
      }
    }
  }
  function tower(x, z) {
    let point = (a, R) => [x + cos(a) * R, z + sin(a) * R];
    function ring(radius, y, top, c, tx = 1, ty = 1, fill = false) {
      for (let j = 0; j < 32; j++) {
        let a = (TAU * j) / 32,
          b = (TAU * (j + 1)) / 32,
          p = point(a, radius),
          q = point(b, radius);
        W.wall(...p, ...q, y, top, c, tx, ty);
        let i = point(a, radius - (fill ? radius : 1.18)),
          k = point(b, radius - (fill ? radius : 1.18));
        W.face(
          [
            [...p, top],
            [...q, top],
            [...k, top],
            [...i, top],
          ],
          fill ? '#ab9576' : trim
        );
      }
    }
    ring(6.45, -7, 20.25, limestone, 0.094, 2.2, true);
    ring(6.82, -7, -1, limestone, 0.1, 0.6);
    ring(6.9, -1, -0.6, sill);
    ring(6.6, 4.9, 5.25, sill);
    ring(6.63, 17.4, 17.8, sill);
    ring(7.03, 19.7, 20.45, sill);
    ring(6.97, 20.44, 21.92, cap, 0.15, 0.7);
    ring(7.1, 21.8, 22.15, sill);
    for (let j = 0; j < 16; j++) {
      let t = (j * TAU) / 16;
      W.rod(...point(t - 0.111, 6.54), ...point(t + 0.111, 6.54), 1.16, 22.1, 23.6, '#d4bf99', trim);
      W.rod(...point(t - 0.121, 6.54), ...point(t + 0.121, 6.54), 1.24, 23.48, 23.75, sill, trim);
      W.rod(...point(t - 0.067, 6.52), ...point(t + 0.067, 6.52), 0.85, 18.6, 19.8, '#c2ae8b');
      W.rod(...point(t - 0.045, 6.52), ...point(t + 0.045, 6.52), 0.54, 18, 18.65, '#c1ad89');
    }
    for (let j = 0; j < 8; j++)
      for (let y of [1.2, 7.1, 13.2]) {
        let t = (TAU * j) / 8;
        W.wall(...point(t - 0.099, 6.59), ...point(t + 0.099, 6.59), y, y + 2.29, towerSlot);
        W.rod(...point(t - 0.122, 6.65), ...point(t + 0.122, 6.65), 0.42, y - 0.28, y, '#8f7961', trim);
      }
    W.block(x - 1.15, z - 1.15, 2.3, 2.3, 20.25, 21.57, '#a49379', slate[2]);
    W.block(x - 0.81, z - 0.81, 1.62, 1.62, 21.57, 22.2, slate[1]);
  }
  // Site and surrounding urban blocks. The two antique ditches have vegetated bottoms.
  path(-500, -500, 1000, 1000, cobble, -7.2);
  path(-500, -500, 453, 1000, cobble, 0);
  path(-47, -500, 185, 441, cobble, 0);
  path(138, -500, 362, 1000, cobble, 0);
  path(-47, 62, 185, 438, cobble, 0);
  path(-47, -59, 185, 121, shadeGrass, -7);
  path(-46, -59, 5, 121, sand, 0);
  for (let [x, z, u, v] of [
    [-41, -59, -41, 56],
    [-41, 56, -36, 62],
    [-36, 62, -5, 62],
    [6, 62, 48, 62],
    [-41, -59, 52, -59],
    [-41, 56, -46, 56],
  ]) {
    masonry(x, z, u, v);
  }
  // A narrow drainage channel, distinct from the dry ditch.
  for (let [x, z, u, v] of [
    [-29, -43, -29, 40],
    [-29, 40, -22, 48],
    [-22, 48, 24, 48],
    [24, 48, 30, 42],
    [30, 42, 30, -43],
    [30, -43, 23, -49],
    [23, -49, -23, -49],
    [-23, -49, -29, -43],
  ]) {
    W.rod(x, z, u, v, 2.7, -7, -6.86, '#59604a', water);
  }
  for (let i = 0; i < 450; i++) {
    let x = r() * 79 - 40,
      z = r() * 118 - 58;
    if ((x < -23 || x > 26 || z < -42 || z > 41) && abs(x) > 6) {
      let a = r() ** 3 * 2 + 0.23;
      W.block(
        x,
        z,
        a,
        a * 0.72,
        -7,
        -6.9 + r() * 0.42,
        W.pick(['#73913d', '#9fab51', '#738342', '#92a453'])
      );
    }
  }
  // Rue Saint-Antoine on the north. Passage and shops on the west.
  path(-47, -59, 6, 115, cobble, 0);
  path(-56, -70, 12, 139, sand);
  path(-195, -72, 308, 12, sand);
  for (let i = 0; i < 6; i++) house(W, -45.5, 1 + i * 8.15, 4.4, 8.04, 1, 0, i % 2 ? 1 : 6, true);
  for (let x = -200; x < 183; x += 32) {
    if (x < -15 || x > 25)
      for (let z = -151; z < -76; z += 17) {
        house(W, x, z, 11 + r() * 2, 12 + r() * 3, 2 + floor(r() * 3));
        house(W, x + 13, z + 1, 11 + r() * 3, 12, 2 + floor(r() * 3));
      }
    for (let j = 0; j < 4; j++) W.tree(x + j * 8, -74, 6 + r() * 3);
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 13; j++) {
      let x = -92 - i * 39,
        z = -69 + j * 14.4 + floor(j / 4) * 7;
      if (j === 4 || j === 9) continue;
      let n = i === 0 && z > 5 ? 1 : 0;
      house(W, x, z, 12.4, 14.22, 2 + floor(r() * 2));
      house(W, x + 13, z + 0.1, 12 + r() * 4, 14, 2 + floor(r() * 2) - n);
      if (r() < 0.57) W.tree(x + 30, z + 3, 5 + r() * 4);
    }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) {
      let x = -68 + i * 17.7,
        z = 96 + j * 16;
      house(W, x, z, 14 + r() * 3.6, 12 + r() * 2, 2 + floor(r() * 2));
      if (j === 0) W.tree(x + 5, z - 4, 6 + r() * 3);
    }
  for (let i = 0; i < 20; i++) {
    if (i < 9 || i % 3 === 0) W.tree(-61, -60 + 7.4 * i, 5.5 + r() * 3);
    W.tree(-42 - i * 6, -60.5, 6 + r() * 4);
  }
  // Raised eastern bastion and parterres.
  let shape = [
    [40, -34],
    [70, -41],
    [76, -47],
    [104, -3],
    [70, 52],
    [66, 35],
    [40, 30],
  ];
  for (let i = 0; i < shape.length; i++) {
    let A = shape[i],
      B = shape[(i + 1) % shape.length];
    masonry(...A, ...B, -7, 1);
    W.face(
      [
        [...A, 0.2],
        [...B, 0.2],
        [61, 0, 0.2],
      ],
      sand,
      [0, 0, 4, 0, 2, 4]
    );
  }
  for (let z of [-26, -9, 8]) {
    path(46, z, 16, 14, grass, 0.35);
    for (let x of [46, 60.8]) W.block(x, z, 1.2, 14, 0.4, 1.38, '#54742d', '#8eaa41');
    for (let j of [z, z + 13]) W.block(46, j, 16, 1, 0.4, 1.38, '#54742d', '#a1b14a');
    for (let j = 0; j < 28; j++)
      W.block(
        48 + r() * 10,
        z + 2 + r() * 9,
        0.4,
        0.4,
        0.36,
        0.9,
        W.pick(['#f2cb49', '#d36240', '#ffffb8'])
      );
  }
  for (let i = -4; i <= 4; i++) {
    W.tree(68, i * 8, 6 + r() * 2, 0);
    W.tree(99 - abs(i) * 6.17, i * 9, 6 + r() * 3, 0);
  }
  for (let i = 0; i < 16; i++) W.tree(46 + i * 5, 60, 6 + r() * 3, 0);
  for (let i = 0; i < 14; i++) {
    let z = i * 12 - 72;
    house(W, 141, z, 10, 11, 2);
    W.tree(138, z, 9);
  }
  // Two internal courts, cross-building and eight unequal tower positions.
  let west = [
      [-14, -33],
      [-14, -11],
      [-14, 11],
      [-14, 33],
    ],
    east = [
      [13, -33],
      [18, -9],
      [18, 9],
      [13, 33],
    ];
  for (let q of [west, east]) for (let j = 0; j < 3; j++) wall(...q[j], ...q[j + 1]);
  wall(...west[0], ...east[0]);
  wall(...east[3], ...west[3]);
  path(-14, -33, 28, 66, stoneFloor, 0.4);
  path(12, -10, 6, 25, stoneFloor, 0.4);
  house(W, -11.9, -16, 26.2, 8.5, 4, 0.42, 2);
  for (let p of [...west, ...east]) tower(...p);
  W.flag(-14, -33, 22, 'king', 1.17);
  W.flag(13, 33, 22, 'king', 0.93);
  for (let z of [-22, 22]) W.wall(-16.99, z + 2, -16.99, z - 2, 9.4, 17.35, standard);
  W.wall(2, 36, -2, 36, 11, 18.4, standard);
  // Portal, two-arch causeway, and the structures perched on its east side.
  W.block(-5.3, 35.5, 10.6, 1.3, 0, 10.8, '#c4a881', trim);
  W.block(-5.65, 35.4, 11.3, 1.7, 10.75, 11.37, sill, trim);
  for (let j = -7; j < 7; j++) {
    let x = j * 0.48,
      y = 4 + sqrt(3.4 ** 2 - (x + 0.24) ** 2);
    W.block(x, 36.8, 0.49, 0.18, 0, y, '#251e2a');
    W.block(x, 36.9, 0.49, 0.32, y, y + 0.86, cap, trim);
  }
  for (let z = 41; z < 63; z += 0.5) {
    let u = ((z - 41) % 11) - 5.5,
      base = -6.99;
    if (abs(u) < 4.88) base = -5.5 + sqrt(4.88 ** 2 - u * u);
    W.block(-4.8, z, 9.6, 0.5, base, 0.02, sill);
  }
  path(-4.8, 41, 9.6, 22, stoneFloor, 0.13);
  for (let x of [-4.6, 4.6]) fence(x, 41, x, 62, 1.42);
  house(W, 4.7, 43.5, 5.1, 12, 1, 0.15, 0, true);
  for (let j = 0; j < 4; j++) W.block(8.6, 44 + j * 3.45, 0.4, 0.37, -7, 0.3, oak);
  house(W, -14, 55, 8.8, 7, 1, 0, 1, true);
  // Forecourt, governor's residence, entrance to the passage.
  path(-53, 62, 69, 22, sand, 0.1);
  house(W, -12, 80, 25, 9, 2, 0, 2);
  house(W, 12, 64, 8.8, 20.4, 2, 0, 1);
  house(W, -41, 80, 18, 7, 1, 0, 0, true);
  for (let j = 0; j < 3; j++) W.tree(9, 64 + j * 5, 5 + r());
  for (let z of [61, 74.25]) W.block(-18.4, z, 1.4, 6, 0, 5, limestone, trim);
  for (let z of [66.2, 74.1]) W.block(-19, z, 2.5, 1, 0, 6, limestone, trim);
  W.block(-19, 66.25, 2.5, 8.8, 5.3, 6.4, limestone, trim);
  W.block(-24, 66.5, 5.5, 8.1, 0.11, 0.16, '#483932');
  for (let z of [-8, 1]) W.block(-52, z, 10, 1, 0, 5, '#bda27e');
  W.block(-52, -8, 10, 10, 5, 6.3, limestone, slate[1]);
  // Small market stalls, striped awnings and crates.
  for (let [x, z] of [
    [-60, 7],
    [-60, 23],
    [-60, 54],
    [-28, 79],
    [-59, -15],
    [-57, -44],
    [11, -74],
    [42, -73],
  ]) {
    for (let a of [-2, 2]) for (let b of [-1, 1]) W.block(x + a, z + b, 0.2, 0.2, 0, 2.5, oak);
    let col = W.pick(['#b94433', '#31557f', '#c78332']);
    for (let i = 0; i < 7; i++)
      W.block(x - 2.34 + i * 0.7, z - 1.42, 0.7, 3, 2.5, 2.8, i % 2 ? col : '#ffdfab');
    for (let j = 0; j < 4; j++) W.block(x + 2 + r() * 2, z + r() * 3, 1, 1, 0, 1 + r(), oak, '#cb8c43');
  }
  // Distant blocks break up the skyline when rotating toward the faubourg.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++) {
      let z = -151 + 15 * i;
      house(W, -6 + j * 14, z, 12, 13, 2 + floor(r() * 2));
      if (i % 2 === 0) W.tree(-9 + j * 14, z, 7 + r() * 4);
    }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 8; i++) {
      let x = -183 + i * 14,
        z = 82 + j * 15;
      if (i === 4 || j === 1) {
        W.tree(x + 6, z + 1, 7 + r() * 4);
        continue;
      }
      house(W, x, z, 12.8 + r(), 13.5, 2 + round(r()));
    }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 11; j++) {
      let x = -131 + i * 157,
        z = -161 + j * 31;
      if (abs(z) < 76) continue;
      for (let k = 0; k < 4; k++) W.tree(x + 4 + r() * 6, z + 6 * k, 5 + r() * 5);
    }
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 8; j++) {
      let x = 17 + i * 17,
        z = 69 + j * 14;
      if (x < 110 && z > 86) continue;
      if (z > 86 || x > 99) house(W, x, z, 14.9, 12.5, 2 + floor(r() * 2));
      else W.tree(x + 3, z + 1, 8 + r() * 4);
    }
  // A small orchard and rougher ground beyond the garden ditch.
  for (let i = 0; i < 58; i++) {
    let z = r() * 93 - 55,
      x = 120 + r() * 16 - abs(z) * 0.28;
    W.tree(x, z, 5 + r() * 5, -7);
  }
  for (let j = 0; j < 8; j++) {
    let x = -107 + j * 17;
    for (let i = 0; i < 6; i++) W.tree(x + i * 2, 146 + r() * 5, 6 + r() * 5);
  }
  // Corners of the ditch, gravel margins and grass clumps.
  for (let [a, b, c, d] of [
    [-39, -53, -39, 53],
    [-34, 58, 34, 58],
    [-34, -56, 46, -56],
    [37, -32, 37, 29],
  ]) {
    W.rod(a, b, c, d, 2, -7, -6.95, '#878548', '#b6a16a');
  }
  for (let i = 0; i < 250; i++) {
    let x = -40 + r() * 18,
      z = -54 + r() * 110;
    if (abs(x + 29) < 1.5) continue;
    W.block(x, z, 1 + r() * 2, 0.55, -7, -6.87, W.pick(['#9a9f4d', '#a0ac53', '#607a38', '#72934d']));
  }
  // Curbs, scattered cobbles, wooden hand carts, fabric canopies.
  for (let x of [-59, -46]) W.block(x, 2, 0.43, 58, 0.05, 0.22, '#ac8e64', cap);
  for (let i = 0; i < 310; i++) {
    let x = -59 + r() * 11,
      z = -58 + r() * 117;
    W.ground(x, z, r() * 0.7 + 0.4, r() * 0.4 + 0.2, 0.12, W.pick(['#c8a770', '#ceae7c', '#ead098']));
  }
  for (let [x, z] of [
    [-57, 18],
    [-59, 44],
    [-55, 57],
    [-37, 74],
    [-51, -21],
    [23, -65],
    [-66, -67],
    [-93, -17],
    [-93, 16],
  ]) {
    W.block(x, z, 1.8, 3.5, 0.5, 1.5, oak, '#bd8446');
    for (let i = 0; i < 3; i++) W.block(x + 0.23, z + i + 0.21, 1.3, 0.85, 1.5, 2.1, '#946243', '#e8bb71');
    for (let n of [-0.26, 1.78]) {
      W.block(x + n, z + 1, 0.34, 1.28, 0, 1.3, '#503738');
      W.block(x + n, z + 0.43, 0.3, 0.3, 0.6, 1.3, dark);
    }
  }
  return W;
}

export { paris };
