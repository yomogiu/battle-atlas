import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { legacy } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';

const cli = fileURLToPath(new URL('../atlas.cjs', import.meta.url));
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

test('single-campaign offline exports use published IDs and require a matching opening study', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-export-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (id, campaign) =>
    spawnSync(process.execPath, [cli, 'offline', 'one.html', id, campaign], { cwd: dir, encoding: 'utf8' });
  assert.match(run('bastille', '../french-revolution').stderr, /Campaign/);
  assert.match(run('bastille', 'missing-campaign').stderr, /Unknown campaign/);
  assert.match(run('valmy', 'french-revolution').stderr, /Unknown opening study/);
  const result = run('bastille', 'french-revolution');
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(path.join(dir, 'one.html'), 'utf8');
  assert.match(html, /data-start="bastille"/);
  assert.doesNotMatch(html, /French Revolutionary Wars|American Revolution/);
});

test('the CommonJS adapter still reads legacy headcount labels', async () => {
  const { default: kit } = await import('../kit.cjs');
  assert.equal(kit.headcount({ strength: '82 men' }), '82');
  assert.equal(kit.headcount({ strength: '~1,200' }), '≈1,200');
  assert.equal(kit.headcount({ strength: '3 companies' }), null);
  assert.equal(kit.headcount({ people: 85, strength: '~1,200' }), '85');
  assert.equal(kit.compile(legacy()).pack.version, 2);
});
