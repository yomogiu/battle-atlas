import { bridgeType, drawBridge } from './bridges.js';
import { ice, water } from '../rendering/materials.js';

// Zero denotes standing water. River numbers follow the author's list from one.
export function frozen(spec, channel, index) {
  return spec.ice?.some(([n, first, last]) => n === channel && first <= index + 1 && index < last) ?? false;
}

// Numbered scenes start at one in the study and zero in the player.
// Each earthwork appears once and stays, so a count identifies the visible
// subset for a fixed map even when its rows are out of chronological order.
export function terrainPhase(spec, index) {
  const types = (spec?.bridges ?? []).map(row => bridgeType(row, index));
  const works = (spec?.earthworks ?? []).filter(([first]) => first <= index + 1);
  const cover = (spec?.ice ?? []).map(([n]) => frozen(spec, n, index));
  return [...types, works.length, ...cover];
}

// Only scene-dependent faces follow the static mesh. Redrawing them together
// keeps a jump or rewind independent of the previous order of playback.
export function attachChanges(W, spec, step, drawWork, channels) {
  const bridges = spec.bridges ?? [], works = spec.earthworks ?? [];
  if (!spec.ice?.length && !works.length && !bridges.some(row => typeof row[5] === 'object')) return;
  const base = W.faces.length;
  let previous = [];
  W.setTerrainScene = index => {
    const next = terrainPhase(spec, index);
    if (next.every((value, i) => value === previous[i])) return false;
    W.faces.length = base;
    for (const [n, faces] of channels) {
      const solid = frozen(spec, n, index);
      for (const face of faces) face.tex = solid ? ice : face.thaw ?? water;
    }
    for (const [first, ...points] of works) if (first <= index + 1) drawWork(points);
    bridges.forEach((bridge, i) => {
      if (typeof bridge[5] === 'object') drawBridge(W, bridge, next[i]);
    });
    previous = next;
    return true;
  };
  W.setTerrainScene(step);
}
