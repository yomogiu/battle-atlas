import { TAU, clamp, cos, floor, randomSource, round, sin, sqrt } from '../math.js';
import { texture, tint } from './color.js';

// Small, repeatable pixel tiles, drawn with a limited palette.
// A campaign can generate additional tiles without changing any other map.
function materialTools(artRand) {
  function bricks(base, w = 96, h = 96, m = 8, n = 4, gap = 17, baseShade = 0) {
    return texture(w, h, (R) => {
      for (let y = 0; y < h; y += n) {
        let off = (y / n) % 2 ? m / 2 : 0;
        for (let x = -off; x < w; x += m) {
          let c = tint(base, (artRand() - 0.5) * 23 - (y / h) ** 5 * baseShade);
          R(x, y, m, n, tint(c, -gap));
          R(x + 1, y, m - 1, n - 1, c);
          if (artRand() < 0.43) R(x + 1, y, m * 0.7, 1, tint(c, 12));
          if (artRand() < 0.36) R(x + m - 3, y + 1, 2, 1, tint(c, -9));
        }
      }
    });
  }
  function noise(base, spread, n = 1000, dir = 1) {
    return texture(128, 128, (R) => {
      R(0, 0, 128, 128, base);
      for (let j = 0; j < n; j++) {
        let x = floor(artRand() * 128),
          y = floor(artRand() * 128),
          a = floor(artRand() * 3) + 1;
        let c = tint(base, (artRand() - 0.5) * spread);
        R(x, y, dir * a, a, c);
        if (j % 3 === 0) R(x - 1, y - 1, 1, 1, tint(c, 15));
      }
    });
  }
  return { bricks, noise };
}
const artRand = randomSource(1743);
const { bricks, noise } = materialTools(artRand);
const limestone = bricks('#d5c3a1', 96, 96, 8, 4, 22, 44),
  cap = bricks('#e8d9b7', 64, 16, 8, 4, 20);
const cobble = bricks('#d8be92', 96, 96, 6, 4, 14),
  sand = noise('#dec492', 34, 1400),
  stoneFloor = bricks('#b7a181', 96, 96, 8, 5, 26);
const grass = noise('#97ad56', 42, 2350),
  shadeGrass = noise('#6d914f', 44, 1600),
  water = noise('#529c9c', 58, 750, 3);
// A separate seed keeps the art of existing studies unchanged.
const winterBank = materialTools(randomSource(179501)).noise('#988f7d', 44, 1600);
const ice = materialTools(randomSource(1795)).noise('#b1d5e1', 48, 860, 3);
const shoal = materialTools(randomSource(17980801)).noise('#85b7a3', 53, 980, 3);
const silt = materialTools(randomSource(179807)).noise('#997650', 46, 1800);
const slate = ['#51617c', '#64728a', '#485976', '#657183', '#566580', '#797680', '#99594a', '#b86042'].map(
  (c) => bricks(c, 72, 72, 6, 3, 18, 13)
);
const leafArt = Array.from({ length: 12 }, (_, n) =>
  texture(52, 52, (R, data) => {
    let colors = [
      ['#233f36', '#315537', '#4e742f', '#78962c', '#a4b83d', '#c4ce5b'],
      ['#263b39', '#315b41', '#467840', '#679434', '#96b444', '#bcd962'],
      ['#303e36', '#50602d', '#738129', '#92a42b', '#bcc437', '#e1d962'],
    ][n % 3];
    let p = [];
    for (let i = 0; i < 49; i++) {
      let theta = artRand() * TAU,
        d = sqrt(artRand()),
        x = 25 + cos(theta) * 15 * d,
        y = 26 + sin(theta) * 16 * d;
      p.push([x, y, 4 + artRand() * 5, d]);
    }
    p.sort((a, b) => b[1] - a[1]);
    for (let [x, y, r, d] of p) {
      for (let j = -r; j < r; j += 1.5)
        for (let i = -r; i < r; i += 1.5) {
          if (i * i + j * j > r * r * (0.73 + artRand() * 0.49)) continue;
          let c =
            2.7 - d - (x - 24) / 17 - (y - 21) / 10 - (j / r) * 1.15 - (i / r) * 0.55 + artRand() * 1.4;
          R(round(x + i), round(y + j), 2, 2, colors[clamp(floor(c), 0, 5)]);
        }
    }
  })
);
// Arched date fronds. Draw the hanging, shaded leaves before the sunlit crown.
const palmArt = Array.from({ length: 12 }, (_, n) =>
  texture(52, 52, R => {
    const rand = randomSource(179800 + n);
    const greens = ['#324733', '#465934', '#587238', '#748a3b', '#93a34b', '#b1b65d'];
    for (let i = 0; i < 15; i++) {
      const angle = TAU * (i * 0.382 + n / 12);
      const dx = cos(angle) * (22 - i * 0.46);
      const dy = sin(angle) * 12 + 7 - i;
      const lift = 6 + rand() * 6;
      for (let j = 0; j <= 23; j++) {
        const t = j / 23, width = 1 + sin(t * Math.PI) * 3;
        const u = round(25 + t * dx), v = round(26 + t * dy - lift * 4 * t * (1 - t));
        const index = floor(i / 5 + 1 + rand() * 1.5);
        R(u - width / 2, v, width, width + 1, greens[index - 1]);
        R(u - width / 2, v - 1, width, 2, greens[index + 1]);
      }
    }
  })
);
function facade(base, style) {
  return texture(24, 32, (R) => {
    R(0, 0, 24, 32, base);
    for (let i = 0; i < 20; i++) R(floor(artRand() * 23), floor(artRand() * 31), 2, 1, tint(base, -16));
    R(0, 0, 24, 2, tint(base, -47));
    R(0, 31, 24, 1, tint(base, 16));
    if (style === 2) {
      R(1, 5, 4, 18, '#5c776b');
      R(19, 5, 4, 18, '#5c776b');
    }
    R(6, 4, 12, 21, tint(base, 24));
    R(7, 5, 10, 18, '#534437');
    R(8, 7, 8, 16, '#303144');
    R(9, 8, 6, 7, style === 1 ? '#edb468' : '#656676');
    R(11, 7, 2, 16, tint(base, -37));
    R(7, 14, 10, 2, tint(base, -37));
    R(5, 25, 14, 2, tint(base, -57));
    R(5, 23, 14, 2, tint(base, 22));
    if (style === 1) {
      R(4, 20, 16, 1, '#403733');
      for (let i = 4; i <= 19; i += 3) R(i, 20, 1, 4, '#403733');
    }
  });
}
const plaster = [
  '#f0d4a3',
  '#dab587',
  '#e4c897',
  '#efcf9f',
  '#dca67f',
  '#f2dcb3',
  '#d7b98f',
  '#e2c9ac',
  '#edd7ac',
].map((c, i) => facade(c, i % 3));
const door = texture(24, 32, (R) => {
  R(0, 0, 24, 32, '#ceb088');
  R(3, 4, 18, 28, '#423136');
  R(5, 6, 14, 26, '#644335');
  for (let j = 6; j < 19; j += 4) R(j, 7, 1, 26, '#463034');
  R(7, 11, 10, 2, '#362a30');
  R(13, 20, 2, 2, '#dfb455');
});
const towerSlot = texture(12, 24, (R) => {
  R(0, 0, 12, 24, '#8e7a63');
  R(1, 1, 10, 21, '#302935');
  R(2, 3, 8, 14, '#241d2a');
  R(4, 2, 1, 19, '#655358');
  R(8, 2, 1, 19, '#74605a');
  R(0, 10, 12, 2, '#655358');
  R(0, 22, 12, 2, '#f2d9af');
});
const standard = texture(18, 32, (R) => {
  R(0, 0, 18, 32, '#b08439');
  R(1, 1, 16, 30, '#293c7c');
  R(2, 1, 3, 30, '#3a569c');
  R(13, 1, 2, 30, '#202e63');
  let g = '#ffdb69';
  R(8, 5, 2, 15, g);
  R(7, 8, 4, 6, g);
  R(4, 12, 2, 4, g);
  R(12, 12, 2, 4, g);
  R(5, 11, 2, 2, g);
  R(11, 11, 2, 2, g);
  R(6, 13, 6, 2, g);
  R(5, 16, 8, 2, g);
  R(6, 19, 6, 1, g);
  R(8, 20, 2, 2, g);
  R(1, 28, 16, 1, g);
});

const fieldPalette = [
  '#a4b951',
  '#a3b05c',
  '#c5bc70',
  '#8fa555',
  '#a6bb6b',
  '#cfa65f',
  '#c9b664',
  '#a9b962',
  '#cba564',
  '#8aa651',
].map((c) => noise(c, 31, 1775));

export {
  fieldPalette,
  materialTools,
  cap,
  cobble,
  door,
  grass,
  leafArt,
  palmArt,
  silt,
  shoal,
  limestone,
  plaster,
  sand,
  shadeGrass,
  slate,
  standard,
  stoneFloor,
  towerSlot,
  water,
  ice,
  winterBank,
};
