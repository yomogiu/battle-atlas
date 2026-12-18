import { max, min } from '../math.js';
import { limestone, slate, stoneFloor } from '../rendering/materials.js';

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

// Keep the roof and supporting frame in place if the deck is stripped.
// P measures distance along the span as a fraction and across it in map units.
function cover(W, P, length, width, deck) {
  const half = width / 2, eave = deck + 3.5, ridge = eave + min(2.4, half * 0.68);
  const bays = min(16, Math.ceil(length / 3.5));
  const wood = '#733d2c';
  for (const sign of [-1, 1]) {
    const rail = sign * (half - 0.15), edge = sign * (half + 0.36);
    W.rod(...P(0, rail), ...P(1, rail), 0.32, deck + 0.75, deck + 1, wood);
    for (let i = 0; i <= bays; i++) {
      const [x, z] = P(i / bays, rail);
      W.block(x - 0.2, z - 0.2, 0.4, 0.4, -0.4, eave, wood);
    }
    W.rod(...P(0, rail), ...P(1, rail), 0.43, eave - 0.4, eave, wood);
    W.face([
      [...P(0, 0), ridge], [...P(1, 0), ridge],
      [...P(1, edge), eave], [...P(0, edge), eave],
    ], slate[7], [0, 0, length / 7, 0, length / 7, 1, 0, 1]);
  }
  for (const end of [0, 1]) {
    W.face([
      [...P(end, end ? -half : half), eave],
      [...P(end, end ? half : -half), eave],
      [...P(end, 0), ridge],
    ], wood);
  }
}

// Keep ripples just above the water strip. Vary their lengths without
// consuming the landscape's random stream when a scene changes.
function riverCrossing(W, P, length, width, shallow) {
  const count = Math.ceil(length / 1.5);
  const point = (t, side, lift = 0.4) => {
    const [x, z] = P(t / count, width * side);
    return [x, z, W.terrain(x, z) + lift];
  };
  const edge = i => [
    point(i, -0.46 + 0.04 * Math.sin(i * 2)),
    point(i, 0.46 + 0.04 * Math.cos(i * 3)),
  ];
  let [left, right] = edge(0);
  for (let i = 0; i < count; i++) {
    const [a, b] = edge(i + 1);
    if (shallow) W.face([left, a, b, right], i % 3 ? '#70a59a' : '#77ab9e');
    const t = i + 0.3, k = 0.24 * Math.sin(7 * i);
    W.face([
      point(t, k - 0.15, 0.43), point(t + 0.17, k - 0.08, 0.43),
      point(t + 0.12, k + 0.15, 0.43), point(t, k + 0.1, 0.43),
    ], '#bdd5bb');
    left = a;
    right = b;
  }
}

// A boat marks the middle of a ferry route before a bridge is ready.
// Keep the ends of the crossing open and the hull level across the channel.
function ferry(W, P, length, width) {
  const scale = min(1, length / 9, width / 4);
  const h = W.terrain(...P(0.5, 0)) + 0.39;
  const point = (along, across) => P(0.5 + along * scale / length, across * scale);
  const hull = [[-1.9, -0.43], [-1, -0.78], [1.1, -0.72], [2, 0],
    [1.1, 0.72], [-1, 0.78], [-1.9, 0.43]].map(p => point(...p));
  const rim = h + 0.51 * scale;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    W.face([[...P(0.5, 0), h], [...a, h], [...b, h]], '#79472d');
    W.rod(...a, ...b, 0.14 * scale, h - 0.12, rim, '#533728', '#d5a067');
  }
  for (const t of [-0.85, 0.68])
    W.rod(...point(t, -0.72), ...point(t, 0.72), 0.31 * scale, h, rim - 0.08 * scale, '#ae7347', '#d5a067');
  for (const side of [-1, 1])
    W.rod(...point(0.16, side * 0.21), ...point(-0.65, side * 1.91), 0.12 * scale, rim, rim + 0.1 * scale, '#ebc994');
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
  if (type === 'ferry') return ferry(W, P, d, w);
  if (type === 'ford' || type === 'swim') return riverCrossing(W, P, d, w, type === 'ford');
  if (type === 'covered' || type === 'covered-beams') cover(W, P, d, w, h);
  if (type === 'beams' || type === 'covered-beams') {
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
