import { headcount, isVessel } from '../engine/index.js';
import { attr } from '../ui/dom.js';
import { flagIcon } from '../ui/icons.js';

export function reviewNote(battle) {
  const note = battle.pack?.review;
  return note ? '<aside class="review"><strong>For review</strong> ' + attr(note) + '</aside>' : '';
}
function countText(entry) {
  const n = headcount(entry);
  return n ? n + ' ' + (entry.people === 1 ? 'person' : 'people') : 'Headcount unknown';
}
export function compareForces(battle) {
  if (!battle.fleetAt && !battle.sides.every((s) => headcount(s))) return '';
  const label = battle.fleetAt
    ? battle.fleetAt + ' · Vessels'
    : (battle.strengthAt || 'Reference strength') + ' · People';
  return (
    '<button class="comparison" id="compare" title="Open the order of battle"><small>' +
    attr(label) +
    '</small>' +
    battle.sides
      .map(
        (side, i) =>
          '<span style="--side:var(--' +
          (i ? 'red' : 'blue') +
          ')">' +
          flagIcon(i) +
          '<b>' +
          (side.vessels || headcount(side)) +
          '</b><em class="captionSide">' +
          attr(side.label) +
          '</em></span>'
      )
      .join('') +
    '</button>'
  );
}
export function strengthLine(battle, u) {
  const n = headcount(u),
    army = battle.sides[u.side];
  if (n) return countText(u) + (battle.strengthAt && !u.separate ? ' · ' + attr(battle.strengthAt) : '');
  if (!u.separate && headcount(army)) return 'Part of ' + headcount(army) + ' · unit count unknown';
  return isVessel(u.icon)
    ? 'Crew size unknown'
    : u.strengthNote === 'Disputed'
      ? 'Headcount disputed'
      : 'Headcount unknown';
}
