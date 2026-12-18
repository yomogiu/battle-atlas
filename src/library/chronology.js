// Used by the player, library, review queue and CLI. Explicit same-day
// sequences live with their campaign. Other ties are stable by study ID.
export function chronology(manifests) {
  const order = new Map();
  for (const { sequence = {} } of manifests) {
    for (const group of Object.values(sequence)) {
      group.forEach((id, i) => order.set(id, i));
    }
  }
  return (a, b) => {
    const left = a.pack ?? a,
      right = b.pack ?? b;
    return (
      (left.start ?? '9999').localeCompare(right.start ?? '9999') ||
      (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity) ||
      a.id.localeCompare(b.id)
    );
  };
}
