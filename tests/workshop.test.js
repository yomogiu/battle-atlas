import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { placeFormation } from '../src/workshop/placement.js';
import { loadSaved, saveBatch, saveDraft } from '../src/workshop/storage.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';
import { rosterMatches, searchText, unitTerms } from '../src/library/search.js';
import { draft, legacy, sample } from './fixtures.js';

class Storage {
  getItem(key) {
    return this[key] ?? null;
  }
  setItem(key, value) {
    this[key] = value;
  }
  removeItem(key) {
    delete this[key];
  }
}

test('previously saved studies are upgraded in memory and malformed entries stay isolated', () => {
  const storage = new Storage();
  const key = 'battle-atlas:pack:1:' + sample.id;
  const old = JSON.stringify(legacy());
  storage.setItem(key, old);
  storage.setItem(key + '-wrong-key', old);
  storage.setItem('battle-atlas:pack:1:invalid', 'broken JSON');
  storage.setItem('unrelated-key', 'unrelated value');
  const saved = loadSaved(storage, compile, new Set());
  assert.equal(saved.length, 1);
  assert(saved[0].local);
  assert.equal(saved[0].pack.version, 2);
  assert.equal(storage.getItem(key), old);
  assert.deepEqual(loadSaved(storage, compile, new Set([sample.id])), []);
  saveDraft(storage, saved[0]);
  assert.deepEqual(JSON.parse(storage.getItem(key)), saved[0].pack);
  assert.equal(storage.getItem('unrelated-key'), 'unrelated value');
});

test('a failed batch import rolls back only the new records', () => {
  const storage = new Storage();
  const first = compile(sample),
    second = compile({ ...sample, id: 'lesson-two' });
  saveDraft(storage, second);
  const before = { ...storage };
  assert.throws(() => saveBatch(storage, [first, second]), /Duplicate/);
  assert.deepEqual({ ...storage }, before);
  const full = new Storage();
  full.setItem = function (key, value) {
    if (key.endsWith('lesson-two')) throw Error('Quota exceeded');
    this[key] = value;
  };
  assert.throws(() => saveBatch(full, [first, second]), /Quota/);
  assert.equal(loadSaved(full, compile, new Set()).length, 0);
});

test('repositioning a formation reconnects custom paths without changing roster offsets', () => {
  const p = draft();
  p.scenes[1].paths = {
    west: [
      [0, -16, 0],
      [0.8, 1, 8],
    ],
  };
  const apply = (options) => placeFormation(compile, p, { unitId: 'west', chapter: 0, ...options });
  const moved = apply({ pos: [-14, 3] });
  assert.deepEqual(moved.scenes[1].paths.west[0], [0, -14, 3]);
  assert.deepEqual(moved.orderOfBattle, p.orderOfBattle);
  assert.deepEqual(apply({ initial: true, pos: [-60, 5] }).orderOfBattle.sides[0].units[0].at, [-60, 5]);
  assert.throws(() => apply({ pos: [-300, 12] }), /between/);
  assert.deepEqual(p.scenes[1].paths.west[0], [0, -16, 0]);
  assert.deepEqual(p.orderOfBattle, sample.orderOfBattle);
});

test('roster reports preserve evidence and exclude application state', () => {
  const b = compile({
    ...sample,
    review: 'Check this account.',
    sources: [['Account', 'https://example.org/', 'Example only.']],
  });
  const report = orderOfBattleReport(b.pack);
  assert.deepEqual(report.orderOfBattle, b.pack.orderOfBattle);
  assert.deepEqual(report.sources, b.sources);
  assert.equal(report.review, b.pack.review);
  for (const key of ['scenes', 'terrain', 'actors', 'sides', 'places']) assert(!Object.hasOwn(report, key));
  report.orderOfBattle.sides[0].units.pop();
  assert.equal(b.pack.orderOfBattle.sides[0].units.length, 1);
});

test('command and roster search supports combined terms and accented names', () => {
  const side = { name: 'Allies', commanders: ['Élodie North'] };
  const unit = { name: 'Reserve', commanders: ['Álex West'], commandNote: 'Later assigned to the valley.' };
  const terms = unitTerms(unit, side);
  for (const word of ['elodie', 'alex', 'west', 'reserve', 'valley', 'allies'])
    assert(terms.includes(word));
  const entries = [
    { name: 'O’Brien', role: 'Guide' },
    { name: 'Other', role: 'Guide' },
  ];
  const words = searchText('North OBrien')
    .split(' ')
    .filter((word) => !terms.includes(word));
  assert.deepEqual(rosterMatches(entries, words), [0]);
});
