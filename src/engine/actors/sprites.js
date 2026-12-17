import { abs, round } from '../math.js';

function paintShip(pixel, side, selected = false, icon = 'ship', state) {
  const ink = '#392938',
    stripe = side ? '#ce3224' : '#234bac';
  if (icon === 'boat') {
    // Open boats share the pennant of the ship or shore party they serve.
    pixel(3, 4, 1, 10, ink);
    pixel(4, 4, 6, 3, stripe);
    pixel(4, 7, 5, 1, '#fff3ce');
    for (const x of [6, 10, 14]) {
      pixel(x - 1, 9, 3, 5, ink);
      pixel(x, 10, 1, 2, '#f8d39e');
      pixel(x - 1, 12, 3, 2, '#fff3ce');
    }
    pixel(1, 13, 18, 2, ink);
    pixel(2, 15, 16, 2, ink);
    pixel(4, 17, 12, 2, ink);
    pixel(2, 14, 16, 1, '#c4823c');
    pixel(4, 15, 12, 2, stripe);
    pixel(6, 17, 8, 1, '#ca945a');
    pixel(1, 19, 18, 1, selected ? '#ffe34c' : '#bce5db');
    return;
  }
  if (state === 'wreck') {
    // Show the broken hull above the surf. Keep its stripe for identification.
    pixel(1, 16, 16, 3, ink);
    pixel(3, 15, 10, 2, ink);
    pixel(12, 13, 7, 4, ink);
    pixel(15, 11, 4, 2, ink);
    pixel(2, 17, 9, 1, '#c4823c');
    pixel(5, 16, 7, 1, stripe);
    pixel(12, 15, 4, 1, stripe);
    pixel(16, 12, 2, 2, '#c4823c');
    for (let i = 0; i < 5; i++) pixel(2 + i * 2, 10 + i, 3, 1, ink);
    pixel(1, 18, 5, 1, '#def5ec');
    pixel(13, 18, 6, 1, '#def5ec');
    pixel(3, 19, 13, 1, selected ? '#ffe34c' : '#bce5db');
    return;
  }
  pixel(1, 15, 18, 2, ink);
  pixel(3, 17, 14, 2, ink);
  pixel(2, 15, 16, 1, '#c4823c');
  pixel(4, 17, 12, 1, stripe);
  for (const x of [5, 11, 16]) {
    if (state === 'dismasted' || (state === 'damaged' && x === 16)) {
      const top = x === 11 ? 9 : 11;
      pixel(x, top, 1, 15 - top, ink);
      pixel(x - 1, top + 1, 1, 2, '#98562f');
      pixel(x + 1, top - 1, 1, 2, ink);
      continue;
    }
    const y = x === 11 ? 1 : 4;
    if (state === 'damaged') {
      pixel(x, y + 3, 1, 11 - y, ink);
      pixel(x - 3, y + 4, 6, 1, ink);
      pixel(x - 2, y + 5, 4, 8 - y, '#fff3ce');
      pixel(x + 1, 11, 1, 3, '#bb864b');
      pixel(x - 2, 12, 1, 2, '#bb864b');
      continue;
    }
    pixel(x, y, 1, 14 - y, ink);
    pixel(x - 3, y + 3, 6, 1, ink);
    if (state === 'furled' || state === 'burning') {
      pixel(x - 2, y + 4, 5, 1, '#fff3ce');
      pixel(x - 1, y + 5, 3, 1, '#bb864b');
      pixel(x - 2, 12, 5, 1, ink);
      continue;
    }
    pixel(x - 2, y + 4, 4, 9 - y, '#fff3ce');
    pixel(x - 3, 10, 1, 3, '#e1be85');
    pixel(x - 2, 13, 4, 1, '#bb864b');
  }
  if (state === 'burning') {
    for (const [x, top] of [[4, 6], [8, 2], [13, 8]]) {
      pixel(x + 1, top, 2, 15 - top, '#a42f1c');
      pixel(x, top + 3, 4, 12 - top, '#f2671b');
      pixel(x + 1, top + 5, 2, 10 - top, '#ffde52');
    }
  }
  if (state !== 'dismasted') pixel(11, state === 'damaged' ? 4 : 1, 6, 2, stripe);
  pixel(0, 13, 3, 1, ink);
  pixel(2, 14, 2, 1, ink);
  pixel(1, 19, 18, 1, selected ? '#ffe34c' : '#bce5db');
}
// The horse is shared by the mounted and transport miniatures.
function paintHorse(pixel, side, selected, stride) {
  const ink = '#2d202b',
    coat = side ? '#c83827' : '#285aca',
    body = '#a45c35',
    light = '#db9154';
  const step = round(stride),
    bob = round(abs(stride));
  const block = (x, y, w, h, c) => pixel(x, y - bob, w, h, c);
  pixel(2, 18, 15, 1, selected ? '#ffe252' : '#3e302a99');
  for (const [x, d] of [
    [4, -1],
    [6, 1],
    [12, 1],
    [14, -1],
  ]) {
    pixel(x, 14 - bob, 2, 3 + bob, ink);
    pixel(x + d * step, 16, 2, 2, ink);
    pixel(x + d * step, 17, 2, 1, '#734331');
  }
  block(1, 11, 3, 4, ink);
  block(0, 13, 2, 4, ink);
  block(3, 9, 11, 7, ink);
  block(2, 10, 14, 5, ink);
  block(3, 11, 12, 3, body);
  block(4, 10, 10, 1, light);
  block(4, 14, 10, 1, '#773c2a');
  block(12, 7, 5, 5, ink);
  block(13, 5, 4, 4, ink);
  block(14, 4, 1, 2, ink);
  block(16, 4, 1, 2, ink);
  block(16, 7, 3, 4, ink);
  block(18, 8, 2, 3, ink);
  block(13, 8, 3, 5, body);
  block(14, 6, 2, 3, light);
  block(16, 8, 2, 2, body);
  block(15, 7, 1, 1, ink);
  block(17, 8, 1, 2, '#f6cf7c');
  block(5, 9, 7, 4, ink);
  block(6, 10, 5, 2, coat);
  block(6, 12, 5, 1, '#f5c66c');
  return { block, ink, coat };
}

function paintRider(pixel, side, selected = false, stride = 0) {
  const { block, ink, coat } = paintHorse(pixel, side, selected, stride);
  block(6, 2, 5, 8, ink);
  block(7, 2, 3, 3, '#ffbd7e');
  block(6, 5, 4, 1, '#f6e7c6');
  block(6, 6, 4, 3, coat);
  block(9, 7, 4, 1, ink);
  block(9, 7, 2, 1, coat);
  block(12, 7, 1, 1, '#ffe0a0');
  block(8, 9, 3, 1, '#f6e7c6');
  block(9, 10, 2, 4, ink);
  block(10, 13, 2, 1, ink);
  block(6, 1, 5, 2, ink);
  block(5, 2, 7, 1, ink);
  block(6, 1, 1, 1, '#ffcf60');
}

// A single wagon can stand for a whole train. The team moves independently
// of the load, which stays level with the road.
function paintWagon(pixel, side, selected = false, stride = 0) {
  const { ink, coat } = paintHorse(
    (x, y, w, h, c) => pixel(x + 16, y, w, h, c),
    side,
    selected,
    stride
  );
  pixel(1, 18, 17, 1, selected ? '#ffe252' : '#3e302a99');
  pixel(12, 12, 15, 1, ink);
  pixel(26, 9, 1, 5, ink);
  pixel(3, 3, 11, 7, ink);
  pixel(1, 5, 15, 5, ink);
  pixel(4, 4, 9, 5, '#fff0b9');
  pixel(2, 6, 13, 3, '#e4bf7d');
  for (const x of [4, 12]) pixel(x, 4, 1, 5, '#ae8348');
  pixel(0, 9, 17, 5, ink);
  pixel(1, 10, 15, 2, coat);
  pixel(2, 12, 13, 1, '#df9b4e');
  for (const x of [4, 13]) {
    pixel(x - 2, 12, 5, 6, ink);
    pixel(x - 3, 13, 7, 4, ink);
    pixel(x - 2, 14, 5, 2, '#ca8743');
    pixel(x - 1, 13, 3, 4, '#ca8743');
    pixel(x, 14, 1, 2, ink);
  }
}

// A spherical silk envelope in a rope net. The small pendant uses the atlas side colour.
function paintBalloon(pixel, side, selected = false) {
  const ink = selected ? '#ffdf63' : '#37293b';
  const rope = '#705037';
  for (const [y, a] of [6, 4, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3, 4, 6].entries()) {
    pixel(a, y, 20 - 2 * a, 1, ink);
    if (y === 0 || y === 15) continue;
    pixel(a + 1, y, 18 - 2 * a, 1, y < 11 ? '#efb34e' : '#be743c');
    pixel(16 - a, y, 3, 1, y < 10 ? '#c27938' : '#8e5031');
    if (y < 8) pixel(a + 2, y, 3, 1, '#ffe9a0');
    const seam = round((10 - a) * 0.55);
    for (const x of [9 - seam, 9, 9 + seam]) pixel(x, y, 1, 1, '#87552c');
  }
  for (const y of [4, 9, 13]) {
    const a = y === 4 ? 3 : y === 9 ? 2 : 4;
    pixel(a, y, 20 - 2 * a, 1, rope);
  }
  for (const x of [5, 14]) pixel(x, 14, 1, 3, ink);
  for (const x of [6, 13]) pixel(x, 17, 1, 3, ink);
  pixel(9, 16, 2, 3, rope);
  pixel(14, 15, 5, 3, side ? '#c72d2a' : '#2351a7');
  pixel(14, 15, 5, 1, '#fff3c9');
  pixel(6, 19, 8, 4, ink);
  pixel(7, 20, 6, 2, '#af6735');
  pixel(7, 20, 4, 1, '#f5bd6b');
}

export { paintBalloon, paintRider, paintShip, paintWagon };
