import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { libraryPageSize, reviewChunks } from '../../src/library/metadata.js';

export async function exerciseLibrary(browser, dir, catalog) {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const root = 'https://atlas.test/battle-atlas/';
  const requests = [],
    errors = [],
    downloads = [];
  const reviewFiles = () => requests.filter((f) => f.startsWith('data/reviews.'));
  const ready = () => page.waitForSelector('#libraryList[aria-busy="false"] .menuRow');
  const rowIds = async () => {
    const positions = await page.locator('.menuRow').evaluateAll((rows) => rows.map((r) => r.dataset.i));
    return positions.map((i) => catalog.atlas[i].id);
  };
  let delayed,
    resume,
    fail = false;
  function delayNext() {
    delayed = new Promise((resolve) => {
      resume = resolve;
    });
    return page.waitForRequest('**/data/reviews.*.json');
  }
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('download', (file) => downloads.push(file));
  try {
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const file = url.slice(root.length).split('?')[0];
      requests.push(file);
      if (file.startsWith('data/reviews.')) {
        if (fail) {
          fail = false;
          return route.fulfill({ status: 503 });
        }
        if (delayed) {
          const slow = delayed;
          delayed = null;
          await slow;
        }
      }
      return route.fulfill({ path: path.join(dir, file) });
    });
    await page.goto(root + 'index.html');
    await page.waitForSelector('#eventName:not(:empty)');
    await page.click('#battles');
    const selected = page.url();
    const ids = [];
    const pages = Math.ceil(catalog.atlas.length / libraryPageSize);
    for (let i = 1; i <= pages; i++) {
      await page.selectOption('#libraryPage', String(i));
      await ready();
      ids.push(...(await rowIds()));
    }
    const campaigns = [...new Set(catalog.atlas.map((b) => b.campaign))];
    const ordered = campaigns.flatMap((name) => catalog.atlas.filter((b) => b.campaign === name));
    assert.deepEqual(
      ids,
      ordered.map((b) => b.id)
    );
    assert(await page.isDisabled('#libraryNext'));
    await page.press('#libraryPrev', 'Enter');
    assert.equal(await page.inputValue('#libraryPage'), String(pages - 1));
    await page.press('#libraryNext', 'Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'libraryPage');
    await page.press('#libraryList', 'ArrowRight');
    assert.equal(page.url(), selected);
    assert.equal(requests.filter((f) => f.startsWith('data/catalog.')).length, 1);
    assert.equal(requests.filter((f) => f.startsWith('data/')).length, 2);

    await page.click('#reviewOnly');
    await ready();
    assert.equal(reviewFiles().length, 1);
    assert.equal(await page.locator('.queueNote a').count(), 0);
    const reviewed = ordered.filter((b) => b.pack.review);
    const last = Math.ceil(reviewed.length / libraryPageSize);
    const pending = delayNext();
    await page.click('#libraryNext');
    const request = await pending;
    assert.equal(await page.getAttribute('#libraryList', 'aria-busy'), 'true');
    await page.selectOption('#libraryPage', String(last));
    await ready();
    const finished = page.waitForEvent('requestfinished', (r) => r === request);
    resume();
    await finished;
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    );
    assert.deepEqual(
      await rowIds(),
      reviewed.slice((last - 1) * libraryPageSize).map((b) => b.id)
    );

    // The file for page two also covers page three.
    const loaded = reviewFiles().length;
    await page.selectOption('#libraryPage', '3');
    await ready();
    assert.equal(reviewFiles().length, loaded);
    fail = true;
    await page.click('#libraryNext');
    await page.click('#libraryList button:text("Retry")');
    await ready();
    assert.equal(await page.inputValue('#libraryPage'), '4');
    assert.deepEqual(
      await rowIds(),
      reviewed.slice(3 * libraryPageSize, 4 * libraryPageSize).map((b) => b.id)
    );
    fail = true;
    await page.click('#exportReview');
    await page.locator('#exportReview', { hasText: 'Retry export' }).waitFor();
    assert.equal(downloads.length, 0);
    const exportJSON = async () => {
      const [file] = await Promise.all([page.waitForEvent('download'), page.click('#exportReview')]);
      return JSON.parse(readFileSync(await file.path()));
    };
    const notes = (list) =>
      list.map(({ id, name, date, pack }) => ({
        id,
        name,
        date,
        review: pack.review,
        sources: pack.sources,
      }));
    // An explicit export keeps its original selection when the user navigates.
    const missing = delayNext();
    const download = exportJSON();
    await missing;
    await page.selectOption('#libraryPage', '1');
    await ready();
    resume();
    assert.deepEqual(await download, notes(reviewed));
    assert.equal(await page.textContent('#exportReview'), 'Export ' + reviewed.length + ' review notes');
    const loads = reviewFiles().length;
    assert.equal(loads, reviewChunks(reviewed.map((b) => b.pack)).length + 2);
    await page.selectOption('#libraryWater', 'sea');
    await ready();
    assert.equal(await page.inputValue('#libraryPage'), '1');
    await page.click('#libraryNext');
    await ready();
    assert.deepEqual(await exportJSON(), notes(reviewed.filter((b) => b.pack.terrain?.sea)));
    assert.equal(reviewFiles().length, loads);
    await page.fill('#filterBattles', 'zz-no-matching-study-zz');
    await page.locator('#libraryList', { hasText: 'No matching battles' }).waitFor();
    assert.equal(await page.textContent('#libraryRange'), '0 results');
    assert.equal(await page.isVisible('#libraryPages'), false);
    assert.equal(await page.isVisible('#exportReview'), false);
    await page.click('#clearLibrary');
    assert.equal(await page.inputValue('#libraryPage'), '1');
    assert.deepEqual(errors, []);
    console.log('PASS complete pagination, late review pages, retries and cross-page exports');
  } finally {
    resume?.();
    await page.close();
  }
}
