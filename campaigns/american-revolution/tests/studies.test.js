import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, headcount, isVessel } from '../../../src/engine/index.js';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas } = loadCatalog(new URL('../', import.meta.url));
const get = (id) => atlas.find((b) => b.id === id);

test('embarkations, field orders and adjacent returns keep their own citations', () => {
  function titles(study, select) {
    const { sources, orderOfBattle } = get(study).pack;
    return select(orderOfBattle.verification.units)
      .sources.map((n) => sources[n - 1][0])
      .join(' / ');
  }
  const transport = titles('boston', (u) => u.perc.roster[0]);
  assert.match(transport, /776CAP/);
  assert.doesNotMatch(transport, /776CAA/);
  assert.match(
    titles('boston', (u) => u.thom.people),
    /George Washington/
  );
  assert.match(
    titles('princeton', (u) => u.dra.participation),
    /George Washington/
  );
  assert.doesNotMatch(
    titles('princeton', (u) => u.dra.participation),
    /776LAG/
  );
  assert.match(
    titles('princeton', (u) => u.sul.children[1]),
    /Heitman/
  );
  assert.match(
    titles('the-hook', (u) => u.mar.participation),
    /Deux-Ponts/
  );
  assert.match(
    titles('august-convoy', (u) => u.eic.roster[0]),
    /Charles Hardy/
  );
});

test('same-day studies follow the campaign sequence', () => {
  assert.deepEqual(
    atlas.filter((b) => b.pack.start === '1775-04-19').map((b) => b.id),
    ['lexington', 'concord', 'battle-road']
  );
  assert(atlas.every((b, i) => !i || b.pack.start >= atlas[i - 1].pack.start));
});

test('Concord keeps the relief party and farm party separate from the bridge count', () => {
  const b = get('concord'),
    w = b.build();
  const [provincials, regulars] = b.sides;
  assert.equal(regulars.units[0].pos[4], null);
  assert.deepEqual(regulars.units[3].pos[4], [66, 26]);
  assert.equal(b.actors(w, 2, b, 0.3).guns.filter((g) => g.firing).length, 3);
  assert.equal(b.actors(w, 2, b, 0.6).guns.filter((g) => g.firing).length, 6);
  assert.deepEqual(b.sides.map(headcount), ['≈400', '≈96']);
  assert.deepEqual(provincials.units.map(headcount), ['≈38', '≈360']);
  const included = regulars.units.filter((u) => !u.separate);
  assert.equal(included.length, 2);
  assert(included.every((u) => headcount(u) === null));
  const farm = regulars.units.find((u) => u.id === 'search');
  assert.equal(headcount(farm), '≈120');
  assert(farm.separate);
  assert.equal(headcount(regulars.units.find((u) => u.id === 'relief')), null);
  const after = compile(b.pack);
  assert.equal(headcount(after.sides[1].units.find((u) => u.id === 'search')), '≈120');
  assert.equal(headcount(after.sides[1]), '≈96');
});

test('Valcour and Whitehaven preserve naval and mixed formations', () => {
  const b = get('valcour-island');
  const afloat = b.actors(b.build(), 0, b, 0.5);
  assert(afloat.figures.length > 0 && afloat.figures.every((f) => isVessel(f.icon)));
  assert.deepEqual([...new Set(afloat.figures.map((f) => f.side))], [0, 1]);
  assert.equal(afloat.flags.length, 0);
  assert(afloat.figures.some((f) => f.icon === 'ship'));
  const landing = get('whitehaven');
  const shore = landing.actors(landing.build(), 2, landing, 0.5);
  assert.equal(shore.figures.filter((f) => f.icon === 'boat').length, 2);
  assert.equal(shore.shipCount, shore.figures.filter((f) => isVessel(f.icon)).length);
  assert.equal(shore.figures.filter((f) => f.id === 'fre' && f.icon === 'citizen').length, 1);
  assert.equal(shore.flags.length, 2);
  const badBoat = structuredClone(landing.pack);
  badBoat.orderOfBattle.sides[0].units.find((u) => u.icon === 'boat').columns = 2;
  assert.throws(() => compile(badBoat), /one ship or boat/);
  for (const [edit, match] of [
    [(p) => (p.terrain.sea = false), /Islands/],
    [(p) => (p.terrain.islands = [[0, 0, -1, 5]]), /radius/],
    [(p) => (p.orderOfBattle.sides[0].units[0].rows = 2), /one ship/],
  ]) {
    const p = structuredClone(b.pack);
    edit(p);
    assert.throws(() => compile(p), match);
  }
});

test('a ship changing hands never doubles the fleet total', () => {
  const chart = get('ranger-drake');
  assert.deepEqual(
    chart.sides.map((s) => s.vessels),
    [1, 1]
  );
  assert.deepEqual(chart.sides.map(headcount), [null, null]);
  assert.equal(chart.fleetAt, chart.pack.orderOfBattle.fleetAt);
  assert.equal(chart.pack.theater, 'Atlantic');
  const prize = chart.sides[0].units.find((u) => u.id === 'prz');
  const drake = chart.sides[1].units.find((u) => u.id === 'dra');
  assert(prize.pos.every((p, i) => !!p !== !!drake.pos[i]));
  for (const [edit, match] of [
    [(o) => delete o.fleetAt, /both sides/],
    [(o) => delete o.sides[1].vessels, /both sides/],
    [(o) => (o.sides[0].vessels = 1.1), /integer/],
    [(o) => (o.sides[1].vessels = 0), /between/],
    [(o) => (o.fleetAt = ''), /plain text/],
  ]) {
    const p = structuredClone(chart.pack);
    edit(p.orderOfBattle);
    assert.throws(() => compile(p), match);
  }
});

test('Cowpens retains the bearing of mounted groups when seeking', () => {
  const b = get('cowpens'),
    world = b.build();
  const dragoons = (scene, t) => b.actors(world, scene, b, t).figures.filter((f) => f.id === 'was');
  const east = dragoons(3, 0.25);
  assert.equal(east.length, 2);
  assert(east.every((f) => f.icon === 'rider' && f.walking && f.direction[0] > 0));
  assert(dragoons(4, 0.44).every((f) => f.direction[0] < 0));
  assert(dragoons(3, 1).every((f) => !f.walking && f.direction[0] > 0));
  assert.deepEqual(dragoons(3, 0.25), east);
});

test('command notes distinguish succession and disputed leadership from force names', () => {
  const lexington = get('lexington');
  assert.deepEqual(lexington.sides[0].commanders, ['John Parker']);
  assert.deepEqual(lexington.sides[1].units.find((u) => u.id === 'pit').commanders, ['John Pitcairn']);
  const oriskany = get('oriskany').sides[1];
  assert.equal(oriskany.commanders, undefined);
  assert.match(oriskany.commandNote, /differ/);
  const uncertain = get('valcour-island').sides[0].units.find((u) => u.id === 'ny');
  assert.equal(uncertain.commanders, undefined);
  assert.match(uncertain.commandNote, /Reed/);
  const drake = get('ranger-drake').sides[1].units.find((u) => u.id === 'dra');
  assert.deepEqual(drake.commanders, ['George Burdon', 'John Walsh']);
  assert.match(drake.commandNote, /took charge/);
  const stuarts = get('cuddalore-siege').sides[0].units.filter((u) => ['stu', 'sea'].includes(u.id));
  assert.deepEqual(
    stuarts.map((u) => u.commanders[0]),
    ['Major General James Stuart', 'Lieutenant Colonel James Stuart']
  );
});
