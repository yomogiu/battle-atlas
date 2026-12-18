import { abs } from '../math.js';
import { check, count, list, num, obj, point, slug, tuple } from './values.js';

function shoreCheck(spec, kind, vertices = 0) {
  for (const [i, ring] of list(spec[kind] ?? [], kind, 0, 24).entries()) {
    if (kind === 'coasts') check(spec.sea, 'Coasts need a sea.');
    if (kind === 'shoals') check(spec.sea || spec.lakes?.length, 'Shoals need a sea or lake.');
    const key = kind + '[' + i + ']';
    list(ring, key, 3, 120);
    vertices += ring.length;
    const type = { marshes: 'marsh', dunes: 'dune', shoals: 'shoal' }[kind] ?? 'coast and lake';
    check(vertices <= 320, 'Reduce the total number of ' + type + ' points.');
    for (const p of ring) point(p, key);
    let area = 0;
    let [a, b] = ring.at(-1);
    for (const [x, z] of ring) {
      check(Math.hypot(x - a, z - b) > 0.01, key + ' has a repeated point.');
      area += a * z - b * x;
      a = x;
      b = z;
    }
    check(abs(area) > 0.01, key + ' must enclose an area.');
  }
  return vertices;
}

const bridgeTypes = new Set([
  'timber', 'stone', 'flooded', 'ford', 'swim', 'ferry', 'pontoon', 'beams', 'covered', 'covered-beams', 'broken', 'absent',
]);

function crossingCheck(type, key, scenes) {
  const validate = value => check(bridgeTypes.has(value), key + ' has an unknown bridge type.');
  if (typeof type === 'string') return validate(type);
  obj(type, key);
  check(Object.hasOwn(type, '1'), key + ' must specify a bridge type for scene 1.');
  for (const [scene, value] of Object.entries(type)) {
    check(/^[1-9]\d*$/.test(scene) && Number(scene) <= scenes, key + ' needs an existing scene number.');
    validate(value);
  }
}

function terrainCheck(spec, presets, scenes) {
  obj(spec, 'terrain', 'seed preset surface sea islands coasts lakes marshes dunes shoals relief hills rivers roads causeways woods farms mills churches bridges walls hedges vines ditches earthworks ice');
  if (spec.preset !== undefined) {
    check(
      presets.has(slug(spec.preset, 'Terrain preset')) && Object.keys(spec).length === 1,
      'Choose a registered preset by itself or define field features.'
    );
    return;
  }
  if ('sea' in spec) check(typeof spec.sea === 'boolean', 'sea must be true or false.');
  if ('relief' in spec) {
    const rows = list(spec.relief, 'relief', 2, 61);
    for (const [i, row] of rows.entries()) {
      const key = 'relief[' + i + ']';
      for (const h of list(row, key, rows.length)) num(h, key, 0, 35);
    }
  }
  if ('surface' in spec)
    check(['upland', 'alpine', 'snow', 'delta', 'arid'].includes(spec.surface), 'Choose an upland, alpine, snow, delta or arid surface.');
  const coastPoints = shoreCheck(spec, 'coasts');
  shoreCheck(spec, 'lakes', coastPoints);
  shoreCheck(spec, 'marshes');
  shoreCheck(spec, 'dunes');
  shoreCheck(spec, 'shoals');
  for (const island of list(spec.islands ?? [], 'islands', 0, 24)) {
    check(spec.sea || spec.lakes?.length, 'Islands need a sea or lake.');
    list(island, 'island', 4, 5);
    point(island.slice(0, 2), 'island');
    for (let r of island.slice(2, 4)) num(r, 'island radius', 2, 150);
    if (island.length === 5) check(island[4] === 'sand', 'The optional island surface must be sand.');
  }
  if (spec.seed !== undefined) count(spec.seed, 'seed', 0, 2147483647);
  for (const row of list(spec.ice ?? [], 'ice', 0, 40)) {
    list(row, 'ice', 3);
    count(row[0], 'ice channel', spec.sea || spec.lakes?.length ? 0 : 1, spec.rivers?.length ?? 0);
    count(row[1], 'ice first scene', 1, scenes);
    count(row[2], 'ice last scene', row[1], scenes);
  }
  for (let kind of ['hills', 'rivers', 'roads', 'causeways', 'woods', 'farms', 'mills', 'churches', 'bridges', 'walls', 'hedges', 'vines', 'ditches', 'earthworks']) {
    let total = 0;
    for (let [i, v] of list(spec[kind] ?? [], kind, 0, 40).entries()) {
      const k = kind + '[' + i + ']';
      if (['rivers', 'roads', 'causeways', 'earthworks'].includes(kind)) {
        const dated = kind === 'earthworks';
        list(v, k, 3, 40);
        if (dated) count(v[0], k + ' first scene', 1, scenes);
        else num(v[0], k + ' width', 0.5, 30);
        for (let n = 1; n < v.length; n++) {
          point(v[n], k);
          if (n > 1) {
            const len = Math.hypot(v[n][0] - v[n - 1][0], v[n][1] - v[n - 1][1]);
            check(len > 0.01, k + ' has a repeated point.');
            total += dated ? len : len * Math.ceil(v[0] / 2.5);
          }
        }
        if (dated) check(total <= 2000, 'Reduce the total length of earthworks.');
        else check(total < 15000, 'Reduce the total length or width of ' + kind + '.');
      } else if (kind === 'mills' || kind === 'churches') {
        point(v, k);
      } else if (kind === 'farms') {
        tuple(v, k, 2, 3);
        total += count(v[2] ?? 1, k, 1, 15);
        check(total <= 120, 'Too many buildings.');
      } else {
        if (kind === 'bridges') list(v, k, 5, 6);
        else if (kind === 'walls') list(v, k, 4, 5);
        else list(v, k, kind === 'hills' || kind === 'woods' ? 5 : 4);
        tuple(v.slice(0, 4), k, 4);
        if (kind === 'hills' || kind === 'woods') {
          num(v[2], k + ' radius', 2, 150);
          num(v[3], k + ' radius', 2, 150);
          if (kind === 'woods') {
            total += count(v[4], k, 1, 500);
            check(total <= 3000, 'Too many trees.');
          } else {
            total += abs(num(v[4], k, -25, 35));
            check(total <= 120, 'Check the combined hill heights.');
          }
        } else {
          const length = Math.hypot(v[0] - v[2], v[1] - v[3]);
          check(length > 0.1, k + ' needs two distinct ends.');
          if (kind === 'walls' && v.length === 5) count(v[4], k + ' breach scene', 2, scenes);
          if (kind === 'hedges' || kind === 'vines' || kind === 'ditches') {
            total += length;
            check(total <= 2000, 'Reduce the total length of ' + kind + '.');
          }
          if (kind === 'bridges') {
            num(v[4], k, 1, 18);
            if (v.length === 6) crossingCheck(v[5], k, scenes);
          }
        }
      }
    }
  }
}

export { terrainCheck };
