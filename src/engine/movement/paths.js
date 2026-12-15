import { clamp, mix } from '../math.js';

// All figures are sampled from the same scene clock, including during seeks.
// A fixed seed keeps each individual in the same place within its formation.
function transit(path, t) {
  let i = 1;
  while (i < path.length - 1 && path[i][0] < t) i++;
  const [a, x, z, h = 0] = path[i - 1],
    [b, u, v, k = 0] = path[i];
  const p = clamp((t - a) / (b - a), 0, 1);
  return [mix(x, u, p), mix(z, v, p), mix(h, k, p)];
}
function positionAt(W, battle, step, u, t) {
  let pos = u.pos[step];
  if (!pos) return null;
  const path = battle.story?.[step].paths[u.id];
  let [x, z, h] = path ? transit(path, t) : pos;
  return [x, z, path ? W.terrain(x, z) + h : (h ?? W.terrain(x, z))];
}
// Use the most recent moving leg so a pause, a seek or a turn of the map
// keeps the same bearing. Stationary units have no recorded bearing.
function riderDirection(battle, step, id, t) {
  for (let i = step; i >= 0; i--) {
    const path = battle.story[i].paths[id];
    if (!path) continue;
    for (let j = path.length - 1; j > 0; j--) {
      const [at, x, z] = path[j - 1],
        [, u, v] = path[j];
      if ((i === step && at > t) || (u === x && v === z)) continue;
      return [u - x, v - z];
    }
  }
}

export { positionAt, riderDirection, transit };
