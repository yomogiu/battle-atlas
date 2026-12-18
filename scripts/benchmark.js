// Measure CLI processes, terrain paints and roster or library layout.
// Use a fresh page per trial and serve the build locally, as in tests/browser.js.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { buildSite, buildOffline } from './build.js';
import { measureLibrary } from './benchmark-library.js';
import {
  measureFirstUse,
  measureRevisit,
  measureStartup,
  seedDrafts,
  serveBuild,
} from './benchmark-startup.js';
import { loadCatalog, root } from './catalog.js';

const catalog = loadCatalog();
const [id = catalog.atlas.find((b) => b.id !== catalog.opening)?.id, ...args] = process.argv.slice(2);
const library = id === '--library';
const startup = id === '--startup';
const { positionals, values } = parseArgs({
  args,
  allowPositionals: true,
  options: startup
    ? {
        offline: { type: 'boolean' },
        mobile: { type: 'boolean' },
        drafts: { type: 'string' },
        template: { type: 'string' },
      }
    : {},
});
const [count = '7', delay = '0', rate = '0', link] = positionals;
const drafts = Number(values.drafts ?? 0);
const template = catalog.atlas.find((b) => b.id === (values.template ?? catalog.opening));
const trials = Number(count);
const latency = Number(delay);
const mbps = Number(rate);
if (!Number.isInteger(drafts) || drafts < 0) throw Error('Choose a nonnegative number of saved drafts.');
if (values.template !== undefined && (!drafts || !template))
  throw Error('Choose a published template with --drafts.');
if (!library && !startup && (!catalog.files.has(id) || id === catalog.opening))
  throw Error('Choose a non-opening study ID, --startup or --library.');
if (startup && link && !catalog.files.has(link)) throw Error('Choose a published study for the deep link.');
if (startup && (!Number.isFinite(mbps) || mbps < 0))
  throw Error('Choose a nonnegative download rate in Mbps.');
if (!Number.isInteger(trials) || trials < 1) throw Error('Choose a positive trial count.');
if (!Number.isFinite(latency) || latency < 0) throw Error('Choose a nonnegative request delay in ms.');

const samples = {};
function record(name, values) {
  for (const [metric, value] of Object.entries(values)) (samples[name + ' ' + metric] ??= []).push(value);
}
const dir = mkdtempSync(path.join(tmpdir(), 'atlas-benchmark-'));
const site = 'https://atlas.test/battle-atlas/';
async function measure(page, file) {
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(site)) return route.abort();
    if (latency) await new Promise((resolve) => setTimeout(resolve, latency));
    return route.fulfill({ path: path.join(dir, url.slice(site.length).split('?')[0]) });
  });
  if (library) {
    await page.goto(site + file);
    record(file, await measureLibrary(page));
    return;
  }
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      const result = draw.apply(this, args);
      if (this.canvas.id === 'scene') window.painted ??= { hash: location.hash, at: performance.now() };
      return result;
    };
  });
  async function paint(key) {
    const hash = '#' + key + '/0';
    const start = await page.evaluate((hash) => {
      window.painted = null;
      const start = performance.now();
      location.hash = hash;
      return start;
    }, hash);
    await page.waitForFunction((hash) => window.painted?.hash === hash, hash);
    return (await page.evaluate(() => window.painted.at)) - start;
  }
  await page.goto(site + 'index.html');
  await page.waitForFunction((hash) => window.painted?.hash === hash, '#' + catalog.opening + '/0');
  record(catalog.opening, { startup: await page.evaluate(() => window.painted.at) });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  record(id, { first: await paint(id) });
  await paint(catalog.opening);
  record(id, { return: await paint(id) });
  record(
    id,
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const start = performance.now();
      document.getElementById('rosterTab').click();
      const panel = document.getElementById('content');
      if (!panel.querySelector('.row')) {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(Error('Roster timed out')), 30000);
          const observer = new MutationObserver(() => {
            if (!panel.querySelector('.row')) return;
            clearTimeout(timeout);
            observer.disconnect();
            resolve();
          });
          observer.observe(panel, { childList: true, subtree: true });
        });
      }
      void panel.scrollHeight;
      const rosterPanel = performance.now() - start;
      if (!panel.querySelector('.row')) throw Error('Missing roster');
      return { rosterPanel, rosterElements: panel.querySelectorAll('*').length };
    })
  );
}

let browser, server;
try {
  buildSite(catalog, dir);
  const files = [values.offline ? 'offline.html' : 'index.html'];
  if (values.offline || library) buildOffline(path.join(dir, 'offline.html'), undefined, catalog);
  if (startup) {
    server = await serveBuild(dir);
  } else if (library) {
    files.push('offline.html');
  } else {
    for (let i = 0; i < trials; i++) {
      const start = performance.now();
      execFileSync(process.execPath, ['atlas.cjs', 'oob', id], { cwd: root });
      record(id, { roster: performance.now() - start });
    }
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
  const device = values.mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1360, height: 840 } };
  for (let i = 0; i < trials; i++) {
    for (const file of files) {
      const page = await browser.newPage(device);
      if (startup) {
        const url = server.url + file + (link ? '#' + link + '/0' : '');
        if (drafts) await seedDrafts(page, server.url, template.pack, drafts);
        const initial = await measureStartup(page, url, latency, mbps, values.mobile);
        const revisit = await measureRevisit(page, url);
        // Desktop controls remain visible. A phone requires different interactions.
        const features = values.mobile ? {} : await measureFirstUse(page);
        record(link || catalog.opening, { ...initial, revisit, ...features });
      } else await measure(page, file);
      await page.close();
    }
  }
  console.log('Node', process.version, 'and Chromium', browser.version());
  console.log('Medians over', trials, 'trials with', latency, 'ms added per request');
  if (startup) console.log('Gzip over HTTP on loopback,', mbps ? mbps + ' Mbps' : 'unlimited bandwidth');
  if (values.offline) console.log('Standalone HTML');
  if (values.mobile) console.log('390 × 844 touch viewport with 4× CPU slowdown');
  if (drafts) console.log(drafts, 'saved copies of', template.id);
  for (const [key, times] of Object.entries(samples)) {
    times.sort((a, b) => a - b);
    const middle = Math.floor(trials / 2);
    const median = trials % 2 ? times[middle] : (times[middle - 1] + times[middle]) / 2;
    console.log(key, /Elements|Bytes|requests/.test(key) ? median : median.toFixed(1) + ' ms');
  }
} finally {
  await browser?.close();
  server?.close();
  rmSync(dir, { recursive: true, force: true });
}
