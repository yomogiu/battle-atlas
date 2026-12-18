import assert from 'node:assert/strict';
import path from 'node:path';

// Count real depth passes. A cache hit must produce exactly the same image
// without relying on a wall-clock threshold on a shared test machine.
export async function exerciseOpeningFrame(browser, dir) {
  const root = 'https://atlas.test/battle-atlas/';
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.addInitScript(() => {
      window.shadows = 0;
      const fill = Float32Array.prototype.fill;
      Float32Array.prototype.fill = function (...args) {
        if (this.length === 1536 * 1536) window.shadows++;
        return fill.apply(this, args);
      };
      const paint = CanvasRenderingContext2D.prototype.putImageData;
      CanvasRenderingContext2D.prototype.putImageData = function (...args) {
        if (this.canvas.id === 'scene') window.terrain = args[0].data;
        return paint.apply(this, args);
      };
      if (location.search === '?blocked') {
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('Storage denied');
          },
        });
        return;
      }
      const get = IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get = function (...args) {
        const request = get.apply(this, args);
        request.addEventListener('success', () => {
          if (location.search === '?revision' && request.result) request.result.version = 'previous-build';
          if (location.search === '?damaged' && request.result)
            request.result.depth = request.result.depth.subarray(1);
          window.read = true;
        });
        return request;
      };
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (record, ...args) {
        const request = put.call(this, record, ...args);
        const count = this.count();
        this.transaction.addEventListener('complete', () => {
          window.saved = record.pixels.byteLength + record.depth.buffer.byteLength;
          window.entries = count.result;
        });
        return request;
      };
    });
    let warm = false;
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(root)) return route.abort();
      const file = url.slice(root.length).split('?')[0];
      // Cover the ready-before-paint branch deterministically.
      if (warm && file === 'atlas.js') await page.waitForFunction(() => window.read);
      return route.fulfill({ path: path.join(dir, file) });
    });
    const open = async (name, expectCache = true, hash = '') => {
      warm = expectCache;
      await page.goto(root + 'index.html?' + name + hash);
      await page.waitForFunction(() => window.terrain && !document.querySelector('main').inert);
      return page.evaluate(async () => {
        const digest = await crypto.subtle.digest('SHA-256', window.terrain);
        return { shadows: window.shadows, pixels: Array.from(new Uint8Array(digest)) };
      });
    };
    const cold = await open('cold', false);
    assert.equal(cold.shadows, 1);
    await page.waitForFunction(() => window.saved > 0);
    assert(await page.evaluate(() => window.saved <= 9 * 1024 * 1024));
    assert.deepEqual(await open('warm'), { ...cold, shadows: 0 });
    await page.click('#zoomIn');
    await page.waitForFunction(() => window.shadows === 1);
    assert.deepEqual(await open('revision'), cold);
    await page.waitForFunction(() => window.saved > 0);
    assert.deepEqual(await open('damaged'), cold);
    await page.waitForFunction(() => window.saved > 0);
    await page.setViewportSize({ width: 1070, height: 740 });
    const resized = await open('resized');
    assert.equal(resized.shadows, 1);
    assert.notDeepEqual(resized.pixels, cold.pixels);
    await page.waitForFunction(() => window.saved > 0);
    assert.deepEqual(await open('blocked', false), resized);

    // Opening a bookmarked scene replaces the one stored entry. Merely
    // changing a scene inside the player must leave the saved view alone.
    const link = '#concord/2';
    const linked = await open('link', false, link);
    assert.equal(linked.shadows, 1);
    await page.waitForFunction(() => window.saved > 0);
    assert.equal(await page.evaluate(() => window.entries), 1);
    assert.deepEqual(await open('link-again', true, link), { ...linked, shadows: 0 });
    await page.evaluate(() => {
      location.hash = 'concord/0';
    });
    await page.waitForFunction(() => window.shadows === 1);
    assert.deepEqual(await open('link-return', true, link), { ...linked, shadows: 0 });
    const otherScene = await open('other-scene', false, '#concord/0');
    assert.equal(otherScene.shadows, 1);
    await page.waitForFunction(() => window.saved > 0);
    assert.equal(await page.evaluate(() => window.entries), 1);
    assert.deepEqual(await open('evicted', false), resized);
    assert.deepEqual(errors, []);
    console.log(
      'PASS opening frame reuse, deep links, replacement, zoom, versions, resize and blocked storage'
    );
  } finally {
    await page.close();
  }
}
