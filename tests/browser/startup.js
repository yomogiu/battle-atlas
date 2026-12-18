import assert from 'node:assert/strict';
import path from 'node:path';
import { sample } from '../fixtures.js';

export async function exerciseStartup(browser, dir) {
  const root = 'https://atlas.test/battle-atlas/';
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [],
    requests = [];
  const chunks = (key) => requests.filter((file) => file.startsWith('chunks/' + key + '-'));
  const shelf = 'battle-atlas:pack:1:';
  const drafts = 100;
  let releaseRoster;
  const holdRoster = () =>
    new Promise((resolve) => {
      releaseRoster = resolve;
    });
  let delayed = holdRoster();
  let failCatalog = false;
  let failPreset = false;
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.addInitScript(
      ({ shelf, sample, drafts }) => {
        if (location.hash.startsWith('#saved-')) {
          window.accessedDatabase = false;
          Object.defineProperty(window, 'indexedDB', {
            get() {
              window.accessedDatabase = true;
              throw new DOMException('A private study must not need the terrain database');
            },
          });
        }
        for (let i = 0; i < drafts; i++) {
          const id = 'saved-' + i;
          const pack = { ...sample, id, name: 'Saved ' + i };
          if (i === 2) pack.terrain = { preset: 'valmy' };
          localStorage.setItem(shelf + id, JSON.stringify(pack));
        }
        window.draftReads = [];
        const read = Storage.prototype.getItem;
        Storage.prototype.getItem = function (key) {
          if (key.startsWith(shelf)) window.draftReads.push(key.slice(shelf.length));
          return read.call(this, key);
        };
      },
      { shelf, sample, drafts }
    );
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const file = url.slice(root.length).split('?')[0];
      requests.push(file);
      if (file.startsWith('chunks/roster-')) await delayed;
      if (failPreset && file.startsWith('chunks/bastille-')) return route.fulfill({ status: 503 });
      if (failCatalog && file.startsWith('data/catalog.')) {
        failCatalog = false;
        return route.fulfill({ status: 503 });
      }
      return route.fulfill({ path: path.join(dir, file) });
    });
    const reads = () => page.evaluate(() => window.draftReads);
    const start = async (hash) => {
      await page.mouse.move(1, 1);
      requests.length = 0;
      // Vary the document URL too. A fragment-only navigation reuses the
      // previous player, including its in-memory catalogue and draft list.
      await page.goto(root + 'index.html?case=' + hash.slice(1).split('/')[0] + hash);
      await page.waitForSelector('#eventName:not(:empty)');
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('#plan').count(), 0);
      for (const key of ['library', 'guide', 'roster', 'editor']) assert.deepEqual(chunks(key), []);
      assert(!requests.some((f) => f.endsWith('.ttf') || f.startsWith('local.js')));
      assert.deepEqual(
        await page.evaluate(() =>
          [...document.fonts]
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family)
            .sort()
        ),
        ['DM', 'Jersey']
      );
    };
    await start('#concord/0');
    assert.equal(requests.filter((f) => f.endsWith('.woff2')).length, 2);
    assert.deepEqual(await reads(), []);
    assert.deepEqual(chunks('valmy'), []);
    assert.deepEqual(chunks('bastille'), []);
    assert.equal(requests.filter((f) => f.startsWith('data/')).length, 1);
    assert.equal(requests.filter((f) => f.endsWith('.js')).length, 2);

    // A late roster import must not undo a switch back to Story.
    const requested = page.waitForRequest('**/chunks/roster-*.js');
    await page.click('#rosterTab');
    await requested;
    await page.click('#storyTab');
    const received = page.waitForEvent('requestfinished', (r) => r.url().includes('/chunks/roster-'));
    releaseRoster();
    await received;
    const guideReady = page.waitForEvent('requestfinished', (r) => r.url().includes('/chunks/guide-'));
    await page.hover('#guide');
    await guideReady;
    assert.equal(await page.isVisible('#manual'), false);
    await page.click('#guide');
    await page.waitForSelector('#manual[open] #notes');
    await page.click('#dismiss');
    await page.waitForSelector('#sceneReplay');
    assert.equal(await page.locator('#content .row').count(), 0);
    await page.click('#rosterTab');
    await page.waitForSelector('#content .row');
    assert.equal(chunks('roster').length, 1);
    assert.equal(chunks('guide').length, 1);
    const catalogReady = page.waitForEvent('requestfinished', (r) => r.url().includes('/data/catalog.'));
    await page.hover('#battles');
    await catalogReady;
    assert.equal(await page.isVisible('#battleMenu'), false);
    assert.deepEqual(await reads(), []);

    failCatalog = true;
    await start('#saved-2/0');
    assert.equal(await page.title(), 'Saved 2 · Battle Atlas');
    assert.deepEqual(await reads(), ['saved-2']);
    assert.equal(chunks('valmy').length, 1);
    assert.deepEqual(chunks('bastille'), []);
    assert(!requests.some((f) => f.startsWith('data/')));
    await page.click('#battles');
    await page.click('#battleMenu .viewStatus button');
    await page.waitForSelector('#libraryList[aria-busy="false"] .menuRow');
    assert.equal(chunks('library').length, 1);
    assert.equal(requests.filter((f) => f.startsWith('data/catalog.')).length, 2);
    await page.click('#newStudy');
    await page.waitForSelector('#workshop[open] #plan');
    assert.equal(await page.locator('#workBase option[value^="saved-"]').count(), drafts);
    assert.deepEqual(chunks('bastille'), []);
    assert.equal((await reads()).length, drafts);
    assert.equal(new Set(await reads()).size, drafts);

    // A newly imported preset must be ready for both the plan and playback.
    // No navigation to the published Bastille study should be necessary.
    const imported = {
      ...sample,
      id: 'imported-plan',
      name: 'Imported plan',
      terrain: { preset: 'bastille' },
    };
    await page.setInputFiles('#filePack', {
      name: 'preset.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(imported)),
    });
    await page.waitForFunction(
      () =>
        document.querySelector('#result').textContent.includes('Opened Imported plan') &&
        !document.querySelector('#plan').inert
    );
    assert.equal(chunks('bastille').length, 1);
    await page.click('#previewPack');
    await page.waitForFunction(() => document.title === 'Imported plan · Battle Atlas');
    assert.equal(chunks('bastille').length, 1);
    assert.equal(await page.evaluate(() => window.accessedDatabase), false);

    // A failed module preload and import must allow an explicit retry.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
    });
    requests.length = 0;
    failPreset = true;
    await page.goto(root + 'index.html?case=data-saver#bastille/0');
    await page.waitForSelector('#retryStudy');
    const failed = chunks('bastille').length;
    assert(failed > 0);
    failPreset = false;
    await page.click('#retryStudy');
    await page.waitForSelector('#eventName:not(:empty)');
    assert.equal(chunks('bastille').length, failed + 1);
    assert.deepEqual(chunks('valmy'), []);

    // With data saver, neither keyboard focus nor a deliberate hover
    // should fetch the collection. An actual click still works.
    await page.hover('#battles');
    await page.focus('#battles');
    await page.waitForTimeout(150);
    assert.deepEqual(chunks('library'), []);
    assert(!requests.some((f) => f.startsWith('data/catalog.')));
    assert.deepEqual(await reads(), []);
    await page.click('#battles');
    await page.waitForSelector('#libraryList[aria-busy="false"] .menuRow');
    assert.equal(chunks('library').length, 1);
    await page.click('#battles');

    // The short loading message and the full roster need different label
    // positions. Let the placeholder paint before releasing the request.
    const paint = () =>
      page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('#panel.folded');
    await page.click('#collapse');
    delayed = holdRoster();
    await page.click('#rosterTab');
    await page.waitForSelector('#content .viewStatus');
    await paint();
    const pendingHeight = await page.locator('#panel').evaluate((el) => el.offsetHeight);
    releaseRoster();
    await page.waitForSelector('#content .row');
    await paint();
    const layout = await page.evaluate(() => {
      const panel = document.querySelector('#panel').getBoundingClientRect();
      const overlaps = [...document.querySelectorAll('#labels [data-id]')].filter((tag) => {
        const rect = tag.getBoundingClientRect();
        return (
          getComputedStyle(tag).visibility === 'visible' &&
          rect.left < panel.right &&
          rect.top < panel.bottom
        );
      });
      return { height: panel.height, overlaps: overlaps.map((tag) => tag.dataset.id) };
    });
    assert(layout.height > pendingHeight);
    assert.deepEqual(layout.overlaps, []);
    assert.deepEqual(errors, []);
    console.log(
      'PASS deferred features, interrupted roster, retries, 100 drafts, preset import and data saver'
    );
  } finally {
    releaseRoster();
    await page.close();
  }
}
