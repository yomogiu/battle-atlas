import { paintRider, paintShip } from '../engine/actors/sprites.js';
import { isVessel } from '../engine/order-of-battle.js';

// Pixel miniatures for the toolbar and the roster.
const paths = {
  layers: 'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17',
  book: 'M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21',
  map: 'M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22Z M9 2V19 M15 5V22',
  down: 'M6 9 12 15 18 9',
  right: 'M9 6 15 12 9 18',
  back: 'M15 5 8 12 15 19',
  expand: 'M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15',
  shrink: 'M9 3V9H3 M21 9H15V3 M15 21V15H21 M3 15H9V21',
  minus: 'M5 12H19',
  plus: 'M5 12H19 M12 5V19',
  close: 'M5 5 19 19 M5 19 19 5',
  calendar: 'M4 5H20V21H4Z M4 10H20 M8 3V7 M16 3V7',
  pin: 'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22Z M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
  reset: 'M4 10A8 8 0 1 1 5 17 M4 4V10H10',
  rotate: 'M4 15A9 6 0 1 1 11 18 M4 9V15H10',
  eye: 'M1 12Q12 -3 23 12Q12 27 1 12Z M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  focus: 'M2 8V3H8 M16 3H22V8 M22 16V21H16 M8 21H2V16 M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
  sound: 'M3 9H7L12 4V20L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  mute: 'M3 9H7L12 4V20L7 15H3Z M16 9 22 15 M16 15 22 9',
  check: 'M4 12 10 18 21 5',
  link: 'M14 3H21V10 M21 3 10 14 M10 5H4V20H19V14',
  info: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M12 16V11 M12 7V7.5',
  menu: 'M4 6H20 M4 12H20 M4 18H20',
};
const filled = {
  play: 'M5 2H8V4H11V6H14V8H17V10H20V14H17V16H14V18H11V20H8V22H5Z',
  pause: 'M5 3H10V21H5Z M14 3H19V21H14Z',
  next: 'M3 4 16 12 3 20Z M17 4H21V20H17Z',
  prev: 'M21 4 8 12 21 20Z M3 4H7V20H3Z',
};
function icon(name, n = 20) {
  return (
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="' +
    (filled[name] ? 'currentColor' : 'none') +
    '" stroke="' +
    (filled[name] ? 'none' : 'currentColor') +
    '" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    (paths[name] || filled[name]) +
    '"/></svg>'
  );
}
function art(w, h, content) {
  return (
    '<svg class="art" aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    content +
    '</svg>'
  );
}
// The two sides share a fixed set of miniatures. Group the finished pixels
// by color once, keeping translucent highlights above their base colors.
// A long roster then needs a few paths per icon instead of a node per pixel.
const miniatures = new Map();
function miniature(key, width, height, paint) {
  if (miniatures.has(key)) return miniatures.get(key);
  const pixels = Array.from({ length: height }, () => Array(width));
  paint((x, y, w, h, color) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (color.length === 9 && pixels[j][i]) pixels[j][i].push(color);
        else pixels[j][i] = [color];
      }
    }
  });
  const layers = [];
  pixels.forEach((row, y) =>
    row.forEach((colors, x) => {
      colors.forEach((color, i) => {
        const layer = (layers[i] ??= new Map());
        const pixel = 'M' + x + ' ' + y + 'h1v1h-1z';
        layer.set(color, (layer.get(color) ?? '') + pixel);
      });
    })
  );
  let svg = '';
  for (const layer of layers)
    for (const [color, path] of layer) svg += '<path fill="' + color + '" d="' + path + '"/>';
  const result = art(width, height, svg);
  miniatures.set(key, result);
  return result;
}
function flagIcon(side = 'logo') {
  return miniature('flag-' + side, 22, 21, (box) => {
    box(2, 1, 1, 19, '#96582f');
    box(1, 1, 1, 19, '#efb64c');
    box(1, 0, 2, 2, '#ffdd81');
    const base = side === 0 ? '#396ce0' : '#d44440';
    for (let i = 0; i < 18; i++) {
      const y = i < 2 ? 3 : i < 8 ? 2 : i < 10 ? 3 : i < 12 ? 4 : i < 16 ? 5 : 4;
      const color = side === 'logo' ? (i < 6 ? '#3976e8' : i < 12 ? '#fff6d8' : '#f14338') : base;
      box(3 + i, y, 1, 11, color);
      box(3 + i, y, 1, 1, '#fff6dd66');
      box(3 + i, y + 9, 1, 2, '#1f1b3c38');
      if (i >= 9 && i <= 12) box(3 + i, y, 1, 11, '#23244d47');
    }
  });
}
function portrait(type, side = 0) {
  return miniature(type + '-' + side, 20, 20, (box) => {
    if (type === 'rider') paintRider(box, side);
    else if (isVessel(type)) paintShip(box, side, false, type);
    else paintPortrait(box, type);
  });
}
function paintPortrait(box, type) {
  let citizen = type === 'citizen',
    red = type === 'swiss',
    brass = red || type === 'officer',
    elder = type === 'veteran',
    dark = type === 'prussian' || type === 'officer';
  let P = {
    x: '#242037',
    h: citizen ? '#be3325' : dark ? '#222036' : '#252439',
    t: citizen ? '#f2552e' : '#39384a',
    g: brass ? '#ebb341' : citizen ? '#8b1f1d' : '#d4ac65',
    s: '#ba613c',
    f: '#ef985a',
    l: '#ffca85',
    b: elder ? '#dad3be' : '#74402e',
    a: elder ? '#a39581' : '#43273a',
    w: '#ffebbf',
    o: '#cca069',
    r: '#bf3329',
    c: red ? '#c3312a' : citizen ? '#804429' : dark ? '#263751' : '#234b9c',
    u: red ? '#fb5640' : citizen ? '#bd723e' : dark ? '#41526a' : '#376cc5',
  };
  let p = citizen
    ? [
        '       xxxxxx',
        '      xttttttx',
        '     xtthhhhhhx',
        '     xthhhhhhhx',
        '    xhhhhxxxhhx',
        '    xhhhhtthhxx',
        '   xggggggggggx',
      ]
    : [
        '           xxx',
        '          xttx',
        '   xx    xtthx  xx',
        '   xtxxxxxthhxxxgx',
        '   xgtthhhhhhgggx',
        '    xggggggggghhx',
        '    xhhhhhhhhhhx',
      ];
  p.push(
    '     xbbfflllfx',
    '     xabffflflx',
    '     xabfsfxflx',
    '     xbsfffxfffx',
    '     xabssffflx',
    '      xaassfffx',
    '      xccwwssx',
    '    xrrccowwwxx',
    '   xggguuwowucgx',
    '  xuogcuucwwcccgx',
    '  xucxccucwogcccx',
    '  xccxccucwwwxccx',
    '  xxxxcccowwcxxxx'
  );
  p.forEach((row, y) =>
    [...row].forEach((t, x) => {
      if (P[t]) box(x, y, 1, 1, P[t]);
    })
  );
  if (!citizen) {
    box(5, 4, 2, 2, '#cc362b');
    box(5, 4, 1, 1, '#f7e0a9');
  }
  if (elder) box(10, 11, 4, 1, '#d8cfb5');
}
const compass = art(
  64,
  68,
  '<g fill="#1a1b28" stroke="#1a1b28" stroke-width="2"><circle cx="32" cy="37" r="21" fill="#242431d8" stroke-width="4"/><circle cx="32" cy="37" r="21" fill="none" stroke="#ebcb83"/><circle cx="32" cy="37" r="17" fill="none" stroke="#a08050" stroke-width="1"/>' +
    Array.from(
      { length: 8 },
      (_, i) =>
        '<g transform="rotate(' +
        i * 45 +
        ' 32 37) scale(' +
        (i % 2 ? '.57' : '.98') +
        ') translate(' +
        (i % 2 ? '24 28' : '.6 .75') +
        ')"><path d="M32 9 38 37H26Z" fill="' +
        (!i ? '#d34436' : '#c99d50') +
        '"/><path d="M32 11V37H27Z" fill="' +
        (!i ? '#ff7651' : '#ffebaf') +
        '" stroke="none"/></g>'
    ).join('') +
    '<circle cx="32" cy="37" r="4" fill="#eab952"/></g>'
);

export { compass, flagIcon, icon, portrait };
