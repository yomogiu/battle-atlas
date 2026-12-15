import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { buildSite, buildOffline } from '../scripts/build.js';
import { loadCatalog } from '../scripts/catalog.js';
import { exercisePlayer } from './browser/player.js';
import { exerciseWorkshop } from './browser/workshop.js';
import { exerciseLoading } from './browser/loading.js';

// Fulfil every browser request from the isolated build. No live server, login,
// external site, current dist/ or persistent browser profile is involved.
const catalog = loadCatalog();
const dir = mkdtempSync(path.join(tmpdir(), 'atlas-browser-'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
try {
  buildSite(catalog, dir);
  buildOffline(path.join(dir, 'offline.html'), 'lexington', catalog);
  await exerciseLoading(browser, dir, catalog);
  for (const offline of [false, true]) {
    const prefix = '/battle-atlas/';
    const file = 'https://atlas.test' + prefix + (offline ? 'offline' : 'index') + '.html';
    for (const [width, height] of [
      [1360, 840],
      [390, 844],
      [568, 320],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      page.setDefaultTimeout(10000);
      const errors = [],
        requests = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        requests.push(url.href);
        const asset = path.resolve(dir, url.pathname.slice(prefix.length));
        if (
          url.origin !== 'https://atlas.test' ||
          !url.pathname.startsWith(prefix) ||
          !asset.startsWith(dir + path.sep) ||
          (offline && url.href !== file)
        ) {
          errors.push('Unexpected resource ' + url.href);
          return route.abort();
        }
        return route.fulfill({ path: asset });
      });
      const downloadJSON = async (selector) => {
        const [download] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
        return JSON.parse(readFileSync(await download.path()));
      };
      try {
        await page.goto(file);
        await page.waitForSelector('#eventName:not(:empty)');
        await page.evaluate(() => document.fonts.ready);
        if (offline) await page.context().setOffline(true);
        else {
          const data = requests.filter((url) => url.includes('/data/'));
          assert.equal(data.length, 1);
          assert(data[0].includes('/studies/' + catalog.opening + '.'));
          assert(!requests.some((url) => url.includes('local.js')));
        }
        assert(
          await page.evaluate(() => !('atlas' in window || 'BattleKit' in window || 'battle' in window))
        );
        await exercisePlayer(page, catalog, offline ? 'lexington' : catalog.opening, downloadJSON);
        if (height >= 600) await exerciseWorkshop(page, downloadJSON, offline);
        if (offline) assert.deepEqual(requests, [file]);
        else {
          assert.equal(requests.filter((url) => url.includes('/data/search.')).length, 1);
          assert.equal(requests.filter((url) => url.includes('/data/reviews.')).length, 1);
          assert.equal(requests.filter((url) => url.includes('/studies/concord.')).length, 1);
        }
        assert.deepEqual(errors, []);
        console.log('PASS', offline ? 'offline' : 'site', width + '×' + height);
      } catch (error) {
        console.error(
          'Failed at',
          page.url(),
          width,
          height,
          errors,
          await page.locator('#result').textContent()
        );
        if (process.env.ATLAS_TEST_SCREENSHOT)
          await page.screenshot({ path: process.env.ATLAS_TEST_SCREENSHOT });
        throw error;
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
