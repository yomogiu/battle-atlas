import { loadSaved, loadSavedStudy } from './storage.js';

// Saved entries must be addressable by a deep link before the editor opens.
// The form, planning map and draft state are only needed on the first edit.
export function prepareWorkshop(options) {
  const { atlas, compile } = options;
  const bundled = new Set(atlas.map((b) => b.id));
  let editor,
    restored = false;
  return {
    findSaved(id) {
      if (restored) return;
      try {
        const study = loadSavedStudy(localStorage, id, compile, bundled);
        if (study) atlas.push(study);
        return study;
      } catch {
        /* Access to localStorage itself may be disabled in a file viewer. */
      }
    },
    restoreAll() {
      if (restored) return;
      restored = true;
      try {
        const known = new Set(atlas.map((b) => b.id));
        atlas.push(...loadSaved(localStorage, compile, known));
      } catch {
        /* Import and export still work without browser storage. */
      }
    },
    get preview() {
      return editor?.preview;
    },
    async load() {
      const { createWorkshop } = await import('./editor.js');
      return (editor ??= createWorkshop({ ...options, bundled }));
    },
  };
}
