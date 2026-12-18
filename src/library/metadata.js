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

// A build already has all packs in memory. Offline, read one at a time so
// building an index does not also retain the full set of decoded studies.
export function searchIndex(entries, read = (entry) => entry) {
  return Object.fromEntries(entries.map((entry) => [entry.id, searchTerms(read(entry))]));
}

export const libraryPageSize = 20;

// Keep the first download small. Later files each span two pages so paging
// forward and exporting a collection take fewer round trips. The build and
// player both partition the published chronology, before any local edits.
export function reviewChunks(entries) {
  const reviewed = entries.filter((e) => e.review);
  const chunks = [];
  for (let start = 0; start < reviewed.length; ) {
    const end = start + (start === 0 ? 1 : 2) * libraryPageSize;
    chunks.push(reviewed.slice(start, end));
    start = end;
  }
  return chunks;
}

export function reviewFields({ review, sources }) {
  return { review, sources };
}

export function reviewIndex(entries) {
  return Object.fromEntries(entries.filter((e) => e.review).map((e) => [e.id, reviewFields(e)]));
}
