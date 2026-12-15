import { withShips } from './catalog.js';
import { searchText, unitTerms } from './search.js';

// Everything needed to browse, filter and link to a study without its map.
export function describe(battle) {
  const { id, name, campaign, date, place, pack } = battle;
  return {
    id,
    name,
    campaign,
    date,
    place,
    start: pack.start,
    theater: pack.theater,
    sea: !!pack.terrain?.sea,
    ships: withShips(battle),
    fleet: !!battle.fleetAt,
    review: !!pack.review,
    editable: battle.editable,
  };
}

// A query matches whitespace-separated words anywhere in the study. Keep
// distinct tokens once per study, including punctuation for substring search.
export function searchTerms(pack) {
  const order = pack.orderOfBattle;
  const roster = order.sides.flatMap((s) => [
    s.name,
    s.label,
    s.commandNote,
    ...(s.commanders ?? []),
    ...s.units.flatMap((u) => [
      unitTerms({ kind: 'Formation', ...u }),
      ...[...(u.children ?? []), ...(u.roster ?? [])].flatMap((c) => [c.name, c.role]),
    ]),
  ]);
  const content = [
    pack.name,
    pack.place,
    pack.date,
    pack.campaign,
    pack.id,
    pack.theater,
    ...roster,
    ...[pack.overview].flat(),
    ...Object.keys(pack.places ?? {}),
    ...pack.sources.flatMap(([name, , scope]) => [name, scope]),
    ...pack.scenes.flatMap((s) => [
      s.time,
      s.title,
      s.why,
      s.caption,
      s.focus,
      ...(s.cues ?? []).flatMap((c) => c.slice(1, 3)),
    ]),
    withShips(pack) ? 'ship' : '',
    pack.terrain?.sea ? 'naval sea' : '',
    order.fleetAt ? 'fleet ' + order.fleetAt : '',
    pack.review ? 'review ' + pack.review : '',
  ];
  return [...new Set(searchText(content.join(' ')).split(/\s+/))].join(' ');
}

export function searchIndex(packs) {
  return Object.fromEntries(packs.map((p) => [p.id, searchTerms(p)]));
}
export function reviewIndex(packs) {
  return Object.fromEntries(
    packs.filter((p) => p.review).map((p) => [p.id, { review: p.review, sources: p.sources }])
  );
}
