import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draft } from './fixtures.js';
import { compile } from '../src/engine/index.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';
import { evidencePanel } from '../src/viewer/evidence.js';

function reviewed() {
  const p = draft();
  p.sources = [
    ['Roll', 'https://example.org/roll', 'The day before.'],
    ['Journal', 'https://example.org/journal', 'The day itself.'],
  ];
  const order = p.orderOfBattle;
  const west = order.sides[0].units[0];
  west.commanders = ['A. Leader'];
  west.roster = [{ name: 'A. Name', role: 'First company' }];
  const documented = () => ({ rating: 'documented', sources: [1] });
  const assess = ({ name, people }) => ({
    name,
    identity: documented(),
    participation: { rating: 'limited', sources: [1] },
    people: { value: people, rating: 'disputed', sources: [1, 2] },
  });
  order.verification = {
    checked: '2026-12-16',
    nafziger: { coverage: 'none', sources: [] },
    summary: 'The dated records disagree.',
    sources: [1, 2],
    sides: order.sides.map(assess),
    units: {
      west: {
        ...assess(west),
        commanders: [{ name: west.commanders[0], rating: 'corroborated', sources: [1, 2] }],
        roster: west.roster.map((r) => ({ ...r, rating: 'unverified', sources: [] })),
        children: west.children.map(({ name, role }) => ({
          name,
          role,
          rating: 'illustrative',
          sources: [],
        })),
      },
      east: assess(order.sides[1].units[0]),
    },
  };
  return p;
}

test('evidence is optional, travels with exported sources and is independent of runtime positions', () => {
  assert.equal(evidencePanel(compile(draft())), '');
  const p = reviewed();
  const b = compile(p);
  const report = orderOfBattleReport(b.pack);
  assert.deepEqual(report.orderOfBattle, p.orderOfBattle);
  assert.deepEqual(report.sources, p.sources);
  report.orderOfBattle.verification.units.west.note = 'Edited copy';
  assert.deepEqual(b.pack, p);
  assert.match(evidencePanel(b), /No matching Nafziger return/);
  const html = evidencePanel(b, b.sides[0].units[0]);
  assert.match(html, /Unverified/);
  assert.match(html, /Disputed \[1, 2\]/);
  assert.equal(html.match(/href=/g).length, 2);
});

test('an assessment cannot silently follow another roster, command, count or unit', () => {
  for (const edit of [
    (v) => delete v.units.west,
    (v) => (v.units.new = v.units.west),
    (v) => v.sides.reverse(),
    (v) => delete v.sides[0].people,
    (v) => v.units.west.people.value++,
    (v) => v.units.west.children.reverse(),
    (v) => (v.units.west.roster[0].role = 'Changed'),
    (v) => v.units.west.roster.push(v.units.west.roster[0]),
    (v) => (v.units.west.commanders[0].name = 'B. Leader'),
    (v) => (v.units.west.note = '<markup>'),
    (v) => (v.checked = '2026-02-30'),
  ]) {
    const p = reviewed();
    edit(p.orderOfBattle.verification);
    assert.throws(() => compile(p), /evidence|verification|date/i, String(edit));
  }
});

test('each rating requires the correct number of distinct, valid citations', () => {
  for (const [rating, sources] of [
    ['corroborated', [1]],
    ['disputed', [2, 2]],
    ['limited', []],
    ['documented', []],
    ['documented', [0]],
    ['documented', [3]],
    ['unverified', [1]],
    ['illustrative', [1.5]],
    ['constructor', [1]],
    ['unknown', []],
  ]) {
    const p = reviewed();
    p.orderOfBattle.verification.sides[0].identity = { rating, sources };
    assert.throws(() => compile(p), /evidence/);
  }
  const duplicate = reviewed();
  duplicate.sources[1][1] = duplicate.sources[0][1];
  assert.throws(() => compile(duplicate), /repeats a source/);
  for (const [coverage, sources] of [
    ['direct', []],
    ['none', [1]],
    ['context', [5]],
    ['other', []],
  ]) {
    const p = reviewed();
    p.orderOfBattle.verification.nafziger = { coverage, sources };
    assert.throws(() => compile(p), /Nafziger/);
  }
});
