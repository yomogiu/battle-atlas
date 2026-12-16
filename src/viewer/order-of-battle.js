import { headcount, isVessel } from '../engine/index.js';
import { orderOfBattleReport } from '../library/order-of-battle.js';
import { attr, download } from '../ui/dom.js';
import { evidencePanel } from './evidence.js';
import { reviewNote } from './guide.js';
import { flagIcon, icon, portrait } from '../ui/icons.js';

function countText(entry) {
  const n = headcount(entry);
  return n ? n + ' ' + (entry.people === 1 ? 'person' : 'people') : 'Headcount unknown';
}
export function formationType(u) {
  const note = u.strengthNote;
  return [u.kind, note && !['Unknown', u.kind].includes(note) ? note : null]
    .filter(Boolean)
    .map(attr)
    .join(' · ');
}
export function sideTitle(battle, i, withTotal = false) {
  const army = battle.sides[i],
    n = [headcount(army), army.vessels ? army.vessels + (army.vessels === 1 ? ' ship' : ' ships') : null]
      .filter(Boolean)
      .join(' · ');
  return (
    '<div class="faction" style="--side:var(--' +
    (i ? 'red' : 'blue') +
    ')">' +
    flagIcon(i) +
    '<span>' +
    attr(army.name) +
    '</span>' +
    (withTotal && n ? '<strong>' + n + '</strong>' : '') +
    '</div>' +
    (withTotal ? commandLine(army) : '')
  );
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
export function renderRoster(battle, units, step) {
  const summary =
    (battle.strengthAt ? '<div class="countScope">' + attr(battle.strengthAt) + ' · People</div>' : '') +
    (battle.fleetAt ? '<div class="countScope">' + attr(battle.fleetAt) + ' · Vessels</div>' : '');
  const row = (u) => {
    const army = battle.sides[u.side],
      size = headcount(u);
    const state = u.pos[step]
      ? ''
      : u.pos.findIndex(Boolean) > step
        ? 'Enters ' + battle.stages[u.pos.findIndex(Boolean)][0]
        : 'Off map';
    const pooled =
      !u.separate && headcount(army) && army.units.filter((v) => !v.separate).every((v) => !headcount(v));
    const value =
      size || (pooled || isVessel(u.icon) ? '' : u.strengthNote === 'Disputed' ? 'Disputed' : 'Unknown');
    const count = (u.children?.length || 0) + (u.roster?.length || 0);
    return (
      '<button class="row" data-id="' +
      u.id +
      '">' +
      portrait(u.icon, u.side) +
      '<span><b>' +
      attr(u.name) +
      '</b><small>' +
      formationType(u) +
      (count ? ' · ' + count + (count === 1 ? ' entry' : ' entries') : '') +
      (state ? ' · ' + attr(state) : '') +
      '</small><small class="matches"></small></span>' +
      (value ? '<strong class="rowCount' + (size ? '' : ' uncertain') + '">' + value + '</strong>' : '') +
      icon('right', 16) +
      '</button>'
    );
  };
  const groups = battle.sides
    .map((side, i) => {
      const members = units.filter((u) => u.side === i && !u.separate);
      if (!members.length) return '';
      const pooled = headcount(side) && members.every((u) => !headcount(u));
      return (
        '<div class="group">' +
        sideTitle(battle, i, true) +
        (pooled ? '<div class="countNote">Side total includes the units below.</div>' : '') +
        members.map(row).join('') +
        '</div>'
      );
    })
    .join('');
  const separate = units
    .filter((u) => u.separate)
    .sort((a, b) => Number(!!b.pos[step]) - Number(!!a.pos[step]));
  const others = separate.length
    ? '<div class="group apart"><div class="countScope">' +
      (summary ? 'Outside the comparison' : 'Other detachments') +
      '</div>' +
      battle.sides
        .map((side, i) =>
          separate.some((u) => u.side === i)
            ? '<div class="detachment">' +
              sideTitle(battle, i) +
              separate
                .filter((u) => u.side === i)
                .map(row)
                .join('') +
              '</div>'
            : ''
        )
        .join('') +
      '</div>'
    : '';
  const find =
    '<input type="search" id="findUnit" aria-label="Find in this roster" placeholder="Find a commander, unit or ship"><p id="noUnits" hidden>No matching units.</p>';
  const tools =
    '<div class="orderTools"><span>' +
    units.length +
    ' groups</span><button id="exportOrder" class="textBtn">Export order of battle</button></div>';
  return (
    summary +
    tools +
    evidencePanel(battle) +
    find +
    groups +
    others +
    reviewNote(battle) +
    '<div class="countNote">≈ means approximate. Figures on the map are symbolic.</div><button id="countSources" class="textBtn">' +
    icon('book', 16) +
    'Sources and map notes</button>'
  );
}

export function commandLine(entry) {
  const note = entry.commandNote;
  const names = entry.commanders ?? [];
  const combined = note && names.every((name) => note.includes(name));
  const text = combined ? note : names.join(' · ');
  if (!text) return '';
  const detail = note && !combined ? '<span class="commandNote">' + attr(note) + '</span>' : '';
  return '<small class="commandLine">Command · ' + attr(text) + detail + '</small>';
}
export function exportOrder(battle) {
  const report = orderOfBattleReport(battle.pack);
  download(report.id + '-oob.json', JSON.stringify(report, null, 2), 'application/json');
}
