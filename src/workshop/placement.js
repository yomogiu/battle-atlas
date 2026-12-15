// Edit a private copy and validate continuity before replacing the draft.
// Moving the starting position and moving a scene endpoint have different
// consequences for arrivals and for the start of a subsequent custom path.
export function placeFormation(compile, working, { chapter, unitId, initial, pos }) {
  const draft = structuredClone(working),
    s = draft.scenes[chapter];
  const u = draft.orderOfBattle.sides.flatMap((side) => side.units).find((u) => u.id === unitId);
  const b = compile(draft),
    before = b.sides.flatMap((side) => side.units).find((q) => q.id === unitId).pos[chapter - 1];
  if (initial) {
    u.at = pos;
    delete u.location;
    for (let item of draft.scenes) {
      if (item.enter?.[unitId]) {
        delete item.enter[unitId];
        break;
      }
      if (item.move?.[unitId] || item.paths?.[unitId] || item.exit?.includes(unitId)) break;
    }
  } else {
    if (s.exit?.includes(unitId)) s.exit = s.exit.filter((k) => k !== unitId);
    if (s.paths?.[unitId]) {
      const end = s.paths[unitId].at(-1);
      [end[1], end[2]] = pos;
    } else if (!chapter && u.at == null) {
      u.at = pos;
      if (s.enter) delete s.enter[unitId];
    } else {
      const key = !chapter || before ? 'move' : 'enter';
      (s[key] ??= {})[unitId] = pos;
    }
    if (s.locations) delete s.locations[unitId];
  }
  // Connect a hand-authored next path to its new starting position.
  for (let item of draft.scenes.slice(initial ? 0 : chapter + 1)) {
    if (item.paths?.[unitId]) {
      const start = item.paths[unitId][0];
      [start[1], start[2]] = pos;
      break;
    }
    if (item.move?.[unitId] || item.enter?.[unitId] || item.exit?.includes(unitId)) break;
  }
  return compile(draft).pack;
}
