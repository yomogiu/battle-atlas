import { mix, randomSource } from '../math.js';
import { positionAt, riderDirection } from '../movement/paths.js';
import { isVessel } from '../order-of-battle.js';

// Split the ranks into two halves and wrap them around opposite sides of
// a hollow square. Assign each corner once and retain every figure's seed.
function squareOffset(i, n) {
  const edge = n / 4;
  const start = Math.floor(edge / 2);
  const d = (start + (i < n / 2 ? -i : i - n / 2 + 1) + n) % n;
  const x = d <= edge ? d : d <= 2 * edge ? edge : d <= 3 * edge ? 3 * edge - d : 0;
  const z = d <= edge ? 0 : d <= 2 * edge ? d - edge : d <= 3 * edge ? edge : n - d;
  return [(x - edge / 2) * 2.35, (z - edge / 2) * 2.35];
}

// Generic formation and animated symbol sampler. There are no battle IDs or dates here.
function fieldActors(W, step, battle, t = 1) {
  const figures = [],
    flags = [],
    guns = [],
    clouds = [...W.smoke],
    r = randomSource(20);
  const scene = battle.story[step],
    points = new Map();
  let shipCount = 0;
  for (const [side, army] of battle.sides.entries())
    for (let u of army.units) {
      const pos = positionAt(W, battle, step, u, t);
      if (!pos) continue;
      const [x, z, h] = pos,
        path = scene.paths[u.id];
      points.set(u.id, { side, x, z, h });
      const walking = path?.some(
        ([at, x, z], i) =>
          i > 0 && t >= path[i - 1][0] && t < at && (x !== path[i - 1][1] || z !== path[i - 1][2])
      );
      const scatter = scene.scatter?.[0] === u.id,
        trim = scene.trim?.[0] === u.id;
      const parts = u.children || [{ offset: [0, 0] }];
      const vessel = isVessel(u.icon),
        rider = u.icon === 'rider',
        wagon = u.icon === 'wagon';
      const direction = rider || wagon ? riderDirection(battle, step, u.id, t) : undefined;
      const square = scene.squares?.includes(u.id) ?? false;
      const previous = u.pos[step - 1]
        ? (battle.story[step - 1].squares?.includes(u.id) ?? false)
        : square;
      const change = square !== previous && t < 1 / 3;
      const amount = change ? mix(+previous, +square, t * 3) : +square;
      if (vessel) shipCount += parts.length;
      for (let [
        sub,
        {
          offset: [i, j],
        },
      ] of parts.entries()) {
        for (let row = 0; row < u.rows; row++)
          for (let col = 0; col < u.columns; col++) {
            if (trim && sub === scene.trim[1] && col >= scene.trim[2]) continue;
            let X = x + i + (row - (u.rows - 1) * 0.5) * (wagon ? 7 : rider ? 4.5 : 2.2),
              Z = z + j + (col - (u.columns - 1) * 0.5) * (rider || wagon ? 3 : 1.99);
            if (amount) {
              const [dx, dz] = squareOffset(row * u.columns + col, u.rows * u.columns);
              X = mix(X, x + i + dx, amount);
              Z = mix(Z, z + j + dz, amount);
            }
            if (scatter) {
              const [a, b] = u.pos[step];
              if (sub === scene.scatter[1]) {
                X -= x - a;
                Z -= z - b;
              } else {
                X += (x - a) * 0.66 * (r() - 0.5);
                Z += (x - a) * 0.7 * (r() - 0.5);
              }
            }
            figures.push({
              x: X,
              z: Z,
              h: W.terrain(X, Z) + 0.27 + (h - W.terrain(x, z)),
              seed: r(),
              side,
              icon: u.icon,
              id: u.id,
              scale: 0.73,
              ...(u.icon === 'balloon' && { anchor: W.terrain(X, Z) }),
              ...(scene.shipState?.[u.id] && { shipState: scene.shipState[u.id] }),
              sub,
              walking: change || walking,
              direction,
              squadron: vessel && parts.length > 1,
            });
          }
      }
      if (army.flag !== 'none' && !vessel && !wagon && u.icon !== 'citizen' && u.icon !== 'balloon')
        flags.push({ x, z, h, style: army.flag, size: 0.83 });
    }
  for (const [x, z] of scene.smoke || []) clouds.push({ x, z, h: W.terrain(x, z) + 2, big: true });
  const quiet = scene.lull && t > scene.lull[0] && t < scene.lull[1];
  for (let i = 0; i < scene.visibleSymbols; i++) {
    let [side, x, z, u, v] = battle.symbols[i];
    if (scene.follow) {
      const [id, ox, oz] = scene.follow,
        p = points.get(id);
      if (p.side === side) {
        x += p.x - ox;
        z += p.z - oz;
      }
    }
    const firing =
      !quiet &&
      (scene.flashes === 'all' ||
        !!scene.flashes?.some(([j, a, b]) => j === i && (a === 0 || t > a) && (b === 1 || t < b)));
    guns.push({ x, z, side, h: W.terrain(x, z) + 0.3, target: [u, v, W.terrain(u, v) + 1.4], firing });
  }
  for (let [a, b, mode, reply = 0] of scene.exchange || []) {
    const small = mode !== 'cannon' && mode !== 'friendly-fire';
    for (const [source, other] of [
      [a, b],
      [b, a],
    ]) {
      const p = points.get(source),
        q = points.get(other);
      for (let i = 0; i < (small ? 3 : 1); i++) {
        const x = p.x + (q.x > p.x ? 1 : -1) * (small ? 2.4 : 5),
          z = p.z + (small ? 2.1 * (i - 1) : 0);
        guns.push({
          side: p.side,
          x,
          z,
          h: W.terrain(x, z) + (small ? 1.9 : 0.25),
          target: [q.x, q.z + (1 - i) * 1.7, q.h + 1.5],
          small,
          firing: !quiet && (source === a || (reply < 1 && t >= reply)),
        });
      }
    }
  }
  return {
    figures,
    flags,
    clouds,
    guns,
    shipCount,
    blast: scene.blast ? [...scene.blast, W.terrain(...scene.blast) + 1] : null,
    weather: scene.mist ?? 0,
    night: scene.night ?? 0,
  };
}

export { fieldActors };
