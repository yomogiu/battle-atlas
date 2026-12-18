import { parentPort, workerData } from 'node:worker_threads';
import { compile } from '../src/engine/compile.js';
import { verifyRender } from './verify-render.js';

for (const pack of workerData) {
  const lines = [];
  try {
    verifyRender([compile(pack)], (line) => lines.push(line));
  } catch (error) {
    throw new Error(pack.id + ' • ' + error.message, { cause: error });
  }
  parentPort.postMessage({ id: pack.id, lines });
}
