// A portable roster keeps the study's source notes and the scope of its
// comparisons. Use the normalized pack, never sampled positions or actors.
export function orderOfBattleReport(pack) {
  const fields = [
    'version',
    'id',
    'name',
    'campaign',
    'start',
    'date',
    'place',
    'theater',
    'orderOfBattle',
    'accuracy',
    'review',
    'sources',
  ];
  return structuredClone(
    Object.fromEntries(fields.filter((key) => Object.hasOwn(pack, key)).map((key) => [key, pack[key]]))
  );
}
