import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { buildArchive, buildSite, buildOffline } from '../scripts/build.js';
import { createAtlas } from '../src/library/catalog.js';
import { cachedLoader, createBrowserCatalog } from '../src/library/loader.js';
import {
  describe,
  libraryPageSize,
  searchIndex,
  reviewIndex,
  reviewChunks,
} from '../src/library/metadata.js';
import { embeddedReaders } from '../src/library/embedded.js';
import { createQuality } from '../src/viewer/quality.js';
import { draft } from './fixtures.js';

function collection() {
  const one = { ...draft(), id: 'first', review: 'Check the crossing', start: '1800-01-10' };
  const two = { ...draft(), id: 'second', start: '1800-02-01' };
  one.sources = [['First map', 'https://example.org/first', 'The crossing']];
  two.sources = [['Second map', 'https://example.org/second', 'The ford']];
  two.orderOfBattle.sides[0].commanders = ['François du Lac'];
  two.scenes[0].why = 'Look for the hidden ford.';
  const source = { manifests: [], packs: [one, two], modules: new Map() };
  return { ...source, ...createAtlas(source) };
}

test('a web build keeps full text out of startup and changes only affected data URLs', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-build-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function build(catalog) {
    buildSite(catalog, dir);
    const files = readdirSync(path.join(dir, 'data'), { recursive: true }).filter((f) =>
      f.endsWith('.json')
    );
    const js = readFileSync(path.join(dir, 'atlas.js'), 'utf8');
    const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.equal(files.length, 5);
    assert.doesNotMatch(js + html, /hidden ford|Check the crossing|François du Lac/);
    assert(!js.includes(catalog.atlas[0].name));
    const data = {};
    for (const file of files) {
      const [, key] = path.basename(file).match(/^([a-z]+)\.[a-f0-9]{16}\.json$/);
      assert(html.includes(path.basename(file, '.json')));
      data[key] = file;
      const expected =
        key === 'catalog'
          ? JSON.parse(JSON.stringify(catalog.atlas.map(describe)))
          : key === 'search'
            ? searchIndex(catalog.packs)
            : key === 'reviews'
              ? reviewIndex(catalog.packs)
              : catalog.packs.find((p) => p.id === key);
      assert.deepEqual(JSON.parse(readFileSync(path.join(dir, 'data', file))), expected);
    }
    return data;
  }
  const source = collection();
  const a = build(source);
  const player = readFileSync(path.join(dir, 'atlas.js'), 'utf8');
  const chunks = path.join(dir, 'chunks');
  const files = readdirSync(chunks);
  const editor = files.find((name) => name.startsWith('editor-'));
  const shared = files.find((name) => name.startsWith('chunk-') && player.includes(name));
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert(editor && shared);
  assert(html.includes('chunks/' + shared));
  assert(!html.includes(editor));
  assert.doesNotMatch(html, /id="plan"|id="workshop"/);
  assert.match(readFileSync(path.join(chunks, editor), 'utf8'), /Open JSON/);
  assert.deepEqual(
    readdirSync(path.join(dir, 'fonts'))
      .filter((file) => !file.endsWith('.txt'))
      .sort(),
    ['dm.woff2', 'jersey.woff2']
  );
  const links = [];
  runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1], {
    location: { protocol: 'https:', hash: '#second/1' },
    document: {
      readyState: 'loading',
      createElement: () => ({}),
      head: { append: (link) => links.push(link) },
      addEventListener() {},
    },
  });
  assert.deepEqual(
    links.filter((l) => l.as === 'fetch').map((l) => l.href),
    ['data/' + a.second.split(path.sep).join('/')]
  );
  assert.equal(links.filter((l) => l.rel === 'modulepreload').length, 2);
  writeFileSync(path.join(chunks, 'editor-OLDHASH1.js'), '');
  writeFileSync(path.join(chunks, 'first-atlas-OLDHASH1.js'), '');
  writeFileSync(path.join(chunks, 'vendor-OLDHASH1.js'), '');
  assert.deepEqual(build(source), a);
  assert.deepEqual(readdirSync(chunks).sort(), [...files, 'vendor-OLDHASH1.js'].sort());
  source.packs[0].review = 'Recheck the notes.';
  const b = build({ ...source, ...createAtlas(source) });
  assert.equal(readFileSync(path.join(dir, 'atlas.js'), 'utf8'), player);
  assert.equal(a.catalog, b.catalog);
  assert.equal(a.second, b.second);
  for (const key of ['first', 'reviews', 'search']) assert.notEqual(a[key], b[key]);
});

test('route-only entries open immediately and a broken catalogue cannot corrupt cached selections', async () => {
  const { atlas, manifests, packs } = collection();
  const entries = atlas.map(({ id }) => ({ id, file: id + '.json' }));
  const rows = atlas.map(describe);
  const calls = [];
  let response = [rows[0], { ...rows[1], id: 'wrong' }];
  const catalog = createBrowserCatalog(
    { entries, manifests, catalogFile: 'catalog' },
    undefined,
    (file, cache) => {
      calls.push([file, cache]);
      return file === 'catalog' ? response : packs[0];
    }
  );
  const selected = await catalog.loadStudy(entries[0]);
  assert.deepEqual(calls, [['first.json', 'force-cache']]);
  const pending = catalog.loadCatalog();
  assert.equal(catalog.loadCatalog(), pending);
  await assert.rejects(pending, /Unexpected catalogue/);
  assert.equal(entries[0].name, undefined);
  response = [{ ...rows[0], file: 'untrusted', pack: {} }, rows[1]];
  await catalog.loadCatalog();
  await catalog.loadCatalog();
  assert.equal(entries[0].file, 'first.json');
  assert.equal(entries[0].pack, undefined);
  assert.equal(entries[0].name, selected.name);
  assert.equal(await catalog.loadStudy(catalog.atlas[0]), selected);
  assert.deepEqual(calls.slice(1), [
    ['catalog', 'force-cache'],
    ['catalog', 'reload'],
  ]);
});

test('preset code is shared only when requested and local copies never run published choreography', async () => {
  const { manifests, packs } = collection();
  packs[0].terrain = { preset: 'first' };
  const entries = packs.map(({ id }) => ({ id }));
  let loads = 0,
    prepared = 0;
  const first = {
    build: () => ({ terrain: () => 0 }),
    prepare: () => prepared++,
  };
  const presets = new Map([
    [
      'first',
      async () => {
        if (++loads === 1) throw Error('Unavailable');
        return { default: first };
      },
    ],
    ['other', () => assert.fail('Unexpected preset')],
  ]);
  const catalog = createBrowserCatalog({ entries, manifests, presets, packs });
  const local = catalog.compile({ ...packs[0], id: 'copy' });
  await catalog.loadStudy(entries[1]);
  assert.equal(loads, 0);
  await assert.rejects(catalog.loadStudy(entries[0]), /Unavailable/);
  const [published, copy] = await Promise.all([catalog.loadStudy(entries[0]), catalog.loadStudy(local)]);
  assert.equal(loads, 2);
  assert.equal(prepared, 1);
  assert.equal(copy, local);
  assert.equal(copy.build().terrain(), 0);
  assert.equal(published.build().terrain(), 0);
});

test('study and index loads are independent, coalesced, validated and retryable', async () => {
  const { atlas, manifests, packs } = collection();
  const entries = atlas.map((b) => ({ ...describe(b), file: b.id + '.json' }));
  const files = {
    'first.json': packs[1],
    'second.json': packs[1],
    text: searchIndex(packs),
    notes: reviewIndex(packs),
  };
  const calls = [],
    policies = [];
  const catalog = createBrowserCatalog(
    { entries, manifests, searchFile: 'text', reviewFile: 'notes' },
    new Map(),
    (file, policy) => {
      calls.push(file);
      policies.push(policy);
      return files[file];
    }
  );
  assert.deepEqual(calls, []);
  const first = catalog.loadStudy(entries[0]);
  assert.equal(first, catalog.loadStudy(entries[0]));
  await assert.rejects(first, /Unexpected study/);
  files['first.json'] = packs[0];
  const loaded = await catalog.loadStudy(entries[0]);
  assert.deepEqual(loaded.pack, packs[0]);
  assert.equal(await catalog.loadStudy(entries[0]), loaded);
  assert.equal(await catalog.loadStudy(loaded), loaded);
  assert.deepEqual(calls, ['first.json', 'first.json']);
  assert.match((await catalog.loadSearch()).second, /francois du lac/);
  assert.match((await catalog.loadSearch()).second, /hidden ford/);
  assert.equal((await catalog.loadReviews()).first.review, packs[0].review);
  assert.deepEqual(calls, ['first.json', 'first.json', 'text', 'notes']);
  assert.deepEqual(policies, ['force-cache', 'reload', 'force-cache', 'force-cache']);
});

test('reading recent studies refreshes their place in the bounded cache', async () => {
  const read = cachedLoader((id) => ({ id }), 2);
  const a = await read('a'),
    b = await read('b');
  assert.equal(a, await read('a'));
  await read('c');
  assert.equal(a, await read('a'));
  assert.notEqual(b, await read('b'));
});

function reviews(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: 'practice-' + i,
    review: 'Note ' + i,
    sources: [['Title', 'https://example.org/', 'Scope']],
  }));
}

test('review files cover one initial page and pairs of later pages, skipping unreviewed studies', () => {
  const source = reviews(3 * libraryPageSize + 1);
  const chunks = reviewChunks([{ id: 'no-note' }, ...source]);
  assert.deepEqual(
    chunks.map((chunk) => chunk.length),
    [libraryPageSize, 2 * libraryPageSize, 1]
  );
  assert.deepEqual(chunks.flat(), source);
  assert.deepEqual(reviewChunks([{ id: 'no-note' }]), []);
});

test('editing one note replaces just its review file and preserves other cached files', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-pages-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const packs = reviews(libraryPageSize + 1).map((p) => ({ ...draft(), ...p }));
  packs.push({ ...draft(), id: 'no-note' });
  const source = { packs, manifests: [], modules: new Map() };
  function build() {
    const catalog = { ...source, ...createAtlas(source) };
    buildSite(catalog, dir);
    const data = path.join(dir, 'data');
    const files = readdirSync(data).filter((name) => name.startsWith('reviews.'));
    assert.equal(files.length, 2);
    const chunks = reviewChunks(catalog.atlas.map((b) => b.pack));
    const indexes = files.map((file) => JSON.parse(readFileSync(path.join(data, file))));
    for (const chunk of chunks) {
      const index = indexes.find((part) => Object.hasOwn(part, chunk[0].id));
      assert.deepEqual(index, reviewIndex(chunk));
    }
    return files;
  }
  const first = build();
  packs[0].review += ' Changed.';
  const next = build();
  assert.equal(next.filter((name) => first.includes(name)).length, 1);
});

test('a damaged source link can be retried before the review is shown or exported', async () => {
  const [note] = reviews(1);
  const entries = [{ id: note.id, review: true }];
  const read = (_, policy) => reviewIndex([policy === 'reload' ? note : { ...note, sources: [null] }]);
  const { loadReviews } = createBrowserCatalog(
    { entries, manifests: [], reviewFiles: ['file'] },
    new Map(),
    read
  );
  await assert.rejects(loadReviews(), /Incomplete review/);
  assert.deepEqual(await loadReviews(), reviewIndex([note]));
});

test('a catalogue of individual packs reads only matching reviews once per cache entry', async () => {
  const packs = reviews(3 * libraryPageSize);
  const entries = packs.map(({ id }) => ({ id, review: true }));
  const reads = [];
  const { loadReviews } = createBrowserCatalog({
    entries,
    manifests: [],
    readPack(id) {
      reads.push(id);
      return packs.find((p) => p.id === id);
    },
  });
  const subset = [entries.at(-1), entries[1]];
  await loadReviews(subset);
  await loadReviews(subset.toReversed());
  assert.deepEqual(
    reads,
    subset.map(({ id }) => id)
  );
});

test('a filtered review page shares downloads and a full export checks every missing file', async () => {
  const source = reviews(16 * libraryPageSize);
  const entries = source.map(({ id }) => ({ id, review: true }));
  const chunks = reviewChunks(source);
  const reviewFiles = chunks.map((_, i) => 'file-' + i);
  const calls = [];
  let active = 0,
    peak = 0;
  const { loadReviews } = createBrowserCatalog(
    { entries, manifests: [], reviewFiles },
    new Map(),
    async (file, policy) => {
      calls.push([file, policy]);
      peak = Math.max(peak, ++active);
      await new Promise((done) => setImmediate(done));
      active--;
      if (file === 'file-1' && policy !== 'reload') return {};
      return reviewIndex(chunks[reviewFiles.indexOf(file)]);
    }
  );
  const local = { ...source[0], id: 'local', pack: { ...source[0], review: 'Saved draft' } };
  assert.equal((await loadReviews([local])).local.review, 'Saved draft');
  assert.deepEqual(calls, []);
  const subset = [entries.at(-1), entries[1], entries[0]];
  const [a, b] = await Promise.all([loadReviews(subset), loadReviews([entries[0]])]);
  assert.deepEqual(
    Object.keys(a),
    subset.map((e) => e.id)
  );
  assert.deepEqual(a[entries[0].id], b[entries[0].id]);
  assert.deepEqual(
    calls.map(([file]) => file),
    [reviewFiles.at(-1), reviewFiles[0]]
  );
  await assert.rejects(loadReviews(), /Incomplete review/);
  assert.deepEqual(await loadReviews(), reviewIndex(source));
  assert.equal(peak, 6);
  assert.equal(calls.length, chunks.length + 1);
  assert.deepEqual(
    calls.filter(([, policy]) => policy === 'reload'),
    [['file-1', 'reload']]
  );
});

test('overlapping filters share one request limit and release their slots', async () => {
  const source = reviews(20 * libraryPageSize);
  const entries = source.map(({ id }) => ({ id, review: true }));
  const chunks = reviewChunks(source);
  const reviewFiles = chunks.map((_, i) => String(i));
  let peak = 0,
    active = 0,
    reads = 0;
  const { loadReviews } = createBrowserCatalog(
    { entries, manifests: [], reviewFiles },
    new Map(),
    async (file) => {
      reads++;
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setImmediate(resolve));
      active--;
      return reviewIndex(chunks[Number(file)]);
    }
  );
  await Promise.all([
    loadReviews(entries.slice(0, 10 * libraryPageSize)),
    loadReviews(entries.slice(8 * libraryPageSize)),
  ]);
  assert.equal(active, 0);
  assert.equal(peak, 6);
  assert.equal(reads, chunks.length);
});

test('the review cache evicts a cold file after 16 files while preserving a recent one', async () => {
  const source = reviews(32 * libraryPageSize);
  const entries = source.map(({ id }) => ({ id, review: true }));
  const chunks = reviewChunks(source);
  const reviewFiles = chunks.map((_, i) => String(i));
  const calls = [];
  const { loadReviews } = createBrowserCatalog(
    { entries, manifests: [], reviewFiles },
    new Map(),
    (file) => {
      calls.push(file);
      return reviewIndex(chunks[Number(file)]);
    }
  );
  const read = (i) => loadReviews([chunks[i][0]]);
  for (let i = 0; i < 16; i++) await read(i);
  await read(0);
  await read(16);
  await read(0);
  await read(1);
  assert.deepEqual(calls, [...reviewFiles, '1']);
});

test('offline search and review share compressed data with playback without decoding unrelated studies', async () => {
  const source = collection();
  const { atlas, manifests, packs } = source;
  const readers = embeddedReaders(buildArchive(source));
  const reads = [];
  const embedded = {
    readBody(id) {
      reads.push(id);
      return readers.readBody(id);
    },
    readReviews(i) {
      reads.push('reviews-' + i);
      return readers.readReviews(i);
    },
    readSearch() {
      reads.push('search');
      return readers.readSearch();
    },
  };
  const catalog = createBrowserCatalog({ manifests, entries: atlas.map(describe), embedded });
  assert.deepEqual(await catalog.loadSearch(), searchIndex(packs));
  await catalog.loadSearch();
  assert.deepEqual(reads, ['search']);
  assert.deepEqual(await catalog.loadReviews(), reviewIndex(packs));
  await catalog.loadReviews();
  assert.deepEqual(reads, ['search', 'reviews-0']);
  for (const [i, entry] of catalog.atlas.entries()) {
    const { pack } = await catalog.loadStudy(entry);
    assert.equal(JSON.stringify(pack), JSON.stringify(packs[i]));
  }
  assert.deepEqual(reads, ['search', 'reviews-0', 'first', 'second']);
});

test('a slow download is shared even after other selections fill the cache', async () => {
  const calls = [];
  let finish;
  const slow = new Promise((resolve) => {
    finish = resolve;
  });
  const load = cachedLoader((key) => {
    calls.push(key);
    return key === 'slow' ? slow : key;
  }, 1);
  const pending = load('slow');
  await load('other');
  assert.equal(load('slow'), pending);
  const latest = load('latest');
  finish('done');
  assert.equal(await pending, 'done');
  assert.equal(load('latest'), latest);
  assert.deepEqual(calls, ['slow', 'other', 'latest']);
});

test('a request during rejection cleanup cannot poison the next retry', async () => {
  let reads = 0;
  const load = cachedLoader(() => {
    if (++reads === 1) throw Error('Temporary failure');
    return 'ready';
  }, 1);
  const first = load('study');
  // Request again as the failure propagates through the promise chain.
  await Promise.resolve();
  await Promise.resolve();
  const [initial] = await Promise.allSettled([first, load('study')]);
  assert.equal(initial.status, 'rejected');
  assert.equal(await load('study'), 'ready');
  assert.equal(reads, 2);
});

test('embedded studies, search and review work offline and compile only on selection', async () => {
  const { atlas, manifests, packs } = collection();
  let prepared = 0;
  const extensions = new Map(
    atlas.map((b) => [
      b.id,
      {
        prepare() {
          prepared++;
        },
      },
    ])
  );
  const catalog = createBrowserCatalog({ entries: atlas.map(describe), manifests, packs }, extensions, () =>
    assert.fail('network access')
  );
  assert.deepEqual(await catalog.loadSearch(), searchIndex(packs));
  assert.deepEqual(await catalog.loadReviews(), reviewIndex(packs));
  assert.equal(prepared, 0);
  await catalog.loadStudy(catalog.atlas[1]);
  await catalog.loadStudy(catalog.atlas[1]);
  assert.equal(prepared, 1);
});

test('the offline player decodes individual studies on demand and reuses its indexes', async () => {
  const { atlas, manifests, packs } = collection();
  const reads = [];
  const catalog = createBrowserCatalog({
    manifests,
    entries: atlas.map(describe),
    readPack(id) {
      reads.push(id);
      return packs.find((p) => p.id === id);
    },
  });
  assert.deepEqual(reads, []);
  const study = await catalog.loadStudy(catalog.atlas[1]);
  assert.equal(study, await catalog.loadStudy(catalog.atlas[1]));
  assert.deepEqual(reads, ['second']);
  const search = await catalog.loadSearch();
  assert.deepEqual(search, searchIndex(packs));
  assert.equal(search, await catalog.loadSearch());
  assert.deepEqual(reads, ['second', 'first', 'second']);
  assert.deepEqual(await catalog.loadReviews(), reviewIndex(packs));
  assert.deepEqual(reads, ['second', 'first', 'second', 'first']);
});

test('adaptive playback waits for sustained load, recovers slowly and preserves paused detail', () => {
  const q = createQuality();
  const size = () => q.pixelSize(1280, 800, true, false);
  const rest = () => q.pixelSize(1280, 800, false, false);
  const normal = size();
  assert.equal(normal, rest());
  assert.equal(createQuality({ deviceMemory: 0 }).reduced, false);
  assert(createQuality({ hardwareConcurrency: 4 }).reduced);
  assert(createQuality({ deviceMemory: 2 }).reduced);
  for (let i = 0; i < 4; i++) assert(!q.sample(35));
  assert.equal(size(), normal);
  assert(q.sample(35));
  assert(size() > normal);
  assert.equal(rest(), normal);
  for (let i = 0; i < 59; i++) assert(!q.sample(8));
  assert(q.sample(8));
  assert.equal(size(), normal);
  assert(q.pixelSize(1280, 800, true, true) > normal);
  assert((7680 * 4320) / q.pixelSize(7680, 4320, false, false) ** 2 <= 1100001);
});

// Exercise the protocol switch without requiring file navigation privileges.
// The offline browser suite runs the same embedded JS with networking disabled.
test('opening the site from disk selects the standalone player', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-disk-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = collection();
  buildSite(source, dir);
  buildOffline(path.join(dir, 'single.html'), undefined, source);
  const read = (name) => readFileSync(path.join(dir, name), 'utf8');
  const [, script] = read('index.html').match(/<script>([\s\S]+?)<\/script>/);
  const scripts = [];
  let ready;
  runInNewContext(script, {
    location: { protocol: 'file:' },
    document: {
      readyState: 'loading',
      createElement: () => ({}),
      body: { append: (el) => scripts.push(el.src) },
      addEventListener(event, callback) {
        assert.equal(event, 'DOMContentLoaded');
        ready = callback;
      },
    },
  });
  assert.deepEqual(scripts, []);
  ready();
  assert.deepEqual(scripts, ['local.js']);
  assert(read('single.html').includes(read(scripts[0])));
});
