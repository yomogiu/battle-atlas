import { abs, round } from '../math.js';

function paintShip(pixel, side, selected = false, icon = 'ship') {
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
  pixel(1, 15, 18, 2, ink);
  pixel(3, 17, 14, 2, ink);
  pixel(2, 15, 16, 1, '#c4823c');
  pixel(4, 17, 12, 1, stripe);
  for (const x of [5, 11, 16]) {
    const y = x === 11 ? 1 : 4;
    pixel(x, y, 1, 14 - y, ink);
    pixel(x - 3, y + 3, 6, 1, ink);
    pixel(x - 2, y + 4, 4, 9 - y, '#fff3ce');
    pixel(x - 3, 10, 1, 3, '#e1be85');
    pixel(x - 2, 13, 4, 1, '#bb864b');
  }
  pixel(11, 1, 6, 2, stripe);
  pixel(0, 13, 3, 1, ink);
  pixel(2, 14, 2, 1, ink);
  pixel(1, 19, 18, 1, selected ? '#ffe34c' : '#bce5db');
}
// Side-on miniature shared by the map and the roster. The coat follows the
// atlas color key. Each pair of diagonal legs moves together at a trot.
function paintRider(pixel, side, selected = false, stride = 0) {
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

export { paintRider, paintShip };
