import { createCompiler } from '../engine/index.js';
import { chronology, compilePublished } from './catalog.js';
import { libraryPageSize, reviewChunks, reviewFields, searchIndex } from './metadata.js';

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
  const cache = new Map(),
    pending = new Map();
  return (key) => {
    // Rapid selections can evict a promise before it settles. Still share
    // that work without letting late responses displace recent selections.
    let result = cache.get(key) ?? pending.get(key);
    if (!result) {
      result = Promise.resolve().then(() => read(key));
      pending.set(key, result);
      // Remove failures from both maps in the same turn. A second caller
      // must never put a rejected promise back into the cache.
      result.then(
        () => pending.delete(key),
        () => {
          pending.delete(key);
          if (cache.get(key) === result) cache.delete(key);
        }
      );
    }
    cache.delete(key);
    cache.set(key, result);
    if (cache.size > capacity) cache.delete(cache.keys().next().value);
    return result;
  };
}

// One queue per catalogue. Overlapping filters and a full export share
// the same six download slots, including when a response is slow or fails.
function limitDownloads(read, available) {
  const waiting = [];
  return async (key) => {
    if (available) available--;
    else await new Promise((resolve) => waiting.push(resolve));
    try {
      return await read(key);
    } finally {
      if (waiting.length) waiting.shift()();
      else available++;
    }
  };
}

function validSource(source) {
  return Array.isArray(source) && source.length === 3 && source.every((part) => typeof part === 'string');
}

// Check the entire response before updating the route objects. Selections
// and the compiled-study cache keep those same references across hydration.
function populate(entries, rows) {
  const text = ['name', 'campaign', 'date', 'place'];
  const optional = ['start', 'theater'];
  const flags = ['sea', 'ships', 'fleet', 'review'];
  if (!Array.isArray(rows) || rows.length !== entries.length) throw Error('Incomplete catalogue.');
  for (const [i, row] of rows.entries()) {
    if (
      row?.id !== entries[i].id ||
      text.some((key) => typeof row[key] !== 'string') ||
      optional.some((key) => row[key] !== undefined && typeof row[key] !== 'string') ||
      flags.some((key) => typeof row[key] !== 'boolean') ||
      (row.editable !== undefined && typeof row.editable !== 'boolean')
    )
      throw Error('Unexpected catalogue entry for ' + entries[i].id);
  }
  // Never accept file paths or local pack data from a metadata response.
  const fields = [...text, ...optional, ...flags, 'editable'];
  entries.forEach((entry, i) => {
    for (const key of fields) entry[key] = rows[i][key];
  });
}

// Filtered results can span several static files. Cache by file, so a row
// on a different page or a full export can reuse even an unfinished read.
function reviewLoader(entries, files, embedded, readPack, loadFile) {
  const capacity = 16;
  if (readPack) return cachedLoader((id) => reviewFields(readPack(id)), capacity * libraryPageSize);
  const chunks = files.length === 1 ? [entries.filter((e) => e.review)] : reviewChunks(entries);
  const chunkOf = new Map();
  chunks.forEach((chunk, i) => {
    for (const { id } of chunk) chunkOf.set(id, i);
  });
  function download(i) {
    return loadFile(files[i], (index) => {
      for (const { id } of chunks[i]) {
        const note = index?.[id];
        if (
          typeof note?.review !== 'string' ||
          !Array.isArray(note.sources) ||
          !note.sources.every(validSource)
        )
          throw Error('Incomplete review for ' + id);
      }
      return index;
    });
  }
  const loadChunk = cachedLoader(embedded ? embedded.readReviews : limitDownloads(download, 6), capacity);
  return async (id) => reviewFields((await loadChunk(chunkOf.get(id)))[id]);
}

export function createBrowserCatalog(
  {
    manifests,
    entries,
    opening,
    packs,
    readPack,
    embedded,
    presets = new Map(),
    catalogFile,
    searchFile,
    reviewFile,
    reviewFiles = reviewFile ? [reviewFile] : [],
  },
  extensions = new Map(),
  read = readJSON
) {
  // Validation is synchronous and accepts only build-time registrations.
  // Each compiler captures a stable object whose code arrives on first use.
  extensions = new Map(extensions);
  for (const id of presets.keys()) extensions.set(id, {});
  const compile = createCompiler(extensions);
  const importPreset = cachedLoader(async (id) => {
    const module = await presets.get(id)();
    Object.assign(extensions.get(id), module.default);
  }, presets.size);
  const loadPreset = (id) => (presets.has(id) ? importPreset(id) : undefined);
  if (packs) {
    const byId = new Map(packs.map((p) => [p.id, p]));
    readPack = (id) => byId.get(id);
  }
  // A cached HTTP error or damaged response must not poison a Retry.
  const failed = new Set();
  async function loadFile(file, parse, dependency) {
    try {
      const [data] = await Promise.all([
        read(file, failed.has(file) ? 'reload' : 'force-cache'),
        dependency,
      ]);
      const value = await parse(data);
      failed.delete(file);
      return value;
    } catch (error) {
      failed.add(file);
      throw error;
    }
  }
  const loadCatalog = cachedLoader(
    () => catalogFile && loadFile(catalogFile, (rows) => populate(entries, rows)),
    1
  );
  let readReview;
  function loadNote(id) {
    readReview ??= reviewLoader(entries, reviewFiles, embedded, readPack, loadFile);
    return readReview(id);
  }
  const studies = cachedLoader(async (entry) => {
    async function prepare(pack) {
      if (pack?.id !== entry.id) throw Error('Unexpected study for ' + entry.id);
      if (pack.terrain?.preset) await loadPreset(pack.terrain.preset);
      return compilePublished(pack, compile, extensions);
    }
    if (embedded) {
      const pack = embedded.readBody(entry.id);
      if (entry.review) Object.assign(pack, await loadNote(entry.id));
      return prepare(pack);
    }
    return readPack ? prepare(readPack(entry.id)) : loadFile(entry.file, prepare, loadPreset(entry.id));
  }, 6);
  const loadSearch = cachedLoader(() => {
    if (embedded) return embedded.readSearch();
    if (readPack) return searchIndex(entries, ({ id }) => readPack(id));
    return loadFile(searchFile, (index) => {
      for (const { id } of entries)
        if (typeof index?.[id] !== 'string') throw Error('Incomplete index for ' + id);
      return index;
    });
  }, 1);
  return {
    atlas: [...entries],
    opening,
    byStart: chronology(manifests),
    compile,
    loadStudy: (entry) =>
      entry.pack
        ? Promise.resolve(loadPreset(entry.pack.terrain?.preset)).then(() => entry)
        : studies(entry),
    loadCatalog,
    loadSearch,
    async loadReviews(wanted = entries) {
      if (catalogFile) await loadCatalog();
      const selected = wanted.filter((e) => e.pack?.review || e.review);
      const notes = await Promise.all(
        selected.map(async ({ id, pack }) => [id, pack ? reviewFields(pack) : await loadNote(id)])
      );
      return Object.fromEntries(notes);
    },
  };
}
