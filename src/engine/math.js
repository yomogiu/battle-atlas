const PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, floor, round, sqrt, abs, max, min } = Math;
const clamp = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t;
function randomSource(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export { PI, TAU, abs, clamp, cos, floor, max, min, mix, randomSource, round, sin, sqrt };
