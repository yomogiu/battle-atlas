import { clamp, max, min } from '../math.js';

const rgb = (r, g, b) =>
  (255 << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
const paint = (c) =>
  typeof c === 'string'
    ? rgb(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16))
    : c;
function tint(c, r, g = r, b = r) {
  c = paint(c);
  return rgb((c & 255) + r, ((c >> 8) & 255) + g, ((c >> 16) & 255) + b);
}
function texture(w, h, draw) {
  const a = new Uint32Array(w * h);
  const rect = (x, y, dx, dy, c) => {
    c = paint(c);
    for (let j = max(0, y | 0); j < min(h, y + dy); j++)
      a.fill(c, j * w + clamp(x | 0, 0, w), j * w + clamp((x + dx) | 0, 0, w));
  };
  draw(rect, a);
  return { a, w, h };
}

export { paint, rgb, texture, tint };
