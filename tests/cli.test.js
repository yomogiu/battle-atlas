import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { legacy, sample } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';
import { discover } from '../scripts/catalog.js';
import { chronology } from '../src/library/chronology.js';
import { verifyCatalog } from '../scripts/verify-catalog.js';

const cli = fileURLToPath(new URL('../atlas.cjs', import.meta.url));

test('parallel render checks preserve report order and propagate failures', async () => {
  const atlas = Array.from({ length: 17 }, (_, i) =>
    compile({ ...sample, id: 'practice-' + i, terrain: {} })
  );
  const lines = [];
  await verifyCatalog(atlas, (line) => lines.push(line));
  assert.deepEqual(
    lines.filter((line) => line.includes('✓')).map((line) => line.split(' ')[0]),
    atlas.map((battle) => battle.id)
  );
  assert.equal(lines.filter((line) => line.startsWith('Draft only')).length, atlas.length);
  await assert.rejects(verifyCatalog([...atlas, atlas[0]], () => {}));
  if (availableParallelism() > 1) {
    // Only the worker re-reads this portable copy.
    atlas[0].pack.sources = [['Invalid', 'http://example.org', 'Source']];
    await assert.rejects(
      verifyCatalog(atlas, () => {}),
      /practice-0 .*Sources need a public HTTPS link/
    );
  }
});

test('listing and exporting published IDs preserve chronology and portable reports', () => {
  const { packs, manifests } = discover();
  packs.sort(chronology(manifests));
  const list = spawnSync(process.execPath, [cli, 'list'], { encoding: 'utf8' });
  assert.equal(list.status, 0, list.stderr);
  assert.equal(list.stdout, packs.map((b) => b.id + '   ' + b.name + ' · ' + b.campaign + '\n').join(''));
  for (const pack of [packs[0], packs.find((p) => p.terrain?.preset)].filter(Boolean)) {
    const result = spawnSync(process.execPath, [cli, 'oob', pack.id], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), orderOfBattleReport(pack));
  }
});

test('the CLI creates, checks, migrates and exports a study outside the repo', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-drafts-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8' });
  const expect = (...args) => {
    const r = run(...args);
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const old = legacy();
  writeFileSync(path.join(dir, 'old.json'), JSON.stringify(old));
  expect('new', 'new-exercise');
  assert.match(expect('check', 'new-exercise.json'), /new-exercise/);
  assert.notEqual(run('new', 'new-exercise').status, 0);
  expect('migrate', 'old.json', 'new.json');
  const updated = JSON.parse(readFileSync(path.join(dir, 'new.json')));
  assert.deepEqual(updated, compile(old).pack);
  assert.notEqual(run('migrate', 'old.json', 'new.json').status, 0);
  assert.deepEqual(JSON.parse(expect('oob', 'new.json')), orderOfBattleReport(updated));
  assert.equal(expect('oob', 'old.json'), expect('oob', 'new.json'));
  assert.notEqual(run('oob', 'no-such-study').status, 0);
});

test('the CommonJS adapter still reads legacy headcount labels', async () => {
  const { default: kit } = await import('../kit.cjs');
  assert.equal(kit.headcount({ strength: '82 men' }), '82');
  assert.equal(kit.headcount({ strength: '~1,200' }), '≈1,200');
  assert.equal(kit.headcount({ strength: '3 companies' }), null);
  assert.equal(kit.headcount({ people: 85, strength: '~1,200' }), '85');
  assert.equal(kit.compile(legacy()).pack.version, 2);
});
