import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { auditStudy, campaignReport, checkInventory } from '../scripts/audit-evidence.js';
import { campaignsDir, loadCatalog, readJson } from '../scripts/catalog.js';

const catalog = loadCatalog();
const inventoryFor = (id) => readJson(path.join(campaignsDir, id, 'research', 'nafziger.json'));
const copy = (id) => structuredClone(catalog.packs.find((pack) => pack.id === id));

test('the published indexes match the reviewed sources, orders and campaign chronology', () => {
  for (const id of ['american-revolution', 'french-revolution', 'french-revolutionary-wars']) {
    const campaign = catalog.manifests.find((m) => m.id === id);
    const dir = path.join(campaignsDir, id, 'research');
    const inventory = inventoryFor(id);
    checkInventory(inventory);
    const review = campaignReport(campaign, catalog, inventory, dir);
    assert.ok(review.studies > 0);
    assert.equal(review.used.size === 0, review.coverage.none === review.studies);
    for (const [page, expected] of review.reports) {
      assert.ok(readFileSync(path.join(dir, page), 'utf8') === expected, id + '/' + page + ' is stale');
    }
    for (const [, year, anchor] of review.reports
      .get('OOB.md')
      .matchAll(/\]\((oob\/\d{4}\.md)#([\w-]+)\)/g)) {
      assert.ok(review.reports.get(year).includes('<a name="' + anchor + '">'), anchor);
    }
  }
});

test('reordering the bibliography changes the review even when all numbers are in range', () => {
  const pack = copy('concord');
  const inventory = inventoryFor('american-revolution');
  const before = auditStudy(pack, inventory);
  [pack.sources[1], pack.sources[2]] = [pack.sources[2], pack.sources[1]];
  const after = auditStudy(pack, inventory);
  assert.notEqual(after.hash, before.hash);
  delete pack.orderOfBattle.verification;
  assert.throws(() => auditStudy(pack, inventory), /no OOB review/);
});

test('publication rules distinguish a catalog hit, a different return and a usable source', () => {
  const pack = copy('guilford-court-house');
  const inventory = inventoryFor('american-revolution');
  const review = pack.orderOfBattle.verification;
  assert.equal(review.nafziger.coverage, 'context');
  const record = pack.sources.findIndex((s) => s[1] === inventory['781CAK'].catalog) + 1;
  assert.ok(record && review.sources.includes(record));
  review.sides[0].identity = { rating: 'documented', sources: [record] };
  assert.throws(() => auditStudy(pack, inventory), /catalog record as evidence/);
  const other = copy('concord');
  const ref = other.orderOfBattle.verification.nafziger.sources[0];
  other.sources[ref - 1][1] = inventory['777AAH'].pdf.url;
  assert.throws(() => auditStudy(other, inventory), /actual PDF/);
  inventory['777AAH'].pdf.url = inventory['775DAE'].pdf.url;
  assert.throws(() => checkInventory(inventory), /archive mismatch/);
});

test('two copies of Coburn or a single Wikipedia page cannot substantiate a stronger rating', () => {
  const pack = copy('concord');
  const inventory = inventoryFor('american-revolution');
  const side = pack.orderOfBattle.verification.sides[0];
  const indices = (text) => pack.sources.flatMap(([title], i) => (title.includes(text) ? [i + 1] : []));
  side.identity = { rating: 'documented', sources: indices('Wikipedia') };
  assert.throws(() => auditStudy(pack, inventory), /more than Wikipedia/);
  side.identity = { rating: 'corroborated', sources: indices('Coburn') };
  assert.equal(side.identity.sources.length, 2);
  assert.throws(() => auditStudy(pack, inventory), /two supporting works/);
});
