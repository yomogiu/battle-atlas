// A single public terrain frame per installation. Never wait for storage
// on the path to first paint. Sandboxed or private browsers can deny an
// open or abort a transaction, which simply leaves the normal renderer.
const limit = 9 * 1024 * 1024;

function access(mode, run) {
  let request;
  try {
    request = indexedDB.open('battle-atlas-terrain', 1);
  } catch {
    return;
  }
  request.onupgradeneeded = () => request.result.createObjectStore('openings');
  request.onsuccess = () => {
    const db = request.result;
    try {
      run(db.transaction('openings', mode).objectStore('openings'));
    } catch {
      // A closed or incompatible store is a cache miss.
    } finally {
      db.close();
    }
  };
}

export function openingFrame(id, step, version) {
  const slot = new URL('.', document.baseURI).pathname;
  const marker = 'battle-atlas:terrain:' + slot;
  let stored;
  // Only open a database at startup after a previous write succeeded.
  // A stale marker is harmless. Check the record's version independently.
  try {
    if (localStorage.getItem(marker) === version) {
      access('readonly', (store) => {
        const request = store.get(slot);
        request.onsuccess = () => {
          if (request.result?.version === version) stored = request.result;
        };
      });
    }
  } catch {
    return;
  }
  return {
    id,
    step,
    read(key) {
      if (stored?.key !== JSON.stringify(key)) return;
      const [w, h] = key;
      const { pixels, depth } = stored;
      if (
        pixels instanceof Uint32Array &&
        depth instanceof Float32Array &&
        pixels.buffer.byteLength === w * h * 4 &&
        pixels.length === w * h &&
        depth.length === w * h &&
        pixels.byteLength + depth.buffer.byteLength <= limit
      )
        return { pixels, depth, w, h };
    },
    save(key, { pixels, depth }) {
      if (pixels.byteLength + depth.buffer.byteLength > limit) return;
      const write = () =>
        access('readwrite', (store) => {
          store.put({ version, key: JSON.stringify(key), pixels, depth }, slot);
          store.transaction.oncomplete = () => {
            try {
              localStorage.setItem(marker, version);
            } catch {
              // Storage can be disabled or full independently of IndexedDB.
            }
          };
        });
      if (globalThis.requestIdleCallback) requestIdleCallback(write);
      else setTimeout(write, 0);
    },
  };
}
