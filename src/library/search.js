function searchText(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’‘'ʼ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/ø/g, 'o')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[–—‑-]/g, ' ');
}
function rosterMatches(entries, words) {
  if (!words.length) return [];
  return entries.flatMap(({ name, role }, i) => {
    const text = searchText(name + ' ' + role);
    return words.every((w) => text.includes(w)) ? [i] : [];
  });
}

export { rosterMatches, searchText };

export function unitTerms(u, side) {
  return searchText(
    [
      u.name,
      u.short,
      u.note,
      u.kind,
      u.commandNote,
      ...(u.commanders ?? []),
      side?.name,
      side?.label,
      side?.commandNote,
      ...(side?.commanders ?? []),
    ].join(' ')
  );
}
export const formatUnit = (u) => u.short || u.name;
