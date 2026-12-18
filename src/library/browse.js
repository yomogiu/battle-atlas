import { describe, libraryPageSize, searchTerms } from './metadata.js';
import { searchText } from './search.js';

// Workshop replaces entries when editing, including saves that keep the
// same ID. Snapshot references so a revision invalidates all derived data.
export function createBrowseIndex(atlas, byStart) {
  const snapshot = atlas.slice();
  const rows = snapshot
    .map((entry, i) => {
      const b = entry.pack ? describe(entry) : entry;
      return { entry, b, i, title: searchText(b.name + ' ' + b.id) };
    })
    .sort((a, b) => byStart(a.b, b.b));
  // Keep references to matching rows, never rendered HTML or review data.
  const recent = new Map();
  function select({ query = '', year, theater, water, review } = {}, search) {
    const words = searchText(query).split(/\s+/).filter(Boolean);
    const key = JSON.stringify([words, year, theater, water, review]);
    const cached = recent.get(key);
    if (cached) {
      recent.delete(key);
      recent.set(key, cached);
      return cached;
    }
    const matches = [],
      mentions = [];
    for (const row of rows) {
      const { b, entry } = row;
      if (year && !b.start?.startsWith(year)) continue;
      if (theater && b.theater !== theater) continue;
      if (water === 'sea' && !b.sea) continue;
      if (water === 'ships' && !b.ships) continue;
      if (water === 'vessels' && !b.fleet) continue;
      if (review && !b.review) continue;
      if (words.length) {
        row.terms ??= entry.pack ? searchTerms(entry.pack) : search[b.id];
        if (!words.every((word) => row.terms.includes(word))) continue;
        if (!words.every((word) => row.title.includes(word))) {
          mentions.push(row);
          continue;
        }
      }
      matches.push(row);
    }
    // Rank title matches first, then group by campaign. Do this before
    // slicing so all pages and the export have the same order and counts.
    const groups = new Map();
    for (const row of matches.concat(mentions)) {
      const { campaign } = row.b;
      if (!groups.has(campaign)) groups.set(campaign, []);
      groups.get(campaign).push(row);
    }
    const result = {
      rows: [...groups.values()].flat(),
      counts: new Map([...groups].map(([name, group]) => [name, group.length])),
    };
    recent.set(key, result);
    if (recent.size > 16) recent.delete(recent.keys().next().value);
    return result;
  }
  return {
    rows,
    select,
    current: () => snapshot.length === atlas.length && snapshot.every((entry, i) => entry === atlas[i]),
  };
}

export function resultPage(rows, requested = 1) {
  const total = rows.length;
  const pages = Math.ceil(total / libraryPageSize);
  const page = Math.max(1, Math.min(requested, pages));
  const start = (page - 1) * libraryPageSize;
  const end = Math.min(start + libraryPageSize, total);
  return { page, pages, start, end, total, rows: rows.slice(start, end) };
}
