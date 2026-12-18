import { drawBridge } from './bridges.js';
import { attachChanges } from './changes.js';
import { TAU, clamp, cos, floor, max, min, mix, randomSource, sin, sqrt } from '../math.js';
import { cap, grass, limestone, fieldPalette, palmArt, sand, shadeGrass, shoal, silt, water, winterBank } from '../rendering/materials.js';
import { church, courtyardHouse, house, postMill } from './buildings.js';
import { coastMesh, landDepth, regionCover } from './coast.js';
import { raisedSurface } from './causeways.js';
import { marshMaterial } from './marsh.js';
import { Landscape } from './landscape.js';
import { groundSurface } from './surface.js';

const earthProfile = [[-1.65, 0.11], [-0.88, 0.92], [-0.56, 0.15], [0.56, 0.15], [0.88, 0.92], [1.65, 0.11]];
const drainProfile = [[-1, 0.09], [-0.6, 0.48], [-0.35, 0.09], [0.35, 0.09], [0.6, 0.48], [1, 0.09]];
const vineProfile = [[-0.3, 0], [-0.65, 0.5], [-0.4, 1.08], [0.4, 1.08], [0.65, 0.5], [0.3, 0]];

// Rows run north to south. The apron outside the playable square inherits
// the nearest edge so the horizon stays continuous during a pan or rotation.
function gridHeight(rows, x, z) {
  const n = rows.length - 1;
  const u = clamp((x + 150) * n / 300, 0, n);
  const v = clamp((z + 150) * n / 300, 0, n);
  const i = min(floor(u), n - 1);
  const j = min(floor(v), n - 1);
  const north = mix(rows[j][i], rows[j][i + 1], u - i);
  const south = mix(rows[j + 1][i], rows[j + 1][i + 1], u - i);
  return mix(north, south, v - j);
}

// Terrain motifs in atlas coordinates. Each field is generated once per visit.
// Explicit landforms take precedence over procedural field and tree decoration.
function makeField(spec, step = 0) {
  const W = new Landscape(spec.seed ?? 1775),
    r = W.r;
  const hills = spec.hills || [],
    rivers = spec.rivers || [],
    roads = spec.roads || [],
    bridges = spec.bridges || [];
  function height(x, z, depth) {
    let y = 0.1;
    if (spec.relief) y += gridHeight(spec.relief, x, z);
    for (const [a, b, rx, rz, h] of hills) y += h * Math.exp(-(((x - a) / rx) ** 2 + ((z - b) / rz) ** 2));
    return depth >= 6 ? y : mix(0.1, y, clamp(depth / 6, 0, 1));
  }
  const traced = spec.coasts?.length || spec.lakes?.length;
  const bars = spec.islands?.filter(island => island[4] === 'sand');
  function onSandbar(x, z) {
    return bars?.some(([a, b, rx, rz]) => ((x - a) / rx) ** 2 + ((z - b) / rz) ** 2 <= 1);
  }
  const H = (W.terrain = traced
    ? (x, z) => height(x, z, landDepth(spec, x, z))
    : (x, z) => height(x, z, 6));
  W.hasRelief = hills.length > 0 || !!spec.relief;
  const surface = spec.surface && groundSurface(spec.surface);
  const warm = spec.surface === 'delta' || spec.surface === 'arid';
  if (warm) W.canopy = palmArt;
  const bank = warm ? silt : spec.surface === 'snow' ? winterBank : shadeGrass;
  // Keep references only to the faces that can freeze. The same bank edges
  // and elevations are used before, during and after the frost.
  const channels = new Map((spec.ice ?? []).map(([n]) => [n, []]));
  let freezable = channels.get(0);
  function face(p, material, uv) {
    W.face(p, typeof material === 'function' ? material(p) : material, uv);
    if (freezable && (material === water || material === shoal)) {
      const surfaceFace = W.faces.at(-1);
      if (material === shoal) surfaceFace.thaw = shoal;
      freezable.push(surfaceFace);
    }
  }
  // Clip ground cover to land, with wet hollows taking precedence over dunes.
  const meadow = spec.marshes?.length ? regionCover(spec.marshes, marshMaterial(), face) : face;
  const cover = spec.dunes?.length ? regionCover(spec.dunes, sand, meadow) : meadow;
  const sea = spec.shoals?.length ? regionCover(spec.shoals, shoal, face) : face;
  function drawGround(material) {
    if (material === water) return sea;
    return material === sand || material === bank ? face : cover;
  }
  // A fine central mesh and coarse apron keep off-axis views covered.
  const tile = (a, b, c, d, m, dy = 0, drawTile = face) => {
    const p = [a, b, c, d].map(([x, z, lift = dy]) => [x, z, H(x, z) + lift]);
    const uv = p.flatMap(([x, z]) => [x / 15, z / 15]);
    drawTile(p.slice(0, 3), m, uv.slice(0, 6));
    drawTile([p[0], p[2], p[3]], m, [...uv.slice(0, 2), ...uv.slice(4)]);
  };
  W.ground(-1400, -1400, 2800, 2800, -45, spec.sea ? water : grass, 150, 150);
  if (spec.sea && freezable) freezable.push(W.faces.at(-1));
  const plots = new Map();
  function plot(x, z) {
    if (spec.sea) {
      const depth = landDepth(spec, x, z);
      return depth < 0 ? water : depth < 3 || onSandbar(x, z) ? sand : surface || grass;
    }
    const k = floor(x / 20) + ':' + floor(z / 16);
    if (!plots.has(k)) plots.set(k, r() < 0.31 ? grass : W.pick(fieldPalette));
    return surface || plots.get(k);
  }
  const stops = [];
  for (let i = -460; i < 460; i += i < -120 || i >= 120 ? 10 : 2.5) stops.push(i);
  if (traced) {
    const draw = (polygon, material) => {
      // Colour only the dry pieces left after clipping at the waterline.
      if (bars?.length && material !== water) {
        const x = polygon.reduce((s, p) => s + p[0], 0) / polygon.length;
        const z = polygon.reduce((s, p) => s + p[1], 0) / polygon.length;
        if (onSandbar(x, z)) material = sand;
      }
      const corners = polygon.map(([x, z, depth]) => [x, z, height(x, z, depth)]);
      for (let i = 2; i < corners.length; i++) {
        const tri = [corners[0], corners[i - 1], corners[i]];
        const render = drawGround(material);
        render(tri, material, tri.flatMap(([x, z]) => [x / 15, z / 15]));
      }
    };
    coastMesh(spec, stops, draw, water, spec.sea ? sand : bank, surface || grass, spec.sea ? null : plot);
  } else {
    for (let i = 1; i < stops.length; i++)
      for (let j = 1; j < stops.length; j++) {
        const x = stops[i - 1],
          z = stops[j - 1],
          u = stops[i],
          v = stops[j];
        const material = spec.sea ? plot((x + u) / 2, (z + v) / 2) : plot(x, z);
        tile([x, z], [u, z], [u, v], [x, v], material, 0, drawGround(material));
      }
  }
  // Joined strips share the bisector at bends. Split their width on slopes.
  function strip([width, ...points], mat, lift, raised = false) {
    const normals = points.slice(1).map(([x, z], i) => {
      const dx = x - points[i][0],
        dz = z - points[i][1],
        d = Math.hypot(dx, dz);
      return [-dz / d, dx / d];
    });
    const spans = points.map(([x, z], i) => {
      const a = normals[i - 1] || normals[0],
        b = normals[i] || a;
      const k = (width * 0.5) / max(0.55, 1 + a[0] * b[0] + a[1] * b[1]);
      return [x, z, k * (a[0] + b[0]), k * (a[1] + b[1])];
    });
    for (let i = 1; i < spans.length; i++) {
      const a = spans[i - 1],
        b = spans[i],
        n = max(raised ? 2 : 1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      const m = Math.ceil(width / 2.5);
      const P = (t, k) => {
        const side = k < 0 || k > m;
        const offset = side ? (k < 0 ? -1 : 1) * (1 + 3 / width) : (2 * k) / m - 1;
        const p = [0, 1].map(j => mix(a[j], b[j], t / n) + offset * mix(a[j + 2], b[j + 2], t / n));
        if (raised) {
          const ramp = (i === 1 && !t) || (i === spans.length - 1 && t === n);
          p.push(side ? 0.07 : ramp ? 0.19 : lift);
        }
        return p;
      };
      const extra = raised ? 1 : 0;
      for (let t = 0; t < n; t++)
        for (let k = -extra; k < m + extra; k++) {
          const top = k >= 0 && k < m;
          tile(P(t, k), P(t + 1, k), P(t + 1, k + 1), P(t, k + 1), top ? mat : bank, lift);
        }
    }
  }
  for (let road of roads) strip(road, sand, 0.19);
  if (spec.causeways?.length) {
    const start = W.faces.length;
    for (const road of spec.causeways) strip(road, sand, 1.25, true);
    W.terrain = raisedSurface(H, W.faces.slice(start));
  }
  for (const [i, river] of rivers.entries()) {
    freezable = channels.get(i + 1);
    strip([river[0] + 2.5, ...river.slice(1)], bank, 0.26);
    strip(river, water, 0.36);
  }
  for (const bridge of bridges)
    if (typeof bridge[5] !== 'object') drawBridge(W, bridge, bridge[5] ?? 'timber');
  const breaches = [];
  for (const [x, z, u, v, first] of spec.walls || []) {
    const start = W.faces.length;
    const n = Math.ceil(Math.hypot(x - u, z - v) / 1.8);
    for (let i = 0; i < n; i++) {
      let a = mix(x, u, i / n),
        b = mix(z, v, i / n),
        h = H(a, b);
      W.rod(
        a,
        b,
        mix(x, u, (i + 1) / n),
        mix(z, v, (i + 1) / n),
        0.83,
        h - 0.6,
        h + 1.22 + r() * 0.33,
        limestone,
        cap
      );
    }
    if (first !== undefined) {
      // Keep both meshes. Breaking a wall must neither move nearby trees
      // nor consume new random numbers when the player scrubs the timeline.
      const intact = W.faces.splice(start);
      const toss = randomSource(start + breaches.length);
      for (let i = 0; i < n * 2; i++) {
        const t = (i + 0.5) / (n * 2);
        const a = mix(x, u, t) + (toss() - 0.5) * 1.6;
        const b = mix(z, v, t) + (toss() - 0.5) * 1.6;
        if (!dry(a, b, 0.4)) continue;
        const h = H(a, b), w = 0.4 + toss() * 0.7;
        const top = h + 0.22 + 0.32 * toss() + 0.35 * (2 * t - 1) ** 2;
        W.block(a - w / 2, b - 0.35, w, 0.7, h - 0.35, top, limestone, cap);
      }
      breaches.push({ first, intact, rubble: W.faces.splice(start) });
    }
  }
  // Decorative trees and buildings must not occupy a channel or a ship track.
  function dry(x, z, margin) {
    if ((spec.sea || traced) && landDepth(spec, x, z) <= margin) return false;
    for (const channel of rivers) {
      for (let i = 2; i < channel.length; i++) {
        const [a, b] = channel[i - 1],
          [u, v] = channel[i],
          dx = u - a,
          dz = v - b;
        const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
        if (Math.hypot(x - a - t * dx, z - b - t * dz) < channel[0] / 2 + margin) return false;
      }
    }
    return true;
  }
  for (const [x, z, w, d, n] of spec.woods || []) {
    for (let i = 0; i < n; i++) {
      const a = TAU * r(),
        b = sqrt(r()),
        u = x + w * cos(a) * b,
        v = z + d * sin(a) * b,
        size = 2.9 + r() * 4.8;
      if (dry(u, v, 1)) W.tree(u, v, size);
    }
  }
  for (const [x, z, count = 1] of spec.farms || []) {
    for (let j = 0; j < count; j++) {
      const a = x + (j % 3) * 10,
        b = z + floor(j / 3) * 9,
        h = H(a, b);
      if (!dry(a, b, 4.4)) continue;
      W.block(a - 3.5, b - 2.6, 7, 5.2, h - 4, h + 0.05, '#887266');
      if (warm) courtyardHouse(W, a - 3.5, b - 2.6, h, j ? 1 : 2);
      else house(W, a - 3.5, b - 2.6, 7, 5.2, j ? 1 : 2, h, j % 2 === 1 ? 6 : 2, false);
      if (dry(a + 4.6, b - 2.9, 1)) W.tree(a + 4.6, b - 2.9, 4 + r() * 2);
    }
  }
  for (const [x, z] of spec.mills || []) {
    if (dry(x, z, 3.6)) postMill(W, x, z);
  }
  for (const [x, z] of spec.churches || []) {
    if (dry(x, z, 5.8)) church(W, x, z);
  }
  // Draw field boundaries last so adding them never moves an existing tree or house.
  for (const [x, z, u, v] of spec.hedges || []) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 1.15);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        a = mix(x, u, t),
        b = mix(z, v, t);
      if (dry(a, b, 1)) W.tree(a, b, 1.7 + r() * 0.55, H(a, b) - 0.45);
    }
  }
  // Trace a cross section along the slope. The middle face has its own colour.
  function ridge([x, z, u, v], profile, middle, sides, margin = 1) {
    const length = Math.hypot(u - x, v - z),
      n = Math.ceil(length / 1.5);
    function section(t) {
      return profile.map(([offset, lift]) => {
        const a = mix(x, u, t) + offset * (z - v) / length,
          b = mix(z, v, t) + offset * (u - x) / length;
        return [a, b, H(a, b) + lift];
      });
    }
    let prev = section(0);
    for (let i = 1; i <= n; i++) {
      const next = section(i / n),
        t = (i - 0.5) / n;
      if (dry(mix(x, u, t), mix(z, v, t), margin))
        for (let k = 0; k < prev.length - 1; k++)
          W.face([prev[k], next[k], next[k + 1], prev[k + 1]], k === 2 ? middle : sides);
      prev = next;
    }
  }
  for (const row of spec.ditches || []) ridge(row, drainProfile, '#485039', bank);
  for (const row of spec.vines || []) {
    const [x, z, u, v] = row;
    const count = Math.ceil(Math.hypot(u - x, v - z) / 6);
    ridge(row, vineProfile, '#a4ab48', '#687331', 1.4);
    for (let i = 0; i <= count; i++) {
      const a = mix(x, u, i / count), b = mix(z, v, i / count);
      if (!dry(a, b, 1.4)) continue;
      const h = H(a, b);
      W.block(a - 0.16, b - 0.16, 0.32, 0.32, h - 0.3, h + 1.5, '#735136');
    }
  }
  attachChanges(W, spec, step, points => {
    for (let i = 1; i < points.length; i++)
      ridge([...points[i - 1], ...points[i]], earthProfile, '#5b3827', '#b48757');
  }, channels, breaches);
  return W;
}

export { makeField };
