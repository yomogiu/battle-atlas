// The key is stable across versions. The compiler upgrades old entries in
// memory. We replace a stored file only when the user explicitly saves it.
const shelf = 'battle-atlas:pack:1:';

export function loadSaved(storage, compile, bundled) {
  const saved = [];
  for (const key of Object.keys(storage)
    .filter((k) => k.startsWith(shelf))
    .sort()) {
    try {
      const battle = compile(storage.getItem(key));
      if (key === shelf + battle.id && !bundled.has(battle.id)) saved.push({ ...battle, local: true });
    } catch {
      /* Isolate an unreadable entry so the rest of the library can load. */
    }
  }
  return saved;
}

export function saveDraft(storage, battle) {
  storage.setItem(shelf + battle.id, JSON.stringify(battle.pack));
}

export function saveBatch(storage, battles) {
  const written = [];
  try {
    for (const battle of battles) {
      const key = shelf + battle.id;
      if (storage.getItem(key) !== null) throw Error('Duplicate study ' + battle.id);
      saveDraft(storage, battle);
      written.push(key);
    }
  } catch (error) {
    for (const key of written) storage.removeItem(key);
    throw error;
  }
}
