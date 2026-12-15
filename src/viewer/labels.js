import { shipScale } from '../engine/actors/render.js';
import { isVessel } from '../engine/index.js';
import { abs, clamp, min, round } from '../engine/math.js';
import { $ } from '../ui/dom.js';

export function placeLabels({
  world,
  actors,
  battle,
  tab,
  prefs,
  marked,
  cam,
  active,
  child,
  units,
  childCoord,
  main,
  px,
  mapBottom,
}) {
  let occupied = [],
    maxY = mapBottom() - 9;
  let svg = '';
  const labelGap = maxY < 300 ? 7 : 11;
  const figures = [];
  let landmark;
  if (prefs.figures && actors.shipCount) {
    for (const f of actors.figures)
      if (isVessel(f.icon)) {
        const [x, y] = cam.point(f.x, f.z, f.h),
          s = shipScale(cam.scale, f, actors);
        figures.push([(x - 9 * s) * px, (y - 18 * s) * px, (x + 9 * s) * px, (y + s) * px]);
      }
  }
  const story = tab === 'story' && battle.pack?.fitScenes;
  if (story && prefs.figures)
    for (const f of actors.flags) {
      const [x, y] = cam.point(f.x, f.z, f.h),
        s = cam.scale * f.size;
      figures.push([(x - 1.75 * s) * px, (y - 10 * s) * px, (x + 6.5 * s) * px, (y + s) * px]);
    }
  if (story && prefs.hints && marked?.[2] && !prefs.places) {
    const [x, y] = cam.point(...marked.slice(3));
    figures.push([x * px - 20, y * px - 19, x * px + 20, y * px + 19]);
    landmark = positionHint([], figures, maxY);
    if (landmark) occupied.push(landmark);
  }
  const box = $('#panel'),
    tools = $('#tools');
  const panelX = box.offsetLeft + box.offsetWidth + 4,
    panelY = box.offsetTop + box.offsetHeight + 4;
  const toolsX = tools.offsetLeft - 6,
    toolsY = tools.offsetTop - 4,
    width = main.clientWidth;
  for (let tag of $('#labels').children) {
    if (tag.dataset.id) {
      const u = units.find((u) => u.id === tag.dataset.id);
      const p = childCoord(u, u.id === active ? child : -1);
      if (p) tag.coords = p;
    }
    let [x, y] = cam.point(...tag.coords);
    x *= px;
    y *= px;
    let w = tag.offsetWidth,
      h = tag.offsetHeight,
      unit = tag.dataset.id;
    let l = round(x - w / 2),
      t = round(y - h - (unit ? clamp(cam.scale * px * 3.75, 16, 52) : 0));
    if (!unit) t += h * 0.5;
    if (unit && world.hasRelief && !active) t -= clamp(round(3.8 * cam.scale * px), 9, 34);
    let topAnchor = t;
    if (unit && tag.lift && !prefs.overhead) t -= round(clamp(cam.scale * px * tag.lift, 18, 75));
    if (tab === 'story' && unit && tag.lift >= 13 && !prefs.overhead) {
      l += round(min(92, cam.scale * px * 17));
      t += 22;
    }
    const valid = (l, t) =>
      l >= 5 &&
      l + w <= width - 5 &&
      t + h < maxY &&
      t >= 6 &&
      (l > panelX || t > panelY) &&
      (l + w < toolsX || (t + h < toolsY && t > 94)) &&
      occupied.every(
        (B) => l > B[2] + 5 || l + w < B[0] - 5 || t > B[3] + labelGap || t + h < B[1] - labelGap
      );
    let found = false;
    if (x > 0 && x < width && y > 0 && y < maxY + 15) {
      const candidates = unit ? [t, topAnchor, topAnchor - 43, topAnchor - 85, topAnchor - 122] : [t];
      if (unit && story) candidates.push(round(y + 20), round(y + 63), round(y + 106));
      // Prefer a short leader to covering a ship, a flag or the landmark.
      const offsets = unit && (figures.length || story) ? [0, round(w * 0.65), -round(w * 0.65)] : [0];
      let fallback;
      for (const dx of offsets) {
        const left = clamp(l + dx, 6, width - w - 6);
        for (const top of candidates) {
          if (!valid(left, top)) continue;
          fallback ??= [left, top];
          if (figures.some((B) => left <= B[2] && left + w >= B[0] && top <= B[3] && top + h >= B[1]))
            continue;
          found = true;
          l = left;
          t = top;
          break;
        }
        if (found) break;
      }
      if (!found && fallback) {
        [l, t] = fallback;
        found = true;
      }
      // On a short screen a long name may have only one gap between the
      // mast, tools and earlier labels. Use their edges as final candidates.
      if (!found && unit && story) {
        const tops = [
          7,
          panelY + 1,
          maxY - h - 1,
          ...occupied.flatMap((b) => [b[1] - h - labelGap - 1, b[3] + labelGap + 1]),
        ];
        const lefts = [
          clamp(l, 6, toolsX - w - 1),
          6,
          panelX + 1,
          toolsX - w - 1,
          width - w - 6,
          ...occupied.flatMap((b) => [b[0] - w - 6, b[2] + 6]),
        ];
        lefts.sort((a, b) => abs(a - l) - abs(b - l));
        for (const top of tops.sort((a, b) => abs(a - y) - abs(b - y))) {
          const left = lefts.find(
            (a) => valid(a, top) && (top >= y + 9 || top + h <= y - 13 || a > x + 9 || a + w < x - 9)
          );
          if (left !== undefined) {
            found = true;
            l = left;
            t = top;
            break;
          }
        }
      }
    }
    tag.style.visibility = found ? 'visible' : 'hidden';
    if (!found) continue;
    if (unit) {
      const below = t > y;
      tag.classList.toggle('below', below);
      let end = round(y + (below ? 3 : -clamp(cam.scale * px * 2.3, 9, 34))),
        start = below ? t - 5 : t + h + 5,
        mid = round(l + w / 2);
      if (abs(end - start) > 10 || abs(mid - x) > 10)
        svg +=
          '<path d="M' +
          mid +
          ' ' +
          start +
          'L' +
          round(x) +
          ' ' +
          end +
          '" stroke="#301f25" stroke-width="3"/><path d="M' +
          mid +
          ' ' +
          start +
          'L' +
          round(x) +
          ' ' +
          end +
          '" stroke="#ffe9b3" stroke-width="1.4"/><circle cx="' +
          round(x) +
          '" cy="' +
          end +
          '" r="3" fill="#ffdf93" stroke="#241823" stroke-width="1.5"/>';
    }
    tag.style.transform = 'translate(' + l + 'px,' + t + 'px)';
    occupied.push([l, t, l + w, t + h]);
  }
  if ($('#leaders').dataset.layout !== svg) {
    $('#leaders').innerHTML = svg;
    $('#leaders').dataset.layout = svg;
  }
  if (!landmark) positionHint(occupied, figures, maxY);
  function positionHint(occupied, figures, maxY) {
    const spot = $('#spot');
    spot.hidden = true;
    if (!prefs.hints || !marked?.[2] || active || prefs.places || tab !== 'story') return;
    const [u, v] = cam.point(...marked.slice(3));
    const x = round(u * px),
      y = round(v * px),
      width = main.clientWidth,
      box = $('#panel');
    if (
      x < 12 ||
      x > width - 12 ||
      y < 10 ||
      y > maxY - 5 ||
      (x < box.offsetLeft + box.offsetWidth && y < box.offsetTop + box.offsetHeight)
    )
      return;
    spot.hidden = false;
    spot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    const badge = $('#spot b');
    badge.style.visibility = 'hidden';
    const w = badge.offsetWidth,
      h = badge.offsetHeight;
    const lower = battle.hintsBelow?.includes(marked[2]);
    const mid = clamp(x - w / 2, 6, width - w - 9) - x;
    const sides = [
        [22, -h / 2],
        [-w - 22, -h / 2],
      ],
      up = [mid, -h - 20],
      down = [mid, 19];
    const options = lower ? [down, ...sides, up] : [up, ...sides, down];
    for (let dx of [-w - 14, 14]) options.push([dx, -h - 14], [dx, 14]);
    for (const dx of [0, -w]) options.push([dx, 20], [dx, -h - 20]);
    let best;
    for (let [a, b] of options) {
      let l = a + x,
        t = b + y;
      if (
        l < 5 ||
        l + w > width - 8 ||
        t < 8 ||
        t + h > maxY ||
        (l < box.offsetLeft + box.offsetWidth && t < box.offsetTop + box.offsetHeight) ||
        (l + w > $('#tools').offsetLeft - 7 && t + h > $('#tools').offsetTop - 2)
      )
        continue;
      if (occupied.some((B) => l < B[2] + 4 && l + w > B[0] - 4 && t < B[3] + 6 && t + h > B[1] - 6))
        continue;
      best ??= [a, b];
      if (figures.some((B) => l < B[2] && l + w > B[0] && t < B[3] && t + h > B[1])) continue;
      best = [a, b];
      break;
    }
    if (best) {
      const [a, b] = best.map(round);
      badge.style.transform = 'translate(' + a + 'px,' + b + 'px)';
      badge.style.visibility = 'visible';
      return [x + a - 5, y + b - 6, x + a + w + 5, y + b + h + 6];
    }
  }
}
