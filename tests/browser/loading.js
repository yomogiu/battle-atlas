import assert from 'node:assert/strict';
import path from 'node:path';

export async function exerciseLoading(browser, dir, catalog) {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [],
    requests = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const root = 'https://atlas.test/battle-atlas/';
  const ready = (id, step = 0) =>
    page.waitForFunction(
      ([title, step]) =>
        !document.querySelector('main').inert &&
        document.title === title &&
        document.querySelector('#stops [aria-current="step"]')?.dataset.step === step,
      [catalog.atlas.find((b) => b.id === id).name + ' · Battle Atlas', String(step + 1)]
    );
  let resume;
  const slow = new Promise((resolve) => {
    resume = resolve;
  });
  let resumeEditor;
  const slowEditor = new Promise((resolve) => {
    resumeEditor = resolve;
  });
  const isEditor = (file) => file.startsWith('chunks/editor-');
  try {
    await page.addInitScript(() => {
      const write = CanvasRenderingContext2D.prototype.putImageData;
      window.paints = 0;
      CanvasRenderingContext2D.prototype.putImageData = function (...args) {
        if (this.canvas.id === 'scene') {
          window.paints++;
          window.terrain = { hash: location.hash, buffer: args[0].data.buffer };
        }
        return write.apply(this, args);
      };
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 });
    });
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const file = url.slice(root.length).split('?')[0];
      requests.push(file);
      if (file.startsWith('data/studies/lexington.')) await slow;
      if (isEditor(file)) {
        if (requests.filter(isEditor).length === 1) return route.fulfill({ status: 503 });
        await slowEditor;
      }
      if (
        (file.startsWith('data/studies/concord.') || file.startsWith('data/search.')) &&
        requests.indexOf(file) === requests.length - 1
      )
        return route.fulfill({ status: 503 });
      return route.fulfill({ path: path.join(dir, file) });
    });
    await page.goto(root + 'index.html#concord/2');
    await page.waitForSelector('#retryStudy');
    await page.click('#retryStudy');
    await ready('concord', 2);
    assert.equal(requests.filter((file) => file.startsWith('data/')).length, 2);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.paints > 0);
    // Allow the first layout and font changes to finish before counting.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    );
    const paints = await page.evaluate(() => window.paints);
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => window.paints), paints);
    await page.click('#zoomIn');
    await page.waitForFunction((n) => window.paints > n, paints);
    const width = await page.locator('#scene').evaluate((c) => c.width);
    await page.click('#play');
    await page.waitForFunction((w) => document.querySelector('#scene').width < w, width);
    await page.click('#play');
    await page.waitForFunction((w) => document.querySelector('#scene').width === w, width);

    await page.click('#battles');
    await page.selectOption('#libraryYear', '1775');
    assert.equal(requests.filter((file) => file.startsWith('data/catalog.')).length, 1);
    assert.equal(requests.filter((file) => file.startsWith('data/')).length, 3);
    await page.fill('#filterBattles', 'Lexington');
    await page.click('#libraryList button:text("Retry")');
    const delayed = page.waitForRequest('**/studies/lexington.*.json');
    await page.locator('.menuRow').first().click();
    await delayed;
    await page.evaluate(() => {
      location.hash = 'valmy/1';
    });
    await ready('valmy', 1);
    const finished = page.waitForEvent('requestfinished', (r) => r.url().includes('/studies/lexington.'));
    resume();
    await finished;
    await page.waitForTimeout(150);
    assert.equal(new URL(page.url()).hash, '#valmy/1');
    await ready('valmy', 1);
    // Verify actual reuse at the canvas even on a non-opening scene. Timing
    // thresholds would depend on the test machine's CPU and frame cadence.
    await page.waitForFunction(() => window.terrain?.hash === '#valmy/1');
    const pixels = await page.evaluateHandle(() => window.terrain.buffer);
    for (const hash of ['#concord/2', '#valmy/1']) {
      await page.evaluate((hash) => {
        location.hash = hash;
      }, hash);
      await page.waitForFunction((hash) => window.terrain.hash === hash, hash);
    }
    assert(await page.evaluate((old) => old === window.terrain.buffer, pixels));
    await pixels.dispose();
    assert.equal(requests.filter(isEditor).length, 0);
    await page.click('#battles');
    await page.click('#newStudy');
    const retry = page.getByRole('button', { name: 'Retry Workshop' });
    await retry.waitFor();
    const pending = page.waitForRequest('**/chunks/editor-*.js');
    await retry.click();
    await pending;
    await page.keyboard.press('Escape');
    const downloaded = page.waitForEvent('requestfinished', (r) => r.url().includes('/chunks/editor-'));
    resumeEditor();
    await downloaded;
    await page.waitForSelector('#newStudy[aria-busy]', { state: 'detached' });
    assert.equal(await page.isVisible('#workshop'), false);
    await page.click('#battles');
    await page.click('#newStudy');
    await page.waitForSelector('#workshop[open]');
    assert.equal(requests.filter(isEditor).length, 2);
    assert.deepEqual(errors, []);
    console.log('PASS deep link, retry, idle, adaptive resolution, late responses and on-demand editor');
  } finally {
    resume();
    resumeEditor();
    await page.close();
  }
}
