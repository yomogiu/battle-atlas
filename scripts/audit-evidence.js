// Publication checks for the reviewed campaigns. Workshop packs may omit
// verification. The browser never loads the research inventories.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { campaignsDir, loadCatalog, readJson } from './catalog.js';

const digest = (data) => createHash('sha256').update(data).digest('hex');
const catalogPattern =
  /^https:\/\/auls\.primo\.exlibrisgroup\.com\/discovery\/fulldisplay\?docid=alma\d+&context=L&vid=01AULS_INST:CARL&lang=en$/;
const archivePattern =
  /^https:\/\/web\.archive\.org\/web\/\d{14}id_\/http:\/\/usacac\.army\.mil\/cac2\/cgsc\/carl\/nafziger\/(\d{3}[a-z]{3,4})\.pdf$/i;
const ratings = ['corroborated', 'documented', 'limited', 'disputed', 'illustrative', 'unverified'];
const publishers = new Map([
  ['allthingsliberty.com', 'Journal of the American Revolution'],
  ['www.nps.gov', 'National Park Service'],
  ['www.battlefields.org', 'American Battlefield Trust'],
]);
const shared = new Map([
  ['Frank Warren Coburn', 'Frank W. Coburn'],
  ['Isaac Schomberg', 'Robert Beatson'],
  ['Mount Vernon', 'George Washington'],
]);
const zeroes = () => Object.fromEntries(ratings.map((rating) => [rating, 0]));
const total = (counts) => Object.values(counts).reduce((n, value) => n + value, 0);

export function checkInventory(inventory, pdfDir) {
  const records = new Set();
  for (const [code, entry] of Object.entries(inventory)) {
    assert.match(code, /^\d{3}[A-Z]{3,4}$/);
    assert.ok(entry.title?.trim(), code + ' missing title');
    assert.match(entry.catalog, catalogPattern, code + ' needs a CARL record');
    assert.ok(!records.has(entry.catalog), code + ' repeats a library record');
    records.add(entry.catalog);
    const { pdf } = entry;
    if (pdf === null) continue;
    assert.equal(archivePattern.exec(pdf.url)?.[1], code, code + ' archive mismatch');
    assert.ok(Number.isInteger(pdf.pages) && pdf.pages > 0, code + ' page count');
    assert.match(pdf.sha256, /^[a-f0-9]{64}$/, code + ' checksum');
    if (pdfDir) {
      const bytes = fs.readFileSync(path.join(pdfDir, code + '.pdf'));
      assert.equal(digest(bytes), pdf.sha256, code + ' PDF changed');
    }
  }
}

// This is a conservative lower bound on the number of supporting works.
// Shared source material still requires an editorial check. Counting two
// URLs, catalog entries or copies of the same dispatch would overstate it.
function sourceInfo([title, url], inventory, label) {
  const host = new URL(url).hostname;
  const [by, code] = title.split(' · ');
  const isReturn = by === 'George F. Nafziger';
  const isCatalog = by === 'Combined Arms Research Library';
  if (isReturn || isCatalog) {
    const record = inventory[code];
    assert.ok(record, label + ' has no inventory entry for ' + code);
    if (isReturn) {
      assert.equal(record.pdf?.url, url, label + ' needs the actual PDF of ' + code);
      assert.equal(title, by + ' · ' + code + ' · ' + record.title, label + ' title mismatch for ' + code);
      return { code };
    }
    assert.equal(record.catalog, url, label + ' mismatched library record');
    return { catalog: code };
  }
  assert.ok(!archivePattern.test(url) && !catalogPattern.test(url), label + ' unlabelled Nafziger source');
  if (/(^|\.)wikipedia\.org$/.test(host)) return {};
  return { work: publishers.get(host) ?? shared.get(by) ?? by };
}

function* claims(review) {
  for (const group of [...review.sides, ...Object.values(review.units)]) {
    for (const key of [
      'identity',
      'participation',
      'people',
      'vessels',
      'commanders',
      'children',
      'roster',
    ]) {
      if (!Object.hasOwn(group, key)) continue;
      for (const item of [group[key]].flat()) yield [group.name + ' ' + key, item];
    }
  }
}

// loadCatalog has already checked every name, role, value and source number.
export function auditStudy(pack, inventory) {
  const review = pack.orderOfBattle.verification;
  assert.ok(review, pack.id + ' has no OOB review');
  const refs = pack.sources.map((source) => sourceInfo(source, inventory, pack.id));
  const sources = (numbers) => numbers.map((n) => refs[n - 1]);
  const returns = refs.flatMap((ref, i) => (ref.code ? [i + 1] : []));
  assert.deepEqual(review.nafziger.sources, returns, pack.id + ' incomplete Nafziger comparison');
  assert.ok(
    sources(review.sources).some((ref) => ref.work),
    pack.id + ' needs another account'
  );
  const counts = zeroes();
  const used = new Set(review.sources);
  let otherEvidence = false;
  for (const [field, item] of claims(review)) {
    const label = pack.id + ' ' + field;
    counts[item.rating]++;
    const cited = sources(item.sources);
    assert.ok(!cited.some((ref) => ref.catalog), label + ' cites a catalog record as evidence');
    const works = new Set(cited.map((ref) => ref.work).filter(Boolean));
    if (works.size) otherEvidence = true;
    if (item.rating === 'documented' || item.rating === 'disputed') {
      assert.ok(works.size || cited.some((ref) => ref.code), label + ' needs more than Wikipedia');
    }
    if (item.rating === 'corroborated') {
      assert.ok(works.size >= 2, label + ' needs two supporting works beyond Wikipedia and Nafziger');
    }
    for (const n of item.sources) used.add(n);
  }
  assert.ok(otherEvidence, pack.id + ' needs a second source for its roster review');
  for (const n of returns) assert.ok(used.has(n), pack.id + ' has an unused PDF');
  // This also catches changes to the order of numbered sources, contextual
  // notes and strength dates that would otherwise leave valid references.
  const hash = digest(JSON.stringify([pack.sources, pack.orderOfBattle]));
  return { counts, hash, codes: returns.map((n) => refs[n - 1].code) };
}

const labels = {
  direct: 'Same action',
  context: 'Related forces only',
  none: 'No matching return located',
};

function link(title, url) {
  const target = url.startsWith('https://') ? '<' + url + '>' : url;
  return '[' + title.replace(/[[\]]/g, '\\$&') + '](' + target + ')';
}

function renderStudy({ pack, file, counts, hash, codes }, inventory) {
  const { nafziger, checked, summary, sources } = pack.orderOfBattle.verification;
  const pdfs = codes.map((code) => {
    const entry = inventory[code];
    return link(code, entry.pdf.url) + ' (' + link('catalog', entry.catalog) + ')';
  });
  const lines = [
    '<a name="' + pack.id + '"></a>',
    '',
    '## ' + link(pack.name, file),
    '',
    pack.date + ' · ' + pack.place + ' · Reviewed ' + checked,
    '',
    ['**' + labels[nafziger.coverage] + '**', ...pdfs].join(' · '),
    '',
    summary,
    '',
    ratings
      .filter((r) => counts[r])
      .map((r) => counts[r] + ' ' + r)
      .join(' · '),
    '',
    '<details><summary>Comparison sources and scope</summary>',
    '',
  ];
  for (const n of sources) {
    const [title, url, note] = pack.sources[n - 1];
    lines.push('- ' + n + ' · ' + link(title, url) + ' — ' + note);
  }
  lines.push('', '</details>', '', '<!-- OOB and sources SHA-256 ' + hash + ' -->', '');
  return lines;
}

export function campaignReport(manifest, catalog, inventory, dir) {
  const counts = zeroes();
  const coverage = { direct: 0, context: 0, none: 0 };
  const used = new Set();
  const years = new Map();
  const studies = catalog.packs.filter((p) => p.campaign === manifest.name).sort(catalog.byStart);
  for (const pack of studies) {
    const result = auditStudy(pack, inventory);
    for (const key of ratings) counts[key] += result.counts[key];
    coverage[pack.orderOfBattle.verification.nafziger.coverage]++;
    for (const code of result.codes) used.add(code);
    const year = pack.start.slice(0, 4);
    if (!years.has(year)) years.set(year, []);
    const file = path.relative(path.join(dir, 'oob'), catalog.files.get(pack.id)).split(path.sep).join('/');
    years.get(year).push({ pack, file, ...result });
  }
  const records = Object.values(inventory);
  const available = records.filter((record) => record.pdf).length;
  const content = [
    '# ' + manifest.name + ' orders of battle',
    '',
    '[How to read this review](../../../docs/oob-review.md) · [Nafziger inventory](nafziger.json)',
    '',
    'The ' +
      studies.length +
      ' studies contain ' +
      total(counts).toLocaleString('en-US') +
      ' assessments. Each one covers a particular identity, appearance, command, strength or roster entry. ' +
      'A match to the action can cover only one side or a single phase.',
    '',
    'The inventory lists ' +
      records.length +
      ' catalog records. Of the ' +
      available +
      ' archived PDFs screened, ' +
      used.size +
      ' appear in the studies below. ' +
      'Choose a study to see the comparison and open its sources.',
    '',
    '| Year | Studies | Same action | Related forces only | No matching return |',
    '| --- | ---: | ---: | ---: | ---: |',
  ];
  const reports = new Map();
  const index = [];
  for (const [year, items] of years) {
    const file = 'oob/' + year + '.md';
    const row = Object.keys(coverage).map(
      (k) => items.filter(({ pack }) => pack.orderOfBattle.verification.nafziger.coverage === k).length
    );
    content.push('| ' + [link(year, file), items.length, ...row].join(' | ') + ' |');
    const page = [
      '# ' + manifest.name + ' · ' + year,
      '',
      '[All years](../OOB.md) · [Reading the ratings](../../../../docs/oob-review.md)',
      '',
      'Study titles open the full JSON. Source numbers match the atlas and its exported rosters.',
      '',
    ];
    index.push('## ' + year, '');
    for (const item of items) {
      index.push('- ' + link(item.pack.name, file + '#' + item.pack.id) + ' · ' + item.pack.date);
      page.push(...renderStudy(item, inventory));
    }
    index.push('');
    reports.set(file, page.join('\n'));
  }
  content.push(
    '| ' + ['**Total**', studies.length, ...Object.values(coverage)].join(' | ') + ' |',
    '',
    ...index
  );
  reports.set('OOB.md', content.join('\n'));
  return { reports, coverage, counts, used, studies: studies.length };
}

function main(args) {
  const { values } = parseArgs({
    args,
    options: { write: { type: 'boolean' }, 'pdf-dir': { type: 'string' } },
  });
  const catalog = loadCatalog();
  for (const manifest of catalog.manifests) {
    const dir = path.join(campaignsDir, manifest.id, 'research');
    const list = path.join(dir, 'nafziger.json');
    // New campaigns opt in by providing an inventory, which can be empty.
    if (!fs.existsSync(list) && !fs.existsSync(path.join(dir, 'OOB.md'))) continue;
    const inventory = readJson(list);
    checkInventory(inventory, values['pdf-dir']);
    const out = campaignReport(manifest, catalog, inventory, dir);
    if (values.write) fs.mkdirSync(path.join(dir, 'oob'), { recursive: true });
    for (const [name, body] of out.reports) {
      const file = path.join(dir, name);
      if (values.write) fs.writeFileSync(file, body);
      else
        assert.ok(
          fs.readFileSync(file, 'utf8') === body,
          file +
            ' has changed. Review citation numbers and claims before running npm run audit:oob -- --write.'
        );
    }
    console.log(
      manifest.name,
      out.studies,
      'studies,',
      total(out.counts),
      'assessments,',
      out.used.size,
      'cited PDFs',
      out.coverage,
      out.counts
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
