import { clamp } from './math.js';
import {
  cameraCheck,
  check,
  count,
  list,
  num,
  obj,
  point,
  range,
  str,
  tuple,
} from './validation/values.js';

function compileScenes(pack, { ids, current, location }, { landmarks, places, resolve }) {
  const symbols = list(pack.symbols ?? [], 'symbols', 0, 40);
  symbols.forEach((v) => {
    tuple(v, 'symbol', 5);
    count(v[0], 'symbol side', 0, 1);
  });
  const story = list(pack.scenes, 'scenes', 2, 32).map((s, i) => {
    const p = 'Scene ' + (i + 1);
    obj(
      s,
      p,
      'time title seconds why caption focus cues watch move enter exit locations paths camera mist night smoke exchange blast visibleSymbols follow flashes lull scatter trim squares shipState'
    );
    str(s.time, p + ' time', 12);
    str(s.title, p + ' title', 95);
    str(s.why, p + ' why');
    if (s.camera !== undefined) cameraCheck(s.camera, p + ' camera', true);
    num(s.mist ?? 0, p + ' mist', 0, 0.5);
    range(s.night ?? 0, p + ' night');
    const paths = Object.create(null),
      used = new Set();
    const known = (id) => {
      check(ids.has(id), p + ' references unknown unit “' + id + '”.');
      return ids.get(id);
    };
    const live = (id) => {
      const u = known(id);
      check(current.has(id), p + ' needs ' + id + ' on the map. Add a start or an entry.');
      return u;
    };
    const change = (id) => {
      known(id);
      check(!used.has(id), p + ' changes ' + id + ' twice.');
      used.add(id);
    };
    for (const id of list(s.exit ?? [], p + ' exit', 0, 100)) {
      change(id);
      live(id);
      current.delete(id);
      location.delete(id);
    }
    for (const kind of ['enter', 'move', 'paths']) {
      for (const [id, v] of Object.entries(obj(s[kind] ?? {}, p + ' ' + kind))) {
        change(id);
        const k = p + ' ' + id;
        if (kind === 'paths') {
          let last = -1;
          const path = list(v, k + ' path', 2, 64).map((a) => {
            tuple(a, k + ' waypoint', 3, 4);
            check(range(a[0], k) > last, k + ' path times must increase.');
            last = a[0];
            return a;
          });
          const prior = current.get(id);
          check(
            !prior || prior.every((n, j) => n === path[0][j + 1]),
            k + ' path should begin at the previous position [' + prior + '].'
          );
          paths[id] = path;
          current.set(id, path.at(-1).slice(1, 3));
        } else {
          const dest = resolve(v, k);
          if (kind === 'move') {
            live(id);
            paths[id] = [
              [0, ...current.get(id)],
              [0.85, ...dest],
            ];
          } else check(!current.has(id), k + ' is already on the map. Use move.');
          current.set(id, dest);
        }
        const end = current.get(id);
        location.set(
          id,
          typeof v === 'string' ? v : places.find((q) => q[1] === end[0] && q[2] === end[1])?.[0]
        );
      }
    }
    for (let [id, label] of Object.entries(obj(s.locations ?? {}, p + ' locations'))) {
      live(id);
      location.set(id, str(label, p + ' location', 95));
    }
    for (const [id, u] of ids) {
      const q = current.get(id);
      u.pos.push(q || null);
      u.locations.push(q ? location.get(id) || 'On the field' : null);
    }
    const keys = Object.entries(obj(s.watch ?? {}, p + ' watch'));
    for (const [id, hint] of keys) {
      live(id);
      str(hint, p + ' action', 95);
    }
    if (!keys.length)
      for (const id of [...new Set([...Object.keys(paths), ...current.keys()])].slice(0, 2)) {
        keys.push([id, live(id).locations[i]]);
      }
    check(keys.length, p + ' has no units on the field.');
    check(!s.cues || !('caption' in s || 'focus' in s), p + ' uses both cues and a simple caption.');
    if (s.focus !== undefined) str(s.focus, p + ' focus', 80);
    const timeline = s.cues ?? [[0, s.caption, ...(s.focus ? [s.focus] : [])]];
    let last = -1;
    const cues = list(timeline, p + ' cues', 1, 12).map((cue, j) => {
      const k = p + ' cue ' + (j + 1);
      list(cue, k, 2, 6);
      const [start, text, label, ...where] = cue;
      check(
        range(start, k) > last && (j || start === 0),
        k + ' must follow the previous cue. Start the first cue at 0.'
      );
      last = start;
      str(text, k + ' caption', 360);
      if (cue.length === 2) return cue;
      str(label, k + ' landmark', 80);
      if (!where.length) {
        resolve(label, k);
        return [start, text, label, ...landmarks[label]];
      }
      tuple(where, k, 2, 3);
      return cue;
    });
    const seconds = num(
      s.seconds ?? clamp(Math.ceil(cues.reduce((a, c) => a + c[1].split(/\s+/).length, 0) / 2.6), 10, 55),
      p + ' seconds',
      3,
      180
    );
    for (const v of list(s.smoke ?? [], p + ' smoke', 0, 30)) point(v, p + ' smoke');
    if (s.blast) point(s.blast, p + ' blast');
    for (let pair of list(s.exchange ?? [], p + ' exchange', 0, 12)) {
      list(pair, p + ' exchange', 2, 4);
      const first = live(pair[0]), second = live(pair[1]);
      if (pair[2] === 'friendly-fire') {
        check(first !== second && first.side === second.side, p + ' friendly fire needs two units on the same side.');
      } else {
        check(first.side !== second.side, p + ' exchange needs opposing sides.');
        if (pair.length >= 3) check(['cannon', 'small'].includes(pair[2]), p + ' unknown effect style.');
      }
      if (pair.length === 4) range(pair[3], p + ' reply cue');
    }
    if (s.follow) {
      list(s.follow, p + ' follow', 3);
      live(s.follow[0]);
      point(s.follow.slice(1), p + ' follow');
    }
    if (s.scatter) {
      list(s.scatter, p + ' scatter', 2);
      count(s.scatter[1], p, 0, (live(s.scatter[0]).children?.length || 1) - 1);
    }
    if (s.trim) {
      list(s.trim, p + ' trim', 3);
      const u = live(s.trim[0]);
      count(s.trim[1], p, 0, (u.children?.length || 1) - 1);
      count(s.trim[2], p, 1, u.columns);
    }
    if (s.shipState !== undefined) {
      const states = obj(s.shipState, p + ' shipState');
      for (const [id, state] of Object.entries(states)) {
        check(live(id).icon === 'ship', p + ' shipState needs a ship marker for ' + id + '.');
        check(
          ['furled', 'damaged', 'dismasted', 'wreck', 'burning'].includes(state),
          p + ' unknown ship state for ' + id + '.'
        );
      }
    }
    const squares = new Set();
    for (const id of list(s.squares ?? [], p + ' squares', 0, 100)) {
      const u = live(id);
      const n = u.rows * u.columns;
      check(!squares.has(id), p + ' repeats the square for ' + id + '.');
      squares.add(id);
      check(
        ['swiss', 'guard', 'prussian', 'veteran', 'officer'].includes(u.icon) &&
          n >= 8 && n <= 32 && n % 4 === 0,
        p + ' square needs 8–32 foot figures in multiples of four per marker.'
      );
      check(
        s.trim?.[0] !== id && s.scatter?.[0] !== id,
        p + ' cannot trim or scatter a square.'
      );
    }
    if (s.lull) {
      tuple(s.lull, p + ' lull', 2);
      check(range(s.lull[0], p) < range(s.lull[1], p), p + ' lull must end after it starts.');
    }
    const n = count(s.visibleSymbols ?? symbols.length, p + ' visibleSymbols', 0, symbols.length);
    if (s.flashes !== 'all')
      for (const v of list(s.flashes ?? [], p + ' flashes', 0, 60)) {
        tuple(v, p + ' flash', 3);
        count(v[0], p, 0, n - 1);
        check(range(v[1], p) < range(v[2], p), p + ' flash interval reversed.');
      }
    return { ...s, cues, seconds, keys, paths, visibleSymbols: n };
  });
  for (let u of ids.values())
    check(u.pos.some(Boolean), u.id + ' never appears. Give it a start or an entry.');

  return { symbols, story };
}

export { compileScenes };
