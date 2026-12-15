import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { buildSite, buildOffline } from '../scripts/build.js';
import { createAtlas } from '../src/library/catalog.js';
import { cachedLoader, createBrowserCatalog } from '../src/library/loader.js';
import { describe, searchIndex, reviewIndex } from '../src/library/metadata.js';
import { createQuality } from '../src/viewer/quality.js';
import { draft } from './fixtures.js';

function collection() {
  const one = { ...draft(), id: 'first', review: 'Check the crossing', start: '1800-01-10' };
  const two = { ...draft(), id: 'second', start: '1800-02-01' };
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
    assert.equal(files.length, 4);
    assert.doesNotMatch(js, /hidden ford|Check the crossing|François du Lac/);
    const data = {};
    for (const file of files) {
      const [, key] = path.basename(file).match(/^([a-z]+)\.[a-f0-9]{16}\.json$/);
      assert(js.includes('data/' + file.split(path.sep).join('/')));
      data[key] = file;
      const expected =
        key === 'search'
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
  assert.deepEqual(build(source), a);
  source.packs[0].review = 'Recheck the notes.';
  const b = build({ ...source, ...createAtlas(source) });
  assert.equal(a.second, b.second);
  for (const key of ['first', 'reviews', 'search']) assert.notEqual(a[key], b[key]);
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
  runInNewContext(script, {
    location: { protocol: 'file:' },
    document: { createElement: () => ({}), body: { append: (el) => scripts.push(el.src) } },
  });
  assert.deepEqual(scripts, ['local.js']);
  assert(read('single.html').includes(read(scripts[0])));
});
