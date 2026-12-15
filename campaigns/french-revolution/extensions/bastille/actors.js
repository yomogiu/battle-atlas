import { PI, clamp, cos, floor, min, mix, randomSource, sin } from '../../../../src/engine/math.js';
import { transit } from '../../../../src/engine/movement/paths.js';
import { materialTools } from '../../../../src/engine/rendering/materials.js';

// Keep the original tile pattern independent of the order of visits.
const plank = materialTools(randomSource(2774634948)).bricks('#986039', 32, 32, 32, 4, 34);
function parisActors(W, step, battle, t = 1, geometry = true) {
  const r = randomSource(14),
    figures = [],
    flags = [],
    guns = [],
    clouds = [...W.smoke];
  const scene = battle.story[step],
    opened = scene.geometryAt === undefined || t >= scene.geometryAt;
  const add = (x, z, h, icon, id, walking = false, scale = 1) =>
    figures.push({ x, z, h, icon, id, seed: r(), walking, scale });
  const group = (x, z, w, d, count, icon = 'citizen', id = 'crowd', h = 0.2) => {
    for (let i = 0; i < count; i++) add(x + (r() - 0.5) * w, z + (r() - 0.5) * d, h, icon, id);
  };
  // Street, passage, outer bridge, court, causeway and inner court form one route.
  const lane = [
    [0, -51, -54],
    [114, -51, 60],
    [124, -47, 70],
    [166, -5, 70],
    [173, 0, 65],
    [198, 0, 40],
    [221, 0, 17],
  ];
  const foot = (d, dx, dz) => {
    const [x, z] = transit(lane, d);
    if (d < 123) return [x + dx, z + dz * 0.35, 0.2];
    if (d < 171) return [x + dx * 0.35, z + dz * (d > 141 && d < 158 ? 0.56 : 1), 0.54];
    return [x + dx * 0.6, z + dz * 0.35, d > 203 ? 0.7 : 0.43];
  };
  const travel = (a, b, t) => mix(a, b, clamp(t, 0, 1));
  const leading = [81, 141, 171, 126, 142, 220];
  const start = step === 0 ? 26 : leading[step - 1];
  let progress = step === 2 ? (t - 0.16) / 0.73 : step === 3 ? t / 0.82 : step === 5 ? t / 0.88 : t / 0.81;
  const front = travel(start, leading[step], progress);
  for (let i = 0; i < 151; i++) {
    let fraction = r(),
      jitter = r() * 2 - 1,
      offset = r() * 2 - 1;
    let d = front * (1 - fraction ** 1.5);
    if (i > 75 && step === 0 && i > 75 + floor(progress * 80)) {
      r();
      continue;
    }
    if (step === 3 && i % 7 === 0) d = start * (1 - fraction ** 1.5);
    if (step === 4 && i % 7 === 0) d = 171 * (1 - fraction ** 1.5);
    const [x, z, h] = foot(d, jitter * 4.6, offset * 4.1);
    add(x, z, h, 'citizen', 'crowd', progress >= 0 && progress < 1, 0.92);
  }
  for (let f of [0.39, 0.87]) {
    const [x, z, h] = foot(front * f, -1, 1);
    flags.push({ x, z, h, style: 'paris', size: 0.72 });
  }
  if (step === 1) group(0, 7, 4, 5, 3, 'citizen', 'crowd', 0.6);
  if (step >= 4) {
    const g = step === 4 ? travel(68, 173, t / 0.68) : travel(173, 196, (t - 0.13) / 0.53);
    for (let i = 0; i < 17; i++) {
      const [x, z, h] = foot(g - floor(i / 3) * 2.18, ((i % 3) - 1) * 2.37, ((i % 3) - 1) * 2.3);
      add(x, z, h, 'guard', 'guards', g < 173 || (step === 5 && g < 196));
    }
    const [x, z, h] = foot(g - 1, 0, 0);
    flags.push({ x, z, h, style: 'guards', size: 0.9 });
    for (let i = 0; i < 2; i++) {
      let [X, Z, H] = foot(min(g, 173) - i * 4.7, -2.3, -2.35);
      guns.push({
        x: X,
        z: Z,
        h: H,
        side: 0,
        target: [0, 38, 3.8],
        firing: step === 4 && t > 0.63,
        facing: g < 122 ? [0, 1] : g < 163 ? [1, 0] : [0, -1],
      });
    }
  }
  if (step < 5 || t < 0.39) {
    for (let [x, z] of [
      [-14, -33],
      [-14, -11],
      [-14, 11],
      [-14, 33],
      [13, 33],
      [18, 9],
      [18, -9],
      [13, -33],
    ]) {
      for (let i = 0; i < 4; i++)
        add(
          x + cos((i * PI) / 2 + 0.6) * 4.2,
          z + sin((i * PI) / 2 + 0.6) * 4.2,
          20.5,
          'veteran',
          'veterans'
        );
    }
    for (let j = -2; j <= 2; j++) add(j * 1.63, 29, 1, 'swiss', 'swiss');
    for (let j = 0; j < 6; j++) add(8, 22 - j * 3, 0.55, 'swiss', 'swiss');
  } else {
    group(-7, 0, 3, 10, 7, 'veteran', 'veterans', 0.7);
    group(8, 16, 3, 12, 6, 'swiss', 'swiss', 0.7);
    flags.push({ x: -14, z: -33, h: 22, style: 'paris', size: 1.17 });
  }
  // Static geometry is rebuilt only when a bridge changes state.
  if (geometry) {
    if (step < 2 || (step === 2 && !opened)) W.block(-19.55, 67, 1, 7, 0.17, 5.45, plank);
    else W.block(-24.2, 67, 7.4, 7, 0.15, 0.36, plank);
    if (step < 5 || !opened) {
      W.block(-3.5, 37.2, 7, 0.45, 0.1, 6.4, plank, '#452e22');
      for (let y of [1.4, 4.9]) W.block(-3.55, 37.67, 7.1, 0.25, y, y + 0.32, '#433335');
    } else W.block(-3.4, 35.6, 6.8, 5.6, 0.12, 0.26, plank);
  }
  // Non-interactive cues for the exchange around the gate.
  if (step === 3 || step === 4) {
    guns.push(
      { x: -3, z: 37, h: 4, side: 1, small: true, target: [-7, 69, 1], firing: true },
      { x: 3, z: 37, h: 6, side: 1, small: true, target: [0, 64, 1], firing: true },
      { x: -10, z: 69, h: 2, side: 0, small: true, target: [-2, 37, 5], firing: true }
    );
  }
  return { figures, flags: [...(step < 5 || t < 0.39 ? W.flags : []), ...flags], clouds, guns };
}

export { parisActors };
