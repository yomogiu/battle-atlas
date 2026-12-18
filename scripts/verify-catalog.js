import assert from 'node:assert/strict';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { verifyRender } from './verify-render.js';

// Each worker owns its geometry, textures and shadow buffer. Keep the pool
// small and leave custom presets on the main thread with their trusted hooks.
export async function verifyCatalog(atlas, log = console.log) {
  const ordinary = atlas.filter((battle) => !battle.pack.terrain?.preset);
  const count = Math.min(4, availableParallelism(), Math.ceil(ordinary.length / 16));
  if (count < 2) return verifyRender(atlas, log);
  assert.equal(new Set(atlas.map((battle) => battle.id)).size, atlas.length);

  // Interleave studies so each batch covers a mix of campaigns and years.
  const batches = Array.from({ length: count }, () => []);
  ordinary.forEach((battle, i) => batches[i % count].push(battle.pack));
  const reports = new Map();
  let next = 0;
  function report({ id, lines }) {
    reports.set(id, lines);
    while (next < atlas.length && reports.has(atlas[next].id)) {
      const key = atlas[next++].id;
      for (const line of reports.get(key)) log(line);
      reports.delete(key);
    }
  }

  for (const battle of atlas) {
    if (!battle.pack.terrain?.preset) continue;
    const lines = [];
    verifyRender([battle], (line) => lines.push(line));
    report({ id: battle.id, lines });
  }

  const workers = [];
  try {
    for (const workerData of batches) {
      const worker = new Worker(new URL('./verify-worker.js', import.meta.url), { workerData });
      worker.on('message', report);
      workers.push(worker);
    }
    // once() rejects on a worker error. Never publish a partially checked build.
    const finished = await Promise.all(workers.map((worker) => once(worker, 'exit')));
    for (const [code] of finished) assert.equal(code, 0);
    assert.equal(next, atlas.length, 'Missing study verification result.');
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}
