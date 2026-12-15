import { abs, clamp, floor, min } from '../engine/math.js';

export function bindScrubber(track, { length, continuous, pause, seekTo, jump }) {
  let scrub = null;
  function seek(e) {
    const b = track.getBoundingClientRect(),
      n = length();
    const q = clamp((e.clientX - b.left) / b.width, 0, 1) * n;
    const i = min(n - 1, floor(q));
    seekTo(i, q - i);
  }
  track.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    scrub = { x: e.clientX, button: e.target.closest('button'), drag: false, continuous: continuous() };
    track.setPointerCapture(e.pointerId);
    pause();
  };
  track.onpointermove = (e) => {
    if (!scrub || !track.hasPointerCapture(e.pointerId)) return;
    if (abs(e.clientX - scrub.x) > 3) scrub.drag = true;
    if (scrub.drag) seek(e);
  };
  track.onpointerup = (e) => {
    if (!scrub) return;
    if (scrub.drag || !scrub.button) seek(e);
    else {
      jump(Number(scrub.button.dataset.step) - 1, scrub.continuous);
    }
    scrub = null;
  };
  track.onpointercancel = () => {
    scrub = null;
  };
}

export function bindMapGestures(canvas, { pan, scaleBy, rotate, tap, interaction }) {
  const pointers = new Map();
  let dragged = false;
  function pinch() {
    let [a, b] = pointers.values();
    return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2];
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('moving');
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    dragged = pointers.size > 1;
  };
  canvas.onpointermove = (e) => {
    let point = pointers.get(e.pointerId);
    if (!point) return;
    let dx = e.offsetX - point.x,
      dy = e.offsetY - point.y;
    if (!dragged && abs(dx) + abs(dy) < 3) return;
    let two = pointers.size === 2,
      prev = two && pinch();
    point.x = e.offsetX;
    point.y = e.offsetY;
    dragged = true;
    if (two) {
      let [d, x, y] = pinch();
      if (prev[0] > 2) scaleBy(d / prev[0]);
      pan(x - prev[1], y - prev[2]);
    } else if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy);
    else rotate(dx, dy);
    interaction();
  };
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    canvas.classList.remove('moving');
    if (!dragged) tap(e.offsetX, e.offsetY);
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    canvas.classList.remove('moving');
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      scaleBy(Math.exp(-clamp(e.deltaY, -160, 160) * 0.002), e.offsetX, e.offsetY);
      interaction();
    },
    { passive: false }
  );
}
