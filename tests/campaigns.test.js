import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { discover, findStudy, loadCatalog, starter } from '../scripts/catalog.js';
import { buildSite, buildOffline } from '../scripts/build.js';

test('published orders of battle are already normalized, portable and free of runtime state', () => {
  const { atlas, files, opening, compile } = loadCatalog();
  assert(files.has(opening));
  assert.equal(atlas.length, files.size);
  for (const b of atlas) {
    const source = JSON.parse(readFileSync(files.get(b.id)));
    assert.equal(source.version, 2, b.id);
    assert.deepEqual(b.pack, source, b.id);
    assert.deepEqual(compile(source).pack, source, b.id);
    const order = source.orderOfBattle;
    assert.equal(order.sides.length, 2);
    assert.equal(b.strengthAt, order.strengthAt);
    assert.equal(b.fleetAt, order.fleetAt);
    for (const side of order.sides) {
      for (const unit of side.units) {
        assert(!('pos' in unit || 'strength' in unit), b.id);
        assert(unit.kind && unit.note, b.id + ' / ' + unit.id);
        assert(unit.children?.every((c) => c.name && c.role && c.offset.length === 2) ?? true);
        assert(unit.roster?.every((r) => r.name && r.role && !('offset' in r)) ?? true);
      }
    }
  }
});

function fixture(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'atlas-tests-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (file, data) => {
    const target = path.join(dir, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(data));
  };
  const pack = { ...starter, id: 'one', start: '1800-02-01' };
  const meta = { id: 'practice', name: pack.campaign };
  const file = 'practice/battles/1800/coast/one.json';
  put('practice/campaign.json', meta);
  put(file, pack);
  return { put, dir, file, pack, meta };
}

test('a campaign builds on its own without loading sibling studies or campaign code', (t) => {
  const { dir, put, pack, file } = fixture(t);
  put(file, { ...pack, name: 'Standalone practice exercise' });
  put('unrelated/campaign.json', { id: 'unrelated', name: 'Other exercises' });
  put('unrelated/battles/1800/bad.json', { id: 'bad', name: 'Unfinished sibling' });
  assert.throws(() => loadCatalog(dir), /expected campaign/);
  const selected = loadCatalog(path.join(dir, 'practice'));
  assert.equal(selected.opening, 'one');
  assert.equal(selected.atlas.length, 1);
  const target = path.join(dir, 'site');
  buildSite(selected, target);
  buildOffline(path.join(target, 'offline.html'), 'one', selected);
  const metadata = readdirSync(path.join(target, 'data')).find((name) => name.startsWith('catalog.'));
  assert.doesNotMatch(readFileSync(path.join(target, 'atlas.js'), 'utf8'), /Standalone practice exercise/);
  for (const filename of [path.join('data', metadata), 'offline.html']) {
    const body = readFileSync(path.join(target, filename), 'utf8');
    assert.match(body, /Standalone practice exercise/);
    assert.doesNotMatch(body, /Unfinished sibling|campaigns\/.*\/extensions\//);
  }
});

test('a single published lookup validates only the matching study and rejects ambiguous IDs', (t) => {
  const { dir, file, pack, put } = fixture(t);
  put('practice/battles/1800/unfinished.json', { id: 'unfinished' });
  put('practice/research/one.json', {});
  assert.deepEqual(findStudy('one', dir), pack);
  assert.equal(findStudy('../one', dir), undefined);
  assert.equal(findStudy('missing', dir), undefined);
  assert.throws(() => findStudy('unfinished', dir), /expected campaign/);
  put(file, { ...pack, id: 'wrong' });
  assert.throws(() => findStudy('one', dir), /filename/);
  put(file, pack);
  put('practice/battles/1800/one.json', pack);
  assert.throws(() => findStudy('one', dir), /Duplicate battle one/);
});

test('campaign discovery scans only the battles tree, orders ties and chooses the requested opening', (t) => {
  const { put, dir, pack, meta } = fixture(t);
  put('practice/research/bad.json', {});
  put('practice/battles/.archive/old.json', {});
  put('practice/battles/1800/two.json', { ...pack, id: 'two', related: ['one'] });
  put('practice/campaign.json', { ...meta, opening: 'one', sequence: { [pack.start]: ['two', 'one'] } });
  put('other/campaign.json', { id: 'other', name: 'Other' });
  put('other/battles/1799/first.json', { ...pack, campaign: 'Other', id: 'first', start: '1799-12-31' });
  const { atlas, opening, modules } = loadCatalog(dir);
  assert.deepEqual(
    atlas.map((b) => b.id),
    ['first', 'two', 'one']
  );
  assert.equal(opening, 'one');
  assert.equal(modules.size, 0);
  assert.notEqual(atlas[0].sides[0], atlas[1].sides[0]);
});

test('manifest and filename errors point back to the offending campaign or study', (t) => {
  const { put, dir, file, pack, meta } = fixture(t);
  for (const [edit, pattern] of [
    [{ id: 'wrong' }, /filename/],
    [{ version: 1 }, /current format/],
    [{ campaign: 'Wrong' }, /expected campaign/],
    [{ start: '1801-01-01' }, /start year/],
    [{ start: 123 }, /start year/],
    [{ related: ['missing'] }, /missing battle/],
    [{ terrain: { preset: 'other' } }, /undeclared/],
    [{ orderOfBattle: {} }, /one\.json.*sides/],
  ]) {
    put(file, { ...pack, ...edit });
    assert.throws(() => loadCatalog(dir), pattern);
  }
  put(file, pack);
  for (const [edit, pattern] of [
    [{ id: 'other' }, /match the folder/],
    [{ opening: 'missing' }, /unknown opening/],
    [{ extensions: ['one'] }, /match a local study/],
    [{ extensions: ['../other'] }, /lowercase ID/],
    [{ sequence: { [pack.start]: ['one', 'one'] } }, /duplicate/],
    [{ sequence: { [pack.start]: ['one', 'missing'] } }, /outside/],
  ]) {
    put('practice/campaign.json', { ...meta, ...edit });
    assert.throws(() => discover(dir), pattern);
  }
  put('practice/campaign.json', meta);
  put('practice/battles/1800/one.json', pack);
  assert.throws(() => discover(dir), /Duplicate battle one/);
});
