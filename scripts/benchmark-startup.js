// Chromium's throughput emulation needs real responses. Serve a private
// build on loopback with gzip, an uncached document and cacheable assets.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

export async function serveBuild(dir) {
  const root = path.resolve(dir);
  const files = new Map();
  const server = createServer((req, res) => {
    // The draft fixture needs the same origin without warming any assets.
    if (req.url === '/seed.html') {
      res.setHeader('Content-Type', 'text/html');
      return res.end('<link rel="icon" href="data:,">');
    }
    const file = path.resolve(root, '.' + req.url.split('?')[0]);
    const ext = path.extname(file);
    if (!file.startsWith(root + path.sep) || !types[ext]) return res.writeHead(404).end();
    let data = files.get(file);
    const text = !types[ext].startsWith('font/');
    if (!data) {
      try {
        const body = readFileSync(file);
        data = text ? gzipSync(body) : body;
        files.set(file, data);
      } catch {
        return res.writeHead(404).end();
      }
    }
    res.setHeader('Content-Type', types[ext]);
    if (text) res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Length', data.byteLength);
    res.setHeader('Cache-Control', ext === '.html' ? 'no-store' : 'public, max-age=3600');
    res.end(data);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return { url: 'http://127.0.0.1:' + server.address().port + '/', close: () => server.close() };
}

export async function measureStartup(page, url, latency, mbps, mobile = false) {
  if (latency || mbps || mobile) {
    const cdp = await page.context().newCDPSession(page);
    if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency,
      downloadThroughput: mbps ? mbps * 125000 : -1,
      uploadThroughput: -1,
    });
  }
  await page.addInitScript(() => {
    const write = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      const result = write.apply(this, args);
      if (this.canvas.id === 'scene' && !window.mapSample) {
        window.mapSample = { terrain: performance.now() };
        // The draw continues with sprites and labels. Wait for the next
        // frame, including any layout prompted by the real typefaces.
        document.fonts.ready.then(() =>
          requestAnimationFrame(() => {
            window.mapSample.ready = performance.now();
          })
        );
      }
      return result;
    };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.mapSample?.ready);
  return page.evaluate(() => {
    if (document.querySelector('main').inert || !document.querySelector('#eventName').textContent)
      throw Error('Player did not become interactive');
    const requests = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ];
    const total = (key, rows = requests) => rows.reduce((sum, r) => sum + r[key], 0);
    const scripts = requests.filter((r) => new URL(r.name).pathname.endsWith('.js'));
    return {
      ...window.mapSample,
      requests: requests.length,
      encodedBytes: total('encodedBodySize'),
      decodedBytes: total('decodedBodySize'),
      scriptBytes: total('decodedBodySize', scripts),
    };
  });
}

export async function measureRevisit(page, url) {
  // Model a second visit after the user has seen the initial scene. The
  // short dwell is outside both samples and allows idle writes to finish.
  await page.waitForTimeout(250);
  const next = new URL(url);
  next.searchParams.set('return', '1');
  await page.goto(next.href);
  await page.waitForFunction(() => window.mapSample?.ready);
  return page.evaluate(() => window.mapSample.ready);
}

// Seed a fresh context before applying network limits or timing navigation.
export async function seedDrafts(page, origin, pack, count) {
  await page.goto(origin + 'seed.html');
  await page.evaluate(
    ({ pack, count }) => {
      for (let i = 0; i < count; i++) {
        const id = 'draft-' + i;
        const data = JSON.stringify({ ...pack, id, name: 'Test ' + i });
        localStorage.setItem('battle-atlas:pack:1:' + id, data);
      }
    },
    { pack, count }
  );
}

// Measure the work moved off the opening path, including requests and
// synchronous layout. Programmatic clicks bypass speculative hover loads.
export async function measureFirstUse(page) {
  return page.evaluate(async () => {
    const click = (id) => document.getElementById(id).click();
    async function open(id, selector) {
      const start = performance.now();
      click(id);
      if (!document.querySelector(selector)) {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(Error('Timeout opening ' + id)), 30000);
          const observer = new MutationObserver(() => {
            if (!document.querySelector(selector)) return;
            clearTimeout(timeout);
            observer.disconnect();
            resolve();
          });
          observer.observe(document.body, { childList: true, attributes: true, subtree: true });
        });
      }
      void document.querySelector(selector).offsetWidth;
      return performance.now() - start;
    }
    const menu = () => open('battles', '#libraryList[aria-busy="false"] .menuRow');
    const roster = () => open('rosterTab', '#content .row');
    const firstMenu = await menu();
    click('battles');
    const reopen = await menu();
    click('battles');
    const firstRoster = await roster();
    click('storyTab');
    const repeatRoster = await roster();
    const firstGuide = await open('guide', '#manual[open] #notes');
    click('dismiss');
    await menu();
    const firstWorkshop = await open('newStudy', '#workshop[open] #plan');
    return { firstMenu, reopen, firstRoster, repeatRoster, firstGuide, firstWorkshop };
  });
}
