import { createCompiler } from '../engine/index.js';
import { chronology, compilePublished } from './catalog.js';
import { reviewIndex, searchIndex } from './metadata.js';

// Only immutable, content-hashed JSON URLs use force-cache. A changed study
// gets a new URL while every unchanged file can reuse the browser's cache.
async function readJSON(file, cache) {
  const response = await fetch(file, { cache });
  if (!response.ok) throw Error('Could not retrieve ' + file + ' (' + response.status + ').');
  return response.json();
}

// Coalesce concurrent selections. Rejected loads are always retryable.
// Limit live compiled objects, each of which also retains the source study.
export function cachedLoader(read, capacity) {
  const cache = new Map();
  return (key) => {
    const existing = cache.get(key);
    if (existing) cache.delete(key);
    const result =
      existing ??
      Promise.resolve()
        .then(() => read(key))
        .catch((error) => {
          if (cache.get(key) === result) cache.delete(key);
          throw error;
        });
    cache.set(key, result);
    if (cache.size > capacity) cache.delete(cache.keys().next().value);
    return result;
  };
}

export function createBrowserCatalog(
  { manifests, entries, opening, packs, searchFile, reviewFile },
  extensions = new Map(),
  read = readJSON
) {
  const compile = createCompiler(extensions);
  const embedded = packs && new Map(packs.map((p) => [p.id, p]));
  // A cached HTTP error or damaged response must not poison a Retry.
  const failed = new Set();
  async function loadFile(file, parse) {
    try {
      const value = parse(await read(file, failed.has(file) ? 'reload' : 'force-cache'));
      failed.delete(file);
      return value;
    } catch (error) {
      failed.add(file);
      throw error;
    }
  }
  const studies = cachedLoader((entry) => {
    function prepare(pack) {
      if (pack?.id !== entry.id) throw Error('Unexpected study for ' + entry.id);
      return compilePublished(pack, compile, extensions);
    }
    return embedded ? prepare(embedded.get(entry.id)) : loadFile(entry.file, prepare);
  }, 6);
  const indexes = cachedLoader((key) => {
    const search = key === 'search';
    if (packs) return search ? searchIndex(packs) : reviewIndex(packs);
    return loadFile(search ? searchFile : reviewFile, (index) => {
      for (const { id, review } of entries) {
        if (search ? typeof index?.[id] !== 'string' : review && !Array.isArray(index?.[id]?.sources))
          throw Error('Incomplete index for ' + id);
      }
      return index;
    });
  }, 2);
  return {
    atlas: [...entries],
    opening,
    byStart: chronology(manifests),
    compile,
    loadStudy: (entry) => (entry.pack ? Promise.resolve(entry) : studies(entry)),
    loadSearch: () => indexes('search'),
    loadReviews: () => indexes('reviews'),
  };
}
