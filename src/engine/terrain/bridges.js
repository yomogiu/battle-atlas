import { max } from '../math.js';
import { limestone, stoneFloor } from '../rendering/materials.js';

// Pack keys use the scene numbers printed in the viewer. Resolving from
// the start makes a jump or a rewind equivalent to forward playback.
export function bridgeType([, , , , , type = 'timber'], step) {
  if (typeof type === 'string') return type;
  let current = type[1];
  for (const key of Object.keys(type)) {
    if (Number(key) > step + 1) break;
    current = type[key];
  }
  return current;
}

export function drawBridge(W, [x, z, u, v, w], type) {
  if (type === 'absent') return;
  const H = W.terrain;
  const dx = u - x,
    dz = v - z,
    d = Math.hypot(dx, dz),
    n = Math.ceil(d / 0.95),
    h = max(H(x, z), H(u, v)) + (type === 'flooded' ? 0.4 : 0.69);
  const P = (t, k) => [x + t * dx + (k * dz) / d, z + t * dz - (k * dx) / d];
  if (type === 'beams') {
    for (const side of [-1, 0, 1]) {
      const offset = side * w * 0.4;
      W.rod(...P(0, offset), ...P(1, offset), w * 0.13, h - 0.4, h, '#663e2c', '#c89762');
    }
    return;
  }
  if (type === 'broken') {
    // Two ends with a clear gap. Keep short crossings readable when zoomed out.
    W.rod(x, z, ...P(0.25, 0), w, 0.04, h, '#614536', '#af885f');
    W.rod(...P(0.75, 0), u, v, w, 0.04, h, '#614536', '#af885f');
    return;
  }
  if (type === 'stone') {
    W.rod(x, z, u, v, w, 0.04, h + 0.1, limestone, stoneFloor);
    for (const a of [-1, 1].map(sign => sign * (w / 2 - 0.2)))
      W.rod(...P(0, a), ...P(1, a), 0.4, h, h + 1, limestone, '#e3d5b7');
    return;
  }
  if (type === 'pontoon') {
    const boats = Math.ceil(d / 3.5);
    for (let i = 0; i < boats; i++) {
      const t = (i + 0.5) / boats;
      W.rod(...P(t, -w / 2 - 1.5), ...P(t, w / 2 + 1.5), 0.68 * d / boats, 0, h, '#563b2c', '#8d6040');
    }
  }
  // The water is opaque. Tint the submerged boards and omit the high rails.
  const wet = type === 'flooded';
  W.rod(x, z, u, v, w, 0.04, h, '#704532');
  for (let j = 0; j < n; j++)
    W.rod(
      ...P((j + 0.5) / n, -w / 2),
      ...P((j + 0.5) / n, w / 2),
      (d / n) * 0.92,
      h,
      h + (wet ? 0.02 : 0.1),
      wet ? '#406d71' : '#a27751',
      wet ? (j % 3 ? '#62908c' : '#7ca199') : (j % 3 ? '#c59761' : '#deb580')
    );
  if (type !== 'timber') return;
  for (let sign of [-1, 1]) {
    const a = sign * (w / 2 - 0.2);
    W.rod(...P(0, a), ...P(1, a), 0.3, h + 1, h + 1.3, '#845337', '#e3b979');
    for (let i = 0; i <= 6; i++) {
      const [xx, zz] = P(i / 6, a);
      W.block(xx - 0.21, zz - 0.21, 0.42, 0.42, -0.4, h + 1.52, '#754331', '#daa66b');
    }
  }
}

// Only changing spans go at the end of the static mesh. The player can
// reuse the landscape, trees and textures across deck changes.
export function attachCrossings(W, changing, step) {
  if (!changing.length) return;
  const base = W.faces.length;
  let previous = [];
  W.setCrossings = index => {
    const next = changing.map(bridge => bridgeType(bridge, index));
    if (next.every((type, i) => type === previous[i])) return false;
    W.faces.length = base;
    changing.forEach((bridge, i) => drawBridge(W, bridge, next[i]));
    previous = next;
    return true;
  };
  W.setCrossings(step);
}
