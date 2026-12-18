import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/engine/index.js';
import { createBrowseIndex, resultPage } from '../src/library/browse.js';
import { chronology } from '../src/library/chronology.js';
import { libraryPageSize } from '../src/library/metadata.js';
import { sample } from './fixtures.js';

const byStart = chronology([{ sequence: { '1800-01-01': ['second', 'first'] } }]);
const entry = (id, extra = {}) => ({ id, name: id, campaign: 'North', start: '1800-01-01', ...extra });
const ids = (result) => result.rows.map((row) => row.b.id);

test('pages cover the complete filtered chronology once, including a partial last page', () => {
  const atlas = Array.from({ length: 2 * libraryPageSize + 3 }, (_, i) =>
    entry('battle-' + String(i).padStart(2, '0'), { review: i % 2 === 0 })
  );
  const index = createBrowseIndex(atlas.toReversed(), byStart);
  const { rows } = index.select();
  const first = resultPage(rows, 0),
    second = resultPage(rows, 2),
    last = resultPage(rows, 99);
  assert.equal(first.page, 1);
  assert.equal(second.rows.length, libraryPageSize);
  assert.equal(last.page, 3);
  assert.equal(last.rows.length, 3);
  assert.deepEqual(
    [...ids(first), ...ids(second), ...ids(last)],
    atlas.map((b) => b.id)
  );
  assert.deepEqual(
    ids(index.select({ review: true })),
    atlas.filter((b) => b.review).map((b) => b.id)
  );
  const none = resultPage(index.select({ year: '1900' }).rows, 2);
  assert.equal(none.total, 0);
  assert.equal(none.pages, 0);
  assert.deepEqual(none.rows, []);
});

test('title ranking, campaign grouping, same-day sequence and counts precede pagination', () => {
  const atlas = [
    entry('first'),
    entry('second'),
    entry('harbor', { campaign: 'South', name: 'Café Harbor' }),
    entry('crossing', { name: 'Café Crossing', start: '1801-02-01' }),
    entry('elsewhere', { campaign: 'South' }),
  ];
  const search = Object.fromEntries(atlas.map((b) => [b.id, 'cafe harbor north']));
  const index = createBrowseIndex(atlas, byStart);
  const result = index.select({ query: ' CAFÉ ' }, search);
  assert.deepEqual(ids(result), ['harbor', 'elsewhere', 'crossing', 'second', 'first']);
  assert.deepEqual(
    [...result.counts],
    [
      ['South', 2],
      ['North', 3],
    ]
  );
  assert.equal(index.select({ query: 'cafe' }, search), result);
  assert.deepEqual(ids(index.select({ query: 'cafe', year: '1801' }, search)), ['crossing']);
});

test('a bounded result cache respects all filter dimensions and refreshes recently used queries', () => {
  const atlas = [
    entry('harbor', { theater: 'West', sea: true, ships: true }),
    entry('river', { theater: 'East', ships: true, fleet: true, review: true }),
  ];
  const index = createBrowseIndex(atlas, byStart);
  assert.deepEqual(ids(index.select({ water: 'sea' })), ['harbor']);
  assert.deepEqual(ids(index.select({ water: 'ships' })), ['harbor', 'river']);
  assert.deepEqual(ids(index.select({ water: 'vessels' })), ['river']);
  assert.deepEqual(ids(index.select({ theater: 'East', review: true })), ['river']);
  const queries = Array.from({ length: 16 }, (_, i) => ({ year: String(1800 + i) }));
  const results = queries.map((query) => index.select(query));
  assert.equal(index.select(queries[0]), results[0]);
  index.select({ year: '1816' });
  assert.equal(index.select(queries[0]), results[0]);
  assert.notEqual(index.select(queries[1]), results[1]);
});

test('replacing a saved study under the same ID invalidates local terms and filters', () => {
  const local = (name, theater) => ({ ...compile({ ...sample, name, theater }), local: true });
  const atlas = [local('Bridge exercise', 'West')];
  const before = createBrowseIndex(atlas, byStart);
  assert(before.current());
  assert.equal(before.select({ query: 'bridge', theater: 'West' }).rows.length, 1);
  atlas[0] = local('Harbor exercise', 'East');
  assert(!before.current());
  const after = createBrowseIndex(atlas, byStart);
  assert.equal(after.select({ query: 'bridge', theater: 'West' }).rows.length, 0);
  assert.equal(after.select({ query: 'harbor', theater: 'East' }).rows[0].entry, atlas[0]);
  atlas.push(entry('another'));
  assert(!after.current());
  const added = createBrowseIndex(atlas, byStart);
  atlas.reverse();
  assert(!added.current());
});
