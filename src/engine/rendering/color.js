import { clamp, max, min } from '../math.js';

const rgb = (r, g, b) =>
  (255 << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
// The same small palette is used by thousands of brush strokes and faces.
const palette = new Map();
function paint(c) {
  if (typeof c !== 'string') return c;
  let color = palette.get(c);
  if (color === undefined) {
    color = rgb(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16));
    palette.set(c, color);
  }
  return color;
}
function tint(c, r, g = r, b = r) {
  c = paint(c);
  return rgb((c & 255) + r, ((c >> 8) & 255) + g, ((c >> 16) & 255) + b);
}
function texture(w, h, draw) {
  const a = new Uint32Array(w * h);
  const rect = (x, y, dx, dy, c) => {
    c = paint(c);
    const left = clamp(x | 0, 0, w),
      right = clamp((x + dx) | 0, 0, w);
    for (let j = max(0, y | 0); j < min(h, y + dy); j++) {
      const start = j * w + left,
        end = j * w + right;
      if (end - start > 4) a.fill(c, start, end);
      else for (let i = start; i < end; i++) a[i] = c;
    }
  };
  draw(rect, a);
  return { a, w, h };
}

export { paint, rgb, texture, tint };
