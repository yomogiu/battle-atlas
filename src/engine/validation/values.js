const limit = 512 * 1024;
function check(test, error) {
  if (!test) throw Error(error);
}
function str(value, path, cap = 800) {
  check(
    typeof value === 'string' && value.trim() && value.length <= cap && !/[<\u0000]/.test(value),
    path + ' needs plain text (1–' + cap + ' characters).'
  );
  return value;
}
function slug(value, path = 'id') {
  check(
    typeof value === 'string' &&
      /^[a-z][a-z0-9-]{0,47}$/.test(value) &&
      !Object.hasOwn(Object.prototype, value),
    path + ' needs a unique lowercase ID, using letters, digits and hyphens.'
  );
  return value;
}
function obj(value, path, fields) {
  check(value && typeof value === 'object' && !Array.isArray(value), path + ' needs an object.');
  const allowed = fields?.split(' ');
  for (const key of Object.keys(value)) {
    check(
      !['__proto__', 'constructor', 'prototype'].includes(key) && (!allowed || allowed.includes(key)),
      path + ' has an unknown field “' + key + '”.'
    );
  }
  return value;
}
function list(v, path, lo, hi = lo) {
  check(
    Array.isArray(v) && v.length >= lo && v.length <= hi,
    path + ' needs ' + (lo === hi ? lo : lo + '–' + hi) + ' entries.'
  );
  return v;
}
function num(v, path, a = -150, b = 150) {
  check(Number.isFinite(v) && v >= a && v <= b, path + ' must be between ' + a + ' and ' + b + '.');
  return v;
}
function count(v, path, a, b) {
  check(Number.isInteger(v), path + ' must be an integer.');
  return num(v, path, a, b);
}
function tuple(v, path, a, b = a) {
  list(v, path, a, b).forEach((n) => num(n, path));
  return v;
}
function point(v, p) {
  return tuple(v, p, 2);
}
function range(v, path) {
  return num(v, path, 0, 1);
}
function cameraCheck(v, p, shot = false) {
  list(v, p, shot ? 6 : 7).forEach((x, i) =>
    num(
      x,
      p,
      i === 4 ? 0.28 : i >= 5 ? (shot ? 0.58 : 60) : -150,
      i === 4 ? 1.56 : i >= 5 ? (shot ? 3.5 : 250) : 150
    )
  );
}

export { cameraCheck, check, count, limit, list, num, obj, point, range, slug, str, tuple };
