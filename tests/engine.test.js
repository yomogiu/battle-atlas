// No DOM, campaign files, bundler or preset registry required.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample, draft, legacy } from './fixtures.js';
import { compile, createCompiler, headcount, positionAt } from '../src/engine/index.js';

const west = (p) => p.orderOfBattle.sides[0].units[0];

test('places and routes compile without mutating the input or export', () => {
  const p = draft();
  const b = compile(p);
  const u = b.sides[0].units[0];
  assert.deepEqual(u.pos, [
    [-16, 0],
    [-16, 0],
    [15, 0],
  ]);
  assert.deepEqual(b.story[0].paths.west, [
    [0, -47, -8],
    [0.85, -16, 0],
  ]);
  const cue = b.story[0].cues[0];
  assert.equal(cue.length, 5);
  const world = b.build();
  assert.equal(cue[5], world.terrain(0, 0) + 1);
  assert.deepEqual(positionAt(world, b, 0, u, 0.425).slice(0, 2), [-31.5, -4]);
  const cast = b.actors(world, 1, b, 0.4);
  assert.equal(cast.guns.length, 6);
  b.actors(world, 0, b, 0.9);
  assert.deepEqual(b.actors(b.build(), 1, b, 0.4), cast);
  assert.equal(cue.length, 6);
  u.children[0].name = 'Local change';
  assert.deepEqual(p, sample);
  assert.deepEqual(b.pack, sample);
  assert.deepEqual(compile(JSON.stringify(b.pack)).pack, sample);
});

test('the compiler rejects broken references, malformed timing and unknown input', () => {
  const invalid = [
    [(p) => (p.version = 0), /version/],
    [(p) => (p.fitScenes = 'yes'), /fitScenes/],
    [(p) => (p.related = [p.id]), /exclude this battle/],
    [(p) => (p.related = ['other', 'other']), /distinct IDs/],
    [(p) => (p.related = ['#unknown']), /lowercase ID/],
    [(p) => (p.related = []), /entries/],
    [(p) => (p.start = '1776-02-31'), /YYYY/],
    [(p) => (p.review = '<bad>'), /plain text/],
    [(p) => (p.theater = '<unsafe>'), /plain text/],
    [(p) => (p.terrain.roads[0][2] = p.terrain.roads[0][1]), /repeated/],
    [(p) => (p.terrain = { preset: 'missing' }), /registered/],
    [(p) => (p.terrain = { preset: '../other' }), /lowercase/],
    [(p) => (p.orderOfBattle.sides[1].units[0].id = 'west'), /Duplicate/],
    [(p) => (west(p).at = 'missing'), /unknown place/],
    [(p) => (p.scenes[0].enter = { west: [6, 1] }), /already/],
    [(p) => (p.scenes[0].move.unknown = [0, 0]), /unknown unit/],
    [
      (p) =>
        (p.scenes[1].paths = {
          west: [
            [0, 0, 0],
            [0.9, 5, 5],
          ],
        }),
      /previous position/,
    ],
    [
      (p) =>
        (p.scenes[1].paths = {
          west: [
            [0.6, -16, 0],
            [0.3, 5, 5],
          ],
        }),
      /increase/,
    ],
    [(p) => (p.scenes[2].watch = { other: 'Go' }), /unknown unit/],
    [(p) => (p.name = '<script>'), /plain text/],
    [(p) => (p.sources = [['Fake', 'javascript:bad', 'Check']]), /HTTPS/],
    [(p) => (p.sources = [['Fake', 'https://name@example.com/', 'Check']]), /without credentials/],
    [(p) => (p.scenes[0].seconds = -2), /seconds/],
    [(p) => (p.scenes[0].moves = {}), /unknown field/],
    [(p) => (west(p).rows = 1000), /between/],
    [(p) => (p.scenes[0].paths = JSON.parse('{"__proto__":[]}')), /unknown field/],
    [(p) => (p.name = 'ï'.repeat(262144)), /512 KB/],
  ];
  for (const [edit, pattern] of invalid) {
    const p = draft();
    edit(p);
    assert.throws(() => compile(p), pattern, String(edit));
  }
});

test('mapped members affect positions, roster and command records do not change the cast', () => {
  const p = draft();
  p.fitScenes = true;
  p.related = ['sample-b', 'sample-c'];
  p.orderOfBattle.sides[0].commanders = ['First commander', 'Successor'];
  p.orderOfBattle.sides[0].commandNote = 'Command changed on the second morning.';
  west(p).commanders = ['Company commander'];
  west(p).roster = [{ name: 'Named detachment', role: 'Reported company' }];
  const b = compile(p),
    original = compile(sample);
  assert.deepEqual(b.pack, p);
  assert.deepEqual(b.sides[0].units[0].roster, west(p).roster);
  const cast = b.actors(b.build(), 1, b, 0.4);
  assert.deepEqual(cast, original.actors(original.build(), 1, original, 0.4));
  west(p).children[0].offset[0] += 10;
  const other = compile(p);
  const shifted = other.actors(other.build(), 1, other, 0.4);
  assert.equal(shifted.figures.length, cast.figures.length);
  for (const [i, f] of cast.figures.entries()) {
    const dx = f.id === 'west' && f.sub === 0 ? 10 : 0;
    assert(Math.abs(shifted.figures[i].x - f.x - dx) < 1e-9);
  }
});

test('the order of battle separates mapped entries from named roster entries', () => {
  const invalid = [
    [(p) => delete p.orderOfBattle, /orderOfBattle/],
    [(p) => (p.sides = p.orderOfBattle.sides), /unknown field/],
    [(p) => p.orderOfBattle.sides.pop(), /2 entries/],
    [(p) => (p.orderOfBattle.sides[0].commanders = 'Name'), /commanders/],
    [(p) => (p.orderOfBattle.sides[1].commandNote = ''), /command note/],
    [(p) => (west(p).commanders = ['Captain', ' captain ']), /twice/],
    [(p) => (west(p).commanders = []), /commanders/],
    [(p) => (west(p).commanders = ['<Captain>']), /plain text/],
    [(p) => (west(p).at = null), /start/],
    [(p) => (west(p).icon = null), /icon/],
    [(p) => (west(p).rows = null), /integer/],
    [(p) => (p.orderOfBattle.sides[0].label = null), /label/],
    [(p) => (west(p).strength = '3 companies'), /unknown field/],
    [(p) => (west(p).children = [['Name', 'Role', 1, 2]]), /object/],
    [(p) => delete west(p).children[0].offset, /offset/],
    [(p) => (west(p).children[0].offset = [0, '2']), /offset/],
    [(p) => (west(p).roster = [['Name', 'Role']]), /object/],
    [(p) => (west(p).roster = [{ name: 'Name' }]), /role/],
    [(p) => (west(p).roster = [{ name: 'Name', role: '<script>' }]), /plain text/],
    [(p) => (west(p).roster = [{ name: 'Name', role: 'Officer', offset: [1, 2] }]), /unknown field/],
  ];
  for (const [edit, pattern] of invalid) {
    const p = draft();
    edit(p);
    assert.throws(() => compile(p), pattern, String(edit));
  }
});

test('unknown strengths stay unknown and separate groups do not inflate totals', () => {
  for (const people of [-1, 1.2, '2 companies', null, 0]) {
    const p = draft();
    p.orderOfBattle.sides[0].people = people;
    assert.throws(() => compile(p), /headcount/);
  }
  const p = draft(),
    side = p.orderOfBattle.sides[0];
  side.people = 100;
  assert.throws(() => compile(p), /exceed the side total/);
  west(p).separate = true;
  assert.equal(headcount(compile(p).sides[0]), '≈100');
  delete west(p).people;
  assert.throws(() => compile(p), /numeric headcount/);
  delete west(p).estimate;
  assert.equal(headcount(compile(p).sides[0].units[0]), null);
  delete side.people;
  delete side.estimate;
  west(p).people = 75;
  assert.equal(headcount(compile(p).sides[0]), null);
  assert.equal(headcount(compile(p).sides[0].units[0]), '75');
});

test('version 1 conversion is lossless for roles, offsets, comparisons and estimates', () => {
  for (const [strength, expected] of [
    ['82 men', '82'],
    ['~1,200', '≈1,200'],
    ['≈700', '≈700'],
    ['4 companies', null],
    ['2 lines', null],
    ['3 regiments', null],
    ['Part of ≈400', null],
    ['Unknown', null],
    ['Mixed', null],
    ['Disputed', null],
  ]) {
    const old = legacy();
    old.sides[0].units[0].strength = strength;
    const before = structuredClone(old);
    const b = compile(old);
    const u = west(b.pack);
    assert.deepEqual(old, before);
    assert.equal(b.pack.version, 2);
    assert(!('sides' in b.pack));
    assert(!('strength' in u));
    assert.equal(headcount(u), expected);
    assert.equal(u.strengthNote, !expected && strength !== 'Unknown' ? strength : undefined);
    assert.deepEqual(u.children, west(sample).children);
    assert.deepEqual(u.roster, [{ name: 'Named detachment', role: 'Reported company' }]);
    assert.equal(b.strengthAt, sample.orderOfBattle.strengthAt);
    assert.deepEqual(compile(b.pack).pack, b.pack);
  }
  const p = legacy();
  p.sides[0].units[0].roster = [['One field']];
  assert.throws(() => compile(p), /roster entry/);
  p.orderOfBattle = {};
  assert.throws(() => compile(p), /one order of battle/);
});

test('trusted presets are scoped to a compiler and cannot inject choreography through JSON', () => {
  const presets = new Map([
    [
      'test-field',
      {
        build: () => compile(sample).build(),
        prepare() {
          throw Error('Unexpected hook');
        },
      },
    ],
  ]);
  const local = createCompiler(presets);
  presets.clear();
  const p = { ...draft(), terrain: { preset: 'test-field' } };
  assert(local(p).build().faces.length);
  assert.throws(() => compile(p), /registered preset/);
  assert.throws(() => local({ ...p, prepare: 'module.js' }), /unknown field/);
});

test('mounted symbols retain their last direction when paused', () => {
  const p = draft();
  west(p).icon = 'rider';
  delete p.scenes[0].move;
  p.scenes[0].paths = {
    west: [
      [0, -47, -8],
      [0.2, -35, -4],
      [0.6, -35, -4],
      [0.85, -16, 0],
    ],
  };
  const b = compile(p);
  const halted = b.actors(b.build(), 0, b, 0.4).figures.find((f) => f.id === 'west');
  assert(!halted.walking);
  assert.deepEqual(halted.direction, [12, 4]);
});

test('a train follows its route as a single unflagged land marker', () => {
  const p = draft();
  west(p).icon = 'wagon';
  delete west(p).children;
  delete west(p).rows;
  delete west(p).columns;
  const b = compile(p);
  const { figures, flags, shipCount } = b.actors(b.build(), 0, b, 0.35);
  const train = figures.filter((f) => f.id === 'west');
  assert.equal(train.length, 1);
  assert.equal(train[0].icon, 'wagon');
  assert.deepEqual(train[0].direction, [31, 8]);
  assert.equal(shipCount, 0);
  assert.equal(flags.length, 1);
});
