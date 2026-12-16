import { camera, renderMap, shadowMap } from '../engine/index.js';
import { bridgeType } from '../engine/terrain/bridges.js';
import { PI, TAU, clamp, min } from '../engine/math.js';
import { $ } from '../ui/dom.js';

export function createPlan() {
  let planCam, planImage, planKey;
  function draw({ working, b, page, chapter, unitId }) {
    const map = $('#plan'),
      c = map.getContext('2d'),
      w = map.width,
      h = map.height;
    const first = page === 'roster',
      i = first ? 0 : chapter;
    const key = JSON.stringify([working.terrain, b.view, working.terrain?.bridges?.map(v => bridgeType(v, i))]);
    if (planKey !== key) {
      const world = b.build(i);
      shadowMap(world);
      planCam = camera(
        w,
        h,
        min(w / (b.view[5] * 1.16), h / (b.view[6] * 1.27)),
        0,
        PI / 2,
        b.view[0],
        b.view[1],
        0
      );
      const frame = renderMap(world, planCam);
      planImage = new ImageData(new Uint8ClampedArray(frame.pixels.buffer), w, h);
      planKey = key;
    }
    c.putImageData(planImage, 0, 0);
    const units = b.sides
      .flatMap((side) => side.units)
      .sort((a, b) => (a.id === unitId) - (b.id === unitId));
    const point = (x, z) => planCam.point(x, z).slice(0, 2);
    const labels = [],
      occupied = [];
    const label = (name, x, y, color, selected = false) => {
      occupied.push([x - 14, y - 14, x + 14, y + 14]);
      const item = { name, x, y, color };
      if (selected) labels.unshift(item);
      else labels.push(item);
    };
    function caption({ name, x, y, color }) {
      c.font = 'bold 18px DM, sans-serif';
      c.textAlign = 'center';
      const len = min(c.measureText(name).width + 15, 214);
      const land = !color;
      for (const dy of land ? [36, -32, 66, -62] : [-25, 38, -57, 70, -88, 103]) {
        const tx = clamp(x, len / 2 + 3, w - len / 2 - 3),
          ty = y + dy;
        const a = tx - len / 2,
          b = ty - 19;
        if (
          b < 0 ||
          b + 26 > h ||
          occupied.some(([l, t, r, d]) => a < r + 3 && a + len > l - 3 && b < d + 3 && b + 26 > t - 3)
        )
          continue;
        if (!land) {
          c.strokeStyle = '#fff4d5';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, y + Math.sign(dy) * 10);
          c.lineTo(tx, ty);
          c.stroke();
        }
        c.fillStyle = color || '#382f28bb';
        c.fillRect(a, b, len, 26);
        c.fillStyle = '#fff6da';
        c.fillText(name, tx, ty, len - 12);
        occupied.push([a, b, a + len, b + 26]);
        break;
      }
    }
    for (const u of units) {
      const p = first ? (typeof u.at === 'string' ? working.places[u.at] : u.at) : u.pos[i];
      const selected = u.id === unitId;
      if (selected) {
        $('#east').value = p?.[0] ?? '';
        $('#south').value = p?.[1] ?? '';
        $('#mapHelp').textContent =
          page === 'features'
            ? 'Use the pointer to read coordinates, then enter them in a shape.'
            : page === 'file'
              ? 'Switch to Scenes after editing to refresh the map.'
              : first
                ? 'Click to set the starting position. Use Scenes to add movement.'
                : 'Click to set the destination in scene ' +
                  (i + 1) +
                  '. Later scenes inherit it until the unit moves again.';
      }
      if (!p) continue;
      const color = u.side ? '#af3029' : '#204da4';
      const path = b.story[i].paths[u.id];
      if (!first && path) {
        c.beginPath();
        path.forEach(([, x, z], j) => (j ? c.lineTo(...point(x, z)) : c.moveTo(...point(x, z))));
        c.strokeStyle = '#fff1c3';
        c.lineWidth = 8;
        c.stroke();
        c.strokeStyle = color;
        c.lineWidth = 5;
        c.stroke();
      }
      const [x, y] = point(...p);
      for (let [r, fill] of [
        [selected ? 14 : 9, '#211826'],
        [selected ? 11 : 7, selected ? '#ffd151' : '#fff2c9'],
        [6, color],
      ]) {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = fill;
        c.fill();
      }
      label(u.short || u.name, x, y, color, selected);
    }
    labels.forEach(caption);
    for (let [name, x, z] of b.places) {
      const [a, d] = point(x, z);
      if (units.some((u) => u.pos[i] && Math.hypot(u.pos[i][0] - x, u.pos[i][1] - z) < 3)) continue;
      caption({ name, x: a, y: d });
    }
  }
  return {
    draw,
    get camera() {
      return planCam;
    },
  };
}
