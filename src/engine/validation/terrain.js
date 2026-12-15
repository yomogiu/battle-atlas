import { abs } from '../math.js';
import { check, count, list, num, obj, point, slug, tuple } from './values.js';

function terrainCheck(spec, presets) {
  obj(spec, 'terrain', 'seed preset sea islands hills rivers roads woods farms bridges walls');
  if (spec.preset !== undefined) {
    check(
      presets.has(slug(spec.preset, 'Terrain preset')) && Object.keys(spec).length === 1,
      'Choose a registered preset by itself or define field features.'
    );
    return;
  }
  if ('sea' in spec) check(typeof spec.sea === 'boolean', 'sea must be true or false.');
  for (const island of list(spec.islands ?? [], 'islands', 0, 24)) {
    check(spec.sea, 'Islands need a sea.');
    tuple(island, 'island', 4);
    for (let r of island.slice(2)) num(r, 'island radius', 2, 150);
  }
  if (spec.seed !== undefined) count(spec.seed, 'seed', 0, 2147483647);
  for (let kind of ['hills', 'rivers', 'roads', 'woods', 'farms', 'bridges', 'walls']) {
    let total = 0;
    for (let [i, v] of list(spec[kind] ?? [], kind, 0, 40).entries()) {
      const k = kind + '[' + i + ']';
      if (['rivers', 'roads'].includes(kind)) {
        list(v, k, 3, 40);
        num(v[0], k + ' width', 0.5, 30);
        for (let n = 1; n < v.length; n++) {
          point(v[n], k);
          if (n > 1) {
            const len = Math.hypot(v[n][0] - v[n - 1][0], v[n][1] - v[n - 1][1]);
            check(len > 0.01, k + ' has a repeated point.');
            total += len * Math.ceil(v[0] / 2.5);
          }
        }
        check(total < 15000, 'Reduce the total length or width of ' + kind + '.');
      } else if (kind === 'farms') {
        tuple(v, k, 2, 3);
        total += count(v[2] ?? 1, k, 1, 15);
        check(total <= 120, 'Too many buildings.');
      } else {
        list(v, k, kind === 'walls' ? 4 : 5);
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
          check(Math.hypot(v[0] - v[2], v[1] - v[3]) > 0.1, k + ' needs two distinct ends.');
          if (kind === 'bridges') num(v[4], k, 1, 18);
        }
      }
    }
  }
}

export { terrainCheck };
