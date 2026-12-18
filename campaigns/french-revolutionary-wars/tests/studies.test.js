import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { headcount, isVessel } from '../../../src/engine/index.js';
import { bridgeType } from '../../../src/engine/terrain/bridges.js';
import { frozen } from '../../../src/engine/terrain/changes.js';
import { landDepth, shoreDistance } from '../../../src/engine/terrain/coast.js';
import { loadCatalog } from '../../../scripts/catalog.js';

const { atlas } = loadCatalog(new URL('../', import.meta.url));
const valmy = atlas.find((b) => b.id === 'valmy');

test('Valmy distinguishes the four returns', () => {
  const french = valmy.pack.orderOfBattle.verification.nafziger;
  assert.equal(french.coverage, 'direct');
  assert.deepEqual(
    french.sources.map((n) => valmy.pack.sources[n - 1][0].split(' · ')[1]),
    ['792IAC', '792IAD', '792IAI', '792IAJ']
  );
});

test('Valmy preserves its effect timing and replay', () => {
  const b = valmy,
    world = b.build();
  assert.deepEqual(b.sides.map(headcount), ['≈36,000', '≈34,000']);
  const a = b.actors(world, 4, b, 0.37);
  b.actors(world, 1, b, 0.6);
  assert.deepEqual(b.actors(world, 4, b, 0.37), a);
  for (const t of [0, 0.16, 0.19, 0.35, 0.5, 0.71, 0.9, 1]) {
    const exchange = b.actors(world, 2, b, t);
    assert.deepEqual(new Set(exchange.guns.filter((g) => g.firing).map((g) => g.side)), new Set([0, 1]));
    assert(!b.actors(world, 6, b, t).guns.some((g) => g.firing));
  }
  const lull = b.actors(world, 4, b, 0.35);
  assert(lull.blast && !lull.guns.some((g) => g.firing));
});

const studies = new Map(atlas.map((b) => [b.id, b]));
const unit = (battle, id) => battle.sides.flatMap((s) => s.units).find((u) => u.id === id);
const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);

test('the campaign guide reaches every published study through a narrative chapter', () => {
  const index = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const covered = new Set();
  for (const [, file] of index.matchAll(/\]\((guide\/[^)]+\.md)\)/g)) {
    const chapter = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    for (const [, id] of chapter.matchAll(/\]\(\.\.\/battles\/\d{4}\/([\w-]+)\.json\)/g)) covered.add(id);
  }
  assert.deepEqual(covered, new Set(studies.keys()));
});

test('the French campaign can be followed from Valmy using only the related studies', () => {
  const visited = new Set(['valmy']);
  for (const id of visited) {
    const b = studies.get(id);
    assert.equal(b.campaign, 'French Revolutionary Wars');
    assert(new Set(b.sources.map((source) => source[1])).size >= 2, id);
    assert(b.pack.theater && b.pack.start && b.accuracy, id);
    for (const next of b.pack.related) {
      assert(studies.get(next)?.pack.related.includes(id), id + ' → ' + next);
      visited.add(next);
    }
  }
  assert.deepEqual(visited, new Set(studies.keys()));
});

test('the first withdrawal from La Croix precedes Chazot’s return to the pass', () => {
  const b = studies.get('croix-aux-bois');
  const post = unit(b, 'post');
  const fourth = unit(b, 'fourth');
  const chazot = unit(b, 'chazot');
  assert.deepEqual(post.pos[0], b.pack.places['La Croix']);
  assert.deepEqual(fourth.pos[1], fourth.pos[0]);
  assert.equal(chazot.pos[1], null);
  assert.equal(post.pos[2], null);
  assert(distance(chazot.pos[3], b.pack.places['La Croix']) < 10);
  assert(distance(chazot.pos.at(-1), b.pack.places.Vouziers) < 5);
});

test('the capitulation at Mainz precedes occupation and Harville stays short of Mont Panisel', () => {
  const mainz = studies.get('mainz-1792');
  const body = unit(mainz, 'body');
  assert(distance(body.pos.at(-2), mainz.pack.places.Mainz) > 20);
  assert(distance(body.pos.at(-1), mainz.pack.places.Mainz) < 6);
  const mons = studies.get('jemappes');
  const harville = unit(mons, 'harville');
  assert(harville.pos.every((p) => distance(p, mons.pack.places.Ciply) < 10));
  assert.equal(unit(mons, 'turn').pos[3], null);
  assert(unit(mons, 'turn').pos[4][1] < mons.pack.places.Jemappes[1]);
});

test('the Maastricht wings retire on different banks and the Breda expedition stays south', () => {
  const maas = studies.get('maastricht-1793');
  assert.deepEqual(unit(maas, 'diet').pos.at(-1), maas.pack.places.Haccourt);
  assert.deepEqual(unit(maas, 'lev').pos.at(-1), maas.pack.places.Visé);
  const breda = studies.get('breda-1793');
  assert(unit(breda, 'flers').separate);
  assert(unit(breda, 'breda').pos[1][0] > breda.pack.places.Breda[0]);
  assert(unit(breda, 'right').pos[1][0] < unit(breda, 'breda').pos[1][0]);
  for (const u of breda.sides[0].units)
    assert(u.pos.every((p) => !p || p[1] > breda.pack.places['Hollands Diep'][1]));
});

test('Champmorin’s scouts precede both lines and the centre remains beyond the Gete overnight', () => {
  const b = studies.get('neerwinden');
  assert.deepEqual(b.sides.map(headcount), ['≈44,500', '≈39,000']);
  assert(distance(unit(b, 'scout').pos[0], b.pack.places.Léau) < 3);
  for (const id of ['eight', 'keating']) {
    const u = unit(b, id);
    assert.deepEqual(u.pos[3], u.pos[0]);
    assert(u.pos[4][0] > b.pack.places.Helen[0]);
  }
  assert(distance(unit(b, 'six').pos.at(-2), b.pack.places.Tienen) < 3);
  assert(distance(unit(b, 'five').pos.at(-2), b.pack.places.Laar) < 8);
  for (const id of ['one', 'two', 'three', 'four', 'five'])
    assert(unit(b, id).pos.at(-1)[0] < b.pack.places.Neerheylissem[0]);
});

test('Freytag drops out after Rexpoëde and the pursuit leaves last', () => {
  const b = studies.get('hondschoote');
  assert(distance(unit(b, 'fre').pos[2], b.pack.places.Rexpoëde) < 8);
  assert(unit(b, 'fre').pos.slice(3).every((p) => p === null));
  assert.equal(unit(b, 'van').pos.findIndex(Boolean), 3);
  const pursuit = unit(b, 'pursuit');
  assert(pursuit.pos.slice(0, -1).every((p) => p === null));
  assert.deepEqual(pursuit.pos.at(-1), b.pack.places.Houtem);
});

test('the centre reaches the Geisberg while the outer columns are still held up', () => {
  const b = studies.get('geisberg');
  assert(distance(unit(b, 'cen').pos[3], b.pack.places.Geisberg) < 4);
  assert(unit(b, 'jac').pos.every((p) => distance(p, b.pack.places.Climbach) < 1));
  const michaud = unit(b, 'mi').pos;
  assert(michaud.slice(0, -1).every((p) => distance(p, michaud[0]) < 1));
  assert.deepEqual(michaud.at(-1), b.pack.places.Schleithal);
});

test('the local returns for Thouars and Luçon cover men also shown at individual posts', () => {
  const roll = (id, key, n) => unit(studies.get(id), key).roster.slice(0, n)
    .reduce((total, { role }) => total + parseInt(role.replace(',', ''), 10), 0);
  assert.equal(roll('thouars', 'q', 4), 3150);
  assert.equal(roll('lucon', 'tu', 3), 5988);
  assert.equal(studies.get('lucon').pack.orderOfBattle.sides[0].people, 6000);
  assert.equal(unit(studies.get('nantes'), 'can').roster.length, 9);
});

test('Chevardin moves from the left flank to the rear guard before the relief from Clisson', () => {
  const b = studies.get('torfou');
  for (const id of ['el', 'ro']) assert.equal(unit(b, id).pos.findIndex(Boolean), 2);
  const guard = unit(b, 'che').pos;
  assert(guard[0][1] < unit(b, 'mar').pos[0][1]);
  assert(guard[3][0] > unit(b, 'kle').pos[3][0]);
  assert.equal(guard.filter(Boolean).length, 4);
  assert(unit(b, 'mar').roster.some((u) => u.name === 'Chasseurs de Kastel'));
  assert(unit(b, 'kle').roster.some((u) => u.name === '7th and 8th Vosges'));
  for (const id of ['vi', 'can']) assert.equal(unit(b, id).pos.findIndex(Boolean), 4);
});

test('the Virée leaves families near Avranches and splits at Ancenis', () => {
  const b = studies.get('viree-de-galerne');
  const column = unit(b, 'col').pos;
  const places = b.pack.places;
  assert.deepEqual(column[0], places.Varades);
  assert.deepEqual(column[2], places.Laval);
  assert(distance(unit(b, 'wait').pos[4], places.Avranches) < 6);
  assert.deepEqual(column[8], places.Ancenis);
  assert(unit(b, 'cross').pos[9][1] > places['Ancenis passage'][1]);
  assert.deepEqual(column[9], places.Blain);
  assert.deepEqual(column.at(-1), places.Savenay);
});

test('Tilly is relieved in Le Mans and arrives late at Savenay', () => {
  const b = studies.get('le-mans-1793');
  assert.deepEqual(unit(b, 'ti').pos[3], b.pack.places['Main square']);
  assert(unit(b, 'kl').pos[3][1] > b.pack.places.Pontlieue[1]);
  assert.deepEqual(unit(b, 'kl').pos[4], b.pack.places['Main square']);
  assert(unit(b, 'col').pos[3][0] < b.pack.places['Sarthe bridge'][0]);
  const s = studies.get('savenay');
  assert.equal(unit(s, 'ti').pos.findIndex(Boolean), 2);
  assert(unit(s, 'ti').pos[2][0] < unit(s, 'ma').pos[2][0]);
});

test('Jordy is ashore before Haxo and Aubertin cross the Gois in succession', () => {
  const b = studies.get('noirmoutier');
  const haxo = unit(b, 'ha').pos;
  assert(distance(unit(b, 'jo').pos[2], b.pack.places.Barbâtre) < 2);
  assert.deepEqual(haxo[0], haxo[1]);
  assert(distance(haxo[2], b.pack.places.Gois) < 2);
  assert(unit(b, 'au').pos[2][0] > haxo[2][0]);
  assert(distance(haxo[3], b.pack.places.Barbâtre) < 6);
  assert.equal(unit(b, 'env').pos.findIndex(Boolean), 5);
});

test('the April bridge retreat and the June departure from Bellegarde are separate', () => {
  const b = studies.get('ceret');
  const bridge = b.pack.places['Pont du Diable'];
  assert(unit(b, 'field').pos.at(-1)[1] < bridge[1]);
  assert(unit(b, 'sau').pos.at(-1)[1] > bridge[1]);
  assert(unit(b, 'bel').pos.every((p) => distance(p, b.pack.places.Bellegarde) < 1));
  const siege = studies.get('bellegarde-1793');
  const garrison = unit(siege, 'bel').pos;
  assert.deepEqual(garrison.at(-2), siege.pack.places.Bellegarde);
  assert(distance(garrison.at(-1), siege.pack.places['La Jonquera road']) < 2);
});

test('the Spanish infantry columns at Perpignan never reach the French camp', () => {
  const b = studies.get('perpignan');
  const ridge = b.pack.places['Mas Serre'];
  for (const id of ['os', 'am', 'co']) {
    assert(unit(b, id).pos.every((p) => !p || p[1] > ridge[1]));
  }
  assert.equal(unit(b, 'cu').pos.findIndex(Boolean), b.story.length - 1);
});

test('the division from Salses arrives after the initial attack at Peyrestortes', () => {
  const b = studies.get('peyrestortes');
  const camp = b.pack.places['Spanish camp'];
  const goguet = unit(b, 'go').pos;
  assert(distance(goguet[4], b.pack.places.Rivesaltes) < 6);
  assert(distance(goguet[4], camp) > 15);
  assert(distance(goguet[6], camp) < 6);
  assert(distance(unit(b, 'pe').pos[6], camp) < 10);
});

test('at Truillas the study follows Chuquet’s reading of the orders', () => {
  const b = studies.get('truillas');
  const camp = b.pack.places['Spanish camp'];
  assert(unit(b, 'le').pos.every((p) => p[0] > camp[0]));
  assert(unit(b, 'ao').pos.every((p) => p[0] < camp[0]));
  assert.deepEqual(unit(b, 'da').pos[2], b.pack.places['Outer work']);
  assert(distance(unit(b, 'go').pos[2], b.pack.places.Thuir) < 16);
  assert(distance(unit(b, 'da').pos.at(-1), b.pack.places['The Aspres']) < 2);
});

test('Villelongue distinguishes the rout from the later mounted passage', () => {
  const b = studies.get('villelongue');
  const ford = b.pack.places['Brouilla ford'];
  for (const id of ['gr', 'ra', 'ca']) {
    const u = unit(b, id).pos;
    assert(u[2][1] > ford[1] && u[3][1] < ford[1]);
    assert.equal(u[4], null);
  }
  for (const id of ['la', 'ln', 'sa']) {
    const u = unit(b, id).pos;
    assert.equal(u.findIndex(Boolean), 4);
    assert(u[4][1] > ford[1] && u.at(-1)[1] < ford[1]);
  }
});

test('the two sieges on the Côte Vermeille agree on both basins and the central spur', () => {
  const a = studies.get('collioure-1793');
  const b = studies.get('collioure');
  assert.deepEqual(a.pack.places, b.pack.places);
  for (const feature of ['islands', 'hills', 'walls', 'roads'])
    assert.deepEqual(a.pack.terrain[feature], b.pack.terrain[feature]);
  assert.deepEqual(unit(a, 'so').pos.at(-1), unit(b, 'st').pos[0]);
  assert.deepEqual(unit(b, 'st').pos[5], b.pack.places['Fort Saint-Elme']);
  assert.deepEqual(unit(b, 'as').pos[6], b.pack.places['Fort Saint-Elme']);
  assert.equal(unit(b, 'em').pos.findIndex(Boolean), 7);
  assert(distance(unit(b, 'na').pos.at(-1), b.pack.places['Toward the Col de Banyuls']) < 2);
});

test('Le Boulou keeps the crest, brigade relief and two-bank pursuit in sequence', () => {
  const b = studies.get('le-boulou');
  const first = studies.get('first-boulou');
  for (const feature of ['bridges', 'rivers'])
    assert.deepEqual(first.pack.terrain[feature], b.pack.terrain[feature]);
  assert(unit(first, 'de').pos.every((p) => p[0] > first.pack.places.Montesquieu[0]));
  const places = b.pack.places;
  assert.deepEqual(unit(b, 'ma').pos[1], places['Sant Cristau']);
  assert(distance(unit(b, 'fr').pos[4], places.Montesquieu) < 3);
  assert(unit(b, 'lm').pos[4][1] < places['Brouilla ford'][1]);
  assert(unit(b, 'lm').pos[5][1] > places['Brouilla ford'][1]);
  const train = unit(b, 'tr').pos.at(-1);
  const laBarre = unit(b, 'lb').pos;
  const quesnel = unit(b, 'qn').pos;
  assert(laBarre[7][1] < 0 && quesnel[7][1] > 0);
  assert(laBarre.at(-1)[0] < train[0] && quesnel.at(-1)[0] > train[0]);
  assert.equal(unit(b, 'md').pos.at(-1)[1], places['Col de Portell'][1]);
  assert(unit(b, 'lm').pos.at(-1)[1] < places['Col de Portell'][1]);
});

test('the Muga studies keep the pre-reservoir river but change brigade assignments', () => {
  const may = studies.get('muga-may');
  const aug = studies.get('san-lorenzo');
  for (const feature of ['rivers', 'bridges', 'hills'])
    assert.deepEqual(may.pack.terrain[feature], aug.pack.terrain[feature]);
  const places = may.pack.places;
  assert(distance(unit(may, 'mi').pos[1], places.Foundry) < 3);
  assert(distance(unit(may, 'mi').pos[2], places['Sant Llorenç']) < 10);
  assert(distance(unit(may, 'mi').pos[3], places.Foundry) < 3);
  assert(distance(unit(aug, 'gu').pos[0], places.Foundry) < 3);
  assert(distance(unit(aug, 'mi').pos[0], places.Magdalena) < 3);
  assert.equal(unit(aug, 'mi').pos[5], null);
  assert(unit(aug, 'po').pos.every((p) => distance(p, places.Darnius) < 4));
});

test('Bellegarde receives the convoy before surrender and sends prisoners in two directions', () => {
  const b = studies.get('bellegarde-1794');
  assert(distance(unit(b, 'cv').pos[1], b.pack.places.Bellegarde) < 7);
  assert(unit(b, 'si').pos.slice(0, -1).every((p) => p === null));
  assert(distance(unit(b, 'si').pos.at(-1), b.pack.places['Toward Céret']) < 5);
  assert(distance(unit(b, 'fo').pos.at(-1), b.pack.places['Toward Perpignan']) < 5);
});

test('the sentry at Mont-roig covers the western tower before Papin reaches the east', () => {
  const b = studies.get('mont-roig');
  const p = b.pack.places;
  assert(p['Castell de Mont-roig'][0] < p['Eastern summit'][0]);
  assert(distance(unit(b, 'ta').pos[0], p['Eastern summit']) < 3);
  assert(distance(unit(b, 'ro').pos[1], p['Castell de Mont-roig']) < 4);
  assert(unit(b, 'pa').pos[2][0] > unit(b, 'ta').pos[2][0]);
});

test('Guieu stays at La Fita while Davin reaches Terrades and Beaufort returns', () => {
  const b = studies.get('magdalena');
  const f = b.pack.places['La Fita'];
  assert.deepEqual(b.pack.terrain.rivers, studies.get('san-lorenzo').pack.terrain.rivers);
  assert.deepEqual(unit(b, 'da').pos[4], b.pack.places['Terrades gorge']);
  assert(distance(unit(b, 'bf').pos[4], f) > 18);
  assert(distance(unit(b, 'bf').pos.at(-1), f) < 9);
  assert(unit(b, 'gu').pos.slice(2).every((p) => distance(p, f) < 10));
});

test('the Black Mountain change of command precedes Guillot’s transfer and the second attack', () => {
  const b = studies.get('black-mountain');
  const p = b.pack.places;
  const gl = unit(b, 'gl');
  assert.deepEqual(unit(b, 'dg').pos[0], p['Mont-roig']);
  assert.equal(unit(b, 'dg').pos[3], null);
  assert(unit(b, 'by').pos[3]);
  assert.deepEqual(unit(b, 'pe').pos[5], p['La Jonquera']);
  assert(distance(gl.pos[4], p['Roc Blanc']) > 45);
  assert(distance(gl.pos[5], p['Roc Blanc']) < 10);
  assert.equal(unit(b, 'un').pos[8], null);
  assert(unit(b, 'au').pos[8][1] < p['Pont de Molins'][1]);
  assert(unit(b, 'ch').pos[8][1] > p['Pont de Molins'][1]);
  assert(unit(b, 'au').roster.some((u) => u.name === '9th Drôme' && u.role.includes('Bon')));
  assert(unit(b, 'ch').roster.some((u) => u.name === '9th Drôme' && u.role.includes('Verdier')));
});

test('the town is occupied before the governor hands over the separate fort at Figueres', () => {
  const b = studies.get('figueres');
  assert.deepEqual(unit(b, 'dr').pos[3], b.pack.places.Figueres);
  assert.equal(unit(b, 'ke').pos[4], null);
  assert.deepEqual(unit(b, 'ke').pos.at(-1), b.pack.places['Sant Ferran']);
  assert(b.pack.places['Sant Ferran'].every((c, i) => c < b.pack.places.Figueres[i]));
});

test('at Roses the coastal fort falls before the fleet changes and the citadel is evacuated', () => {
  const b = studies.get('roses');
  assert.deepEqual(unit(b, 'fr').pos[5], b.pack.places['Castell de la Trinitat']);
  assert.equal(unit(b, 'tr').pos[5], null);
  assert(unit(b, 'la').pos[6] && unit(b, 'gv').pos[6]);
  assert.equal(unit(b, 'la').pos[7], null);
  assert(unit(b, 'iz').pos[7]);
  assert.equal(unit(b, 'iz').pos[8], null);
  assert(distance(unit(b, 'rgd').pos[8], b.pack.places.Citadel) < 5);
  assert(distance(unit(b, 'ev').pos[8], b.pack.places.Citadel) > 40);
});

test('at Bàscara the two Spanish mounted columns join on the north bank before withdrawing', () => {
  const b = studies.get('bascara');
  assert.deepEqual(b.pack.terrain.rivers, studies.get('pontos').pack.terrain.rivers);
  const a = unit(b, 's1');
  const c = unit(b, 's2');
  assert(a.pos[1][0] < c.pos[1][0] && distance(a.pos[1], c.pos[1]) > 10);
  assert(distance(a.pos[2], c.pos[2]) < 8);
  assert(a.pos[2][1] < b.pack.places['Torroella ford'][1]);
  assert(a.pos[3][1] > b.pack.places['Torroella ford'][1]);
  assert.equal(unit(b, 'au').pos[3], null);
  assert(distance(unit(b, 'be').pos[6], b.pack.places['Borrassà']) < 4);
});

test('the two commanders leave Camprodon by different passes during the Ripoll expedition', () => {
  const b = studies.get('ripoll');
  const p = b.pack.places;
  assert(distance(unit(b, 'dp').pos[2], p.Ripoll) < 5);
  assert(distance(unit(b, 'ch').pos[2], p.Camprodon) < 5);
  assert.deepEqual(unit(b, 'ch').pos.at(-1), p.Villefranche);
  assert.deepEqual(unit(b, 'dp').pos.at(-1), p['Prats-de-Mollo']);
});

test('the same outpost holds in 1794 and surrenders in 1795 at Bellver', () => {
  const first = studies.get('bellver-1794');
  const last = studies.get('bellver-1795');
  assert.deepEqual(first.pack.places, last.pack.places);
  assert.deepEqual(unit(first, 'be').pos[2], first.pack.places['Talltendre rock']);
  assert.deepEqual(unit(first, 'be').pos.at(-1), first.pack.places.Talltendre);
  assert.deepEqual(unit(last, 'td').pos[2], last.pack.places['Talltendre rock']);
  assert.equal(unit(last, 'td').pos[3], null);
  assert(unit(last, 'tr').pos[2][1] < last.pack.places['Bellver bridge'][1]);
  assert(distance(unit(last, 'tr').pos[3], last.pack.places.Bellver) < 7);
  assert.equal(unit(last, 'cr').pos[4], null);
  assert(unit(last, 'cr').pos[5]);
});

test('the Calvaire is recovered twice and the Liberté redoubt holds in February', () => {
  const b = studies.get('sans-culottes');
  assert.deepEqual(unit(b, 'hill').pos[1], b.pack.places.Calvaire);
  assert.deepEqual(unit(b, 'top').pos[3], b.pack.places.Calvaire);
  assert.deepEqual(unit(b, 'jun').pos[5], b.pack.places.Calvaire);
  assert.deepEqual(unit(b, 'aux').pos[6], b.pack.places.Calvaire);
  assert(unit(b, 'lib').pos.every((p) => distance(p, b.pack.places['Liberté redoubt']) === 0));
});

test('the two French columns of June 1794 reach different passes above Baigorri', () => {
  const b = studies.get('izpegi');
  assert.deepEqual(unit(b, 'led').pos.at(-1), b.pack.places.Izpegi);
  assert.deepEqual(unit(b, 'lav').pos.at(-1), b.pack.places.Berdaritz);
  assert(distance(b.pack.places['Casa Fuerte'], b.pack.places.Berdaritz) < 10);
  assert(distance(b.pack.places['Casa Fuerte'], b.pack.places.Izpegi) > 40);
});

test('Frégeville follows Dessein over the ford while Moncey is still on Aya', () => {
  const b = studies.get('san-marcial');
  const [ford] = b.pack.places['Upper ford'];
  assert(unit(b, 'des').pos[1][0] < ford);
  assert(unit(b, 'fre').pos[1][0] > ford);
  assert(unit(b, 'fre').pos[2][0] < ford);
  assert.deepEqual(unit(b, 'mon').pos[2], b.pack.places['Aiako Harria']);
  assert.deepEqual(unit(b, 'lam').pos[3], null);
});

test('the garrison leaves San Sebastián for Oiartzun after the signed agreement', () => {
  const b = studies.get('donostia');
  assert.deepEqual(unit(b, 'cit').pos[2], b.pack.places['Mount Urgull']);
  assert(distance(unit(b, 'town').pos[3], b.pack.places.Glacis) < 5);
  assert.deepEqual(unit(b, 'town').pos[4], b.pack.places.Oiartzun);
  assert(distance(unit(b, 'occ').pos[4], b.pack.places['San Sebastián']) < 3);
});

test('the two commanders named Dumas are distinguished at Eugi and Burguete stays open', () => {
  const b = studies.get('mezkiritz');
  assert.deepEqual(unit(b, 'dum').commanders, ['Anne-Joseph Dumas']);
  assert(unit(b, 'del').pos.every((p) => distance(p, b.pack.places.Burguete) > 20));
  assert(distance(unit(b, 'fil').pos.at(-1), b.pack.places.Burguete) < 7);
});

test('Osuna goes through Arce before the Orbaizeta garrison leaves its works', () => {
  const b = studies.get('orbaizeta');
  assert.deepEqual(unit(b, 'osu').pos[3], b.pack.places.Burguete);
  assert.deepEqual(unit(b, 'osu').pos[4], b.pack.places['Aoiz road']);
  assert.deepEqual(unit(b, 'fab').pos[4], b.pack.places['Orbaizeta works']);
  assert.deepEqual(unit(b, 'rou').pos[5], b.pack.places['Orbaizeta works']);
  assert(unit(b, 'fab').pos[5][1] > b.pack.places['Arce valley'][1]);
});

test('Schilt precedes Dessein into Vitoria while Crespo reaches Bilbao ahead of the French', () => {
  const b = studies.get('vitoria');
  assert.deepEqual(unit(b, 'sch').pos[3], b.pack.places.Vitoria);
  assert.deepEqual(unit(b, 'des').pos[4], b.pack.places.Vitoria);
  assert.deepEqual(unit(b, 'cres').pos[4], b.pack.places.Bilbao);
  assert.deepEqual(unit(b, 'env').pos[6], b.pack.places.Bilbao);
  assert.deepEqual(unit(b, 'fl').pos[7], b.pack.places.Bilbao);
  assert.deepEqual(unit(b, 'cres').pos[7], b.pack.places['Pancorbo road']);
});

test('Miollis crosses twice while the pursuing squadrons stop on the Aquende side', () => {
  const b = studies.get('miranda');
  for (const id of ['mi', 'cav']) {
    const p = unit(b, id).pos;
    assert(p[0][1] < 0 && p[1][1] > 0 && p[4][1] < 0);
  }
  assert(unit(b, 'es').pos[4][1] > 0);
  assert.deepEqual(unit(b, 'lev').pos[3], b.pack.places['La Picota']);
  assert.deepEqual(unit(b, 'will').pos[5], b.pack.places['Camp above La Puebla']);
});

test('the crossing at Montmélian and downstream delay at Barraux occur on different days', () => {
  const b = studies.get('les-marches');
  assert.deepEqual(unit(b, 'left').pos[3], b.pack.places['Aiguebelle road']);
  assert.deepEqual(unit(b, 'mm').pos[4], b.pack.places['Saint-Pierre road']);
  assert(unit(b, 'hl').pos[5][0] < b.pack.places['Barraux crossing'][0]);
  assert(unit(b, 'hl').pos[6][0] > b.pack.places['Barraux crossing'][0]);
  const a = studies.get('savoy-1792');
  assert.deepEqual(unit(a, 'south').pos.at(-1), a.pack.places['Mont Cenis']);
  assert.deepEqual(unit(a, 'aos').pos.at(-1), a.pack.places['Little St Bernard']);
});

test('the patrol reaches Nice ahead of Brunet and the two coastal garrisons surrender in order', () => {
  const b = studies.get('nice-1792');
  assert.deepEqual(unit(b, 'pat').pos[3], b.pack.places.Nice);
  assert.deepEqual(unit(b, 'body').pos[3], b.pack.places['Sainte-Hélène']);
  assert.deepEqual(unit(b, 'body').pos[4], b.pack.places.Nice);
  assert.deepEqual(unit(b, 'mac').pos[6], b.pack.places['Mont Alban']);
  assert.deepEqual(unit(b, 'ans').pos[6], b.pack.places.Villefranche);
  assert(unit(b, 'rest').pos[6][0] < b.pack.places['Lower Var ford'][0]);
});

test('Braus and Brouis lie on different roads from Sospel and the relief misses Lucéram', () => {
  const a = studies.get('brouis'), b = studies.get('sospel');
  const p = b.pack.places;
  assert.deepEqual(a.pack.places, p);
  assert(p['Col de Braus'][0] < p.Sospel[0] && p.Sospel[0] < p['Col de Brouis'][0]);
  assert.deepEqual(unit(a, 'pat').pos[1], p['Col de Brouis']);
  assert.deepEqual(unit(a, 'pat').pos[2], p['Col du Pérus']);
  assert.deepEqual(unit(b, 'div').pos[4], p['Lucéram']);
  assert(distance(unit(b, 'sal').pos[4], p.Moulinet) < 7);
  assert.deepEqual(unit(b, 'ctr').pos[6], p.Sospel);
  assert.deepEqual(unit(b, 'br').pos[8], p['L’Escarène']);
});

test('the January and May operations in the Sulcis use the same bridge and opposite crossings', () => {
  const a = studies.get('carloforte'), b = studies.get('san-pietro');
  assert.deepEqual(a.pack.places, b.pack.places);
  for (const feature of ['islands', 'bridges', 'roads', 'hills']) {
    assert.deepEqual(a.pack.terrain[feature], b.pack.terrain[feature]);
  }
  const p = a.pack.places;
  assert(unit(a, 'd').pos[4][0] > p['Santa Caterina bridge'][0]);
  assert(unit(a, 'land').pos.at(-1)[0] < p['Santa Caterina bridge'][0]);
  assert.deepEqual(unit(b, 'sa').pos[2], p.Calasetta);
  assert(distance(unit(b, 'bt').pos[3], p.Carloforte) < 6);
  assert(distance(unit(b, 'g').pos.at(-1), p.Carloforte) < 6);
});

test('the Calamosca detachment stays afloat and the Quartu brigades separate at dusk', () => {
  const sea = studies.get('cagliari'), beach = studies.get('quartu');
  assert(isVessel(unit(sea, 'pat').icon));
  assert.deepEqual(unit(sea, 'cov').pos[5], sea.pack.places.Calamosca);
  assert.deepEqual(unit(beach, 'two').pos[5], beach.pack.places.Ford);
  assert(unit(beach, 'two').pos[5][0] < unit(beach, 'v').pos[5][0]);
  assert(unit(beach, 'three').pos[5][0] > unit(beach, 'one').pos[5][0]);
  assert.deepEqual(unit(beach, 'ret').pos[7], beach.pack.places['First camp']);
  assert.deepEqual(unit(beach, 'p').pos[7], unit(beach, 'p').pos[5]);
});

test('the French reach Santo Stefano and recover the isolated grenadiers without crossing to La Maddalena', () => {
  const b = studies.get('la-maddalena');
  assert.deepEqual(unit(b, 'bon').pos[3], b.pack.places['Northern hill']);
  assert.deepEqual(unit(b, 'gr').pos[6], b.pack.places['Eastern shore']);
  assert(distance(unit(b, 'fe').pos[6], b.pack.places['Eastern shore']) < 10);
  for (const id of ['bon', 'qu', 'ce', 'gr'])
    assert(unit(b, id).pos.every((p) => !p || p[1] > b.pack.places.Channel[1]));
});

test('the Upper Var columns meet as Rose escapes by Rigaud', () => {
  const b = studies.get('puget-theniers'), p = b.pack.places;
  assert.deepEqual(unit(b, 'lo').pos[2], p['La Rove']);
  assert.deepEqual(unit(b, 'ro').pos[2], p['Thiéry']);
  assert.deepEqual(unit(b, 'ca').pos[3], p.Villars);
  assert(distance(unit(b, 'ma').pos[3], p.Villars) < 6);
  assert.deepEqual(unit(b, 'te').pos[3], p.Clans);
});

test('Dagobert reaches Lantosque before Brunet and the provision train', () => {
  const b = studies.get('vesubie'), p = b.pack.places;
  assert.deepEqual(unit(b, 'd').pos[4], p.Lantosque);
  assert(distance(unit(b, 'b').pos[4], p['Loda bridge']) < 6);
  assert.equal(unit(b, 'p').pos[5], null);
  assert(distance(unit(b, 'p').pos.at(-1), p.Lantosque) < 12);
});

test('the 1st Hérault occupies La Bollène while the 2nd deploys with Brunet at Saint-Julien', () => {
  const b = studies.get('belvedere'), p = b.pack.places;
  assert.deepEqual(unit(b, 'h').pos[0], p['La Bollène']);
  assert.deepEqual(unit(b, 'd').pos[1], p.Flaut);
  assert.deepEqual(unit(b, 'b').pos[3], p['Saint-Julien']);
  assert.equal(unit(b, 'e').pos[3], null);
  assert(unit(b, 'e').pos[4][0] > unit(b, 'b').pos[4][0]);
  assert.deepEqual(unit(b, 's').pos[5], p['Roquebillière']);
  assert.deepEqual(unit(b, 'b').pos[6], p['Belvédère']);
});

test('Masséna reaches Mangiabo before the occupation of Moulinet and Doller leaves last', () => {
  const b = studies.get('mangiabo'), p = b.pack.places;
  assert.deepEqual(unit(b, 'ma').pos[4], p.Mangiabo);
  assert.deepEqual(unit(b, 'gr').pos[6], p.Moulinet);
  assert(distance(unit(b, 'do').pos[6], p['Col du Pérus']) < 10);
  assert.deepEqual(unit(b, 'do').pos[7], p['Breil road']);
});

test('Sérurier changes fronts before the three attacks on the Authion', () => {
  const flank = studies.get('raus');
  const first = studies.get('authion-8');
  const b = studies.get('authion'), p = b.pack.places;
  assert.deepEqual(unit(flank, 's').pos[4], flank.pack.places['Fougasse road']);
  assert.equal(unit(flank, 's').pos[5], null);
  assert.deepEqual(unit(b, 's').pos[0], p.Fougasse);
  assert.deepEqual(first.pack.places, p);
  // The first two advances turn back within a scene. The third holds to the next scene.
  for (const i of [2, 3, 4]) {
    assert(b.story[i].paths.s.some(([, x, z]) => distance([x, z], p['Deux Flèches']) < 4));
  }
  assert.deepEqual(unit(b, 'g').pos.at(-1), p.Tueis);
  assert.deepEqual(unit(b, 'm').pos.at(-1), p.Ventabren);
});

test('Valloire stays occupied through Épierre while the Beaufort column turns the Cormet', () => {
  const b = studies.get('savoy-1793');
  const v = unit(b, 'p');
  assert.equal(v.pos[1], null);
  for (const p of v.pos.slice(2, 7)) assert.deepEqual(p, b.pack.places.Valloire);
  assert.deepEqual(unit(b, 'c').pos[7], b.pack.places['Cormet d’Aime']);
  assert.deepEqual(v.pos[7], b.pack.places.Valmeinier);
  assert.deepEqual(unit(b, 'l').pos.at(-1), b.pack.places.Modane);
  const e = studies.get('epierre');
  assert.deepEqual(unit(e, 'h').pos[5], e.pack.places.Berget);
  assert.deepEqual(unit(e, 'h').pos[6], e.pack.places['Le Merle']);
  assert.deepEqual(unit(e, 'e').pos[7], e.pack.places['La Chapelle']);
});

test('the French leave Sallanches by Saint-Martin and later approach it on both banks', () => {
  const aug = studies.get('sallanches-aug');
  assert(unit(aug, 't').pos[0][0] < 0);
  assert(unit(aug, 't').pos[1][0] > 0);
  const cluses = studies.get('cluses');
  assert.equal(unit(cluses, 's').pos[2], null);
  assert.deepEqual(unit(cluses, 's').pos[3], cluses.pack.places['Châtillon']);
  assert.deepEqual(unit(cluses, 's').pos[4], cluses.pack.places.Cluses);
  const sep = studies.get('sallanches');
  assert.deepEqual(unit(sep, 'v').pos[5], sep.pack.places.Miribel);
  assert.deepEqual(unit(sep, 'r').pos[6], sep.pack.places.Houches);
  assert.deepEqual(unit(sep, 'h').pos[6], sep.pack.places['Saint-Martin']);
});

test('the two Marine battalions retire separately and the Little St Bernard stays Sardinian', () => {
  const c = studies.get('cormet');
  assert.deepEqual(unit(c, 'b').pos[2], c.pack.places['Cormet de Roselend']);
  assert.deepEqual(unit(c, 'p').pos[2], c.pack.places['Cormet d’Arêches']);
  assert.deepEqual(unit(c, 'h').pos[3], c.pack.places['Cormet d’Arêches']);
  const s = studies.get('seez');
  const crest = s.pack.places['Little St Bernard'];
  assert.deepEqual(unit(s, 'o').pos.at(-1), crest);
  for (const id of ['l', 'r']) assert(distance(unit(s, id).pos.at(-1), crest) > 15);
});

test('Flaut holds after the outposts fall and the Cerisière garrison leaves with the main body', () => {
  const f = studies.get('flaut');
  assert.deepEqual(unit(f, 'g').pos[2], f.pack.places.Flaut);
  assert.deepEqual(unit(f, 'a').pos[4], f.pack.places.Flaut);
  const c = studies.get('cerisiere');
  const n = studies.get('tete-des-pins');
  for (const b of [c, n]) {
    assert.deepEqual(b.pack.terrain.rivers, studies.get('sommelongue').pack.terrain.rivers);
  }
  assert.deepEqual(unit(c, 'c').pos[4], c.pack.places['La Cerisière']);
  assert.deepEqual(unit(c, 'c').pos[5], c.pack.places.Loda);
  assert.deepEqual(unit(n, 'm').pos[1], n.pack.places.Lantosque);
  assert.deepEqual(unit(n, 'm').pos[4], n.pack.places['Saint-Arnoux']);
});

test('Cucuglia changes hands twice before the three columns come up from the Estéron', () => {
  const a = studies.get('gilette-18');
  const b = studies.get('gilette');
  assert.deepEqual(a.pack.terrain.walls, b.pack.terrain.walls);
  assert.deepEqual(a.pack.terrain.rivers, studies.get('gilette-1').pack.terrain.rivers);
  assert.deepEqual(unit(a, 'y').pos[4], a.pack.places.Cucuglia);
  assert.deepEqual(unit(a, 'm').pos[5], a.pack.places.Cucuglia);
  assert.deepEqual(unit(a, 'c').pos[6], a.pack.places.Cucuglia);
  assert.deepEqual(unit(b, 'c').pos[3], b.pack.places.Longia);
  assert.deepEqual(unit(b, 'r').pos[3], b.pack.places['Lunel ravine']);
  assert.deepEqual(unit(b, 'g').pos.at(-1), b.pack.places.Gilette);
});

test('Guillot holds the pass as both heights change hands, then leads chasseurs into Le Figaret', () => {
  const a = studies.get('utelle');
  const b = studies.get('castel-gineste');
  const c = studies.get('brec-utelle');
  assert.deepEqual(unit(a, 'a').pos[1], a.pack.places.Parabouquet);
  assert.deepEqual(unit(a, 'r').pos[2], a.pack.places['Cime du Diamant']);
  for (const point of unit(a, 'g').pos) assert.deepEqual(point, a.pack.places['Pas del Gien']);
  assert.deepEqual(unit(a, 'p').pos.at(-1), a.pack.places.Parabouquet);
  assert.deepEqual(unit(a, 'c').pos.at(-1), a.pack.places['Cime du Diamant']);
  assert.deepEqual(b.pack.terrain.hills, c.pack.terrain.hills);
  assert.deepEqual(unit(b, 'f').pos.at(-1), c.pack.places['Castel Ginesté']);
  assert.deepEqual(unit(c, 'd').pos[5], c.pack.places['Le Figaret']);
  assert.deepEqual(unit(c, 'r').pos.at(-1), c.pack.places['Brec d’Utelle']);
  assert.deepEqual(unit(c, 'h').pos.at(-1), c.pack.places['Col du Fort']);
});

test('the crossings at Lyon keep the southern thrust distinct from the change at Saint-Irénée', () => {
  const a = studies.get('lyon-aug');
  const b = studies.get('lyon');
  const c = studies.get('sainte-foy');
  assert.deepEqual(a.pack.terrain.bridges, b.pack.terrain.bridges);
  assert.deepEqual(unit(a, 'd').pos.at(-1), a.pack.places.Panthod);
  assert.deepEqual(unit(b, 'l').pos[2], b.pack.places['Cuire cemetery']);
  assert.deepEqual(unit(b, 'r').pos.at(-1), b.pack.places['Saint-Irénée']);
  assert.deepEqual(unit(c, 'd').pos[2], c.pack.places['Saint-Irénée']);
  assert.deepEqual(unit(c, 'r').pos[4], c.pack.places['Saint-Irénée']);
  assert.deepEqual(unit(c, 'v').pos[5], c.pack.places['Cotton-bale work']);
  assert.ok(unit(c, 'v').pos.at(-1)[0] < c.pack.places['La Mulatière'][0]);
  assert.deepEqual(unit(c, 'p').pos.at(-1), c.pack.places['Sainte-Foy']);
});

test('Dours stays across the Rhône and the Marseille battalion changes sides once on Fabregoules', () => {
  const a = studies.get('avignon');
  const b = studies.get('marseille-1793');
  for (const point of unit(a, 'd').pos) assert.deepEqual(point, a.pack.places.Villeneuve);
  assert.deepEqual(unit(a, 'm').pos[2], a.pack.places['Le Pontet']);
  assert.deepEqual(unit(a, 'm').pos.at(-1), a.pack.places.Avignon);
  assert.deepEqual(unit(b, 'r').pos[2], [15, -12]);
  assert.equal(unit(b, 'j').pos[2], null);
  assert.equal(unit(b, 'r').pos[3], null);
  assert.deepEqual(unit(b, 'j').pos[3], [19, -5]);
  assert.deepEqual(unit(b, 'a').pos[3], b.pack.places['La Viste']);
  assert.deepEqual(unit(b, 'c').pos.at(-1), b.pack.places.Marseille);
});

test('the Toulon plans keep seventeen ships and the 29 August division leaves four outside', () => {
  const f = studies.get('toulon-fleet');
  const ids = [...'abcdefghiklmnopqr'];
  const outside = 'afil';
  assert.equal(f.sides[0].vessels, ids.length);
  assert.ok(unit(f, 'i').pos[0][0] < unit(f, 'a').pos[0][0]);
  assert.ok(unit(f, 'i').pos[1][0] > unit(f, 'a').pos[1][0]);
  assert.ok(unit(f, 'r').pos.every((p) => p[1] < -40));
  assert.deepEqual(ids.filter((k) => unit(f, k).pos.at(-1)[1] > 0), [...outside]);
  const a = studies.get('toulon-landing');
  const ps = a.pack.places;
  assert.deepEqual(unit(a, 'd').pos[1], unit(a, 'd').pos.at(-1));
  assert.equal(unit(a, 'i').pos[1], null);
  assert.ok(unit(a, 'i').pos[2][0] > ps['Ste-Marguerite'][0]);
  assert.ok(unit(a, 'h').pos[4][0] < unit(a, 'l').pos[4][0]);
  assert.deepEqual(unit(a, 'w').pos.at(-1), ps['Porte de France']);
  assert.deepEqual(unit(a, 'e').pos.at(-1), ps['Porte d’Italie']);
});

test('Mouret retreats to Le Beausset on 31 August, then returns by the Reppe and takes Ollioules', () => {
  const a = studies.get('ollioules-1');
  const b = studies.get('ollioules');
  assert.deepEqual(unit(a, 'm').pos.at(-1), a.pack.places['Le Beausset road']);
  assert.deepEqual(unit(a, 's').pos[3], a.pack.places.Ollioules);
  assert.equal(unit(a, 'r').pos[3], null);
  assert.deepEqual(unit(b, 'a').pos[1], b.pack.places['Évenos']);
  assert.deepEqual(unit(b, 'a').pos[2], b.pack.places['Cap Gros']);
  assert.ok(unit(b, 'd').pos[3]);
  assert.equal(unit(b, 'd').pos.at(-1), null);
  assert.deepEqual(unit(b, 'm').pos.at(-1), b.pack.places.Ollioules);
  assert.deepEqual(unit(b, 'b').pos.at(-1), b.pack.places['Le Broussan']);
});

test('Dardennes connects the inland wings, and the upper and lower Faron works have different fates', () => {
  const d = studies.get('dardennes');
  const f = studies.get('faron');
  assert.deepEqual(unit(d, 'w').pos.at(-1), d.pack.places.Dardennes);
  assert.deepEqual(unit(d, 'r').pos.at(-1), d.pack.places['Le Revest']);
  assert.deepEqual(d.pack.places['Le Revest'], f.pack.places['Le Revest']);
  for (const pos of unit(f, 'f').pos) assert.deepEqual(pos, f.pack.places['Fort Faron']);
  assert.deepEqual(unit(f, 'v').pos[2], f.pack.places['Croix-Faron']);
  assert.deepEqual(unit(f, 'm').pos[5], f.pack.places['Croix-Faron']);
  assert.equal(unit(f, 'b').pos[5], null);
  assert.deepEqual(unit(f, 'b').pos.at(-1), f.pack.places['Le Revest']);
});

test('the September flotilla returns, the October raiders return to Mulgrave and the army regains Les Arènes', () => {
  const s = studies.get('toulon-roads');
  assert.ok(unit(s, 'f').pos[2]);
  assert.equal(unit(s, 'f').pos[3], null);
  assert.ok(unit(s, 'o').pos.at(-1));
  assert.ok(unit(s, 'p').pos.slice(0, -1).every((p) => !p));
  assert.ok(unit(s, 'p').pos.at(-1));
  const r = studies.get('les-sablettes');
  assert.deepEqual(unit(r, 'n').pos.at(-1), r.pack.places['Fort Mulgrave']);
  const w = studies.get('toulon-west');
  assert.ok(unit(w, 'm').pos[2][0] < w.pack.places['Plateau des Caux'][0]);
  assert.deepEqual(unit(w, 'm').pos.at(-1), w.pack.places.Malbousquet);
  assert.deepEqual(unit(w, 'v').pos.at(-1), w.pack.places['Les Arènes']);
});

test('Cap Brun is recovered, O’Hara crosses separately and Mouret turns back short of Malbousquet', () => {
  const c = studies.get('cap-brun');
  const m = studies.get('malbousquet');
  assert.deepEqual(unit(c, 'l').pos[1], c.pack.places['Cap Brun']);
  assert.deepEqual(unit(c, 'b').pos.at(-1), c.pack.places['Cap Brun']);
  assert.deepEqual(m.pack.places['Convention battery'], studies.get('toulon-west').pack.places['Les Arènes']);
  assert.ok(unit(m, 'h').pos[1][0] > 40);
  assert.ok(unit(m, 'h').pos[2][0] < 0);
  assert.equal(unit(m, 'h').pos.at(-1), null);
  assert.deepEqual(unit(m, 'b').pos[4], m.pack.places['Convention battery']);
  assert.ok(unit(m, 'm').pos.at(-2)[0] > m.pack.places['Road bridge'][0]);
  assert.ok(unit(m, 'm').pos.at(-1)[0] < m.pack.places['Road bridge'][0]);
  for (const p of unit(m, 'f').pos) assert.deepEqual(p, m.pack.places.Malbousquet);
});

test('Mulgrave changes hands in December and the lower works have a separate evacuation', () => {
  const first = studies.get('little-gibraltar');
  const last = studies.get('mulgrave');
  const shore = studies.get('balaguier');
  assert(unit(first, 'g').pos.at(-1)[0] < 0);
  assert(unit(last, 'h').pos.at(-1)[0] > 50);
  assert(unit(last, 'm').pos[3] == null);
  assert(distance(unit(last, 'n').pos.at(-1), last.pack.places['Fort Mulgrave']) < 7);
  assert.deepEqual(unit(shore, 's').pos[0], shore.pack.places['Saint-Louis']);
  assert.deepEqual(unit(shore, 'r').pos[2], shore.pack.places['Saint-Charles']);
  assert.deepEqual(unit(shore, 'l').pos[5], shore.pack.places['Towards Toulon']);
  assert.deepEqual(unit(shore, 'o').pos.at(-1), shore.pack.places['Between the towers']);
});

test('the December pass is lost hours before the two Faron works', () => {
  const b = studies.get('faron-dec');
  const at = (id, i, name) => assert.deepEqual(unit(b, id).pos[i], b.pack.places[name]);
  at('c', 1, 'Pas de la Masque');
  at('i', 3, 'Croix-Faron');
  at('f', 3, 'Fort Faron');
  at('s', 3, 'Saint-Antoine');
  at('c', 5, 'Croix-Faron');
  at('l', 5, 'Fort Faron');
  at('g', 5, 'Saint-Antoine');
  at('a', 5, 'Artigues');
  at('l', 6, 'Artigues');
});

test('the siege uses the 4 December commands without adding later rolls to the field army', () => {
  const b = studies.get('toulon');
  const totals = ['r', 'm', 'a', 'e'].map((id) => unit(b, id).people);
  assert.deepEqual(totals, [6054, 5558, 6339, 12042]);
  assert.equal(totals.reduce((sum, count) => sum + count, 0), b.sides[0].people);
  assert.equal(b.sides[1].people, undefined);
  assert.equal(unit(b, 'e').roster.length, 42);
  assert.deepEqual(unit(b, 'p').pos[7], b.pack.places['Fort Mulgrave']);
  assert.deepEqual(unit(b, 'm').pos[9], b.pack.places.Malbousquet);
  assert.deepEqual(unit(b, 'm').pos.at(-1), b.pack.places.Arsenal);
});

test('the old basin survives and the harbour boats depart ahead of the guard at La Malgue', () => {
  const dock = studies.get('toulon-arsenal');
  const out = studies.get('toulon-evacuation');
  assert(unit(dock, 'o').pos.every((p) => distance(p, dock.pack.places['Old basin']) === 0));
  assert(!unit(dock, 'n').pos[4] && unit(dock, 't').pos[4]);
  assert.deepEqual(unit(dock, 's').pos.at(-1), dock.pack.places['Towards the narrows']);
  assert(unit(out, 'b').pos[0][1] > 0);
  assert.deepEqual(unit(out, 'g').pos[4], out.pack.places['La Malgue']);
  assert.deepEqual(unit(out, 'l').pos[2], out.pack.places.Postern);
  assert(unit(out, 'h').pos[6][0] > unit(out, 'k').pos[6][0]);
  assert(unit(out, 'h').pos[6][0] > unit(out, 'd').pos[6][0]);
});

test('the 28 September Lyon roll reconciles each station with its division', () => {
  const b = studies.get('lyon');
  const rolls = ['r', 'n', 'e'].map((id) => unit(b, id));
  assert.deepEqual(rolls.map((u) => u.people), [8806, 3513, 8872]);
  assert.equal(rolls.flatMap((u) => u.roster).length, 56);
  for (const u of rolls) {
    const sum = u.roster.reduce((total, row) => total + Number(/(\d+) present$/.exec(row.role)[1]), 0);
    assert.equal(sum, u.people);
  }
  assert.equal(rolls.reduce((sum, u) => sum + u.people, 0), 21191);
});

test('the force at Fréjus retains its September composition and the conflicting Var identification', () => {
  const d = studies.get('dardennes');
  const rows = unit(d, 'l').roster;
  assert.equal(rows.reduce((sum, row) => sum + parseInt(row.role, 10), 0), 3528);
  const entry = d.pack.orderOfBattle.verification.units.l.roster.find((row) => row.name === '7th Var');
  assert.equal(entry.rating, 'disputed');
});

test('the Vésubie station rolls keep the discrepancy in the Lantosque regulars visible', () => {
  const utelle = studies.get('utelle-feb');
  const lantosque = studies.get('vesubie');
  const sum = (b, id) => unit(b, id).roster.reduce((n, row) => n + parseInt(row.role, 10), 0);
  assert.equal(sum(utelle, 'v'), 1141);
  assert.equal(sum(lantosque, 'l'), 1730);
  assert.equal(lantosque.sides[1].people, 1680);
  assert.equal(lantosque.pack.orderOfBattle.verification.sides[1].people.rating, 'disputed');
});

test('the two detachments of the 42nd follow the original braces in the 21 November return', () => {
  const b = studies.get('castel-gineste');
  const rows = unit(b, 'f').roster.filter((u) => u.name.includes('42nd'));
  assert.deepEqual(rows.map((u) => u.role), ['Le Cros · 97', 'Utelle · 211']);
});

test('Dol follows the march from Baguer-Pican and keeps the planned Dinan route separate', () => {
  const b = studies.get('dol');
  const places = b.pack.places;
  for (const id of ['bo', 'we']) {
    const pos = unit(b, id).pos[0];
    assert(pos[0] > places.Dol[0]);
    assert(distance(pos, places['Baguer-Pican']) < 7);
  }
  assert(places['Dinan road'][0] < places.Dol[0]);
});

test('the relief at Le Mans and the two different 31st formations at Savenay', () => {
  const leMans = studies.get('le-mans-1793');
  const savenay = studies.get('savenay');
  assert.deepEqual(unit(leMans, 'kl').roster.map(({ name }) => name),
    ['Chasseurs Francs', 'Chasseurs de Kastel']);
  assert.match(unit(savenay, 'ti').roster[0].name, /^31st Line/);
  assert.match(unit(savenay, 'kl').roster[0].name, /^31st Gendarmerie/);
  assert(unit(savenay, 'gr').commanders.includes('Pierre François Verger-Dubareau'));
});

test('the Verdun garrison reconciles to the print without the relief column', () => {
  const b = studies.get('verdun-1792');
  const depots = unit(b, 'depots').roster;
  assert.equal(depots[1].name, '9th Chasseurs');
  assert.match(depots[1].role, /^176 /);
  const stated = (rows) => rows.reduce((total, row) => total + (parseInt(row.role, 10) || 0), 0);
  const allier = unit(b, 'vol').roster[0];
  const detachment = unit(b, 'vol').roster.at(-1);
  assert.match(detachment.role, /800/);
  const sharedEstimate = 1300;
  assert.equal(stated(depots) + stated([allier]) + unit(b, 'anjou').people + 800 + sharedEstimate, 4128);
});

test('the disputed Chazot list does not turn the 4th Ardennes into a marching unit', () => {
  const v = studies.get('croix-aux-bois').pack.orderOfBattle.verification;
  assert.equal(v.units.fourth.participation.rating, 'disputed');
  assert.equal(v.units.chazot.roster.find((u) => u.name === '3rd Ardennes').rating, 'disputed');
  assert.equal(v.units.rear.roster.filter((u) => u.rating === 'disputed').length, 2);
});

test('the two April expeditions cross different streams and divide before turning back', () => {
  const mons = studies.get('quievrain');
  const field = mons.pack.places;
  assert.deepEqual(unit(mons, 'post').pos[0], field['Quiévrain']);
  assert(unit(mons, 'left').pos[1][1] < unit(mons, 'centre').pos[1][1]);
  const right = unit(mons, 'reserve').pos;
  assert(right[1][1] > unit(mons, 'centre').pos[1][1]);
  assert(right.at(-2)[0] < field.Aunelle[0]);
  assert.deepEqual(right.at(-1), field['Quiévrain']);
  const lille = studies.get('marquain');
  const bridge = lille.pack.places['Tressin bridge'][0];
  for (const key of ['van', 'foot', 'gren', 'horse']) {
    const pos = unit(lille, key).pos;
    assert(pos[0][0] < bridge && pos[1][0] > bridge && pos.at(-1)[0] < bridge);
  }
  assert(unit(lille, 'right').pos[3][1] > unit(lille, 'van').pos[3][1]);
});

test('the Speyer prisoner list and Mainz regulars reconcile to their separate printed totals', () => {
  const sum = (rows) => rows.reduce((n, u) => n + parseInt(u.role.replace(',', ''), 10), 0);
  const speyer = studies.get('speyer-1792');
  const mainz = studies.get('mainz-1792');
  assert.equal(sum(unit(speyer, 'def').roster), 2546);
  assert.equal(speyer.pack.orderOfBattle.sides[1].people, 3000);
  assert.equal(sum(unit(mainz, 'town').roster.slice(0, 2)) + unit(mainz, 'austria').people, 2882);
});

test('the Jemappes opening list puts Bender on the right and separates the Mons battalion', () => {
  const b = studies.get('jemappes');
  assert(unit(b, 'lilien').roster.some((row) => row.name === 'Bender Infantry'));
  assert(!unit(b, 'cl').roster.some((row) => row.name.includes('Bender')));
  assert.equal(unit(b, 'beaulieu').roster.filter((row) => row.name.includes('Hohenlohe')).length, 2);
  assert.equal(b.pack.orderOfBattle.verification.units.ciply.roster[0].rating, 'disputed');
});

test('the Breda reinforcement is separate and its disputed Yonne entry is visible', () => {
  const b = studies.get('breda-1793');
  const o = b.pack.orderOfBattle;
  assert.equal(o.sides[0].people, 16000);
  assert.equal(unit(b, 'flers').people, 5967 + 339 + 84);
  assert(unit(b, 'flers').separate);
  assert.equal(o.verification.units.flers.roster.find((r) => r.name === 'Yonne volunteers').rating, 'disputed');
});

test('Neerwinden distinguishes the front line, the village and the Halle detachment', () => {
  const b = studies.get('neerwinden');
  assert.deepEqual(unit(b, 'line').commanders, ['Wenzel von Colloredo']);
  assert.equal(unit(b, 'wurt').kind, 'Second line detachment');
  assert.equal(unit(b, 'hod').roster.length, 2);
  assert.equal(b.pack.orderOfBattle.verification.units.line.commanders[0].rating, 'disputed');
});

test('the two Ferrands and the transfer from Balland remain distinct', () => {
  const before = studies.get('valenciennes-1793').pack.orderOfBattle;
  const town = unit(studies.get('dunkirk-1793'), 'town');
  assert.deepEqual(before.sides[0].commanders, ['Jean Henri Becays Ferrand']);
  assert(town.commanders.includes('Jacques Ferrand'));
  const b = studies.get('wattignies');
  const army = b.pack.orderOfBattle.sides[0];
  assert.deepEqual(unit(b, 'gar').commanders, ['Jacques Ferrand']);
  assert(unit(b, 'gar').separate);
  const divisions = ['fro', 'bal', 'duq', 'cord', 'bea'].map((key) => unit(b, key));
  assert.equal(divisions.flatMap((u) => u.roster).length, 110);
  for (const u of divisions) {
    const sum = u.roster.reduce((n, r) => n + parseInt(r.role.replace(',', ''), 10), 0);
    assert.equal(sum, u.people);
  }
  assert.equal(army.people, 43754);
  assert.equal(army.units.reduce((n, u) => n + (u.people ?? 0), 0), army.people);
  assert.equal(unit(b, 'jou').people, undefined);
});

test('At Pirmasens the Guards follow Brunswick and the pursuit separates at the hollow', () => {
  const b = studies.get('pirmasens');
  assert.equal(unit(b, 'fe').pos[3], null);
  assert.deepEqual(unit(b, 'kal').pos[4], b.pack.places['Kleiner Hebel']);
  assert(unit(b, 'guard').pos[4][1] < unit(b, 'kal').pos[4][1]);
  assert(distance(unit(b, 'fe').pos[4], b.pack.places.Fehrbach) < 5);
  assert(distance(unit(b, 'cu').pos[4], b.pack.places['Blümel valley']) < 4);
  assert(distance(unit(b, 'cu').pos[5], b.pack.places.Gersbach) < 7);
  const z = unit(b, 'bad').pos[5][1];
  assert(b.pack.places.Gersbach[1] < z && z < b.pack.places.Winzeln[1]);
});

test('Ambert’s overnight march sends Paillard to Huet, and Soult stays between the two wings at the pass', () => {
  const b = studies.get('kaiserslautern');
  const p = unit(b, 'pa');
  assert.equal(p.pos[3], null);
  assert(p.pos[4][1] < b.pack.places.Otterbach[1]);
  assert(distance(p.pos[5], unit(b, 'hu').pos[5]) < 6);
  const g = studies.get('geisberg');
  const { jac, sou, ch } = g.story[0].paths;
  for (const i of [0, 1, 2]) {
    assert(jac[i][2] < sou[i][2] && sou[i][2] < ch[i][2]);
  }
  assert.equal(unit(g, 'sou').roster.length, 4);
  assert.equal(unit(g, 'sou').pos[1], null);
});

test('Caro separates the April crossing from the two May approaches and stops in June at Orisson', () => {
  const s = studies.get('sare');
  assert(unit(s, 'border').pos[0][0] < unit(s, 'apr').pos[0][0]);
  assert.equal(unit(s, 'apr').pos[2], null);
  assert.equal(unit(s, 'gil').pos[1], null);
  assert(unit(s, 'gil').pos[2][1] > unit(s, 'bera').pos[2][1]);
  assert(unit(s, 'gil').pos[3][0] > unit(s, 'bera').pos[3][0]);
  const b = studies.get('chateau-pignon');
  assert.deepEqual(unit(b, 'queen').pos.at(-1), b.pack.places['Orisson ridge']);
  assert(unit(b, 'mon').pos.at(-1)[1] < b.pack.places['Orisson ridge'][1]);
});

test('Escalante changes wings in June and Urrutia keeps the second line until the night march', () => {
  const s = studies.get('sans-culottes');
  assert(unit(s, 'sea').pos[0][0] < unit(s, 'centre').pos[0][0]);
  assert.deepEqual(unit(s, 'jun').pos[4], s.pack.places['Xoldoko Gaina']);
  assert(unit(s, 'jun').pos[4][0] > unit(s, 'roma').pos[4][0]);
  const i = studies.get('izpegi');
  const second = unit(i, 'urr').pos;
  assert.deepEqual(second[0], second.at(-2));
  assert(second.at(-2)[0] > i.pack.places.Erratzu[0]);
  assert(second.at(-1)[0] < i.pack.places.Erratzu[0]);
  assert(second.at(-1)[0] > i.pack.places.Arizkun[0]);
});

test('the separate withdrawal past Oiartzun precedes the summons to Hondarribia', () => {
  const b = studies.get('san-marcial');
  const troops = unit(b, 'tui');
  assert(troops.pos[2][0] > b.pack.places.Oiartzun[0]);
  assert(troops.pos[3][0] < b.pack.places.Oiartzun[0]);
  assert.equal(troops.pos[4], null);
  assert.deepEqual(unit(b, 'town').pos[3], b.pack.places.Hondarribia);
});

test('Urrutia leaves Lekunberri and Horcasitas passes Ostiz before the march on Eugi', () => {
  const west = studies.get('lekunberri');
  assert.deepEqual(unit(west, 'village').pos[2], west.pack.places['Irurtzun road']);
  assert.deepEqual(unit(west, 'fre').pos[2], west.pack.places.Lekunberri);
  const east = studies.get('mezkiritz');
  assert.deepEqual(unit(east, 'bel').pos[2], east.pack.places.Sorauren);
  assert.deepEqual(unit(east, 'del').pos[2], east.pack.places.Lantz);
});

test('the two battalions of Princesa arrive separately on Crespo’s wing', () => {
  const b = studies.get('ostiz');
  assert(b.pack.places.Olaiz[0] < b.pack.places.Ultzama[0]);
  assert(b.pack.places.Olabe[0] > b.pack.places.Ultzama[0]);
  assert(unit(b, 'prin').pos[1][1] < b.pack.places.Olabe[1]);
  assert(unit(b, 'rear').pos[1][1] > b.pack.places.Sorauren[1]);
  assert(unit(b, 'rear').pos[2][1] < b.pack.places.Olabe[1]);
  assert.deepEqual(unit(b, 'bas').pos[2], b.pack.places.Zubiri);
});

test('Mendizábal recalls the men from Sasiola and returns after the action on the ridge', () => {
  const b = studies.get('elgeta');
  const bridge = b.pack.places['Deba crossing'][0];
  assert(unit(b, 'biz').pos[0][1] > b.pack.places.Sasiola[1]);
  assert(unit(b, 'hill').pos[3][0] < bridge);
  assert(unit(b, 'hill').pos[4][0] > bridge);
  assert.deepEqual(unit(b, 'men').pos.at(-1), b.pack.places.Bergara);
});

test('Castelfranco moves before the Lekunberri junction and Villalonga retakes Atondo', () => {
  const l = studies.get('lekunberri-1795');
  assert(unit(l, 'main').pos[1][1] > l.pack.places.Lekunberri[1]);
  assert.deepEqual(unit(l, 'mer').pos[3], l.pack.places.Lekunberri);
  const b = studies.get('irurtzun');
  assert.deepEqual(unit(b, 'ato').pos[3], b.pack.places.Atondo);
  assert.deepEqual(unit(b, 'vil').pos[4], b.pack.places.Atondo);
  assert.deepEqual(unit(b, 'har').pos.at(-1), b.pack.places.Aizkorbe);
  assert.deepEqual(unit(b, 'will').pos.at(-1), b.pack.places.Irurtzun);
});

test('at Ollaregi the summit guard withdraws before Pardo reaches the river', () => {
  const b = studies.get('ollaregi');
  assert.equal(b.pack.start, '1795-07-22');
  assert.deepEqual(unit(b, 'guard').pos[0], b.pack.places.Ollaregi);
  assert(unit(b, 'guard').pos[1][1] > b.pack.places['La Meseta'][1]);
  assert.equal(unit(b, 'par').pos[2], null);
  assert(unit(b, 'par').pos[3][0] < b.pack.places['River crossing'][0]);
  assert.deepEqual(unit(b, 'gre').pos.at(-1), b.pack.places.Ollaregi);
});

test('the two accounts of Mas Deu use the same ground and opposite deployments', () => {
  const f = studies.get('mas-deu');
  const s = studies.get('mas-deu-ricardos');
  assert.deepEqual(f.pack.terrain, s.pack.terrain);
  assert.deepEqual(f.pack.places, s.pack.places);
  assert.equal(f.pack.start, s.pack.start);
  assert(f.pack.related.includes(s.id));
  assert(unit(f, 'os').pos[0][0] > unit(f, 'co').pos[0][0]);
  assert(unit(s, 'os').pos[1][0] < unit(s, 'co').pos[1][0]);
  assert(unit(s, 'os').pos[4][0] < s.pack.places.Camp[0]);
  assert.equal(unit(s, 'hib').pos[1], null);
  assert(unit(s, 'hib').pos[2]);
});

test('the Bellegarde gate and the later pursuit at Canohès have separate detachments', () => {
  const b = studies.get('bellegarde-1793');
  assert(unit(b, 'sor').pos.at(-2));
  assert.equal(unit(b, 'sor').pos.at(-1), null);
  assert.equal(b.story.at(-1).time, '26 Jun');
  const p = studies.get('perpignan');
  assert(unit(p, 'ca').pos[3]);
  assert.equal(unit(p, 'ca').pos[4], null);
  assert.equal(unit(p, 'cal').pos.findIndex(Boolean), 4);
  assert.equal(unit(p, 'vel').pos.findIndex(Boolean), 5);
});

test('the relief at Olette follows the end of the French pursuit', () => {
  const b = studies.get('olette');
  assert.deepEqual(b.pack.orderOfBattle.sides[1].commanders, ['Rafael Vasco']);
  assert.deepEqual(unit(b, 'cr').pos[4], b.pack.places.Villefranche);
  assert.deepEqual(unit(b, 'n').pos[4], unit(b, 'n').pos[5]);
  assert(unit(b, 'un').pos.at(-1)[0] > b.pack.places.Villefranche[0]);
});

test('the Le Vernet columns advance abreast and Adorno leaves before the afternoon', () => {
  const b = studies.get('peyrestortes');
  const centre = unit(b, 'cu').pos[0][0];
  assert(unit(b, 'rs').pos[0][0] < centre);
  assert(unit(b, 'ls').pos[0][0] > centre);
  assert(b.pack.scenes[2].exit.includes('ls'));
  assert.deepEqual(b.pack.orderOfBattle.sides[1].commanders, ['Juan de Courten']);
});

test('the Villelongue accounts share a field and differ over the withdrawal', () => {
  const a = studies.get('villelongue');
  const b = studies.get('villelongue-iturrigaray');
  assert.deepEqual(a.pack.terrain, b.pack.terrain);
  assert.deepEqual(a.pack.places, b.pack.places);
  assert(unit(a, 'sa').pos.at(-1)[1] < a.pack.places['Brouilla ford'][1]);
  assert(unit(b, 'go').pos.at(-1)[0] > b.pack.places['St Genis'][0]);
  assert(distance(unit(b, 'bk').pos[2], b.pack.places['Lower hill']) < 3);
});

test('Witt precedes Solano at Saint-Elme and Eguía retains the harbour', () => {
  const b = studies.get('collioure-1793');
  const fort = b.pack.places['Fort Saint-Elme'];
  assert.deepEqual(unit(b, 're').pos[3], fort);
  assert(distance(unit(b, 'so').pos[3], fort) > 5);
  assert.deepEqual(unit(b, 'so').pos[4], fort);
  assert.deepEqual(unit(b, 'eg').pos[4], b.pack.places['Port-Vendres']);
});

test('the April posts converge at La Seu and the June columns divide at Bellver', () => {
  const a = studies.get('montella');
  const b = studies.get('bellver-1794');
  const path = a.pack.scenes[2].paths.is;
  assert.deepEqual(path[3].slice(1), a.pack.places.Aristot);
  assert.deepEqual(path[4].slice(1), a.pack.places['Arsèguel bridge']);
  assert(distance(unit(a, 'is').pos[2], a.pack.places['La Seu d’Urgell']) < 10);
  assert(unit(b, 'no').pos[1][1] < 0);
  assert(unit(b, 'so').pos[1][1] > 0);
  assert(unit(b, 'ea').pos[1][1] > 0);
  assert(unit(b, 'he').pos[1][1] > unit(b, 'ea').pos[1][1]);
});

test('Montforte’s report puts him forward and keeps the lower camp after dawn', () => {
  const b = studies.get('montesquieu');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'mo').pos[1], p['Forward work']);
  assert.deepEqual(unit(b, 'pu').pos[1], p['Intervening spur']);
  assert.deepEqual(unit(b, 'lo').pos[4], p['Trompettes Basses']);
  assert(distance(unit(b, 'sg').pos[4], p['Signal post']) > 10);
  assert(unit(b, 'mo').pos.at(-1)[0] < p['Bellegarde road'][0]);
});

test('the convoy reaches Port-Vendres well before Gravina sets out', () => {
  const b = studies.get('collioure');
  assert(distance(unit(b, 'cv').pos[3], b.pack.places['Harbour mouth']) < 9);
  assert.equal(unit(b, 'gr').pos.findIndex(Boolean), 7);
});

test('Hogan arrives first and the two Oporto battalions have separate assignments', () => {
  const b = studies.get('llobregat');
  const chapel = b.pack.places['Roure chapel'];
  assert(distance(unit(b, 'ho').pos[3], chapel) < distance(unit(b, 'ma').pos[3], chapel));
  const units = studies.get('san-lorenzo').pack.orderOfBattle.sides[1].units;
  const porto = (id) => units.find((u) => u.id === id).roster.filter((r) => r.name.includes('Oporto'));
  assert.deepEqual(porto('co').map((r) => r.name), ['1st Oporto and Freire de Andrade']);
  assert.deepEqual(porto('fo').map((r) => r.name), ['2nd Oporto']);
  assert.equal(unit(studies.get('mont-roig'), 'gd').pos.findIndex(Boolean), 3);
});

test('the opening return and the new columns at El Roure have distinct dates', () => {
  const b = studies.get('black-mountain');
  const check = b.pack.orderOfBattle.verification;
  assert.equal(check.nafziger.coverage, 'direct');
  assert.equal(check.units.du.people.rating, 'disputed');
  assert.equal(check.units.ba.participation.rating, 'disputed');
  const troops = studies.get('el-roure').pack.orderOfBattle.sides[0].units;
  const chabert = troops.filter((u) => ['ch', 've'].includes(u.id));
  assert.equal(chabert.reduce((n, u) => n + u.people, 0), 1980);
});

test('Paredes rejoins the four dismounted companies and separates at els Hostalets', () => {
  const b = studies.get('paredes');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ro').pos[0], p['La Pedrera']);
  assert.deepEqual(unit(b, 'ro').pos[1], p['Covered way']);
  assert.equal(unit(b, 'oc').pos.findIndex(Boolean), 6);
  assert(b.pack.scenes.at(-1).paths.gp.some(([, x, z]) => distance([x, z], p['Els Hostalets']) < 1));
  assert(unit(b, 'gp').pos.at(-1)[0] < p['Llers'][0]);
  assert(unit(b, 'ga').pos.at(-1)[1] < p['Els Hostalets'][1]);
  const roster = b.pack.orderOfBattle.sides[1].units.find((u) => u.id === 'ro').roster;
  assert.deepEqual(roster.map((row) => row.name), ['Almansa', 'Pavía', 'Villaviciosa', 'Numancia']);
});

test('the reports from Roses distinguish the two withdrawals and name the last officers', () => {
  const b = studies.get('roses');
  assert.equal(b.pack.scenes[5].time, '6–7 Jan');
  assert.equal(unit(b, 'tr').commanders[0], 'Esteban Morea y de Planell');
  const { units } = b.pack.orderOfBattle.verification;
  assert.equal(units.la.commanders[0].rating, 'disputed');
  assert.equal(units.gv.roster.length, 8);
  assert.deepEqual(units.rgd.roster.slice(0, 2).map((u) => u.name), ['Nicolás Esparza', 'Cayetano Esparza']);
});

const passes = (line, [x, z]) => line.some(([, a, b]) => a === x && b === z);

test('Arias leaves the intended ford for Calabuig in May and follows the bridge in June', () => {
  const may = studies.get('pontos').pack;
  const june = studies.get('bascara').pack;
  const crossing = may.scenes[2].paths;
  assert(!passes(crossing.ar, may.places['Arenys ford']));
  assert(passes(crossing.ar, may.places['Calabuig ford']));
  assert(passes(crossing.or, may.places['Vilajoan ford']));
  for (const id of ['vi', 'lr']) assert(passes(crossing[id], may.places['Upper fords']));
  assert(passes(june.scenes[4].paths.ar, june.places['Main road bridge']));
  assert.equal(june.start, '1795-06-14');
});

test('the last Cerdanya studies distinguish the two capitulations and the Crown Volunteers', () => {
  const town = studies.get('puigcerda').pack;
  const post = studies.get('bellver-1795').pack;
  const a = town.orderOfBattle.verification.units;
  const b = post.orderOfBattle.verification.units;
  assert.equal(a.co.roster[0].name, '1st Battalion, 29th Line');
  assert.equal(b.ma.participation.rating, 'disputed');
  assert.deepEqual(b.cr.roster.map((u) => u.name), ['Voluntarios de la Corona', 'Hussars']);
});

test('the projected expedition and the April returns give different views of the 46th', () => {
  const b = studies.get('nervia');
  const formations = b.pack.orderOfBattle.verification.units;
  assert.equal(formations.re.roster[2].name, '2nd Battalion, 46th');
  assert.equal(formations.le.participation.rating, 'disputed');
  assert.deepEqual(unit(b, 'te').pos.at(-1), unit(b, 'te').pos[3]);
  assert.deepEqual(unit(b, 'ma').pos.at(-1), b.pack.places.Montalto);
});

test('at Oneglia the port falls before the columns meet inland', () => {
  const b = studies.get('oneglia');
  assert(b.pack.terrain.coasts.length);
  assert.deepEqual(unit(b, 'mo').pos[3], b.pack.places.Oneglia);
  assert.deepEqual(unit(b, 'ma').pos[4], b.pack.places.Carpasio);
  assert.deepEqual(unit(b, 'ma').pos[5], b.pack.places.Conio);
  assert.equal(unit(b, 'mi').people, 90);
});

test('Lombardia leaves before Laharpe crosses and bread follows the first 500 into Garessio', () => {
  const a = studies.get('ponte-nava');
  assert.deepEqual(unit(a, 'lo').pos[4], a.pack.places['Toward Termini']);
  assert(unit(a, 'la').pos[4][1] > -20 && unit(a, 'la').pos[5][1] < -20);
  const b = studies.get('ormea');
  assert.equal(unit(b, 'ga').people, 500);
  assert.deepEqual(unit(b, 'ga').pos[4], b.pack.places.Garessio);
  assert(!unit(b, 'br').pos[4] && unit(b, 'br').pos[5]);
});

test('Maulandi’s volunteers and the disputed count at Tenarda remain distinct from the outpost', () => {
  const b = studies.get('tenarda');
  assert.equal(unit(b, 'po').people, 60);
  assert.equal(unit(b, 'ma').people, 100);
  assert.equal(b.pack.orderOfBattle.verification.units.ma.people.rating, 'disputed');
});

test('the columns of 27 April return to the same ground with the revised order for Hammel', () => {
  const b = studies.get('fels');
  assert.deepEqual(b.pack.terrain, studies.get('marta').pack.terrain);
  assert.equal(unit(b, 'ha').people + unit(b, 'br').people, 3974);
  assert.equal(b.pack.orderOfBattle.verification.units.ha.roster[0].name, '1st Light');
  const s = studies.get('saccarello').pack.orderOfBattle.verification.units;
  assert.equal(s.fi.roster[0].role, 'Thirteen companies');
  assert.match(s.me.name, /99th/);
});

test('Balegno takes command of the reinforced garrison before the fight and leaves by night', () => {
  const b = studies.get('cima-del-bosco');
  assert.equal(b.sides[1].people, 296);
  const guard = b.pack.orderOfBattle.verification.units.gu.roster[0];
  assert.match(guard.role, /second/);
  assert.equal(guard.rating, 'disputed');
  assert.deepEqual(unit(b, 'la').pos[4], b.pack.places.Shelter);
  assert.deepEqual(unit(b, 'ca').pos[5], b.pack.places['Toward Saccarello']);
  assert.equal(unit(b, 'ba').pos[5], null);
});

test('the April return to Authion uses the 1793 ridge and distinguishes the separate actions at Gan and Ventabren', () => {
  const b = studies.get('authion-1794');
  assert.deepEqual(b.pack.terrain, studies.get('authion').pack.terrain);
  assert.equal(unit(b, 'bi').people, 600);
  assert.deepEqual(unit(b, 'ca').pos[3], b.pack.places.Maune);
  const g = studies.get('giandola');
  assert.equal(unit(g, 'bu').people, 30);
  assert.deepEqual(unit(g, 'bu').pos[2], g.pack.places.Colombier);
  assert.deepEqual(unit(g, 'bu').pos[3], g.pack.places['Rallying posts']);
});

test('the evacuation and occupation of Saorge precede the arrival of Masséna', () => {
  const b = studies.get('saorge-1794');
  assert.equal(unit(b, 'ba').people + unit(b, 'cl').people, 1000);
  assert.deepEqual(unit(b, 'le').pos[5], b.pack.places['Fort Saint-Georges']);
  assert(!unit(b, 'st').pos[5] && !unit(b, 'ma').pos[6]);
  assert.deepEqual(unit(b, 'ma').pos[7], b.pack.places.Saorge);
  const c = studies.get('colla-bassa');
  assert.deepEqual(unit(c, 'ja').pos[5], c.pack.places.Lagouna);
  assert.equal(c.pack.orderOfBattle.verification.units.ga.roster[0].rating, 'disputed');
});

test('Pandini reaches Saint-Dalmas before the line breaks and a day before the column from Authion', () => {
  const b = studies.get('la-brigue');
  assert.deepEqual(unit(b, 'pa').pos[3], b.pack.places['Saint-Dalmas']);
  assert.deepEqual(unit(b, 'ch').pos[3], b.pack.places.Arpèse);
  assert.equal(unit(b, 'de').people, 800);
  const a = studies.get('authion-retreat');
  assert.equal(unit(a, 'sc').people, 40);
  assert.deepEqual(unit(a, 'bo').pos[4], a.pack.places.Tende);
});

test('the printed 8 April return and the Marquis distinguish Montferrat from Mondovì', () => {
  const garrison = studies.get('authion-1794').pack.orderOfBattle.verification.units.su.roster;
  assert.equal(garrison[2].name, '1st Montferrat');
  assert.equal(garrison[2].rating, 'disputed');
  const b = studies.get('lantosque-1794');
  assert.equal(unit(b, 'mo').name, '2nd Battalion of Mondovì');
  assert.deepEqual(unit(b, 'mo').pos[2], b.pack.places['Above Saint-Georges']);
  assert.deepEqual(unit(b, 'mo').pos.at(-1), b.pack.places.Ciastelard);
});

test('Garnier leaves the 70th at La Cerisière and the pass changes hands twice before 9 May', () => {
  const b = studies.get('alberas');
  assert.deepEqual(b.pack.terrain, studies.get('lantosque-1794').pack.terrain);
  assert.equal(['mo', 'ch', 'ct', 're'].reduce((n,k) => n + unit(b, k).people, 0), 2044);
  assert.deepEqual(unit(b, 're').pos.at(-1), b.pack.places['La Cerisière']);
  const a = studies.get('fenestre');
  assert.equal(unit(a, 'po').people, 100);
  assert.deepEqual(unit(a, 'fr').pos[4], a.pack.places['Col de Fenestre']);
  assert.equal(unit(a, 'ne').people, 50);
  assert.deepEqual(unit(a, 'ne').pos[5], a.pack.places['Col de Fenestre']);
});

test('the five returns for Fenestre include the guard and the scouts are not counted again', () => {
  const b = studies.get('col-de-fenestre');
  assert.equal(b.sides[0].people, 1537);
  assert.equal(unit(b, 'ch').people, 29 + 522);
  assert.equal(unit(b, 'bz').people, 19 + 418);
  assert.deepEqual(unit(b, 'bz').pos.at(-1), b.pack.places['Madone de Fenestre']);
  assert.equal(b.pack.orderOfBattle.sides[0].units.find(u => u.id === 'sc').separate, true);
  assert.deepEqual(unit(b, 'mo').pos.at(-1), b.pack.places['Col de Fenestre']);
});

test('the May return separates two reliefs at Tende and retains both readings of Montferrat', () => {
  const b = studies.get('tende-posts');
  const review = b.pack.orderOfBattle.verification;
  assert.equal(review.nafziger.coverage, 'direct');
  assert.deepEqual(review.units.bo.roster.map(r => r.name), ['2nd Pignerol', '5th Grenadiers', 'Free corps']);
  assert.equal(review.units.mo.roster[0].rating, 'disputed');
  assert.deepEqual(unit(b, 'tt').pos[1], b.pack.places.Tende);
  assert.deepEqual(unit(b, 'mo').pos[2], b.pack.places.Tende);
  assert.notDeepEqual(unit(b, 'tt').pos[2], b.pack.places.Tende);
});

test('the two advance guards on 7 May and the column of Lebrun on 8 May have different scopes', () => {
  const b = studies.get('tende');
  assert.equal(unit(b, 'le').people, 400);
  assert.equal(unit(b, 'pj').people, 800);
  const t = studies.get('tavan');
  assert.equal(unit(t, 'le').people, 2000);
  assert.equal(t.pack.orderOfBattle.verification.units.pe.participation.rating, 'disputed');
  const c = studies.get('col-de-tende');
  assert.deepEqual(unit(c, 'ni').pos[2], c.pack.places['Between the passes']);
  assert.ok(unit(c, 'ce').pos[4][1] > c.pack.places['Col de Tende'][1]);
  assert.ok(unit(c, 'ce').pos[5][1] < c.pack.places['Col de Tende'][1]);
});

test('at Limone the reserve returns to Roccavione and Belgiojoso goes ahead of the Arpiola body', () => {
  const b = studies.get('limone');
  assert.deepEqual(unit(b, 'be').pos[4], b.pack.places.Vernante);
  assert.deepEqual(unit(b, 'ar').pos[4], b.pack.places['Tempe valley']);
  assert.deepEqual(unit(b, 're').pos.at(-1), b.pack.places.Roccavione);
  assert.deepEqual(unit(b, 'av').pos.at(-1), b.pack.places['Morel spur']);
});

test('the April expedition turns west from Garessio before the right returns in May', () => {
  const b = studies.get('saorge-campaign');
  assert.equal(b.pack.terrain.coasts.length, 1);
  assert.equal(unit(b, 'br').people, 3500);
  assert.deepEqual(unit(b, 'br').pos[4], b.pack.places.Garessio);
  assert.deepEqual(unit(b, 'br').pos[5], b.pack.places.Tenarda);
  assert.deepEqual(unit(b, 'mo').pos.at(-1), b.pack.places.Garessio);
  assert.deepEqual(unit(b, 'mc').pos.at(-1), b.pack.places.Limone);
});

test('the French keep Catillon on 29 March while the Imperial outpost returns to Ors', () => {
  const a = studies.get('catillon');
  const b = studies.get('le-cateau');
  const c = studies.get('catillon-outposts');
  assert.deepEqual(a.pack.terrain, b.pack.terrain);
  const { seed, ...map } = c.pack.terrain;
  assert.deepEqual({ ...map, seed: a.pack.terrain.seed }, a.pack.terrain);
  assert.equal(unit(b, 'bo').people, 80);
  assert.equal(b.pack.orderOfBattle.verification.units.bo.people.rating, 'limited');
  assert.deepEqual(unit(c, 'or').pos.at(-1), c.pack.places.Ors);
  assert.ok(unit(c, 'pa').pos[2][1] > unit(c, 'pa').pos[1][1]);
  assert.ok(unit(c, 'pa').pos[3][1] < unit(c, 'pa').pos[2][1]);
});

test('Goguet leaves Bohain before Abercromby enters and the garrison at Landrecies stays in place', () => {
  const b = studies.get('bohain');
  assert.deepEqual(unit(b, 'go').pos[5], b.pack.places.Bohain);
  assert.deepEqual(unit(b, 'go').pos[6], b.pack.places['Toward Guise']);
  assert.deepEqual(unit(b, 'ab').pos[6], b.pack.places.Bohain);
  assert.deepEqual(unit(b, 'ab').pos[7], b.pack.places.Vaux);
  const c = studies.get('catillon-april');
  assert.deepEqual(unit(c, 'ba').pos[2], c.pack.places['To Guise']);
  assert.ok(unit(c, 'fr').pos.at(-1)[1] < c.pack.places['Grand-Fayt bridge'][1]);
  assert.ok(unit(c, 're').pos.every(p => distance(p, c.pack.places.Landrecies) < 1));
});

test('the eight columns follow the order of York’s report, including the detachments on the Scheldt', () => {
  const b = studies.get('eight-columns');
  for (const [i, key] of [...'abcdefgh'].entries()) {
    assert.ok(unit(b, key).name.startsWith(String(i + 1) + ' ·'));
  }
  assert.deepEqual(unit(b, 'a').pos[2], b.pack.places['Le Favril']);
  assert.deepEqual(unit(b, 'b').pos[4], b.pack.places['Nouvion forest']);
  assert.deepEqual(unit(b, 'g').pos.at(-1), b.pack.places['Forest-en-Cambrésis']);
  assert.ok(unit(b, 'lt').pos[3][0] < unit(b, 'f').pos[3][0]);
  assert.deepEqual(unit(studies.get('catillon-april'), 'ls').commanders, ['Prince Christian of Hesse-Darmstadt']);
});

test('the camp and the town studies retain the Sambre bridge and the two different gates', () => {
  const a = studies.get('landrecies-camp');
  const b = studies.get('landrecies');
  assert.deepEqual(a.pack.places, b.pack.places);
  assert.deepEqual(unit(a, 'no').pos[2], b.pack.places['Les Étoquies']);
  assert.deepEqual(unit(b, 'ex').pos[8], b.pack.places['Faubourg de France']);
  assert.deepEqual(unit(b, 'gl').pos[9], b.pack.places['Glacis of Le Quesnoy']);
  assert.deepEqual(unit(b, 'oc').pos[9], b.pack.places['Porte du Quesnoy']);
  assert.equal(unit(b, 'ex').pos[9], null);
});

test('the Landrecies infantry subtotal excludes the sortie and mounted troops', () => {
  const b = studies.get('landrecies');
  const main = unit(b, 'ga').roster;
  assert.equal(main.length, 5);
  const totals = main.map(({role}) => role.replaceAll(',', '').match(/\d+/g).map(Number));
  assert.equal(unit(b, 'ma').people + totals.flat().reduce((n,v) => n + v, 0), 178 + 6004);
  assert.equal(unit(b, 'hu').people, 103);
  assert.equal(unit(b, 'so').people, 1400);
  assert.equal(b.pack.orderOfBattle.verification.nafziger.coverage, 'direct');
});

test('York arrives at Grand Blocus after Bernadotte has come back from the left', () => {
  const b = studies.get('grand-blocus');
  assert.ok(unit(b, 'be').pos[1][0] < unit(b, 'go').pos[1][0]);
  assert.deepEqual(unit(b, 'be').pos[2], [5, 20]);
  assert.equal(unit(b, 'yo').pos[2], null);
  assert.deepEqual(unit(b, 'go').pos[3], b.pack.places['Camp of Guise']);
  assert.ok(unit(b, 'yo').pos[3]);
});

test('the battalions suggested for Beaurepaire are distinct from the Petit-Fayt guard', () => {
  const b = studies.get('prisches');
  assert.deepEqual(unit(b, 'br').roster.map(x => x.name), ['1st Chasseurs of Hainaut', '1st Orne']);
  assert.deepEqual(unit(b, 'so').roster.map(x => x.name), ['2nd Meurthe', '3rd Eure']);
  assert.deepEqual(unit(b, 'pa').pos.at(-1), b.pack.places.Cartignies);
});

test('the Nouvion columns return on separate roads after their bivouac above Barzy', () => {
  const b = studies.get('nouvion');
  assert.deepEqual(unit(b, 'du').pos[3], b.pack.places['Ridge above Barzy']);
  assert.equal(unit(b, 'bd').pos[3], null);
  assert.ok(unit(b, 'bd').pos[4]);
  assert.deepEqual(unit(b, 'dv').pos[5], b.pack.places['Main forest road']);
  assert.deepEqual(unit(b, 'du').pos[5], b.pack.places['Le Garmouzet']);
  assert.deepEqual(unit(b, 'dv').pos.at(-1), b.pack.places['La Capelle']);
  assert.deepEqual(unit(b, 'du').pos.at(-1), b.pack.places.Fontenelle);
});

test('the two leading regiments separate after Villers and the 15th returns from Bouchain', () => {
  const b = studies.get('villers-en-cauchies');
  assert.deepEqual(unit(b, 'le').pos[5], b.pack.places['Cambrai road']);
  assert.ok(unit(b, 'fi').pos[5][1] < b.pack.places['Bouchain road'][1]);
  assert.equal(unit(b, 'ca').pos[5], null);
  assert.deepEqual(unit(b, 'ca').pos[6], b.pack.places.Causeway);
  assert.ok(unit(b, 'fi').pos.at(-1)[1] > b.pack.places['Villers-en-Cauchies'][1]);
});

test('the two Beaumont studies distinguish the capture of Chapuis from the junction in Hainaut', () => {
  const a = studies.get('beaumont');
  const b = studies.get('beaumont-hainaut');
  assert.ok(unit(a, 'ch').pos[4]);
  assert.equal(unit(a, 'ch').pos[5], null);
  assert.deepEqual(unit(a, 'st').pos[7], a.pack.places['West of Maretz']);
  assert.deepEqual(unit(a, 'ce').pos[7], a.pack.places.Ligny);
  assert.equal(unit(a, 'vy').roster[2].name, '16th Light Dragoons');
  assert.deepEqual(unit(b, 'de').pos[3], b.pack.places.Beaumont);
  assert.deepEqual(unit(b, 'ch').pos[3], b.pack.places['East of Beaumont']);
  assert.match(unit(b, 'dr').name, /One squadron/);
  assert.equal(unit(b, 'av').pos[3], null);
});

test('the Helpe study separates the reinforcements of 27 and 28 April', () => {
  const b = studies.get('maroilles');
  assert.deepEqual(unit(b, 'du').pos[2], b.pack.places.Prisches);
  assert.deepEqual(unit(b, 'rv').pos[3], b.pack.places.Prisches);
  assert.ok(unit(b, 'ca').pos[4]);
  assert.equal(unit(b, 'ma').pos[4], null);
  assert.ok(unit(b, 'fy').pos[5]);
  assert.match(unit(b, 'fy').roster[0].name, /Nièvre/);
});

test('the Abscon counterattack and Clerfayt’s relief of Denain have different troops and dates', () => {
  const b = studies.get('denain-1794');
  assert.deepEqual(unit(b, 'bo').pos[0], b.pack.places.Abscon);
  assert.deepEqual(unit(b, 'po').pos[1], b.pack.places.Abscon);
  assert.equal(unit(b, 'cl').pos[1], null);
  assert.deepEqual(unit(b, 'cl').pos[4], b.pack.places.Iwuy);
  assert.deepEqual(unit(b, 'cl').pos[5], b.pack.places['To Tournai']);
});

test('the Lys campaign keeps the 24 April rolls apart from the change of command at Mouscron', () => {
  const b = studies.get('lys-1794');
  assert.equal(unit(b, 'mi').people, 446 + 13497);
  assert.equal(unit(b, 'mo').people, 623 + 15325);
  assert.equal(unit(b, 'so').people, 1147 + 30709);
  assert.equal(unit(b, 'os').people, 253 + 7569);
  assert.deepEqual(unit(b, 'mo').pos[3], b.pack.places.Gheluvelt);
  assert.deepEqual(unit(b, 'wa').pos[4], b.pack.places.Dottignies);
  assert.equal(unit(b, 'wa').pos[5], null);
  assert.ok(unit(b, 'oy').pos[5]);
  assert.deepEqual(unit(b, 'yo').pos.at(-1), b.pack.places['Saint-Amand']);
});

test('the three Mouscron actions share ground but change formations and command', () => {
  const a = studies.get('mouscron-first');
  const b = studies.get('mouscron-return');
  const c = studies.get('mouscron');
  assert.deepEqual(a.pack.terrain, b.pack.terrain);
  assert.deepEqual(b.pack.terrain, c.pack.terrain);
  assert.deepEqual(unit(a, 'di').pos[2], a.pack.places.Rollegem);
  assert.deepEqual(unit(a, 'mu').pos[3], a.pack.places.Menin);
  assert.deepEqual(unit(a, 'wa').pos[5], a.pack.places.Dottignies);
  assert.deepEqual(unit(a, 'bt').pos[5], b.pack.places.Mouscron);
  assert.deepEqual(unit(b, 'bo').pos[2], b.pack.places.Luingne);
  assert.deepEqual(unit(b, 'hd').pos[2], b.pack.places.Herseaux);
  assert.equal(unit(b, 'cl').pos[4], null);
  assert.ok(unit(b, 'cl').pos[5]);
  assert.equal(unit(b, 'au').pos[5], null);
  assert.ok(unit(b, 'au').pos[6]);
});

test('the last French advance closes the Herseaux road before the Hanoverian retreat', () => {
  const b = studies.get('mouscron');
  assert.match(unit(b, 'ch').name, /^5th Chasseurs/);
  assert.deepEqual(unit(b, 'he').pos[4], b.pack.places.Herseaux);
  assert.equal(unit(b, 'gu').pos[4], null);
  assert.ok(unit(b, 'gu').pos[6][0] > b.pack.places.Herseaux[0]);
  assert.deepEqual(unit(b, 'oy').pos.at(-1), b.pack.places.Pecq);
});

test('Menin counts the Hessian posts with the garrison and separates the cavalry measure', () => {
  const a = studies.get('menin');
  const b = studies.get('menin-breakout');
  assert.deepEqual(a.pack.terrain, b.pack.terrain);
  assert.equal(unit(a, 'hs').people, 3 + 16 + 3 + 260);
  const soldiers = ['ge', 'dr', 'lo', 'hs', 'ri', 'im'].reduce((n, id) => n + unit(a, id).people, 0);
  assert.equal(soldiers + 62, 2423);
  assert.equal(unit(a, 'mv').people, undefined);
  assert.equal(unit(b, 'sp').people, 7 + 13 + 30 + 200);
  assert.ok(unit(b, 'bg').pos.at(-1));
});

test('the breakout from Menin uses four distinct crossings in the order described by the garrison', () => {
  const b = studies.get('menin-breakout');
  assert.deepEqual(b.pack.terrain.bridges.slice(0, 4).map(c => c[5]), ['stone', 'flooded', 'flooded', 'stone']);
  function crosses(i, id, key) {
    const [x, z] = b.pack.places[key];
    assert.ok(b.pack.scenes[i].paths[id].some(([, u, v]) => x === u && z === v), key);
  }
  crosses(1, 'hu', 'Bruges bridge');
  crosses(6, 'at', 'First footbridge');
  crosses(7, 'tw', 'Second footbridge');
  crosses(8, 'he', 'Shallow reach');
  crosses(9, 'st', 'Stone crossing');
  assert.equal(unit(b, 'hu').pos[5], null);
  assert.ok(unit(b, 'va').pos.at(-1)[0] < unit(b, 'ea').pos.at(-1)[0]);
});

test('the two columns on the Heulebeek take different roads to Roeselare', () => {
  const b = studies.get('menin-road');
  assert.deepEqual(unit(b, 'mr').pos[2], b.pack.places.Ledegem);
  assert.deepEqual(unit(b, 'ha').pos[2], b.pack.places.Moorsele);
  assert.deepEqual(unit(b, 'ha').pos[4], b.pack.places.Izegem);
  assert.deepEqual(unit(b, 'ha').pos[5], b.pack.places.Roeselare);
  assert.deepEqual(unit(b, 'ba').pos[5], b.pack.places.Market);
  assert.equal(unit(b, 'mo').people, 12 + 18);
  assert.deepEqual(unit(b, 'ha').pos[7], b.pack.places.Bruges);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), b.pack.places.Eeklo);
});

test('the Roeselare patrol and the main body reunite before crossing toward Menin', () => {
  const b = studies.get('roeselare');
  assert.ok(unit(b, 'p').pos[2]);
  assert.equal(unit(b, 'p').pos[3], null);
  const south = b.pack.places['Menin bridge'][1];
  const p = unit(b, 'l').pos;
  assert.ok(p[3][1] < south && p[4][1] > south && p[5][1] < south);
});

test('the first withdrawal at Espierres goes to the brook, the second past Pecq', () => {
  const b = studies.get('espierres');
  const p = b.pack.places;
  assert.equal(unit(b, 'ce').people + unit(b, 'ho').people, b.sides[1].people);
  assert.deepEqual(unit(b, 'le').pos[1], p.Dottignies);
  assert.deepEqual(unit(b, 'mc').pos[2], p.Windmill);
  assert.deepEqual(unit(b, 'te').pos[3], p.Templeuve);
  assert.ok(unit(b, 'ce').pos[2][1] > p['Main road bridge'][1]);
  assert.deepEqual(unit(b, 'ce').pos[4], p['Beyond Pecq']);
  assert.ok(unit(b, 'ce').pos[5][1] < p.Pecq[1]);
  assert.deepEqual(unit(b, 'ce').pos[7], p.Warcoing);
  assert.deepEqual(unit(b, 'lt').pos[7], p.Dottignies);
});

test('Willems follows both Marque roads and Calvert’s two different infantry movements', () => {
  const b = studies.get('willems');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'cy').pos[0], p.Cysoing);
  assert.deepEqual(unit(b, 'sa').pos[2], p.Baisieux);
  assert.deepEqual(unit(b, 'pi').pos[2], p.Camphin);
  assert.deepEqual(unit(b, 'fo').pos[6], p['Between the villages']);
  assert.ok(unit(b, 'ig').pos[6][1] > p.Camphin[1]);
  assert.deepEqual(unit(b, 'du').pos[8], p['South of Willems']);
  assert.deepEqual(unit(b, 'pi').pos.at(-1), p.Anstaing);
  assert.ok(unit(b, 'cy').pos.at(-1)[0] < p['Bouvines bridge'][0]);
});

test('at Lamain the general line and its Hessian flank are separate', () => {
  const b = studies.get('willems');
  assert.match(unit(b, 'ge').name, /Germann/);
  assert.match(unit(b, 'gg').name, /Guard Grenadier/);
  assert.ok(unit(b, 'gg').pos[3][1] > unit(b, 'ge').pos[3][1]);
});

test('the march to Courtrai separates the distant crossing at Vijve from the detour by Menin', () => {
  const b = studies.get('courtrai-march');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'cl').pos[0], p.Vichte);
  assert.deepEqual(unit(b, 'cl').pos[2], p.Hulste);
  assert.deepEqual(unit(b, 'in').pos[2], p.Ingelmunster);
  assert.deepEqual(unit(b, 'ma').pos[6], p.Aalbeke);
  assert.deepEqual(b.pack.scenes[8].paths.ma[1].slice(1, 3), p['Menin bridge']);
  assert.ok(unit(b, 'ma').pos[8][0] < p.Moorsele[0]);
  assert.ok(unit(b, 'da').pos[8][0] > p.Moorsele[0]);
});

test('Vandamme goes back over the Lys and the second attack crosses the Heulebeek at Watermolen', () => {
  const b = studies.get('courtrai');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'va').pos[1], p.Courtrai);
  assert.deepEqual(b.pack.scenes[2].paths.le[2].slice(1, 3), p['Eastern ford']);
  assert.deepEqual(unit(b, 'le').pos[2], p.Camp);
  assert.deepEqual(unit(b, 'va').pos[7], p['Bruges road']);
  assert.ok(unit(b, 'da').pos[7][0] < p['North suburb'][0]);
  assert.ok(unit(b, 'wm').pos[9] == null);
  assert.deepEqual(unit(b, 'le').pos[9], p['North farms']);
  assert.deepEqual(b.pack.scenes[10].paths.wm[2].slice(1, 3), p.Watermolen);
  assert.ok(unit(b, 'ut').pos[10][0] < p.Watermolen[0]);
  assert.ok(unit(b, 'cl').pos[10][1] > p.Watermolen[1]);
  assert.ok(unit(b, 'cl').pos.at(-1)[1] < p.Watermolen[1]);
});

test('Harelbeke separates the village and highway posts at Beveren and the two parties of horse', () => {
  const b = studies.get('harelbeke');
  const p = b.pack.places;
  assert.ok(p.Beveren[1] < p.Barrier[1]);
  assert.ok(unit(b, 'ch').pos[0][1] > p.Barrier[1]);
  assert.ok(unit(b, 'ca').pos[0][1] < p.Barrier[1]);
  assert.deepEqual(unit(b, 'fl').pos[2], p.Barrier);
  assert.deepEqual(unit(b, 'sc').pos[5], p.Harelbeke);
  assert.deepEqual(unit(b, 'sc').pos.at(-1), p.Barrier);
  assert.deepEqual(unit(b, 'ca').pos.at(-1), p.Beveren);
});

test('the two fords, the mounted return and the delayed Austrian relief are distinct at Ingelmunster', () => {
  const b = studies.get('ingelmunster');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'cl').pos[2], p.Izegem);
  const crossings = b.pack.scenes[6].paths;
  assert.deepEqual(crossings.lf[1].slice(1, 3), p['West ford']);
  assert.deepEqual(crossings.rf[1].slice(1, 3), p['East ford']);
  assert.deepEqual(b.pack.scenes[7].paths.ca[3].slice(1, 3), p['Mandel bridge']);
  assert.ok(unit(b, 'ho').pos[8][1] < p.Ingelmunster[1]);
  assert.equal(unit(b, 'ko').pos[8], null);
  assert.deepEqual(unit(b, 'ko').pos[9], p.Ingelmunster);
  assert.ok(unit(b, 'du').pos[10][1] > unit(b, 'du').pos[9][1]);
  assert.ok(unit(b, 'du').pos.at(-1)[1] < p['Tielt road'][1]);
});

test('Tourcoing keeps the separate march of Clerfayt and both passages of the Lys', () => {
  const b = studies.get('tourcoing');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'cl').pos[0], p.Ingelmunster);
  assert.deepEqual(unit(b, 'bu').pos[4], p.Dottignies);
  assert.deepEqual(unit(b, 'yo').pos[7], p.Mouvaux);
  assert.ok(unit(b, 'av').pos[8][1] > p['Lys crossing'][1]);
  assert.ok(unit(b, 'cl').pos[8][1] < p['Lys crossing'][1]);
  assert.deepEqual(unit(b, 'cl').pos[10], p.Linselles);
  assert.deepEqual(unit(b, 'ot').pos[11], p.Leers);
  assert.deepEqual(unit(b, 'yo').pos[12], p.Templeuve);
  assert.deepEqual(unit(b, 'ar').pos[12], p.Chéreng);
  assert.ok(unit(b, 'cl').pos.at(-1)[1] < p['Lys crossing'][1]);
});

test('Compère turns north from Tourcoing while the two Hanoverian parties separate', () => {
  const b = studies.get('mouscron-may');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ri').pos[2], p.Luingne);
  assert.deepEqual(unit(b, 'co').pos[2], p.Tourcoing);
  assert.deepEqual(b.pack.scenes[3].paths.co[1].slice(1, 3), p.Neuville);
  assert.deepEqual(unit(b, 'th').pos[4], p.Mouscron);
  assert.deepEqual(unit(b, 'ri').pos[5], p.Dottignies);
  assert.ok(unit(b, 'le').pos[5][1] < p.Herseaux[1]);
  assert.equal(unit(b, 'le').pos.at(-1), null);
});

test('Hanstein takes the south road to Petit Leers and stays in Wattrelos as Germann moves on', () => {
  const b = studies.get('otto-march');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ha').pos[1], p['Petit Leers']);
  assert.deepEqual(unit(b, 'co').pos[3], p.Tourcoing);
  assert.deepEqual(unit(b, 'co').pos.at(-1), p.Mouscron);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), p.Junction);
  assert.deepEqual(unit(b, 're').pos.at(-1), p['Leers hill']);
  assert.ok(unit(b, 'ge').pos.at(-1)[0] < p['Mill lane'][0]);
});

test('at Wattrelos the regiment, the duke and Trott take different crossings', () => {
  const b = studies.get('wattrelos');
  const p = b.pack.places;
  const path = (step, id, point) => b.pack.scenes[step].paths[id][point].slice(1, 3);
  assert.deepEqual(path(3, 'ha', 2), p['Lower bridge']);
  assert.deepEqual(path(4, 'yo', 2), p['Upper bridge']);
  assert.deepEqual(path(5, 'yo', 2), p['Ford near Trieu']);
  assert.deepEqual(path(6, 'tr', 2), p['Lower ford']);
  assert.ok(distance(unit(b, 'yo').pos.at(-1), p['Leers hill']) < 6);
});

test('Tourcoing falls before Montfrault leaves the ridge for Leers', () => {
  const b = studies.get('tourcoing-town');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ma').pos[2], p.Tourcoing);
  const line = unit(b, 'cl').pos;
  assert.deepEqual(line[2], line[4]);
  assert.ok(line[5][1] > line[4][1]);
  assert.deepEqual(line.at(-1), p.Leers);
});

test('the Willems detachment rejoins York while the Leib Regiment remains behind', () => {
  const b = studies.get('york-march');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'au').pos[1], p.Willems);
  assert.ok(distance(unit(b, 'au').pos[2], unit(b, 'yo').pos[2]) < 7);
  assert.deepEqual(unit(b, 'gu').pos[4], p.Roubaix);
  assert.ok(distance(unit(b, 'he').pos.at(-1), p.Lannoy) < 4);
});

test('at Mouvaux the night ride to Bondues diverges from the road to Roncq', () => {
  const b = studies.get('mouvaux');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'fl').pos[2], p.Mouvaux);
  assert.deepEqual(unit(b, 'no').pos[3], p['Blanc-Four']);
  assert.deepEqual(unit(b, 'pt').pos[4], p.Bondues);
  assert.ok(distance(unit(b, 'pt').pos.at(-1), p.Church) < 5);
});

test('the British pass Lannoy before the main garrison escapes through the Tournai gate', () => {
  const b = studies.get('lannoy');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'br').pos[4], p.Templeuve);
  assert.deepEqual(unit(b, 'he').pos[4], p.Lannoy);
  assert.deepEqual(unit(b, 'bk').pos[5], p['Tournai gate']);
  assert.ok(distance(unit(b, 're').pos[7], p.Lannoy) < 5);
  assert.deepEqual(unit(b, 'he').pos.at(-1), p.Templeuve);
});

test('the Breucq column reaches Fresnoy as York loses access to both brigades', () => {
  const b = studies.get('fresnoy');
  const p = b.pack.places;
  assert.deepEqual(b.pack.scenes[1].paths.no[1].slice(1, 3), p['Pont du Breucq']);
  assert.deepEqual(unit(b, 'fr').pos[3], p.Fresnoy);
  assert.ok(unit(b, 'cg').pos[3][0] < p.Fresnoy[0]);
  assert.deepEqual(unit(b, 'yo').pos.at(-1), p.Wattrelos);
});

test('the Coldstream rejoin the march from Mouvaux before Wilson leaves the village', () => {
  const b = studies.get('mouvaux-retreat');
  const p = b.pack.places;
  assert.ok(unit(b, 'co').pos[3][0] > unit(b, 'gu').pos[3][0]);
  assert.ok(distance(unit(b, 'rg').pos[4], p['East entrance']) < 4);
  assert.ok(distance(unit(b, 'rg').pos[5], p['West edge']) < 4);
});

test('at Roubaix the rear guard follows the hussars around the fork and over the stream', () => {
  const b = studies.get('roubaix');
  const p = b.pack.places;
  const crossing = b.pack.scenes[5].paths;
  const times = ['hs', 'pt', 'sx', 'wi'].map((id) =>
    crossing[id].find(([, x, z]) => distance([x, z], p.Bridge) === 0)[0]
  );
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.deepEqual(unit(b, 'tr').pos[5], p['Blocked road']);
  assert.ok(unit(b, 'wi').pos[6][0] < p['West ditch'][0]);
});

test('Fox leaves the Lannoy road with the 14th, 37th and 53rd for Leers', () => {
  const b = studies.get('fox-leers');
  const p = b.pack.places;
  const side = b.pack.orderOfBattle.sides[1];
  assert.equal(side.people, 1120);
  assert.deepEqual(side.units[0].roster.map((r) => r.name), ['14th Foot', '37th Foot', '53rd Foot']);
  assert.deepEqual(unit(b, 'ro').pos[2], p['Rue du Bois']);
  assert.deepEqual(unit(b, 'fo').pos.at(-1), p.Leers);
});

test('at Leers Wackenitz leaves the second line and the Hungarian reserve comes away last', () => {
  const b = studies.get('leers');
  const p = b.pack.places;
  const second = unit(b, 'se').pos;
  assert.deepEqual(second[3], p['Left rear']);
  assert.ok(second[4][0] < unit(b, 'fi').pos[4][0]);
  assert.ok(second[5][0] > second[4][0]);
  assert.ok(unit(b, 'hg').pos[6][1] < p.Leers[1]);
  assert.ok(distance(unit(b, 'hg').pos[7], p.Néchin) < 5);
});

test('Louvil distinguishes the two passages of the farm from the fallback to Cysoing', () => {
  const b = studies.get('louvil');
  const p = b.pack.places;
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 1), 'beams');
  assert.deepEqual(unit(b, 'ha').pos[1], p['West work']);
  assert.deepEqual(unit(b, 'oh').pos[4], p.Cysoing);
  assert.ok(unit(b, 'av').pos[6][0] < p['Louvil bridge'][0]);
});

test('the Bouvines bridge closes after the French retreat, reopens and carries the dusk return', () => {
  const b = studies.get('bouvines');
  const bridge = b.pack.terrain.bridges[1];
  assert.deepEqual([2, 3, 6, 7].map(i => bridgeType(bridge, i)), ['timber', 'broken', 'broken', 'timber']);
  const line = unit(b, 'ki').pos;
  assert.ok(line[6][0] > 0 && line[7][0] < 0 && line[8][0] > 0);
  assert.ok(unit(b, 'po').pos[8][0] < 0);
  const campaign = studies.get('tourcoing').pack.terrain.bridges;
  assert.equal(bridgeType(campaign[4], 5), 'broken');
  assert.equal(bridgeType(campaign[4], 7), 'timber');
  assert.equal(bridgeType(campaign[0], 7), 'absent');
  assert.equal(bridgeType(campaign[0], 8), 'pontoon');
});

test('the first Kospoth battalion precedes the second on both maps and Wallis remains in Gruson', () => {
  const g = studies.get('gruson');
  const p = g.pack.places;
  assert.ok(distance(unit(g, 'fi').pos[3], p.Chéreng) < 5);
  assert.ok(distance(unit(g, 'se').pos[3], p.Gruson) > 10);
  assert.deepEqual(unit(g, 'wa').pos.at(-1), p['Village street']);
  const t = studies.get('tressin');
  assert.ok(unit(t, 'ko').pos.findIndex(Boolean) < unit(t, 'st').pos.findIndex(Boolean));
});

test('Wurmb’s detachment passes by Willems and withdraws from the first houses of Tressin', () => {
  const b = studies.get('tressin');
  const p = b.pack.places;
  const route = unit(b, 'wu').pos;
  assert.deepEqual(route[1], p.Willems);
  assert.deepEqual(route[3], p['First houses']);
  assert.ok(route[4][0] > p['Village bridge'][0]);
  assert.deepEqual(unit(b, 'ks').pos.at(-1), p.Willems);
});

test('Charles halts southeast of Lille, leaving men near the crossing at Pont-à-Marcq', () => {
  const b = studies.get('pont-a-marcq');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ar').pos.at(-1), p.Camp);
  assert.deepEqual(unit(b, 'av').pos.at(-1), p['Grand Ennetières']);
  assert.ok(distance(unit(b, 're').pos.at(-1), p['Pont-à-Marcq']) < 9);
  assert.equal(b.pack.orderOfBattle.sides[0].units.find(u => u.id === 'po').people, 300);
});

test('the first battalions at Wervik cross below the town before the main body', () => {
  const b = studies.get('wervik-1794');
  const bridge = b.pack.terrain.bridges[1];
  assert.deepEqual([3, 4].map(i => bridgeType(bridge, i)), ['absent', 'pontoon']);
  const [x, z] = b.pack.places['Lower crossing'];
  assert.ok(x > b.pack.places['Old bridge'][0] && unit(b, 'va').pos[4][1] > z);
  for (const id of ['cl', 'sz']) {
    const line = unit(b, id).pos;
    assert.ok(line[4][1] < z && line[5][1] > z);
  }
  assert.ok(unit(b, 'sz').pos[5][0] > unit(b, 'cl').pos[5][0]);
});

test('at Bousbecque two squadrons approach Halluin and return to the main column', () => {
  const b = studies.get('bousbecque');
  const p = b.pack.places;
  for (const id of ['dr', 'le']) {
    const line = unit(b, id).pos;
    assert.ok(distance(line[3], p.Halluin) < 20 && distance(line[5], p.Bousbecque) < 10);
    assert.ok(line[4][0] > unit(b, 'ca').pos[4][0]);
  }
  assert.ok(unit(b, 'sz').pos[3][0] < p.Bousbecque[0]);
  assert.ok(unit(b, 'fr').pos[6] && !unit(b, 'fr').pos[5]);
});

test('the right column holds Linselles and retires by Blaton before recrossing', () => {
  const b = studies.get('linselles-1794');
  const p = b.pack.places;
  assert.ok(distance(unit(b, 'du').pos[2], p.Linselles) < 3);
  assert.ok(distance(unit(b, 'cl').pos[4], p.Blaton) < 5);
  for (const id of ['lt', 'cl', 'du', 'sz']) {
    const line = unit(b, id).pos;
    assert.ok(line[5][1] > p['Lys crossing'][1] && line[6][1] < p['Lys crossing'][1]);
  }
});

test('at Geluwe the suburb falls before the sortie, and the 9th leaves the road', () => {
  const b = studies.get('geluwe');
  const p = b.pack.places;
  assert.ok(distance(unit(b, 'lo').pos[2], p['Bruges suburb']) < 3);
  assert.ok(distance(unit(b, 'so').pos[4], p.Geluwe) < 3);
  assert.ok(unit(b, 'ni').pos[5][1] > unit(b, 'lt').pos[5][1] + 10);
  assert.ok(distance(unit(b, 'so').pos[6], p['Ypres gate']) < 3);
  assert.deepEqual(unit(b, 'hq').pos[7], p['Beselare road']);
});

test('Daendels stays at the Pecq crossing while Macdonald follows the west bank', () => {
  const b = studies.get('pecq');
  const p = b.pack.places;
  assert.equal(bridgeType(b.pack.terrain.bridges[3], 3), 'pontoon');
  const east = unit(b, 'ea').pos;
  assert.ok(east[2][0] > p['Boat bridge'][0] && east[3][0] < p['Boat bridge'][0]);
  assert.ok(distance(unit(b, 'da').pos.at(-1), p.Pecq) < 4);
  assert.ok(distance(unit(b, 'ca').pos.at(-1), p.Ramegnies) < 10);
});

test('Wallmoden returns to Pont-à-Chin twice before Fox joins the third attack', () => {
  const b = studies.get('pont-a-chin');
  const [x, z] = b.pack.places['Brook bridge'];
  const line = unit(b, 'wa').pos;
  for (const i of [3, 5, 8]) {
    assert.ok(line[i - 1][1] > z + 15 && line[i][1] < z + 8);
  }
  const fox = unit(b, 'fo');
  assert.deepEqual(fox.roster.map(r => r.name), ['14th Foot', '37th Foot', '53rd Foot']);
  assert.ok(!fox.pos[6] && fox.pos[7][1] > z && fox.pos[8][1] < z);
  assert.ok(b.pack.places.Scheldt[0] > x);
});

test('Thierry crosses without Compère and Salme reaches Blandain on the other road', () => {
  const b = studies.get('templeuve-1794');
  const p = b.pack.places;
  assert.ok(unit(b, 'th').pos[2][1] > p['East crossing'][1]);
  assert.ok(unit(b, 'co').pos[2][1] < p['East crossing'][1]);
  assert.deepEqual(unit(b, 'sa').pos[3], p.Blandain);
  assert.ok(unit(b, 'sa').pos[4][1] < p['West crossing'][1]);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), p['Lamain works']);
});

test('the Tournai overview separates Pecq, Pont-à-Chin and the transfer from York', () => {
  const b = studies.get('tournai-1794');
  const p = b.pack.places;
  assert.ok(p['Boat bridge'][1] < p['Chin bridge'][1]);
  assert.deepEqual(unit(b, 'da').pos[5], p.Pecq);
  assert.deepEqual(unit(b, 'ma').pos[5], p['Pont-à-Chin']);
  assert.deepEqual(unit(b, 'bo').pos[4], p.Blandain);
  for (const k of ['fo', 'yo']) assert.ok(!unit(b, k).pos[5] && unit(b, k).pos[6]);
  assert.deepEqual(unit(b, 'ch').pos.at(-1), p.Lamain);
});

test('Ypres separates the opening garrison from the reinforcement and the canal sorties', () => {
  const b = studies.get('ypres-1794');
  assert.equal(unit(b, 'sa').roster.length, 9);
  const r = unit(b, 'ar').pos;
  assert.ok(!r[2] && r[3]);
  const [x] = b.pack.places['Canal post'];
  assert.ok(unit(b, 'gr').pos[8][0] > x && unit(b, 'ca').pos[8][0] < x);
  assert.ok(unit(b, 'we').pos.at(-1)[0] > b.pack.places['Poperinge gate'][0]);
});

test('the posts at Sint-Jan are restored in two stages', () => {
  const b = studies.get('sint-jan');
  assert.deepEqual(unit(b, 'da').pos[2], b.pack.places['Sint-Jan']);
  assert.ok(unit(b, 'mi').pos[4] && !unit(b, 'mi').pos[5]);
  for (const k of ['gr', 'ch']) assert.ok(!unit(b, k).pos[4] && unit(b, k).pos[5]);
  assert.ok(!unit(b, 'la').pos[5] && unit(b, 'la').pos[6]);
});

test('the two contingents leave Ypres separately and Vandamme leaves a guard', () => {
  const b = studies.get('ypres-gates');
  const p = b.pack.places;
  for (const k of ['st', 'od']) assert.ok(unit(b, k).pos[5][0] > p['Menin gate'][0]);
  for (const k of ['ge', 'he']) assert.ok(unit(b, k).pos[5][0] < p['Bailleul gate'][0]);
  assert.ok(unit(b, 'he').pos[6][0] > p['South causeway'][0]);
  assert.deepEqual(unit(b, 'va').pos.at(-1), p['Sint-Jan slope']);
  assert.ok(unit(b, 'pg').pos.at(-1)[1] > p['Messines gate'][1]);
});

test('the two battalions take different roads and Noble reaches the fort', () => {
  const b = studies.get('diksmuide');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'th').pos[3], p.Klerken);
  assert.deepEqual(unit(b, 'hm').pos[3], p.Woumen);
  assert.deepEqual(unit(b, 'no').pos[5], p['Fort Knokke']);
  assert.ok(unit(b, 'hm').pos[5][1] > p['Brook bridge'][1]);
  assert.ok(unit(b, 'po').pos[5][0] < p.Steenstraat[0]);
  assert.deepEqual(unit(b, 'vo').pos.at(-2), p.Diksmuide);
  assert.deepEqual(unit(b, 'me').pos.at(-1), p.Diksmuide);
});

test('the Roeselare garrison escapes and the French take the old Allied positions', () => {
  const b = studies.get('roeselare-june');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ro').pos[4], p.Roeselare);
  assert.deepEqual(unit(b, 'gp').pos[4], p.Gap);
  assert.deepEqual(unit(b, 'ro').pos[5], p.Koolskamp);
  assert.deepEqual(unit(b, 'de').pos[5], p.Roeselare);
  assert.deepEqual(unit(b, 'so').pos[6], p.Hooglede);
  assert.deepEqual(unit(b, 'cl').pos[6], p.Lichtervelde);
});

test('the right of the French line at Hooglede retires on two roads before Salme returns', () => {
  const b = studies.get('hooglede');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'mb').pos[4], p['Westrozebeke road']);
  assert.deepEqual(unit(b, 'sa').pos[4], p['Menin road']);
  assert.ok(unit(b, 'wi').pos[10][0] < unit(b, 'ma').pos[10][0]);
  assert.deepEqual(unit(b, 'ke').pos[9], p.Roeselare);
  assert.deepEqual(unit(b, 'sa').pos.at(-1), p.Roeselare);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), p['Torhout road']);
  assert.equal(unit(b, 'ha').roster.length, 13);
});

test('at Gits the Imperial grenadiers go back through the village ahead of Hammerstein', () => {
  const b = studies.get('gits');
  const p = b.pack.places;
  assert.ok(unit(b, 'gr').pos[3][1] < p.Gits[1]);
  assert.deepEqual(unit(b, 'ha').pos[3], p.Hooglede);
  assert.deepEqual(unit(b, 'cl').pos[3], p['Mill height']);
  assert.ok(!unit(b, 'th').pos[4] && unit(b, 'th').pos[5][0] > p.Gits[0]);
  assert.ok(b.pack.terrain.hedges.length && b.pack.terrain.ditches.length);
});

test('the third column crosses the highway from Beveren and returns east without joining the second', () => {
  const b = studies.get('beveren-1794');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'st').pos[2], p.Beveren);
  assert.ok(p.Windmill[1] < p.Beveren[1]);
  assert.ok(b.pack.terrain.mills[0][1] < p.Beveren[1]);
  for (const k of ['st', 'au', 'sz']) assert.ok(unit(b, k).pos[4][0] < p.Highway[0]);
  assert.deepEqual(unit(b, 'sz').pos.at(-1), p['Rally ground']);
});

test('the last relief march turns at Kooigem between the capitulation and the march out', () => {
  const b = studies.get('ypres-relief');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ha').pos[5], p.Torhout);
  assert.deepEqual(unit(b, 'so').pos[7], p.Hooglede);
  assert.deepEqual(unit(b, 'co').pos[10], p.Kooigem);
  assert.deepEqual(unit(b, 'sa').pos[10], p.Ypres);
  assert.ok(unit(b, 'sa').pos[11][0] > p.Ypres[0]);
  assert.ok(unit(b, 'co').pos[11][1] > p.Kooigem[1]);
});

test('Beauregard joins on the left after Udange and crosses Arlon before turning east', () => {
  const march = studies.get('udange');
  assert.equal(unit(march, 'c').people, 300);
  assert.equal(unit(march, 'b').people, 2062);
  assert.ok(unit(march, 'b').pos[6][0] < unit(march, 'd').pos[6][0]);
  const b = studies.get('arlon-1793');
  const p = b.pack.places;
  assert.ok(unit(b, 'l').pos[3][1] > p.Weyler[1]);
  assert.ok(unit(b, 'b').pos[4][0] < p.Arlon[0]);
  assert.deepEqual(unit(b, 'b').pos[5], p.Arlon);
  assert.ok(unit(b, 'b').pos[6][0] > p.Arlon[0]);
  assert.ok(unit(b, 'r').pos[7][0] < unit(b, 'r').pos[6][0]);
  assert.ok(unit(b, 'r').pos[8][0] > p['East woods'][0]);
});

test('the Moselle return of 4 April includes the light troops and the two disputed wings', () => {
  const b = studies.get('arlon-1794');
  const p = b.pack.places;
  const counts = ['l', 'c', 'm'].map((id) => unit(b, id).people);
  assert.deepEqual(counts, [5292, 8070, 8426]);
  assert.equal(counts.reduce((a, v) => a + v), b.sides[0].people);
  assert.match(b.pack.orderOfBattle.strengthAt, /4 April/);
  for (const id of ['m', 'c']) {
    assert.equal(b.pack.orderOfBattle.verification.units[id].participation.rating, 'disputed');
  }
  assert.deepEqual(unit(b, 'm').pos[3], p['West ridge']);
  assert.deepEqual(unit(b, 'n').pos[3], p['Sélange wood']);
  assert.deepEqual(unit(b, 'c').pos[4], p['Nider-Elter heights']);
  assert.deepEqual(unit(b, 'l').pos[5], p.Arlon);
  for (const [name, point] of Object.entries(studies.get('arlon-1793').pack.places)) {
    assert.deepEqual(p[name], point);
  }
});

test('Beaulieu holds the centre at Colpach until Welsch reaches the Sandberg', () => {
  const b = studies.get('bonnert');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'w').pos[3], p.Sandberg);
  assert.deepEqual(unit(b, 'a').pos[3], p['Colpach-Bas']);
  assert.ok(unit(b, 'a').pos[4][1] > p['Colpach-Bas'][1]);
  assert.ok(unit(b, 'z').pos[6][1] < unit(b, 'g').pos[6][1]);
  assert.ok(unit(b, 'g').pos[7][1] > p['Messancy bridge'][1]);
});

test('the Bouillon garrison stays in place as the field troops leave the loop', () => {
  const camp = studies.get('curfoz');
  assert.deepEqual(unit(camp, 'm').pos[2], camp.pack.places['Liberté redoubt']);
  assert.deepEqual(unit(camp, 'm').pos[4], camp.pack.places['Sedan heights']);
  for (const b of [camp, studies.get('bouillon')]) {
    const garrison = unit(b, 'h');
    assert.equal(garrison.people, 160);
    assert.deepEqual(garrison.pos.at(-1), b.pack.places.Castle);
  }
  const town = studies.get('bouillon');
  for (const point of unit(town, 'h').pos) assert.deepEqual(point, town.pack.places.Castle);
  assert.ok(unit(town, 'a').pos[3][0] < town.pack.places['East bridge'][0]);
  assert.ok(unit(town, 'a').pos[4][0] > town.pack.places['East bridge'][0]);
});

test('Sedan keeps its relief south of the Semois while the three camps are reported', () => {
  const b = studies.get('sedan-1794');
  const p = b.pack.places;
  for (const [id, place] of [['a', 'Paliseul'], ['p', 'Plainevaux'], ['f', 'Fays-les-Veneurs']]) {
    assert.deepEqual(unit(b, id).pos[5], p[place]);
  }
  assert.deepEqual(unit(b, 'r').pos[5], p['Bouillon heights']);
  assert.ok(unit(b, 'r').pos.at(-1)[1] > p.Bouillon[1]);
});

test('the May return includes all five blocks while Hatry stays behind at Arlon', () => {
  const b = studies.get('arlon-may');
  const left = b.sides[0];
  assert.equal(left.people, 56014);
  assert.equal(left.units.reduce((n, u) => n + u.people, 0), left.people);
  assert.equal(left.units.flatMap((u) => u.roster).length, 51);
  assert.deepEqual(unit(b, 'l').pos.at(-1), b.pack.places.Neufchâteau);
  assert.deepEqual(unit(b, 'h').pos.at(-1), unit(b, 'h').pos[3]);
});

test('the advance separates the mounted pursuit, the main divisions and the frontier detachment', () => {
  const n = studies.get('neufchateau');
  for (const id of ['c', 'h']) {
    assert.equal(unit(n, id).icon, 'rider');
    assert.ok(unit(n, id).pos[3][1] < unit(n, 'l').pos[3][1]);
  }
  const s = studies.get('saint-hubert');
  assert.deepEqual(unit(s, 'l').pos[3], s.pack.places.Nassogne);
  assert.deepEqual(unit(s, 'c').pos[3], s.pack.places.Wavreille);
  const m = studies.get('marche-1794');
  assert.equal(unit(m, 't').roster.length, 7);
  assert.deepEqual(unit(m, 'h').pos[2], m.pack.places.Neufchâteau);
  assert.deepEqual(unit(m, 'l').pos[2], m.pack.places.Ciney);
});

test('the retreat up the left bank precedes the main Dinant crossing by two days', () => {
  const b = studies.get('dinant');
  const x = b.pack.places['Meuse bridge'][0];
  assert.ok(unit(b, 'v').pos[2][0] < x && unit(b, 'r').pos[2][0] > x);
  assert.ok(unit(b, 'r').pos[3][0] < x && unit(b, 'l').pos[3][0] > x);
  const d = studies.get('dinant-crossing');
  assert.equal(unit(d, 'w').icon, 'wagon');
  assert.equal(unit(d, 'w').people, undefined);
  assert.deepEqual(['m', 'h', 'w', 'c'].map((id) => unit(d, id).pos.findIndex((p) => p && p[0] < x)), [1, 2, 5, 6]);
  assert.deepEqual(unit(d, 'j').pos.at(-1), d.pack.places['Toward Weillen']);
});

test('the printed June return and the disposition at Stave preserve different counts', () => {
  const b = studies.get('stave');
  const divisions = ['l', 'h', 'm', 'c'].map((id) => unit(b, id));
  assert.equal(b.sides[0].people, 42441);
  assert.equal(divisions.reduce((n, u) => n + u.people, 7221), 42861);
  assert.equal(divisions.flatMap((u) => u.roster).length + unit(b, 'j').roster.length - 2, 51);
  assert.equal(unit(b, 'g').people, 6000);
  assert.equal(unit(b, 'g').separate, true);
  for (const u of divisions) assert.deepEqual(u.pos[4], u.pos.at(-1));
  assert.ok(unit(b, 'h').pos[4][1] < unit(b, 'm').pos[4][1]);
});

test('the Sambre field group leaves Montaigu at Avesnes and draws its advanced guard from three divisions', () => {
  const b = studies.get('maubeuge-may');
  const divisions = ['m', 'f', 'd'].map((id) => unit(b, id));
  assert.equal(divisions.flatMap((u) => u.roster).length, 47 + 5);
  assert.equal(divisions.reduce((n, u) => n + u.people, 0), 31736);
  assert.deepEqual(unit(b, 'm').commanders, ['François Muller']);
  assert.equal(unit(b, 'a').people, 4741);
  assert.equal(unit(b, 'a').separate, true);
  assert.deepEqual(unit(b, 'a').pos.at(-1), b.pack.places.Avesnes);
  const march = studies.get('sambre-may');
  assert.deepEqual(unit(b, 'n').roster.slice(0, 7), unit(march, 'n').roster);
  assert.deepEqual(unit(march, 's').pos.at(-1), march.pack.places['Sars-la-Buissière']);
  assert.deepEqual(unit(march, 'h').pos.at(-1), march.pack.places.Hantes);
});

test('at Thuin the town falls before Ordonneau crosses while the skirmishers go west', () => {
  const b = studies.get('thuin');
  const p = b.pack.places;
  assert.equal(unit(b, 'c').icon, 'rider');
  assert.deepEqual(unit(b, 'd').pos[3], p.Faubourg);
  assert.deepEqual(unit(b, 's').pos[4], p['Toward Lobbes']);
  assert.ok(unit(b, 'o').pos[4][1] > p['Sambre bridge'][1]);
  assert.deepEqual(unit(b, 'o').pos[5], p['North bank']);
  assert.deepEqual(unit(b, 'o').pos[6], p['Opposite heights']);
});

test('part of Fromentin crosses on the 10th and Duhesme returns from the Anderlues road on the 11th', () => {
  const b = studies.get('lobbes');
  assert.deepEqual(unit(b, 'l').pos[4], b.pack.places['Northern camp']);
  assert.ok(unit(b, 'f').pos[4][1] > b.pack.places['Lobbes bridge'][1]);
  assert.deepEqual(unit(b, 'f').pos[5], b.pack.places['Northern camp']);
  const w = studies.get('bienne-1794');
  assert.deepEqual(unit(w, 'f').pos[0], w.pack.places['Bienne wood']);
  assert.ok(unit(w, 'd').pos[1][1] < unit(w, 'd').pos[3][1]);
  assert.ok(unit(w, 'd').pos[3][0] < w.pack.places['Woodland pond'][0]);
  assert.deepEqual(unit(w, 'x').pos[2], unit(w, 'x').pos.at(-1));
});

test('at Merbes only the swimmers precede the new and restored crossings', () => {
  const b = studies.get('merbes');
  const [, poncet, richard] = b.pack.terrain.bridges;
  assert.deepEqual([poncet, richard].map((x) => bridgeType(x, 3)), ['absent', 'broken']);
  assert.deepEqual([poncet, richard].map((x) => bridgeType(x, 4)), ['pontoon', 'timber']);
  assert.ok(unit(b, 'g').pos[2][1] < b.pack.places.Swimmers[1]);
  for (const id of ['p', 'r']) {
    assert.ok(unit(b, id).pos[3][1] > b.pack.places.Swimmers[1]);
    assert.ok(unit(b, id).pos[4][1] < b.pack.places['Vallemont bridge'][1]);
  }
  assert.ok(unit(b, 's').pos.at(-1)[1] > b.pack.places.Swimmers[1]);
});

test('Grand-Reng preserves the Maubeuge diversion, repeated entries and late arrivals', () => {
  const field = studies.get('grand-reng');
  assert.equal(field.sides[1].people, 17823 + 4530);
  assert.equal(unit(field, 'v').people, 1200);
  assert.deepEqual(unit(field, 'w').pos[1], unit(field, 'w').pos[4]);
  const b = studies.get('grand-reng-town');
  assert.deepEqual([1, 2, 4, 6].map(i => unit(b, 'm').pos[i][0] < 0), [true, false, true, false]);
  assert.equal(unit(b, 'k').roster.length, 4);
  for (const u of [unit(b, 'k'), unit(studies.get('croix-1794'), 'n')]) {
    assert.ok(!u.pos[4] && u.pos[5]);
  }
});

test('the late battalions at Labuissière cross only after repair and Duhesme stays north', () => {
  const b = studies.get('sambre-retreat');
  const bridge = b.pack.terrain.bridges[2];
  assert.deepEqual([0, 2, 3, 4, 5].map(i => bridgeType(bridge, i)), ['pontoon', 'pontoon', 'broken', 'broken', 'pontoon']);
  assert.ok(unit(b, 'm').pos[2][1] > 0);
  assert.ok(unit(b, 'f').pos[4][1] < 0 && unit(b, 'f').pos[5][1] > 0);
  assert.deepEqual(unit(b, 'd').pos.at(-1), b.pack.places['Lobbes heights']);
  const l = studies.get('labuissiere');
  assert.deepEqual(unit(l, 'a').pos[0], l.pack.places['Lobbes heights']);
  assert.deepEqual(unit(l, 'a').pos.at(-1), l.pack.places['Lobbes Abbey']);
});

test('the council separates the old guard, replacements and May transfers', () => {
  const b = studies.get('sambre-council');
  for (const id of ['o', 'j']) assert.ok(unit(b, id).pos[0] && !unit(b, id).pos[1]);
  assert.ok(!unit(b, 'y').pos[0] && unit(b, 'y').pos[1]);
  assert.ok(unit(b, 'x').pos[3][1] > unit(b, 'z').pos[3][1]);
  assert.ok(!unit(b, 'h').pos[3] && unit(b, 'h').pos[4]);
});

test('the second Sambre passage has separate routes and dates for the new bridges', () => {
  const b = studies.get('erquelinnes-march');
  const [, ghoy, labuissiere, , , , landelies] = b.pack.terrain.bridges;
  for (const [bridge, when] of [[ghoy, 4], [labuissiere, 3], [landelies, 1]]) {
    assert.equal(bridgeType(bridge, when - 1), 'absent');
    assert.equal(bridgeType(bridge, when), 'pontoon');
  }
  assert.deepEqual(unit(b, 'v').pos[1], b.pack.places.Leernes);
  assert.ok(unit(b, 'r').pos[2][1] < 0 && unit(b, 'm').pos[2][1] > 0);
  assert.ok(unit(b, 'm').pos[3][1] < 0 && unit(b, 's').pos[3][1] > 0);
  assert.deepEqual(unit(b, 'h').pos.at(-1), b.pack.places.Buvrinnes);
});

test('the three battalions recover Erquelinnes independently of the Assevent sortie', () => {
  const b = studies.get('erquelinnes');
  assert.deepEqual(unit(b, 'r').pos[0], b.pack.places.Erquelinnes);
  assert.deepEqual(unit(b, 'p').pos[4], b.pack.places.Erquelinnes);
  assert.deepEqual(unit(b, 'p').roster.map(e => e.name), unit(studies.get('grand-reng-town'), 'p').roster.map(e => e.name));
  assert.equal(unit(b, 'g').people, 2000);
  assert.deepEqual(unit(b, 'g').pos[6], b.pack.places.Assevent);
  assert.deepEqual(unit(b, 'y').pos[5], b.pack.places.Binche);
});

test('Kléber gathers at Anderlues while Baillet stays outside the five columns', () => {
  const b = studies.get('erquelinnes-eve');
  assert.deepEqual(unit(b, 'v').pos[2], b.pack.places.Leernes);
  assert.equal(unit(b, 'v').roster.length, 5);
  assert.deepEqual(unit(b, 'k').pos.at(-1), b.pack.places['Meeting ground']);
  const columns = ['i', 'q', 'd', 'r', 's'];
  assert.equal(b.sides[1].units.length, columns.length + 2);
  for (const id of [...columns, 'n']) assert.equal(unit(b, id).roster.length, 2);
  assert.deepEqual(unit(b, 'b').pos[4], b.pack.places['Boussois heights']);
});

test('Montaigu and both streams of Muller withdraw separately on 24 May', () => {
  const b = studies.get('erquelinnes-1794');
  for (const step of [3, 4]) {
    const [solre, ghoy, labuissiere] = ['f', 's', 'm'].map(id => unit(b, id).pos[step]);
    assert.ok(solre[0] < ghoy[0] && ghoy[0] < labuissiere[0]);
  }
  assert.deepEqual(unit(b, 'f').pos.at(-1), b.pack.places.Jeumont);
  assert.deepEqual(unit(b, 'm').pos.at(-1), b.pack.places['French bank']);
  assert.equal(unit(b, 'c').name, '22nd Cavalry');
});

test('the turn at Anderlues precedes the reunion on the Lobbes plateau', () => {
  const a = studies.get('anderlues');
  assert.deepEqual(unit(a, 'u').pos[2], a.pack.places['Mont-Sainte-Geneviève']);
  assert.deepEqual(unit(a, 's').pos[3], a.pack.places.Binche);
  assert.deepEqual(unit(a, 's').pos.at(-1), a.pack.places.Anderlues);
  assert.deepEqual(unit(a, 'r').pos.at(-1), a.pack.places.Bienne);
  const b = studies.get('lobbes-1794');
  assert.equal(unit(b, 'v').name, '5th Vosges');
  assert.equal(unit(b, 'b').name, '71st demi-brigade');
  assert.ok(!unit(b, 'b').pos[2] && unit(b, 'b').pos[3]);
  assert.ok(unit(b, 'y').pos.at(-1)[1] > b.pack.places['Thuin bridge'][1]);
  assert.ok(unit(b, 'd').pos.at(-1)[1] < b.pack.places['Lobbes bridge'][1]);
});

test('Schröder passes Marchienne while Wartensleben stays north and reinforcements arrive late', () => {
  const b = studies.get('marchienne-may');
  const bridge = b.pack.places['Marchienne bridge'];
  assert.ok(unit(b, 's').pos[2][1] < bridge[1] && unit(b, 's').pos[3][1] > bridge[1]);
  assert.deepEqual(unit(b, 'w').pos.at(-1), b.pack.places.Leernes);
  assert.ok(!unit(b, 'r').pos[4]);
  assert.deepEqual(unit(b, 'r').pos[5], b.pack.places['Espinette heights']);
});

test('the Thuin council divides the river commands and records a separate advanced guard', () => {
  const b = studies.get('thuin-council');
  const f = unit(b, 'f');
  assert.equal(f.people, 8000);
  assert.equal(f.roster.length, 6);
  assert.ok(!f.pos[1] && f.pos[2]);
  assert.deepEqual(unit(b, 's').roster.map(e => e.name), ['Montaigu', 'Muller']);
  assert.equal(unit(b, 'a').roster.length, 7);
  assert.ok(!unit(b, 'a').pos[3] && unit(b, 'a').pos[4]);
});

test('Lorge goes east of the Heure while the 71st follows the grenadiers at Montigny', () => {
  const b = studies.get('la-tombe');
  assert.ok(unit(b, 'o').pos[0][0] < b.pack.places['Jamioulx crossing'][0]);
  assert.ok(unit(b, 'o').pos[1][0] > b.pack.places['Jamioulx crossing'][0]);
  assert.equal(unit(b, 'b').name, unit(studies.get('lobbes-1794'), 'b').name);
  assert.ok(unit(b, 'b').pos[3][1] > unit(b, 'g').pos[3][1]);
  assert.ok(!unit(b, 'v').pos[3] && unit(b, 'v').pos[4] && !unit(b, 'v').pos[5]);
  assert.deepEqual(unit(b, 'r').pos.at(-1), b.pack.places.Marcinelle);
});

test('Marchienne changes hands in stages and Mayer waits for the repaired bridge', () => {
  const b = studies.get('marchienne');
  const span = b.pack.terrain.bridges[4];
  assert.deepEqual([1, 2, 4, 5, 6].map(i => bridgeType(span, i)), ['stone', 'broken', 'broken', 'beams', 'timber']);
  assert.equal(unit(b, 'r').roster.length, 3);
  assert.deepEqual(unit(b, 's').pos[1], b.pack.places['Espinette heights']);
  assert.ok(unit(b, 'x').pos[4] && !unit(b, 'a').pos[4]);
  assert.deepEqual(unit(b, 'a').pos[5], b.pack.places['Marchienne suburb']);
  assert.ok(unit(b, 'g').pos[6][1] < -25 && unit(b, 'y').pos[6][1] > -25);
  assert.ok(unit(b, 'y').pos[7][1] < -25);
  assert.deepEqual(unit(b, 'k').pos.at(-1), b.pack.places.Chapelle);
});

test('the investment distinguishes the patrols, outer posts and handover at Dampremy', () => {
  const b = studies.get('charleroi-may');
  assert.deepEqual(unit(b, 'p').pos[2], b.pack.places.Ransart);
  for (const [id, place] of [['p', 'Fleurus plain'], ['s', 'Jumet wood'], ['e', 'Soleilmont'], ['l', 'Lambusart']]) {
    assert.deepEqual(unit(b, id).pos[3], b.pack.places[place]);
  }
  assert.ok(unit(b, 'd').pos[4] && !unit(b, 'd').pos[5]);
  assert.ok(unit(b, 't').pos[5] && !unit(b, 'h').pos[5]);
  assert.ok(!unit(b, 't').pos[6] && unit(b, 'h').pos[6]);
});

test('Hardy precedes Cacault through Fontaine and the convoys reach Leernes separately', () => {
  const h = studies.get('forchies');
  assert.equal(h.sides[0].people, 6800);
  assert.deepEqual(unit(h, 'h').roster.map(e => e.name), ['172nd demi-brigade', '3rd Nord', '8th Nord', '5th Dragoons']);
  assert.deepEqual(unit(h, 'h').pos[4], h.pack.places['Fontaine-l’Évêque']);
  assert.ok(unit(h, 'h').pos[5][1] > unit(h, 'c').pos[5][1]);
  const b = studies.get('fontaine-retreat');
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 1), 'flooded');
  for (const id of ['x', 'y']) assert.equal(unit(b, id).icon, 'wagon');
  assert.ok(unit(b, 'x').pos[3][1] > 30 && unit(b, 'y').pos[3][1] < 0);
  assert.ok(unit(b, 'y').pos[4][1] > 30);
  assert.ok(unit(b, 'e').pos.at(-1)[1] < b.pack.places.Leernes[1]);
});

test('the exchange of letters releases two battalions and separates four postings', () => {
  const b = studies.get('charleroi-first');
  assert.equal(unit(b, 'v').roster.length, 4);
  assert.ok(unit(b, 'v').pos[2] && !unit(b, 'v').pos[3]);
  for (const id of ['r', 'b', 'n', 'a']) assert.ok(unit(b, id).pos[3]);
  assert.deepEqual(unit(b, 'r').pos[4], b.pack.places['Brussels road']);
  assert.ok(!unit(b, 'f').pos[4]);
});

test('four columns on 2 June and a fifth detached for Gosselies', () => {
  const b = studies.get('charleroi-relief');
  assert.equal(b.sides[1].people, 33500);
  assert.deepEqual(unit(b, 'c').pos[5], b.pack.places['Villers-Perwin']);
  assert.deepEqual(unit(b, 'd').pos[5], b.pack.places['Trois-Burettes sector']);
  assert.deepEqual(unit(b, 'i').pos.at(-1), b.pack.places.Genappe);
  assert.ok(b.pack.places.Genappe[1] < b.pack.places['Quatre-Bras'][1] - 15);
  const g = studies.get('gosselies');
  assert.ok(unit(g, 'd').pos[0] && unit(g, 'e').pos[0]);
  assert.deepEqual(unit(g, 'c').pos[2], g.pack.places.Ransart);
  assert.ok(unit(g, 'r').pos[2][1] > unit(g, 'c').pos[2][1]);
  assert.ok(unit(g, 'h').pos[5][0] < unit(g, 'w').pos[5][0]);
});

test('Fromentin goes by Landelies, Soland crosses before the break, Monceau has a separate train', () => {
  const b = studies.get('gosselies-retreat');
  assert.deepEqual(unit(b, 'f').pos.at(-1), b.pack.places['Beaudribu farm']);
  const bridge = b.pack.terrain.bridges[4];
  assert.ok(unit(b, 's').pos[5][1] < 24 && unit(b, 's').pos[6][1] > 24);
  assert.equal(bridgeType(bridge, 6), 'timber');
  assert.equal(bridgeType(bridge, 7), 'broken');
  const m = studies.get('monceau');
  assert.equal(unit(m, 's').people, 10);
  assert.equal(unit(m, 's').roster.length, 6);
  assert.ok(unit(m, 'l').pos[0][0] < 0 && unit(m, 'l').pos[1][0] > 0);
  assert.equal(bridgeType(m.pack.terrain.bridges[0], 2), 'pontoon');
  assert.equal(bridgeType(m.pack.terrain.bridges[0], 3), 'absent');
  assert.equal(unit(m, 'w').icon, 'wagon');
  assert.ok(unit(m, 'w').pos.at(-1)[1] > 30);
});

test('Poncet counts five before the two at Jumet and Fricasse crosses later', () => {
  const b = studies.get('poncet');
  assert.equal(unit(b, 'p').roster.length, 5);
  assert.ok(!unit(b, 'a').pos[3] && unit(b, 'a').pos[4]);
  assert.ok(unit(b, 'f').pos[4][1] > 62 && unit(b, 'f').pos[5][1] < 62);
});

test('Marceau recalls Duhesme before the two roads divide at Leernes', () => {
  const a = studies.get('marceau-fontaine');
  assert.deepEqual(unit(a, 'd').pos[5], a.pack.places['Leernes heights']);
  assert.ok(unit(a, 'd').pos[4][1] < unit(a, 'd').pos[5][1]);
  const b = studies.get('leernes');
  assert.equal(unit(b, 'a').name, '71st demi-brigade');
  assert.ok(unit(b, 'a').pos[2][1] > 21 && unit(b, 'd').pos[2][1] < 2);
  assert.ok(unit(b, 'r').pos[3][1] < unit(b, 'r').pos[2][1]);
  assert.ok(unit(b, 'd').pos[6][1] > 2 && unit(b, 'r').pos[6][1] < 2);
  assert.deepEqual(unit(b, 'l').pos.at(-1), b.pack.places['Wood edge']);
});

test('Rouveroy and Nalinnes distinguish army stations from detachments', () => {
  const r = studies.get('rouveroy');
  assert.ok(unit(r, 'w').pos[2] && !unit(r, 'w').pos[3]);
  assert.equal(unit(r, 'o').people + unit(r, 'h').people, 19424);
  const b = studies.get('nalinnes');
  const s = b.sides[0];
  assert.equal(s.people, 96492);
  assert.equal(s.units.reduce((n, u) => n + (u.separate ? 0 : u.people ?? 0), 0), s.people);
  assert.ok(unit(b, 'dt').separate && unit(b, 'da').separate);
  assert.ok(unit(b, 'dt').pos[4][0] < 101 && unit(b, 'da').pos[4][0] > 101);
});

test('Tharreau’s Ardennes figures balance by division and station', () => {
  const b = studies.get('ardennes-june');
  const sum = (...ids) => ids.reduce((n, id) => n + unit(b, id).people, 0);
  assert.equal(sum('d', 'f', 'a'), 9738);
  assert.equal(sum('m', 'n', 't'), 9009);
  assert.equal(sum('m', 'f'), 7358);
  assert.equal(sum('n', 'a'), 2571);
  assert.equal(b.sides[0].people - sum('d'), 11680);
  for (const id of ['d', 'm', 'a', 't']) {
    const u = unit(b, id);
    assert.equal(u.roster.reduce((n, e) => n + Number(e.role.split(' · ').at(-1)), 0), u.people);
  }
});

test('the fourth crossing extends to Heppignies, with two brigades astride the Piéton', () => {
  const b = studies.get('sambre-june');
  for (const [id, key] of [['c', 'Windmill of Ransart'], ['m', 'Pont-à-Migneloux'], ['o', 'Heppignies']])
    assert.deepEqual(unit(b, id).pos.at(-1), b.pack.places[key]);
  assert.equal(unit(b, 't').children.length, 2);
  const k = studies.get('kleber-marchienne');
  assert.deepEqual(unit(k, 'w').pos[0], unit(k, 'w').pos.at(-1));
  assert.ok(unit(k, 'h').pos[4][1] < 27 && unit(k, 'hb').pos[4][1] > 27);
  assert.ok(unit(k, 'c').pos[4][0] < -18 && unit(k, 'cb').pos[4][1] > 50);
  assert.ok(unit(k, 'd').pos.at(-1)[0] > 0 && unit(k, 'f').pos.at(-1)[0] < -15);
});

test('Hatry’s renewed investment ends when the relief forces appear behind him', () => {
  const b = studies.get('charleroi-second');
  assert.equal(unit(b, 'a').pos[3], null);
  assert.ok(unit(b, 'a').pos[4] && unit(b, 's').pos[4]);
  assert.ok(unit(b, 'e').pos.at(-1) && unit(b, 'h').pos.at(-1)[0] < -40);
  const field = studies.get('lambusart');
  assert.ok(unit(field, 'kl').pos[5][0] < -35 && unit(field, 'lf').pos[5][1] < 0);
  assert.ok(unit(field, 'kl').pos.at(-1)[1] > -20 && unit(field, 'lf').pos.at(-1)[1] > 15);
});

test('Lambusart separates the early eastern losses from the recovery at Pont-à-Migneloux', () => {
  const e = studies.get('campinaire');
  assert.ok(unit(e, 'ma').pos[2][1] > 24 && unit(e, 'lf').pos[2][1] < 20);
  assert.deepEqual(unit(e, 'sk').pos[4], e.pack.places.Fleurus);
  assert.ok(unit(e, 'lf').pos.at(-1)[1] > 60);
  const mid = studies.get('heppignies');
  assert.deepEqual(unit(mid, 'la').pos[3], mid.pack.places.Heppignies);
  assert.deepEqual(unit(mid, 'ch').pos[4], mid.pack.places['Jumet heights']);
  const west = studies.get('pont-migneloux');
  const stream = west.pack.places['Tintia bridge'][1];
  assert.ok(unit(west, 'mo').pos[1][1] < stream && unit(west, 'mo').pos[3][1] > stream);
  assert.ok(unit(west, 'ad').pos[3][1] > stream && unit(west, 'mo').pos.at(-1)[1] < stream);
});

test('Trazegnies ends with the turn before the Piéton and the 2nd Vienne rejoining the 47th', () => {
  const t = studies.get('trazegnies');
  assert.deepEqual(unit(t, 'ml').pos[1], t.pack.places['Piéton village']);
  assert.ok(unit(t, 'be').pos[0][0] > 60 && unit(t, 'be').pos[4][0] < 0);
  assert.ok(unit(t, 'kl').pos[5][1] < -30 && unit(t, 'kl').pos.at(-1)[0] < 30);
  const v = studies.get('vienne');
  assert.ok(distance(unit(v, 'gr').pos[1], unit(v, 'rg').pos[1]) < 6);
  assert.deepEqual(unit(v, 'fl').pos[1], unit(v, 'fl').pos[2]);
  assert.ok(distance(unit(v, 'fl').pos.at(-1), unit(v, 'rg').pos.at(-1)) < 8);
});

test('the Châtelet bridge goes after Lefebvre and the remaining divisions use two other passages', () => {
  const b = studies.get('charleroi-retreat');
  const bridges = b.pack.terrain.bridges;
  assert.equal(bridgeType(bridges[9], 1), 'timber');
  assert.equal(bridgeType(bridges[9], 2), 'absent');
  assert.ok(unit(b, 'lf').pos[1][1] > 32 && unit(b, 'cv').pos[2][1] < 20);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), b.pack.places['La Tombe']);
  assert.ok(unit(b, 'ch').pos.at(-1)[0] > -25 && unit(b, 'mo').pos.at(-1)[0] < -35);
  assert.equal(bridgeType(bridges[13], 6), 'pontoon');
  for (const id of ['du', 'mu']) assert.ok(unit(b, id).pos[5][0] < -36 && unit(b, id).pos[6][0] > -36);
});

test('the fifth passage restores the French arc and sends Orange back to Rouveroy', () => {
  const b = studies.get('sambre-fifth');
  assert.deepEqual(unit(b, 'le').pos[3], b.pack.places.Souvret);
  for (const [id, key] of [['sp', 'Quatre-Bras'], ['fa', 'Fleurus'], ['fg', 'Wanfercée']])
    assert.deepEqual(unit(b, id).pos.at(-1), b.pack.places[key]);
  const a = studies.get('orange-june');
  assert.deepEqual(unit(a, 'or').pos[0], a.pack.places.Chapelle);
  assert.deepEqual(unit(a, 'or').pos.at(-1), a.pack.places['Rouveroy camp']);
  assert.deepEqual(unit(a, 'sp').pos.at(-1), a.pack.places['Quatre-Bras']);
});

test('the covering army makes two trips to Chapelle either side of the Genappe pursuit', () => {
  const first = studies.get('chapelle-herlaimont');
  assert.deepEqual(unit(first, 'ml').pos[0], first.pack.places.Morlanwelz);
  assert.deepEqual(unit(first, 'sp').pos.at(-1), first.pack.places.Chapelle);
  const q = studies.get('quatre-bras-1794');
  assert.deepEqual(unit(q, 'ch').pos[2], q.pack.places['Quatre-Bras']);
  assert.deepEqual(unit(q, 'ch').pos.at(-1), q.pack.places.Heppignies);
  assert.ok(unit(q, 'db').pos.at(-1)[1] < -70);
  const second = studies.get('chapelle-second');
  for (const id of ['gr', 'sm', 'sg']) assert.ok(unit(second, id).pos[2]);
  assert.deepEqual(unit(second, 'be').pos[1], second.pack.places['Gouy heights']);
  assert.deepEqual(unit(second, 'po').pos.at(-1), second.pack.places['Piéton village']);
});

test('the third siege restores the old post before the French take Charleroi on 25 June', () => {
  const siege = studies.get('charleroi-third');
  assert.equal(unit(siege, 'wa').icon, 'wagon');
  assert.ok(unit(siege, 'wa').pos[1] && !unit(siege, 'ce').pos[1]);
  assert.ok(unit(siege, 'we').pos[3][0] < 0 && unit(siege, 'ea').pos[3][0] > 30);
  assert.deepEqual(unit(siege, 're').pos[5], siege.pack.places['Old redoubt sector']);
  const b = studies.get('charleroi-surrender');
  assert.equal(b.sides[1].people, 2800);
  assert.equal(unit(b, 'ga').people, 2000);
  assert.ok(unit(b, 'gr').pos[4][1] < -18 && unit(b, 'ga').pos[4][1] > -10);
  assert.deepEqual(unit(b, 'ha').pos.at(-1), b.pack.places['Camp road']);
});

test('L’Entreprenant goes through Marchienne before Morlot’s ascent at Jumet', () => {
  const b = studies.get('entreprenant');
  const balloon = unit(b, 'bl');
  assert.equal(balloon.icon, 'balloon');
  assert.ok(balloon.pos[0][0] < -115);
  assert.ok(b.story[3].paths.bl.some(([, x, z]) => distance([x, z], b.pack.places['Marchienne bridge']) === 0));
  assert.ok(distance(balloon.pos[4], b.pack.places['Jumet mill sector']) < 7);
  assert.ok(unit(b, 'mo').pos[5] && !unit(b, 'ga').pos[5]);
  assert.deepEqual(balloon.pos[5], balloon.pos[6]);
  assert.deepEqual(b.story[6].paths.bl.map(([, , , height = 0]) => height), [0, 7, 7, 0]);
});

test('the march brings four bodies to the Sambre and counts the transfer from Orange once', () => {
  const b = studies.get('coburg-march');
  assert.equal(b.sides[1].people, 52000);
  assert.equal(['c', 'o', 'fr', 'be'].reduce((n, id) => n + unit(b, id).people, 0), b.sides[1].people);
  assert.equal(unit(b, 'q').people ?? null, null);
  for (const [i, stop] of ['Ath', 'Soignies', 'Nivelles camp'].entries()) {
    assert.deepEqual(unit(b, 'c').pos[2 + i], b.pack.places[stop]);
  }
  assert.deepEqual(unit(b, 'fr').pos.at(-1), b.pack.places.Croix);
});

test('Duhesme returns over the Piéton and Hatry leaves the town before Fleurus', () => {
  const b = studies.get('fleurus-positions');
  assert.equal(b.sides[0].people, 75000);
  assert.equal(42000 + 18000 + 11500 + unit(b, 'da').people + unit(b, 'db').people - 3000 - unit(b, 'ga').people, 74800);
  assert.ok(unit(b, 'du').pos[0][0] > b.pack.places['Roux bridge'][0]);
  assert.ok(unit(b, 'mt').pos.at(-1)[0] < b.pack.places['Roux bridge'][0]);
  assert.deepEqual(unit(b, 'ha').pos[5], b.pack.places['Ransart reserve']);
  assert.deepEqual(unit(b, 'ga').pos[5], b.pack.places.Charleroi);
  for (const id of ['sambre-fifth', 'lambusart', 'heppignies', 'pont-migneloux', 'quatre-bras-1794', 'campinaire', 'fleurus-positions']) {
    const { places } = studies.get(id).pack;
    assert.ok(places.Chassart[1] < places.Mellet[1], id);
  }
});

test('the five columns halt short of the French posts and the Namur party stays separate', () => {
  const b = studies.get('fleurus-columns');
  assert.equal(b.sides[1].people, 45775);
  assert.deepEqual(['q', 'ka', 'ca', 'be'].map((id) => unit(b, id).people), [6447, 9192, 6430, 10298]);
  assert.deepEqual(unit(b, 'co').pos[4], b.pack.places['Corroy château']);
  assert.ok(unit(b, 'q').pos[4][1] < unit(b, 'mo').pos[4][1]);
  assert.ok(unit(b, 'ka').pos[4][1] < unit(b, 'gr').pos[4][1]);
  assert.deepEqual(unit(b, 'sc').pos[2], b.pack.places.Balâtre);
  assert.ok(!unit(b, 'we').pos[5] && unit(b, 'we').pos[6][1] > b.pack.places.Auvelais[1]);
});

test('Montaigu crosses before the Marchienne span breaks and Poncet reappears at Leernes', () => {
  const b = studies.get('trazegnies-fleurus');
  const bridge = b.pack.terrain.bridges[0];
  assert.equal(unit(b, 'wa').people, 7526);
  assert.equal(unit(b, 'mt').people, 8358);
  assert.equal(bridgeType(bridge, 6), 'timber');
  assert.equal(bridgeType(bridge, 7), 'broken');
  assert.ok(unit(b, 'mt').pos[6][1] > bridge[3]);
  assert.ok(unit(b, 'po').pos[6][0] < b.pack.places['Wood of Monceau'][0]);
  const c = studies.get('wespes');
  assert.equal(unit(c, 'da').people, 5904);
  assert.equal(unit(c, 'fr').people, 4000);
  assert.ok(!unit(c, 'po').pos[3] && unit(c, 'po').pos[4]);
  assert.deepEqual(unit(c, 'fr').pos[7], c.pack.places['Haine-Saint-Paul road']);
});

test('Kléber restores Marchienne and three columns separately cross the lower Piéton', () => {
  const b = studies.get('roux-fleurus');
  const bridges = b.pack.terrain.bridges;
  assert.equal(bridgeType(bridges[0], 4), 'broken');
  assert.equal(bridgeType(bridges[0], 5), 'timber');
  assert.equal(unit(b, 'gu').people, 600);
  for (const [id, name] of [['du', 'Sart bridge'], ['be', 'Roux bridge'], ['kl', 'Dampremy mill']]) {
    assert.ok(b.story[5].paths[id].some(([, x, z]) => distance([x, z], b.pack.places[name]) <= 1));
  }
  assert.ok(unit(b, 'kl').pos[6][1] > unit(b, 'be').pos[6][1]);
  const r = studies.get('bernadotte-roux');
  assert.deepEqual(unit(r, 'one').pos[6], r.pack.places['Village entrance']);
  assert.ok(unit(r, 'two').pos[5][0] < 0);
  assert.ok(distance(unit(r, 'ti').pos[6], r.pack.places.Gouy) < 12);
});

test('Morlot returns from Gosselies while the second column stays north of the Tintia', () => {
  const b = studies.get('grandchamp');
  assert.deepEqual([unit(b, 'mo').people, unit(b, 'q').people], [8578, 6447]);
  assert.ok(unit(b, 'q').pos.every((xy) => xy[1] < b.pack.places['Tintia bridge'][1]));
  assert.ok(distance(unit(b, 'mo').pos[6], b.pack.places.Gosselies) < 4);
  assert.deepEqual(unit(b, 'mo').pos[7], b.pack.places['Southern heights']);
  assert.ok(unit(b, 'db').pos[5][0] > b.pack.places.Wayaux[0]);
});

test('Championnet receives three successive reinforcements before his return to the ridge', () => {
  const early = studies.get('saint-fiacre');
  const b = studies.get('heppignies-fleurus');
  assert.ok(distance(unit(early, 'ha').pos[5], unit(b, 'wa').pos[1]) <= 1);
  assert.deepEqual(['db', 'la', 'ms'].map(k => unit(b, k).pos.findIndex(Boolean)), [2, 4, 6]);
  assert.ok(distance(unit(b, 'le').pos[5], b.pack.places.Churchyard) < 3);
  assert.ok(unit(b, 'le').pos[6][1] > b.pack.places.Heppignies[1]);
  assert.deepEqual(unit(b, 'gr').pos[8], b.pack.places['Saint-Fiacre']);
});

test('At Copiaux the river crossings precede the loss of La Baraque', () => {
  const b = studies.get('copiaux');
  assert.ok(unit(b, 'ba').pos[5][0] > b.pack.places['Tergnée bridge'][0]);
  assert.ok(unit(b, 'co').pos[5][1] > b.pack.places['Tamines bridge'][1]);
  assert.ok(distance(unit(b, 'be').pos[6], b.pack.places['La Baraque']) < 4);
  assert.ok(distance(unit(b, 'so').pos[6], b.pack.places['Wood of Lambusart']) < 6);
});

test('The fourth column reaches Fleurus before Lefebvre returns to Lambusart with the 80th', () => {
  const a = studies.get('campinaire-fleurus');
  const b = studies.get('lambusart-fleurus');
  assert.equal(unit(a, 'fi').people, 400);
  assert.deepEqual(unit(a, 'ca').pos[4], a.pack.places.Fleurus);
  assert.ok(unit(a, 'fi').pos[5][1] > unit(a, 'fi').pos[4][1]);
  assert.equal(unit(b, 'hu').people, 100);
  assert.equal(unit(b, 'hu').pos.findIndex(Boolean), 6);
  assert.ok(distance(unit(b, 'lf').pos[6], b.pack.places.Lambusart) < 3);
  for (const [id, road] of [['ca', 'Marbais'], ['be', 'Grand-Manil'], ['zo', 'Bossières']])
    assert.ok(distance(unit(b, id).pos[7], b.pack.places[road + ' road']) < 6);
});

test('Fleurus separates the five columns, the two rivers and the stages of the recall', () => {
  const b = studies.get('fleurus');
  assert.deepEqual(b.sides.map(headcount), ['≈75,000', '45,775']);
  assert.equal(b.stages.length, 14);
  assert.deepEqual(['qu', 'ka', 'ca', 'be'].map(id => unit(b, id).people), [6447, 9192, 6430, 10298]);
  const marchienne = b.pack.terrain.bridges[4];
  assert.deepEqual([5, 6, 7, 8].map(i => bridgeType(marchienne, i)), ['timber', 'broken', 'broken', 'timber']);
  assert.ok(unit(b, 'mt').pos[5][1] > b.pack.places['Marchienne bridge'][1]);
  assert.ok(unit(b, 'ma').pos[7][0] > b.pack.places['Tergnée bridge'][0]);
  assert.ok(unit(b, 'ma').pos[8][0] < b.pack.places['Tergnée bridge'][0]);
  for (const [id, bridge] of [['du', 'Sart bridge'], ['br', 'Roux bridge']]) {
    const x = b.pack.places[bridge][0];
    assert.ok(unit(b, id).pos[7][0] > x && unit(b, id).pos[8][0] < x);
  }
  assert.ok(unit(b, 'ka').pos[11][1] < b.pack.places.Heppignies[1]);
  assert.ok(distance(unit(b, 'be').pos[11], b.pack.places.Lambusart) < 3);
  assert.ok(distance(unit(b, 'lf').pos[12], b.pack.places.Lambusart) < 3);
});

test('Moira sends the baggage to Sluis while the column passes Ghent and Aalst', () => {
  const b = studies.get('ostend');
  assert.deepEqual(['oa', 'we', 'mi'].map(k => unit(b, k).pos.findIndex(Boolean)), [0, 2, 3]);
  assert.equal(unit(b, 'ba').icon, 'wagon');
  assert.ok(distance(unit(b, 'ba').pos[5], b.pack.places.Sluis) < 3);
  assert.ok(distance(unit(b, 'mi').pos[5], b.pack.places['Ghent approaches']) < 4);
  assert.deepEqual(unit(b, 'mi').pos[7], b.pack.places.Aalst);
  assert.deepEqual(unit(b, 'mi').pos[8], b.pack.places.Waarloos);
});

test('Dalwig is across the Nete before the Walem bridge is broken', () => {
  const b = studies.get('mechelen');
  const span = b.pack.terrain.bridges[4];
  const south = b.pack.places['Walem bridge'][1];
  assert.equal(bridgeType(span, 4), 'timber');
  assert.ok(unit(b, 'da').pos[3][1] > south && unit(b, 'da').pos[4][1] < south);
  assert.equal(bridgeType(span, 5), 'broken');
  assert.ok(unit(b, 'er').pos[5][1] < south && unit(b, 'le').pos[5][1] > south);
});

test('Kléber passes the ridge west of Leuven before Coburg leaves Tienen', () => {
  const b = studies.get('leuven');
  assert.deepEqual(unit(b, 'kl').pos[2], b.pack.places['Montagne de Fer']);
  assert.ok(unit(b, 'kl').pos[3][0] > b.pack.places.Leuven[0]);
  assert.deepEqual(unit(b, 'co').pos[5], unit(b, 'co').pos[0]);
  assert.ok(distance(unit(b, 'co').pos[6], b.pack.places.Landen) < 6);
  assert.ok(distance(unit(b, 'kr').pos[6], b.pack.places.Diest) < 6);
});

test('Nieuwpoort distinguishes the morning boat from the three evening departures', () => {
  const b = studies.get('nieuwpoort');
  assert.ok(distance(unit(b, 'on').pos[3], unit(b, 'fl').pos[3]) < 12);
  assert.ok(!unit(b, 'on').pos[4] && !unit(b, 'th').pos[3]);
  assert.deepEqual(unit(b, 'th').pos[4], b.pack.places['Throat of the port']);
  assert.ok(distance(unit(b, 'tw').pos[4], b.pack.places['Throat of the port']) > 20);
  assert.ok(b.story[9].paths.ga.some(([, x, z]) => distance([x, z], b.pack.places['Veurne gate']) < 1));
});

test('the two Cadzand parties cross before the bridge and vehicles follow the cavalry', () => {
  const b = studies.get('cadzand');
  const bridge = b.pack.terrain.bridges[2];
  assert.equal(bridgeType(bridge, 3), 'absent');
  for (const id of ['le', 'ri']) assert.ok(unit(b, id).pos[2][1] < 4);
  assert.equal(bridgeType(bridge, 4), 'pontoon');
  assert.ok(unit(b, 'ho').pos[4][1] < 4 && unit(b, 'wa').pos[4][1] > 4);
  assert.ok(unit(b, 'wa').pos[5][1] < 4);
});

test('Sluis restores the burned bridge and delays the march out until after signature', () => {
  const b = studies.get('sluis');
  const span = b.pack.terrain.bridges[0];
  assert.equal(bridgeType(span, 1), 'broken');
  assert.equal(bridgeType(span, 2), 'timber');
  assert.deepEqual(unit(b, 'gr').pos[2], b.pack.places['Old retrenchment']);
  assert.deepEqual(unit(b, 'gr').pos[3], unit(b, 'gr').pos[4]);
  assert.deepEqual(unit(b, 'ga').pos[0], unit(b, 'ga').pos[7]);
  assert.deepEqual(b.story[8].paths.ga[1].slice(1), b.pack.places.Zuidpoort);
});

test('Abercromby reaches the Dommel on the second day and follows York across the Maas', () => {
  const b = studies.get('boxtel');
  const aa = b.pack.places['Middelrode bridge'][1];
  const maas = b.pack.places['Maas at Grave'][1];
  assert.ok(!unit(b, 'we').pos[2] && unit(b, 'we').pos[3][1] > aa);
  assert.ok(unit(b, 'we').pos[5][1] < aa);
  assert.ok(unit(b, 'yo').pos[6][0] > unit(b, 'ab').pos[6][0]);
  assert.ok(unit(b, 'ab').pos[7][1] < maas);
  assert.deepEqual(unit(b, 'yo').pos[7], b.pack.places.Wijchen);
});

test('the Boxtel pickets return before the bridges are gone, with Düring still outside town', () => {
  const b = studies.get('boxtel-bridges');
  const [oirschot, eindhoven] = b.pack.terrain.bridges;
  assert.equal(bridgeType(eindhoven, 0), 'timber');
  assert.ok(unit(b, 'pt').pos[0][1] < b.pack.places['Eindhoven bridge'][1]);
  assert.equal(bridgeType(eindhoven, 2), 'broken');
  assert.equal(bridgeType(oirschot, 3), 'broken');
  assert.deepEqual(unit(b, 'du').pos[3], b.pack.places.Heath);
  assert.ok(distance(unit(b, 'we').pos[4], b.pack.places['Wood edge']) < 4);
});

test('Hammerstein returns to Sint-Oedenrode and Ochs crosses the Aa before the bridge burns', () => {
  const b = studies.get('sint-oedenrode');
  const point = b.pack.places['North bank'];
  const aa = b.pack.terrain.bridges[4];
  assert.ok(distance(unit(b, 'ha').pos[2], point) > 20);
  assert.ok(distance(unit(b, 'ha').pos[3], point) < 3);
  assert.ok(distance(unit(b, 'ha').pos[4], point) > 20);
  assert.equal(bridgeType(aa, 7), 'timber');
  assert.ok(unit(b, 'oc').pos[6][1] > -43 && unit(b, 'oc').pos[7][1] < -43);
  assert.equal(bridgeType(aa, 8), 'broken');
});

test('Sprimont keeps the approach from Esneux distinct from the Amblève columns and the late mounted bodies', () => {
  const b = studies.get('sprimont');
  const p = b.pack.places;
  const bonnet = unit(b, 'bo');
  assert.ok(bonnet.pos[1][0] < p['Esneux crossing'][0]);
  assert.ok(bonnet.pos[2][0] > p['Esneux crossing'][0]);
  assert.ok(unit(b, 'ma').pos[2][1] < p['Halleux passage'][1]);
  assert.ok(unit(b, 'my').pos[2][1] < p['Aywaille bridge'][1]);
  assert.deepEqual(unit(b, 'ha').pos[4], p['Sougné wood']);
  for (const id of ['mc', 'bc']) {
    assert.equal(unit(b, id).pos[4], null);
    assert.ok(unit(b, id).pos[5]);
  }
  assert.ok(unit(b, 'rs').pos[7][1] < p['Trooz crossing'][1]);
});

test('Aywaille shows both passages of the Sougné ford and a different party at Hautregard', () => {
  const b = studies.get('aywaille');
  const p = b.pack.places;
  const bank = p['Sougné ford'][1];
  const first = unit(b, 'ha').pos;
  assert.ok(first[1][1] < bank);
  assert.deepEqual(first[2], p['Left bank']);
  assert.ok(unit(b, 'ba').pos[3][1] > bank && unit(b, 'ba').pos[4][1] < bank);
  assert.ok(distance(first[5], p['Sougné']) < 4);
  assert.ok(distance(unit(b, 'no').pos[5], p.Hautregard) <= 5);
  assert.deepEqual(unit(b, 'po').pos[4], p.Hautregard);
  assert.equal(unit(b, 'po').pos[5], null);
});

test('The Roer battle distinguishes a foothold on both wings from a centre still on the left bank', () => {
  const b = studies.get('aldenhoven');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ma').pos[4], p['Düren']);
  assert.ok(unit(b, 'ha').pos[5][0] > p['Winden passage'][0]);
  assert.ok(unit(b, 'be').pos[6][1] < p['Ratheim passage'][1]);
  assert.ok(unit(b, 'kl').pos[6][1] > p['Ratheim passage'][1]);
  assert.ok(unit(b, 'ch').pos[7][0] < p['Jülich crossing'][0]);
  assert.ok(unit(b, 'ch').pos[8][0] > p['Jülich crossing'][0]);
});

test('At Düren Lorges holds the town as Marceau returns from the lower ford before Hacquin appears', () => {
  const b = studies.get('dueren');
  const p = b.pack.places;
  assert.ok(unit(b, 'ma').pos[2][0] > p['Mariaweiler passage'][0]);
  assert.deepEqual(unit(b, 'lo').pos[3], p['Düren']);
  assert.ok(unit(b, 'ha').pos[3][1] > p['Wooded heights'][1]);
  assert.ok(distance(unit(b, 'ma').pos[4], p['East gate']) < 6);
  assert.ok(distance(unit(b, 'ha').pos[5], p['Towards Binsfeld']) < 3);
});

test('Linnich loses its bridge after the outposts retire and Morlot turns away from Koslar', () => {
  const b = studies.get('aldenhoven-plateau');
  const p = b.pack.places;
  const bridge = b.pack.terrain.bridges[0];
  assert.deepEqual(unit(b, 'ln').pos[2], p.Gevenich);
  assert.equal(bridgeType(bridge, 2), 'timber');
  assert.equal(bridgeType(bridge, 3), 'broken');
  assert.deepEqual(unit(b, 'mo').pos[5], p['River search']);
  assert.deepEqual(unit(b, 'mo').pos[6], p.Rurdorf);
  assert.equal(bridgeType(bridge, 7), 'timber');
  assert.ok(unit(b, 'le').pos[7][0] > p['Linnich bridge'][0]);
});

test('At Ratheim the first party gets across before either completed bridge or the advance of Ney', () => {
  const b = studies.get('ratheim');
  const p = b.pack.places;
  for (const bridge of b.pack.terrain.bridges.slice(2)) {
    assert.equal(bridgeType(bridge, 4), 'absent');
    assert.equal(bridgeType(bridge, 5), 'timber');
  }
  assert.ok(distance(unit(b, 'pa').pos[3], p.Krickelberg) < 4);
  assert.deepEqual(unit(b, 'be').pos[3], p['The island']);
  assert.equal(unit(b, 'dr').pos[4], null);
  assert.ok(unit(b, 'ne').pos[5][0] > unit(b, 'dr').pos[5][0]);
  assert.deepEqual(unit(b, 'kl').pos[7], p.Wassenberg);
  assert.ok(unit(b, 'ri').pos[7][1] < 0 && unit(b, 'fr').pos[7][1] > 0);
});

test('The Maastricht investment leaves Duhesme four brigades on two banks after the departure for the Roer', () => {
  const b = studies.get('maastricht-investment');
  for (const id of ['fr', 'ri', 'be', 'to', 'ch']) assert.equal(unit(b, id).pos[4], null);
  for (const id of ['da', 'po']) assert.ok(unit(b, id).pos[4][0] < 8);
  for (const id of ['ha', 'ba']) assert.ok(unit(b, id).pos[4][0] > 25);
  assert.ok(unit(b, 'kl').pos[7] && !unit(b, 'kl').pos[6]);
});

test('The Sint Pieter sortie reaches the plateau opposite the château and returns to the fort', () => {
  const b = studies.get('sint-pieter');
  const p = b.pack.places;
  const party = unit(b, 'in').pos;
  assert.deepEqual(party[1], p.Ravine);
  assert.ok(party[1][0] > p.Jeker[0] && p.Neercanne[0] < p.Jeker[0]);
  assert.deepEqual(party[2], p['Plateau post']);
  assert.deepEqual(unit(b, 'po').pos[2], p['Rally point']);
  assert.deepEqual(unit(b, 'po').pos[4], p['Plateau post']);
  assert.deepEqual(party[4], p['Fort Sint Pieter']);
  assert.equal(unit(b, 'ho').pos[5], null);
});

test('Maastricht opens the hill front two nights later and separates capitulation from departure', () => {
  const b = studies.get('maastricht-1794');
  const lines = b.pack.terrain.earthworks;
  const groups = lines.filter(([first]) => first === 4);
  assert.ok(groups.every(([, ...points]) => points.every(([, z]) => z < 50)));
  assert.ok(groups.some(([, [x]]) => x < 0) && groups.some(([, [x]]) => x > 30));
  assert.ok(lines.some(([first, [, z]]) => first === 5 && z > 60));
  assert.equal(unit(b, 'so').pos[3], null);
  assert.ok(unit(b, 'so').pos[4]);
  const field = b.build(2), initial = field.faces.length;
  assert.ok(field.setTerrainScene(3));
  const banks = field.faces.length;
  assert.ok(banks > initial);
  assert.ok(field.setTerrainScene(4) && field.faces.length > banks);
  assert.ok(field.setTerrainScene(2) && field.faces.length === initial);
  const p = b.pack.places;
  assert.ok(unit(b, 'im').pos[9][0] < p['Stone bridge'][0]);
  assert.ok(unit(b, 'im').pos[10][0] > p['Stone bridge'][0]);
  assert.deepEqual(unit(b, 'nl').pos[10], p.Boschpoort);
  assert.deepEqual(unit(b, 'nl').pos[11], p['Road to Grave']);
  assert.deepEqual(unit(b, 'im').pos[11], p['Road to Aachen']);
  assert.ok(unit(b, 'be').pos[11][0] < p['Stone bridge'][0]);
});

test('The Engelen crossing and five siege fronts open in stages after Crèvecoeur', () => {
  const fort = studies.get('crevecoeur');
  assert.ok(unit(fort, 'bt').pos[4][1] < fort.pack.places['Water passage'][1]);
  assert.ok(unit(fort, 'st').pos[4][1] > -33);
  const town = studies.get('den-bosch');
  const bridge = town.pack.terrain.bridges.find(([x]) => x === -35);
  assert.equal(bridgeType(bridge, 2), 'absent');
  assert.equal(bridgeType(bridge, 3), 'pontoon');
  for (const [id, index] of [['en', 3], ['di', 4], ['hi', 4], ['is', 6]]) {
    assert.equal(unit(town, id).pos[index - 1], null);
    assert.ok(unit(town, id).pos[index]);
  }
  assert.ok(unit(town, 'dw').pos[6][0] < town.pack.places['Flooded meadow'][0]);
  assert.deepEqual(unit(town, 'de').pos[8], town.pack.places['Northern gate']);
  assert.ok(unit(town, 'ga').pos[9][0] > unit(town, 'ga').pos[8][0]);
});

test('Five boats stop at Lith, nine at Heerewaarden and eighteen reach the Waal', () => {
  const b = studies.get('heerewaarden');
  const boats = ['lt', 'he', 'wa'].map(id => unit(b, id));
  assert.deepEqual(boats.map(u => u.pos.filter(Boolean).length), [2, 4, 5]);
  assert.ok(boats[0].pos[1][0] > b.pack.places.Lith[0]);
  assert.ok(boats[1].pos[3][0] < b.pack.places.Heerewaarden[0]);
  assert.ok(boats[2].pos[4][1] < b.pack.places.Waal[1]);
});

test('Bonnaud reaches Wamel before the last of Souham’s traffic crosses at Alphen', () => {
  const b = studies.get('alphen');
  const [bridge] = b.pack.terrain.bridges;
  assert.equal(bridgeType(bridge, 0), 'absent');
  assert.equal(bridgeType(bridge, 1), 'pontoon');
  assert.deepEqual(unit(b, 'bo').pos[3], b.pack.places.Wamel);
  assert.deepEqual(unit(b, 'dr').pos[3], b.pack.places.Dreumel);
  assert.equal(unit(b, 're').pos[3], null);
  assert.deepEqual(unit(b, 're').pos[5], b.pack.places.Alphen);
});

test('Puiflijk keeps the Rohan cavalry separate from the light battalion on the Maas', () => {
  const b = studies.get('puiflijk');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'fl').pos[0], p['Rohan post']);
  assert.ok(unit(b, 'ro').pos[0][1] > 0);
  assert.deepEqual(unit(b, 'al').pos[3], p.Altforst);
  assert.equal(unit(b, 'dr').pos[6], null);
  assert.deepEqual(unit(b, 'su').pos[6], p['Road towards Nijmegen']);
  assert.deepEqual(unit(b, 'ro').pos[8], p.Appeltern);
  assert.deepEqual(unit(b, 'ro').pos[9], p['Towards Niftrik']);
});

test('Nijmegen distinguishes the field withdrawal from the last pickets and the loss of the bridge', () => {
  const b = studies.get('nijmegen');
  const [bridge] = b.pack.terrain.bridges;
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'wa').pos[8], p.Lent);
  assert.ok(unit(b, 'db').pos[8][1] > p.Waal[1]);
  assert.ok(unit(b, 'db').pos[9][1] < p.Waal[1]);
  assert.equal(bridgeType(bridge, 9), 'pontoon');
  assert.equal(bridgeType(bridge, 10), 'broken');
  assert.equal(bridgeType(bridge, 11), 'absent');
  assert.ok(unit(b, 'du').pos.every(pos => pos[1] > p.Waal[1]));
});

test('On the Hunnerberg the reserves retire before the rally and the later recovery party', () => {
  const b = studies.get('nijmegen-sortie');
  assert.ok(unit(b, 're').pos[3][0] > b.pack.places['The depot'][0]);
  assert.equal(unit(b, 'gr').pos[3], null);
  assert.ok(unit(b, 'gr').pos[4] && unit(b, 'ja').pos[4]);
  assert.equal(unit(b, 'ad').pos[6], null);
  assert.deepEqual(unit(b, 'ad').pos[8], b.pack.places.Hunnerpoort);
});

test('The Waal ferry returns to the south bank after the bridge of boats burns', () => {
  const b = studies.get('waal-bridge');
  const [bridge] = b.pack.terrain.bridges;
  const p = b.pack.places;
  assert.ok(unit(b, 'ha').pos[2][1] < p.Waal[1]);
  assert.equal(bridgeType(bridge, 2), 'pontoon');
  assert.equal(bridgeType(bridge, 3), 'broken');
  assert.equal(unit(b, 'be').pos[3], null);
  assert.ok(unit(b, 'fe').pos[4][1] < unit(b, 'fe').pos[6][1]);
  assert.equal(unit(b, 'fe').pos[7], null);
  assert.ok(unit(b, 'be').pos[7][1] > p.Waal[1]);
  assert.deepEqual(unit(b, 'we').pos[5], p.Hezelpoort);
  assert.deepEqual(unit(b, 're').pos[5], p.Hunnerpoort);
  assert.deepEqual(unit(b, 'ga').pos[8], p.Molenpoort);
  assert.deepEqual(unit(b, 'pi').pos[8], p['Towards Ravenstein']);
});

test('The ferry at Roermond precedes the separate bridge at Tegelen', () => {
  const b = studies.get('venlo-approach');
  const [bridge] = b.pack.terrain.bridges;
  assert.equal(bridgeType(bridge, 5), 'absent');
  assert.equal(bridgeType(bridge, 6), 'pontoon');
  assert.deepEqual(unit(b, 'co').pos[3], b.pack.places.Grubbenvorst);
  assert.ok(unit(b, 'bt').pos[4]);
  assert.deepEqual(unit(b, 'co').pos[5], b.pack.places.Tegelen);
  assert.deepEqual(unit(b, 'co').pos[6], b.pack.places.Straelen);
  assert.ok(unit(b, 'la').pos[6][0] > b.pack.places['Tegelen bridge'][0]);
});

test('Venlo opens its southern line first and holds the town until after the gate changes hands', () => {
  const b = studies.get('venlo');
  assert.ok(unit(b, 'sy').pos[2]);
  assert.equal(unit(b, 'fi').pos[2], null);
  assert.ok(unit(b, 'fi').pos[3]);
  assert.equal(unit(b, 'lo').pos[3], null);
  assert.ok(unit(b, 'lo').pos[4][1] < 0);
  assert.ok(unit(b, 'ft').pos[6]);
  assert.deepEqual(unit(b, 'gt').pos[7], b.pack.places['Gate of Roermond']);
  assert.deepEqual(unit(b, 'pf').pos[8], b.pack.places['Towards Geldern']);
});

test('The lower column turns uphill and Bentinck’s party stays behind when De Burgh retires', () => {
  const b = studies.get('nijmegen-sortie');
  const swiss = unit(b, 'sw').pos;
  const workers = unit(b, 'du').pos;
  assert.ok(swiss[1][1] < workers[1][1]);
  assert.ok(swiss[2][0] >= b.pack.places['Foot of the hill'][0] && swiss[2][1] > 0);
  assert.deepEqual(workers[5], workers[4]);
  assert.ok(unit(b, 'br').pos[5][0] < 0 && workers[5][0] > 0);
  assert.ok(workers[6][0] < b.pack.places.Hunnerpoort[0]);
});

test('Grave loses its bridge after Damas leaves and keeps a ferry during the investment', () => {
  const b = studies.get('grave-investment');
  const [bridge] = b.pack.terrain.bridges;
  assert.deepEqual(unit(b, 'da').pos[1], b.pack.places.Nederasselt);
  assert.deepEqual(unit(b, 'da').pos[2], b.pack.places.Nijmegen);
  assert.equal(bridgeType(bridge, 2), 'pontoon');
  assert.equal(bridgeType(bridge, 3), 'absent');
  assert.deepEqual(unit(b, 'by').pos[3], b.pack.places.Niftrik);
  assert.ok(unit(b, 'fe').pos[3]);
  assert.deepEqual(unit(b, 'ad').pos[4], b.pack.places.Nederasselt);
  assert.deepEqual(unit(b, 'so').pos[5], b.pack.places.Wijchen);
});

test('Grave changes the watch by ferry, sends two delegations and keeps patients after the march', () => {
  const b = studies.get('grave');
  assert.equal(b.pack.orderOfBattle.sides[1].people, 1579);
  assert.ok(unit(b, 'co').pos[4] && !unit(b, 'co').pos[5]);
  assert.ok(unit(b, 'rl').pos[5] && unit(b, 'fe').pos[5]);
  assert.equal(frozen(b.pack.terrain, 1, 5), false);
  assert.ok(frozen(b.pack.terrain, 1, 8) && !unit(b, 'fe').pos[8]);
  assert.deepEqual(unit(b, 'dg').pos[10], unit(b, 'le').pos[11]);
  assert.deepEqual(unit(b, 'mg').pos[12], b.pack.places.Maaspoort);
  assert.ok(unit(b, 'bo').pos[13][1] < b.pack.places.Hampoort[1]);
  assert.deepEqual(unit(b, 'bo').pos[14], b.pack.places['Reek road']);
  assert.deepEqual(unit(b, 'si').pos[14], b.pack.places.Hospital);
});

test('Boats return from Bijland without a landing while both battalions land below Hulhuizen', () => {
  const a = studies.get('bijland');
  assert.ok(unit(a, 'sm').pos[3][0] < unit(a, 'sm').pos[2][0]);
  assert.ok(!unit(a, 'sm').pos[4] && unit(a, 're').pos[4]);
  const b = studies.get('kekerdom');
  assert.equal(b.pack.orderOfBattle.sides[0].people, 1540);
  assert.ok(unit(b, 'al').pos[2][0] > unit(b, 'le').pos[2][0]);
  assert.ok(!unit(b, 'al').pos[6] && unit(b, 'ba').pos[6]);
  assert.ok(unit(b, 'al').pos[7] && !unit(b, 'ba').pos[7]);
});

test('The Dieze and Maas boat passages precede two distinct crossings of the frozen Waal', () => {
  const before = studies.get('maas-boats');
  const after = studies.get('bommelerwaard');
  assert.deepEqual(before.pack.terrain.rivers, after.pack.terrain.rivers);
  assert.equal(frozen(before.pack.terrain, 2, 1), false);
  assert.equal(frozen(after.pack.terrain, 2, 1), true);
  assert.ok(unit(before, 'la').pos[3] && !unit(before, 'la').pos[5]);
  assert.deepEqual(unit(after, 'ho').pos[3], after.pack.places.Delwijnen);
  assert.deepEqual(unit(after, 'ct').pos[4], after.pack.places.Tuil);
  assert.deepEqual(unit(after, 'ga').pos[5], after.pack.places.Tuil);
  assert.ok(unit(after, 'pr').pos[6][0] > after.pack.places.Opijnen[0]);
  assert.ok(unit(after, 'pr').pos[6][0] < after.pack.places.Heesselt[0]);
});

test('Tuil, Meteren and Geldermalsen keep the Vliet separate from the frozen rivers', () => {
  const t = studies.get('tuil');
  const g = studies.get('geldermalsen');
  assert.deepEqual(t.pack.terrain.rivers, g.pack.terrain.rivers);
  assert.ok(frozen(t.pack.terrain, 1, 6) && !frozen(t.pack.terrain, 3, 6));
  assert.ok(frozen(g.pack.terrain, 1, 3) && frozen(g.pack.terrain, 2, 3));
  assert.ok(unit(t, 'ca').pos[6][0] < t.pack.places['Vliet bend'][0]);
  assert.deepEqual(unit(t, 'du').pos[8], t.pack.places.Tuil);
  assert.ok(unit(g, 'th').pos[0][1] > unit(g, 're').pos[0][1]);
});

test('The Tiel reconnaissance and the two passages at Buurmalsen end back north of the Linge', () => {
  const t = studies.get('tiel');
  assert.ok(unit(t, 'bg').pos[5] && !unit(t, 'bg').pos[9]);
  assert.deepEqual(unit(t, 'ja').pos[11], t.pack.places.Buren);
  const b = studies.get('buurmalsen');
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 6), 'broken');
  assert.ok(frozen(b.pack.terrain, 1, 6));
  for (const id of ['ts', 'ft']) {
    const p = unit(b, id).pos;
    assert.ok(p[5][1] < 10 && p[6][1] > 15 && p[9][1] < 0);
  }
  assert.ok(!unit(b, 'te').pos[7] && unit(b, 'te').pos[8][1] < 0);
  assert.deepEqual(unit(b, 'te').pos[8], unit(b, 'te').pos[10]);
});

test('On 10 January boats at Nijmegen use open water between two frozen reaches of the Waal', () => {
  const b = studies.get('gendt');
  const terrain = b.pack.terrain;
  assert.deepEqual([1, 2, 3].map(n => frozen(terrain, n, 5)), [true, false, true]);
  assert.ok(unit(b, 'bt').pos[5] && !unit(b, 'gr').pos[5]);
  assert.ok(!unit(b, 'bt').pos[6] && unit(b, 'gr').pos[6]);
  assert.deepEqual(unit(b, 'ct').pos[11], b.pack.places.Elden);
});

test('The columns for Echteld turn away while the order for Buren travels via two headquarters', () => {
  const o = studies.get('ochten');
  assert.ok(unit(o, 'oc').pos[5][0] < unit(o, 'op').pos[5][0]);
  assert.deepEqual(unit(o, 'ab').pos[6], o.pack.places.Aalst);
  assert.ok(unit(o, 'ha').pos[8][0] > unit(o, 'au').pos[8][0]);
  const b = studies.get('buren');
  for (const [index, place] of [[4, 'Amerongen'], [5, 'Doorn'], [7, 'Wijk bij Duurstede'], [8, 'Buren']])
    assert.deepEqual(unit(b, 'or').pos[index], b.pack.places[place]);
  assert.deepEqual(unit(b, 'ja').pos[10], b.pack.places.Rijswijk);
  assert.deepEqual(unit(b, 'fu').pos[10], b.pack.places.Ravenswaaij);
  assert.deepEqual(unit(b, 'oc').pos[10], b.pack.places.Buren);
});

test('The Waal campaign links its separate sectors and keeps the boat passage open', () => {
  const w = studies.get('waal');
  for (const id of ['bommelerwaard', 'tuil', 'geldermalsen', 'tiel', 'buurmalsen', 'gendt', 'ochten', 'buren', 'veluwe']) {
    assert.ok(w.pack.related.includes(id));
    assert.ok(studies.get(id).pack.related.includes('waal'));
  }
  assert.deepEqual([1, 2, 3, 4].map(n => frozen(w.pack.terrain, n, 5)), [true, true, false, true]);
  assert.deepEqual(unit(w, 'ni').pos[5], w.pack.places.Lent);
  assert.deepEqual(unit(w, 'ab').pos[6], w.pack.places.Aalst);
  assert.deepEqual(unit(w, 'ab').pos[7], w.pack.places.Rhenen);
  assert.deepEqual(unit(w, 'ab').pos[14], w.pack.places.Deventer);
});

test('The Veluwe replay preserves the delayed rear guard and the change of direction after Doesburg', () => {
  const v = studies.get('veluwe');
  assert.equal(v.pack.terrain.surface, 'snow');
  assert.equal(unit(v, 'bg').icon, 'wagon');
  assert.deepEqual(unit(v, 'oc').pos[4], v.pack.places.Bavoort);
  assert.deepEqual(unit(v, 'be').pos[6], v.pack.places.Ugchelen);
  assert.deepEqual(unit(v, 'oc').pos[7], v.pack.places['Near Ugchelen']);
  assert.deepEqual(unit(v, 'oc').pos[9], v.pack.places.Ugchelen);
  assert.deepEqual(unit(v, 'da').pos[12], v.pack.places.Zutphen);
  assert.ok(unit(v, 'ab').pos[12][1] < v.pack.places.Zutphen[1]);
});

test('Den Helder keeps five attested ships stationary and separates the expedition from the visits', () => {
  const b = studies.get('den-helder');
  const ships = b.sides[1].units;
  assert.deepEqual(ships.map(s => s.name), ['Princes Louisa', 'Admiraal Piet Heyn', 'Dolphijn', 'Venus', 'Gelderland']);
  assert.deepEqual(['li', 'hu', 'su'].map(id => unit(b, id).people), [780, 120, 39]);
  for (const ship of ships) {
    assert.ok(isVessel(ship.icon));
    for (const [step, p] of ship.pos.entries()) {
      assert.deepEqual(p, ship.pos[0]);
      assert.ok(frozen(b.pack.terrain, 0, step) && landDepth(b.pack.terrain, ...p) < 0);
    }
  }
  for (const id of ['li', 'hu', 'su'])
    for (const p of unit(b, id).pos) if (p) assert.ok(landDepth(b.pack.terrain, ...p) >= 0);
  assert.ok(landDepth(b.pack.terrain, ...unit(b, 'vi').pos[4]) < 0);
  assert.ok(unit(b, 'of').pos[5] && !unit(b, 'se').pos[5]);
  assert.ok(!unit(b, 'of').pos[6] && unit(b, 'se').pos[6] && !unit(b, 'wi').pos[6]);
  assert.ok(unit(b, 'wi').pos[9]);
});

test('Pondicherry keeps the three Company ships and separates the two gates on 23 August', () => {
  const r = studies.get('pondicherry-roads');
  assert.deepEqual(r.sides[1].units.filter(u => u.icon === 'ship').map(u => u.name),
    ['HMS Minerva', 'Triton', 'Warley', 'Royal Charlotte']);
  assert.ok(unit(r, 'cy').pos[2] && !unit(r, 'cy').pos[3]);
  const b = studies.get('pondicherry-1793');
  assert.deepEqual(['re', 'se'].map(id => unit(b, id).people), [512, 884]);
  assert.deepEqual(unit(b, 'pe').pos[2], b.pack.places['River garden']);
  assert.deepEqual(unit(b, 'vi').pos[3], b.pack.places.Mootalpet);
  assert.deepEqual(unit(b, 'pe').pos[5], b.pack.places['Left of the line']);
  for (const [id, gate] of [['wg', 'Villenore Gate'], ['ng', 'Madras Gate']]) {
    const [x, z] = b.pack.places[gate];
    assert.ok(b.pack.scenes[12].paths[id].some(([, u, v]) => x === u && z === v));
  }
  assert.deepEqual(unit(b, 're').pos[13], b.pack.places['Arian Coupang']);
  assert.ok(!unit(b, 'se').pos[13]);
});

test('Martinique links three landings to the inland posts, the fleet and the two sieges', () => {
  const b = studies.get('martinique-1794');
  for (const id of ['le-marin', 'la-trinite', 'ramiers', 'case-navire', 'matilde', 'saint-pierre-1794',
    'sourriere', 'carenage', 'fort-bourbon']) {
    assert.ok(b.pack.related.includes(id));
    assert.ok(studies.get(id).pack.related.includes('martinique-1794'));
  }
  assert.deepEqual(unit(b, 'pr').pos[1], b.pack.places['Rivière-Salée']);
  assert.deepEqual(unit(b, 'du').pos[2], b.pack.places['Gros-Morne']);
  assert.deepEqual(unit(b, 'go').pos[5], b.pack.places['La Coste']);
  assert.deepEqual(unit(b, 'du').pos[6], b.pack.places['La Trinité']);
  assert.deepEqual(unit(b, 'ca').pos[6], b.pack.places['Bois-le-Buc']);
  assert.equal(unit(studies.get('le-marin'), 'pr').people, 2484);
  assert.equal(unit(studies.get('ramiers'), 'pi').people, 203);
  assert.ok(unit(b, 'is').pos[4] && !unit(b, 'is').pos[5]);
});

test('The crew leaves Bienvenue in place and both accounts of the fort landing share a scene', () => {
  const b = studies.get('carenage');
  for (const p of unit(b, 'bi').pos) assert.deepEqual(p, b.pack.places['Anchorage of Bienvenue']);
  for (const id of ['fa', 'nu']) {
    assert.ok(!unit(b, id).pos[6] && unit(b, id).pos[7]);
  }
  assert.ok(!unit(b, 'ro').pos[7] && unit(b, 'ro').pos[8]);
});

test('Fort Bourbon keeps the covering battalions, guard at the gates and evacuation distinct', () => {
  const b = studies.get('fort-bourbon');
  assert.equal(unit(b, 'ga').people, 900);
  for (const id of ['co', 'bu', 'st', 'cl']) {
    const column = unit(b, id);
    assert.equal(Boolean(column.pos[6]), ['co', 'bu'].includes(id));
    assert.ok(column.pos[11]);
  }
  assert.deepEqual(unit(b, 'ga').pos[11], unit(b, 'ga').pos[0]);
  for (const place of ['Great gate', 'Road up the hill']) {
    const [x, z] = b.pack.places[place];
    assert.ok(b.pack.scenes[12].paths.ga.some(([, u, v]) => x === u && z === v));
  }
  assert.deepEqual(unit(b, 'ga').pos[12], b.pack.places.Parade);
});

test('Saint Lucia keeps Pigeon Island separate and stops the light companies short of the fort', () => {
  const s = studies.get('saint-lucia-1794');
  for (const p of unit(s, 'pi').pos) assert.deepEqual(p, s.pack.places['Pigeon Island']);
  assert.deepEqual(['du', 'ch', 'ma', 'by'].map(id => unit(s, id).roster.length), [3, 3, 3, 2]);
  assert.ok(unit(s, 'cl').pos[1] && !unit(s, 'bl').pos[1]);
  assert.ok(unit(s, 'bl').pos[2] && !unit(s, 'ed').pos[2]);
  assert.ok(unit(s, 'ed').pos[3] && !unit(s, 'co').pos[3]);
  const b = studies.get('morne-fortune');
  assert.equal(unit(b, 'ri').people, 300);
  assert.ok(unit(b, 'ri').estimate);
  assert.deepEqual(unit(b, 'li').pos[6], b.pack.places['Morne Ferré']);
  assert.deepEqual(unit(b, 'ri').pos[8], b.pack.places['Morne Fortuné']);
  assert.deepEqual(unit(b, 'ri').pos[9], b.pack.places.Glacis);
  assert.deepEqual(unit(b, 'ed').pos[9], b.pack.places['Morne Fortuné']);
});

test('Grande-Terre distinguishes the 43rd company, three columns and the race to the Carénage', () => {
  const s = studies.get('les-saintes');
  for (const id of ['qu', 'ce', 'bl', 'rs']) assert.equal(unit(s, id).icon, 'ship');
  const g = studies.get('gosier');
  assert.match(unit(g, 'sy').roster[2].role, /One company/);
  const b = studies.get('fleur-epee');
  for (const [id, names] of [['ed', ['1st Grenadiers', '2nd Grenadiers']],
    ['du', ['1st Light Infantry', '2nd Light Infantry']], ['sy', ['3rd Grenadiers', '3rd Light Infantry']]]) {
    assert.deepEqual(unit(b, id).roster.slice(0, 2).map(r => r.name), names);
  }
  assert.deepEqual(unit(b, 'ed').pos[2], b.pack.places['Morne Mascot']);
  assert.deepEqual(unit(b, 'ce').pos[5], b.pack.places['The narrows']);
  assert.ok(unit(b, 'bo').pos[5][0] < b.pack.places.Carénage[0]);
  assert.deepEqual(unit(b, 'ce').pos[6], b.pack.places.Carénage);
});

test('Basse-Terre keeps the two Houël posts separate until the garrison marches out', () => {
  const first = studies.get('petit-bourg');
  assert.equal(unit(first, 'du').icon, 'ship');
  const b = studies.get('palmiste');
  assert.deepEqual(unit(b, 'ho').pos[0], b.pack.places['Morne Houël']);
  assert.deepEqual(unit(b, 'hm').pos[8], b.pack.places['Houëlmont']);
  assert.deepEqual(unit(b, 'ga').pos[9], b.pack.places['Fort Saint-Charles']);
  assert.deepEqual(unit(b, 'ed').pos[10], b.pack.places['Fort Saint-Charles']);
  assert.match(unit(b, 'ga').roster[1].role, /818/);
});

test('Pointe-à-Pitre keeps the light battalions, Caille reserve and covering grenadiers distinct', () => {
  const a = studies.get('salines');
  const s = studies.get('pointe-a-pitre');
  assert.deepEqual(unit(a, 'dr').pos[6], a.pack.places['Road to Petit-Canal']);
  assert.deepEqual(unit(a, 'fe').pos[6], a.pack.places['Grande-Terre bank']);
  assert.equal(unit(s, 'go').name, '1st Battalion of Light Infantry');
  assert.equal(unit(s, 'ro').name, '2nd Battalion of Light Infantry');
  assert.deepEqual(unit(s, 're').pos[3], s.pack.places['Morne à Caille']);
  assert.ok(s.pack.places['Morne du Gouvernement'][0] < s.pack.places['Place Sartine'][0]);
  assert.deepEqual(unit(s, 'cg').pos[7], s.pack.places['Coffee ravine']);
  assert.deepEqual(unit(s, 'fo').pos[8], s.pack.places['Fort Fleur d’Épée']);
});

test('Guadeloupe holds Bures on the eastern bank and separates the final covering companies', () => {
  for (const [id, index] of [['guadeloupe', 13], ['berville', 4]]) {
    const s = studies.get(id);
    const bridge = s.pack.terrain.bridges.at(-1);
    assert.equal(bridgeType(bridge, index - 1), 'absent');
    assert.equal(bridgeType(bridge, index), 'pontoon');
    const channel = s.pack.places['La Gabarre'][0];
    assert.ok(unit(s, 'bu').pos[index - 1][0] > channel && unit(s, 'bu').pos[index][0] < channel);
  }
  const b = studies.get('fort-matilda');
  for (const [id, place] of [['li', 'Town beach'], ['ma', 'River guard'], ['ft', 'Circular battery']]) {
    assert.deepEqual(unit(b, id).pos[8], b.pack.places[place]);
  }
  assert.equal(unit(b, 'ga').roster.length + unit(b, 'ar').roster.length + unit(b, 'na').roster.length + 2, 14);
  assert.match(unit(b, 'ga').roster[6].name, /Black Corps/);
  assert.deepEqual(unit(b, 'pe').pos.at(-1), b.pack.places['Fort Saint-Charles']);
});

test('The June fleet changes three stations, breaks the line and brings home six ships', () => {
  const b = studies.get('first-of-june');
  assert.deepEqual(b.pack.orderOfBattle.sides.map(s => [s.vessels, s.units.length]), [[26, 26], [25, 25]]);
  for (const [a, c] of [['rso', 'mar'], ['bar', 'inv'], ['mtg', 'rge']]) {
    assert.ok(unit(b, a).pos[0][0] > unit(b, c).pos[0][0]);
    assert.ok(unit(b, a).pos[1][0] < unit(b, c).pos[1][0]);
  }
  assert.ok(unit(b, 'def').pos[3][1] < b.pack.places['Passage of Defence'][1]);
  assert.equal(unit(b, 'ven').pos[11], null);
  assert.equal(unit(studies.get('atlantic-convoy'), 'pr').roster.length, 6);
});

test('The Corsican expedition changes force between ports and keeps its landing parties distinct', () => {
  const first = studies.get('saint-florent');
  assert.equal(unit(first, 'to').people, 33);
  assert.equal(unit(first, 'mo').roster.length + unit(first, 're').roster.length + 2, 7);
  assert.equal(unit(first, 'co').roster.length, 5);
  assert.deepEqual(unit(first, 'al').pos[10], first.pack.places['Mortella Bay']);
  const b = studies.get('bastia');
  const landing = ['el', 'ch', 'ar'].reduce((n, id) => n + unit(b, id).people, 0);
  assert.equal(landing + 123 + 146 + 261 + 218, 1183);
  assert.equal(unit(b, 'ne').people, 250);
  assert.equal(unit(b, 'and').people, 45);
  assert.deepEqual(unit(b, 'and').pos[9], b.pack.places['New ridge']);
  assert.equal(unit(b, 'pr').pos[5], null);
  assert.equal(unit(b, 'br').pos[14], null);
  const c = studies.get('calvi');
  assert.deepEqual(unit(c, 'pa').pos[8], c.pack.places.Monachesco);
  assert.deepEqual(unit(c, 'we').pos[11], c.pack.places['Fountain battery']);
  assert.deepEqual(unit(c, 'mo').pos[11], c.pack.places['Fort Mozello']);
  assert.ok(unit(c, 'tr').pos[17][0] > unit(c, 'tr').pos[16][0]);
  assert.equal(unit(c, 'ca').pos[17], null);
});

test('On 23 May the detached companies, abandoned guns and two river crossings have distinct outcomes', () => {
  const b = studies.get('kaiserslautern-may');
  assert.deepEqual(unit(b, 'te').roster.slice(0, 2).map(x => x.name), ['1st Montagne', '2nd Allier']);
  assert.equal(unit(b, 'ot').pos[4], null);
  assert.equal(unit(b, 'ma').pos[11], null);
  assert.ok(unit(b, 'pi').pos[10][1] < unit(b, 'pi').pos[9][1]);
  const t = studies.get('trippstadt-may');
  assert.equal(unit(t, 'ca').people, 80);
  assert.ok(unit(t, 'ga').pos[6][1] > 21 && unit(t, 'ca').pos[6][1] < 21);
  assert.ok(unit(t, 'ca').pos[8][1] > 21);
  const r = studies.get('rehbach');
  assert.deepEqual(unit(r, 'ce').pos[2], r.pack.places.Kohlhof);
  assert.deepEqual(unit(r, 're').pos[5], r.pack.places.Kohlhof);
  assert.ok(unit(r, 'ce').pos[5][1] < 0);
  for (const id of ['ca', 'dr']) assert.ok(unit(r, id).pos[5][1] < unit(r, id).pos[4][1]);
});

test('The July recall reaches the forest only after the advance out of Schmalenberg', () => {
  const s = studies.get('schwegenheim');
  assert.equal(unit(s, 'ag').pos[1], null);
  assert.deepEqual(unit(s, 'ag').pos[4], unit(s, 'ag').pos[0]);
  assert.deepEqual(unit(s, 'ch').pos[4], s.pack.places.Germersheim);
  assert.equal(s.pack.scenes.at(-1).time, '4 pm');
  const w = studies.get('kaeshofen');
  assert.deepEqual(unit(w, 'hm').pos[5], w.pack.places.Kübelberg);
  assert.deepEqual(unit(w, 'wo').pos[5], w.pack.places.Landstuhl);
  const h = studies.get('heltersberg');
  assert.equal(h.pack.scenes[4].time, '3 Jul · 7:30');
  assert.deepEqual(unit(h, 'fl').pos[5], h.pack.places.Stelzenberg);
  assert.equal(h.pack.scenes[6].time, '10 am');
  assert.equal(unit(h, 'gu').pos[8], null);
  assert.ok(unit(h, 'he').pos[8] && unit(h, 'ge').pos[8]);
  assert.deepEqual(unit(h, 'ba').pos[9], h.pack.places['West bank height']);
});

test('Trippstadt and Johanniskreuz separate the repulse, the temporary capture and the final withdrawal', () => {
  const h = studies.get('hermersberg');
  assert.deepEqual(unit(h, 'ar').pos[1], h.pack.places.Leimen);
  assert.deepEqual(unit(h, 'ro').pos[3], h.pack.places.Hermersberg);
  assert.equal(unit(h, 'pe').people, 3000);
  const t = studies.get('trippstadt');
  assert.deepEqual(unit(t, 'ma').pos[4], t.pack.places['The hollow']);
  assert.ok(unit(t, 'ma').pos[6][1] > 21);
  assert.equal(unit(t, 'wo').pos[9], null);
  assert.ok(unit(t, 'gu').pos[9]);
  assert.deepEqual(unit(t, 'ma').pos[10], t.pack.places.Trippstadt);
  const s = studies.get('breiter-sand');
  assert.deepEqual(unit(s, 'on').pos[5], s.pack.places.Saukopf);
  assert.deepEqual(unit(s, 'kl').pos[4], s.pack.places.Johanniskreuz);
  const j = studies.get('johanniskreuz');
  assert.equal(unit(j, 'kl').pos[1], null);
  assert.deepEqual(unit(j, 'ar').pos[4], j.pack.places.Johanniskreuz);
  assert.deepEqual(unit(j, 'kl').pos[5], j.pack.places.Johanniskreuz);
  for (const id of ['th', 'fo']) assert.equal(unit(j, id).pos[5], null);
  assert.deepEqual(unit(j, 'ar').pos[9], j.pack.places.Johanniskreuz);
});

test('In July the Schänzel, Kesselberg and Edesheim have different crossings, reserves and outcomes', () => {
  const k = studies.get('kesselberg');
  assert.deepEqual(unit(k, 'bo').pos[9], k.pack.places.Edenkoben);
  assert.deepEqual(unit(k, 'on').pos[9], k.pack.places.Kesselberg);
  const s = studies.get('schaenzel');
  assert.deepEqual(unit(s, 'pf').pos[7], s.pack.places['Pfau memorial']);
  assert.equal(unit(s, 'pf').pos[8], null);
  assert.deepEqual(unit(s, 'we').pos[8], s.pack.places['Main work I']);
  assert.deepEqual(unit(s, 'so').pos[8], s.pack.places['Centre work II']);
  assert.deepEqual(unit(s, 'so').pos[9], s.pack.places['Work III']);
  const e = studies.get('edesheim');
  assert.equal(unit(e, 'fe').pos[6], null);
  assert.equal(unit(e, 'la').pos[6], null);
  assert.ok(unit(e, 'to').pos[6][1] > -13);
  for (const bridge of e.pack.terrain.bridges.slice(-4)) {
    assert.equal(bridgeType(bridge, 6), 'absent');
    assert.equal(bridgeType(bridge, 7), 'timber');
  }
  const p = studies.get('palatinate-1794');
  assert.equal(unit(p, 'dt').roster.length, 4);
  assert.deepEqual(unit(p, 'mm').pos[9], p.pack.places.Kirchheimbolanden);
  assert.deepEqual(unit(p, 'mo').pos[10], p.pack.places.Kaiserslautern);
  assert.equal(unit(p, 'my').pos[10], null);
  assert.deepEqual(unit(p, 'my').pos[11], p.pack.places.Kaiserslautern);
});

test('the September columns use both Bormida valleys and reach Cairo at different times', () => {
  const a = studies.get('dego-expedition');
  assert.equal(unit(a, 'la').roster.length, 4);
  assert.deepEqual(unit(a, 'la').pos[5], a.pack.places.Montezemolo);
  assert.deepEqual(unit(a, 'dr').pos[5], a.pack.places.Calizzano);
  assert.ok(unit(a, 'gu').pos[9][0] < a.pack.places.Millesimo[0]);
  assert.ok(distance(unit(a, 'gu').pos[11], a.pack.places.Cairo) < 3);
  assert.deepEqual(unit(a, 'va').pos.at(-1), a.pack.places['The heights behind Vado']);
  const c = studies.get('carcare');
  assert.deepEqual(unit(c, 'fo').pos[4], c.pack.places['Castle of Cosseria']);
  assert.deepEqual(unit(c, 'ku').pos[5], c.pack.places['West of Tapol']);
  assert.deepEqual(unit(c, 'sm').pos[8], c.pack.places['Santa Margherita']);
  assert.deepEqual(unit(c, 'mg').pos[8], c.pack.places['Madonna delle Grazie']);
});

test('First Dego separates the two road guns from the batteries covering the bend', () => {
  const b = studies.get('dego-1794');
  const p = b.pack.places;
  assert.deepEqual(unit(b, 'ri').pos[5], p['Roadside guns']);
  assert.equal(unit(b, 'gu').pos[5], null);
  assert.deepEqual(unit(b, 'gu').pos[6], p['Road below the hill']);
  for (const id of ['gb', 'ga']) {
    assert.deepEqual(unit(b, id).pos[12], unit(b, id).pos[0]);
  }
  assert.ok(unit(b, 'dr').pos[7][0] < p['Planca ravine'][0]);
  assert.ok(unit(b, 'gu').pos[7][0] > p['Planca ravine'][0]);
  assert.deepEqual(unit(b, 'ri').pos[10], p.Dego);
  assert.deepEqual(unit(b, 'ma').pos[11], p['Hollow at Frassone']);
  assert.deepEqual(unit(b, 'la').pos[13], p['Mont Bri']);
  assert.deepEqual(unit(b, 're').pos[13], p['Bric Vaderno']);
  assert.deepEqual(unit(b, 'ma').pos.at(-1), p.Dego);
  assert.deepEqual(unit(b, 'se').pos.at(-1), p.Gerini);
});

test('the Luxembourg investment and the December reinforcement use different sectors', () => {
  const a = studies.get('gruenewald');
  const b = studies.get('luxembourg-lines');
  assert.deepEqual(a.pack.terrain.rivers, b.pack.terrain.rivers);
  assert.deepEqual(unit(a, 'le').pos[8], a.pack.places.Heisdorf);
  assert.deepEqual(unit(a, 'da').pos[9], a.pack.places.Strassen);
  assert.deepEqual(unit(a, 'hu').pos[7], a.pack.places.Sandweiler);
  assert.equal(unit(b, 'ta').pos[3], null);
  assert.deepEqual(unit(b, 'ta').pos[5], b.pack.places.Sandweiler);
  assert.deepEqual(unit(b, 'am').pos[5], b.pack.places.Hesperange);
  assert.equal(unit(b, 'hq').pos.at(-1), null);
  assert.ok(unit(b, 'hs').pos.at(-1));
});

test('Luxembourg distinguishes the three sortie gates, the handover and three departures', () => {
  const a = studies.get('faiencerie');
  const b = studies.get('luxembourg-1795');
  const p = b.pack.places;
  assert.deepEqual(a.pack.terrain.walls, b.pack.terrain.walls);
  assert.ok(unit(a, 'da').pos[7]);
  assert.equal(unit(a, 'da').pos[10], null);
  for (const [id, gate] of [['ng', 'Porte-Neuve'], ['eg', 'Eich gate'], ['sg', 'Siechenhof gate']])
    assert.deepEqual(unit(a, id).pos[13], p[gate]);
  assert.deepEqual(unit(b, 'ne').pos[15], p['Porte-Neuve']);
  assert.deepEqual(unit(b, 'ch').pos[15], p['Fort Saint-Charles']);
  for (const [i, id] of ['a1', 'a2', 'a3'].entries()) {
    assert.equal(unit(b, id).pos[15 + i], null);
    assert.ok(b.story[16 + i].paths[id].some(([, x, z]) =>
      distance([x, z], p['Fetschenhof glacis']) < 1));
    assert.equal(unit(b, id).pos[17 + i], null);
  }
});

test('off Cap Corse and Cape Noli, the prize and the tow change hands in sequence', () => {
  const a = studies.get('berwick-1795');
  const b = studies.get('ca-ira');
  assert.deepEqual(unit(a, 'be').pos[3], a.story[4].paths.pr[0].slice(1, 3));
  assert.equal(unit(a, 'be').pos[4], null);
  assert.equal(unit(b, 'me').pos[1], null);
  assert.ok(unit(b, 've').pos[7]);
  assert.equal(unit(b, 'ce').pos[8], null);
  assert.ok(unit(b, 'ce').pos[9][0] < unit(b, 'ca').pos[9][0]);
  assert.ok(unit(b, 'sa').pos[10][1] < unit(b, 'ce').pos[10][1]);
});

test('Genoa separates the sailing list, line of battle, relief and captured ships', () => {
  const b = studies.get('genoa-1795');
  assert.deepEqual(b.pack.orderOfBattle.sides.map((s) => s.vessels), [13, 14]);
  assert.equal(unit(b, 'me'), undefined);
  assert.equal(unit(b, 'sa'), undefined);
  const order = (ids, scene) =>
    [...ids].sort((a, c) => unit(b, c).pos[scene][0] - unit(b, a).pos[scene][0]);
  const opening = ['cp', 'be', 'ta', 'pr', 'ag', 'il', 'co', 'br', 'eg', 'wi', 'di', 'sg', 'te', 'fo'];
  assert.deepEqual(order(opening, 0), opening);
  const line = ['il', 'co', 'pr', 'ag', 'br'];
  assert.deepEqual(order(line, 7), line);
  for (const id of line.slice(0, 4)) {
    const z = unit(b, id).pos[7][1];
    assert.ok(unit(b, 'du').pos[7][1] < z && z < unit(b, 'ca').pos[7][1]);
  }
  for (const [ship, prize] of [['ca', 'pz1'], ['ce', 'pz2']]) {
    assert.equal(unit(b, prize).pos[10], null);
    assert.deepEqual(unit(b, ship).pos[10], unit(b, prize).pos[11]);
    assert.equal(unit(b, ship).pos[11], null);
  }
});

test('the Belle-Île convoy takes Kingfisher away before Cornwallis turns to save Mars', () => {
  const a = studies.get('belle-ile');
  const b = studies.get('cornwallis-retreat');
  assert.ok(unit(a, 'ki').pos[6]);
  assert.equal(unit(a, 'ki').pos[7], null);
  assert.equal(unit(b, 'ki'), undefined);
  assert.deepEqual(b.pack.orderOfBattle.sides.map((s) => s.vessels), [12, 5]);
  const order = (i) => ['ro', 'br', 'be', 'tr', 'ma']
    .sort((a, c) => unit(b, a).pos[i][1] - unit(b, c).pos[i][1]);
  assert.deepEqual(order(4), ['br', 'ro', 'be', 'tr', 'ma']);
  assert.deepEqual(order(6), ['br', 'be', 'ro', 'tr', 'ma']);
  for (const id of ['ro', 'tr']) {
    const gap = (i) => distance(unit(b, id).pos[i], unit(b, 'ma').pos[i]);
    assert.ok(gap(9) < gap(8));
  }
});

test('Groix separates the escort and the three distinct surrenders', () => {
  const a = studies.get('groix-chase');
  const b = studies.get('groix');
  assert.ok(unit(a, 'su').pos.at(-1));
  assert.equal(unit(b, 'su'), undefined);
  assert.deepEqual(b.pack.orderOfBattle.sides.map((s) => s.vessels), [12, 14]);
  for (const [ship, prize, i] of [['fm', 'fp', 5], ['al', 'ap', 6], ['ti', 'tp', 7]]) {
    assert.deepEqual(unit(b, ship).pos[i], unit(b, prize).pos[i + 1]);
    assert.equal(unit(b, ship).pos[i + 1], null);
    assert.equal(unit(b, prize).pos[i], null);
  }
  const point = b.pack.places['Pointe de Pen-Men'];
  assert.ok(b.story[11].paths.rg.some(([, x, z]) => distance([x, z], point) < 9));
  assert.ok(unit(b, 'tp').pos[11]);
  assert.ok(unit(b, 'pe').pos.at(-1)[0] > point[0]);
});

test('Carnac separates the two lifts and follows the meeting on the mound', () => {
  const b = studies.get('carnac');
  assert.ok(unit(b, 'a1').pos[3][0] < unit(b, 'a2').pos[3][0]);
  for (const id of ['a1', 'a2']) assert.equal(unit(b, id).pos[4], null);
  for (const id of ['ly', 'rl']) assert.ok(unit(b, id).pos[4]);
  assert.deepEqual(unit(b, 'ti').pos[4], b.pack.places['Saint-Michel']);
  assert.ok(unit(b, 'a3').pos[6]);
  assert.equal(unit(b, 'a3').pos[7], null);
  for (const id of ['he', 'dr', 'ar']) {
    assert.equal(unit(b, id).pos[6], null);
    assert.ok(unit(b, id).pos[7]);
  }
});

test('the reconnaissance stops at Saint-Goustan before the later crossings at Auray', () => {
  const a = studies.get('pont-sal');
  const b = studies.get('auray-1795');
  for (const key of ['bridges', 'roads']) assert.deepEqual(a.pack.terrain[key], b.pack.terrain[key]);
  assert.deepEqual(a.story.map(s => s.visibleSymbols), [0, 0, 0, 0, 0, 1, 0, 0]);
  assert.deepEqual(unit(a, 'ge').pos[3], a.pack.places['Sainte-Anne']);
  assert.deepEqual(unit(a, 'de').pos[4], a.pack.places['Saint-Goustan']);
  const [x] = b.pack.places['Bridge of Auray'];
  assert.ok(unit(a, 'de').pos.every(p => !p || p[0] > x));
  assert.ok(unit(b, 'va').pos[4][0] > x && unit(b, 'va').pos[5][0] < x);
});

test('the approaches to Penthièvre converge before the prisoners leave for Quiberon', () => {
  const a = studies.get('penthievre');
  const [x, z] = a.pack.places['Fort Penthièvre'];
  assert.equal(a.pack.orderOfBattle.sides[0].people, 450);
  assert.ok(unit(a, 'dh').pos[7][1] < z);
  assert.ok(unit(a, 'le').pos[7][1] > z);
  assert.equal(unit(a, 'fl').pos[7], null);
  assert.deepEqual(unit(a, 'fo').pos[9], [x, z]);
  assert.deepEqual(unit(a, 'pr').pos[9], a.pack.places['Church of Quiberon']);
  assert.equal(unit(a, 'of').pos[9], null);
  assert.ok(unit(a, 'of').pos[10]);
});

test('at Carnac the carts precede the rear guard and the first sortie reverses direction', () => {
  const a = studies.get('carnac-retreat');
  assert.deepEqual(a.pack.terrain.coasts, studies.get('carnac').pack.terrain.coasts);
  const south = a.pack.places['Fort Penthièvre'][1];
  assert.ok(unit(a, 'ct').pos[6][1] > south && unit(a, 'ge').pos[6][1] < south);
  assert.equal(unit(a, 'ct').pos[9], null);
  assert.ok(unit(a, 'ch').pos[10][1] < unit(a, 'dh').pos[10][1]);
  assert.ok(unit(a, 'dh').pos.at(-1)[1] > south);
});

test('Sainte-Barbe keeps the failed diversion apart from the diagonal march', () => {
  const a = studies.get('sainte-barbe');
  assert.ok(unit(a, 'la').pos[3]);
  assert.equal(unit(a, 'la').pos[4], null);
  assert.ok(unit(a, 'dh').pos[4][0] < unit(a, 'dr').pos[4][0]);
  assert.ok(unit(a, 'dr').pos[4][0] < unit(a, 'he').pos[4][0]);
  for (const id of ['dr', 'he']) assert.ok(unit(a, id).pos[6][0] < unit(a, id).pos[5][0]);
  assert.ok(unit(a, 'lv').pos[6][0] > unit(a, 'he').pos[6][0]);
  const rear = unit(a, 'dh').pos;
  assert.ok(rear[9][1] < rear[10][1] && rear[10][1] < rear[11][1]);
  assert.ok(unit(a, 'wo').pos[11][1] >= a.pack.places['Fort Penthièvre'][1]);
});

test('Mesnage reaches the high battery while the bay column is falling back', () => {
  const b = studies.get('penthievre-night');
  const x = b.pack.places['Fort Penthièvre'][0];
  assert.ok(unit(b, 'me').pos[5][0] < x && unit(b, 'hu').pos[5][0] > x);
  assert.ok(unit(b, 'hu').pos[6][1] < unit(b, 'hu').pos[4][1]);
  assert.ok(unit(b, 'ba').pos[7]);
  assert.equal(unit(b, 'fl').pos[9], null);
  assert.ok(unit(b, 'se').pos[9] && unit(b, 'at').pos[10]);
  assert.deepEqual(unit(b, 'gr').pos.at(-1), b.pack.places['Fort Penthièvre']);
  assert.deepEqual(unit(b, 'hu').pos.at(-1), b.pack.places.Kerhostin);
});

test('the final Quiberon pursuit leaves a guard and distinguishes both embarkations', () => {
  const b = studies.get('quiberon');
  const t = b.pack.terrain;
  assert.deepEqual(t.coasts, studies.get('penthievre').pack.terrain.coasts);
  assert.deepEqual(t.mills[0], b.pack.places['The mill']);
  assert.ok(unit(b, 'fg').pos.every(p => distance(p, b.pack.places['Fort Penthièvre']) === 0));
  assert.ok(unit(b, 'or').pos[2][1] < unit(b, 'ke').pos[2][1]);
  assert.deepEqual(unit(b, 'pu').pos[4], b.pack.places['Port-Haliguen']);
  assert.equal(unit(b, 'pu').pos[5], null);
  assert.ok(unit(b, 'po').pos[5]);
  assert.ok(distance(unit(b, 'so').pos[10], unit(b, 'ho').pos[10]) < 6);
});

test('the inland columns miss Sainte-Barbe and the garrison keeps the château at Josselin', () => {
  const b = studies.get('armee-rouge');
  assert.equal(unit(b, 'je').pos[5], null);
  assert.deepEqual(unit(b, 'jo').pos[6], b.pack.places['The castle']);
  assert.deepEqual(unit(b, 'ti').pos[7], b.pack.places.Mohon);
  assert.ok(unit(b, 'ti').pos[6][1] < 0 && unit(b, 'lm').pos[6][1] > 0);
  assert.equal(unit(b, 'ti').pos.at(-1), null);
  assert.ok(unit(b, 'pb').pos.at(-1));
});

test('Hotham’s five detached vessels rejoin before Cyclops and Flèche report', () => {
  const b = studies.get('cape-mele');
  for (const id of ['ag', 'ml', 'ar', 'mo', 'mu']) {
    assert.ok(unit(b, id).pos[4]);
    assert.ok(distance(unit(b, id).pos[4], b.pack.places.Anchorage) < 23);
  }
  for (const id of ['cy', 'fl', 'in']) {
    assert.equal(unit(b, id).pos[5], null);
    assert.ok(unit(b, id).pos[6]);
  }
});

test('the Hyères fleet list counts the line separately from the two frigates', () => {
  const a = studies.get('hyeres');
  const [fr, allied] = a.pack.orderOfBattle.sides;
  const names = side => side.units.flatMap(u => u.roster?.map(r => r.name) ?? [u.name]);
  const line = names(fr).filter(n => !['Justice', 'Alceste'].includes(n));
  const fleet = names(allied);
  assert.deepEqual([line.length, fleet.length], [17, 23]);
  assert.deepEqual([fr.vessels, allied.vessels], [new Set(line).size, new Set(fleet).size]);
  assert.ok(['Victory', 'Blenheim', 'Sannita', 'Guiscardo'].every(n => fleet.includes(n)));
  assert.ok(!fleet.includes('Barfleur'));
  assert.ok(!line.includes('Mercure'));
  assert.ok(line.includes('Berwick') && !line.includes('Guerrier'));
  const [x, z] = unit(a, 'vi').pos[8];
  const [east, south] = a.pack.places['Cap Roux'];
  assert.ok(east < x && south < z && x - east > z - south);
});

test('the attempted tow at Alcide fails before the rescue boats go in', () => {
  const a = studies.get('alcide');
  assert.ok(unit(a, 'bt').pos[4]);
  assert.equal(unit(a, 'bt').pos[5], null);
  assert.equal(unit(a, 'rs').pos[7], null);
  assert.ok(unit(a, 'rs').pos[8]);
  assert.ok(unit(a, 'al').pos[9]);
  assert.equal(unit(a, 'al').pos[10], null);
  assert.ok(unit(a, 'rs').pos.at(-1));
});

test('the French bridge at Mannheim and the ford downstream of Ladenburg serve different movements', () => {
  const b = studies.get('mannheim-crossing');
  const [rhine, neckar] = b.pack.terrain.bridges;
  assert.equal(bridgeType(rhine, 1), 'absent');
  assert.equal(bridgeType(rhine, 2), 'pontoon');
  assert.equal(bridgeType(neckar, 0), 'pontoon');
  assert.ok(unit(b, 'd').pos[3][1] < -30 && unit(b, 'a').pos[3][1] > 30);
  assert.ok(unit(b, 'f').pos[9][1] < -10 && unit(b, 'f').pos[10][1] > -10);
});
test('Klenau reaches the chasseurs before the artillery and infantry', () => {
  const b = studies.get('handschuhsheim');
  const right = unit(b, 'r').pos;
  const guns = unit(b, 'g').pos;
  assert.ok(right[4][0] < guns[4][0] && guns[4][0] < unit(b, 'h').pos[4][0]);
  assert.ok(unit(b, 'h').pos[5][0] < right[5][0]);
  assert.ok(guns[6]);
  assert.equal(guns[7], null);
  assert.ok(right[7][0] < 0);
});
test('the Wiesloch cavalry moves north while Karaczay remains behind the Leimbach', () => {
  const b = studies.get('wieblingen');
  const reserve = unit(b, 'no').pos;
  assert.equal(reserve[6], null);
  assert.ok(reserve[7][1] > 0 && reserve[8][1] < 0);
  assert.deepEqual(unit(b, 'ka').pos[6], unit(b, 'ka').pos[9]);
  assert.ok(distance(unit(b, 'b').pos[8], reserve[8]) < 8);
});

test('at Höchst the formation returns balance and the second pontoon moves to Offenbach', () => {
  const b = studies.get('hoechst');
  for (const [side, ids, total] of [[0, 'be ch p g t l h', 62645], [1, 'ma kr bo ha er', 53360]]) {
    assert.equal(ids.split(' ').reduce((sum, id) => sum + unit(b, id).people, 0), total);
    assert.equal(b.pack.orderOfBattle.sides[side].people, total);
  }
  const crossings = b.pack.terrain.bridges.slice(0, 3);
  assert.deepEqual(crossings.map(p => bridgeType(p, 3)), ['pontoon', 'pontoon', 'absent']);
  assert.deepEqual(crossings.map(p => bridgeType(p, 4)), ['pontoon', 'absent', 'pontoon']);
  assert.ok(unit(b, 'kr').pos[3][1] < 0 && unit(b, 'ha').pos[3][1] > -12);
  assert.ok(unit(b, 'ha').pos[5][1] < -12);
});
test('at Nied the reserve crosses to the houses and the flanking guns stay south of the Main', () => {
  const b = studies.get('nied');
  assert.ok(unit(b, 'w').pos[1][0] > -15 && unit(b, 'w').pos[2][0] < -15);
  assert.ok(unit(b, 'na').pos.every(([, z]) => z >= 32));
  assert.ok(unit(b, 'a').pos.every(([x]) => x < -19));
});
test('the Lahn crossings are interrupted separately, then the centre goes to Bonn', () => {
  const b = studies.get('main-retreat');
  const [nassau, diez, limburg, , , bonn, sieg] = b.pack.terrain.bridges;
  assert.deepEqual([5, 6, 7].map(i => bridgeType(nassau, i)), ['pontoon', 'broken', 'pontoon']);
  assert.equal(bridgeType(diez, 8), 'absent');
  assert.deepEqual([7, 8, 9].map(i => bridgeType(limburg, i)), ['stone', 'broken', 'beams']);
  assert.ok(unit(b, 'g').pos[11][0] < -90);
  assert.equal(bridgeType(bonn, 12), 'absent');
  assert.equal(bridgeType(sieg, 13), 'broken');
});
test('only one Neuwied crossing reopens after the burning boats arrive', () => {
  const b = studies.get('neuwied-bridges');
  const spans = b.pack.terrain.bridges.slice(1);
  assert.deepEqual(spans.map(p => bridgeType(p, 3)), ['broken', 'broken']);
  assert.deepEqual(spans.map(p => bridgeType(p, 6)), ['pontoon', 'broken']);
  assert.equal(unit(b, 'bu').pos[3], null);
  for (const id of ['be', 'ch', 'ma']) {
    const path = unit(b, id).pos;
    assert.ok(path[5][1] < 0 && path[7][1] > 0);
  }
  assert.ok(unit(b, 'ga').pos.at(-1)[1] < 0);
  assert.equal(bridgeType(spans[0], 9), 'absent');
});

test('the Mainz totals distinguish the 23 October return from later reinforcements', () => {
  const b = studies.get('mainz-1795');
  const count = ids => ids.split(' ').reduce((sum, id) => sum + unit(b, id).people, 0);
  assert.equal(count('co sc mg re'), 30867);
  assert.equal(count('wi ne st cl kl mo ho gr'), 30600);
  assert.ok(unit(b, 're').roster.some(r => r.name === '19th Dragoons'));
  for (const id of ['pl', 'pr']) {
    assert.equal(unit(b, id).pos[0], null);
    assert.ok(unit(b, id).pos[1]);
    assert.equal(unit(b, id).pos[2], null);
  }
});
test('Williams leaves a line of boats and remains at Bodenheim as the lancers go on', () => {
  const b = studies.get('laubenheim');
  assert.equal(b.pack.terrain.bridges?.length ?? 0, 0);
  assert.ok(unit(b, 'g2').pos[3]);
  assert.ok(unit(b, 't').pos[3][1] < unit(b, 'g').pos[3][1]);
  assert.ok(distance(unit(b, 'w').pos.at(-1), b.pack.places.Bodenheim) < 3);
  assert.ok(unit(b, 'u').pos[7][1] > 100);
});
test('the chasseurs return through the barrier before covering the withdrawal to the Selz', () => {
  const b = studies.get('marienborn');
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 0), 'stone');
  const ca = unit(b, 'ca').pos;
  assert.ok(ca[0][1] > -37 && ca[1][1] < -37 && ca[2][1] > -37);
  assert.ok(unit(b, 'du').pos[7][1] > 60 && unit(b, 'ho').pos[7][1] < 10);
  assert.ok(unit(b, 'ho').pos[8][0] < -40 && ca[8][0] > -40 && ca[9][0] < -40);
});

test('Loano reproduces every French subtotal and counts the detached grenadiers once', () => {
  const b = studies.get('loano');
  const army = b.pack.orderOfBattle.sides[0];
  assert.equal(army.people, 25392);
  const corps = army.units.filter(u => u.people);
  assert.deepEqual(corps.map(u => u.people), [5155, 5255, 3687, 4334, 6961]);
  for (const u of corps) {
    const total = u.roster.reduce((n, r) => n + Number(r.role.match(/[\d,]+/)[0].replace(',', '')), 0);
    assert.equal(total, u.people);
  }
  assert.equal(corps.reduce((n, u) => n + u.people, 0), army.people);
  assert.equal(unit(b, 'jo').pos[5], null);
  assert.ok(distance(unit(b, 'jo').pos[6], b.pack.places['San Giacomo']) < 4);
  assert.ok(distance(unit(b, 'tr').pos[8], b.pack.places['San Giacomo']) < 6);
});
test('the two Castellaro positions lie on different sides of the watershed', () => {
  const hill = studies.get('rocca-barbena');
  const coast = studies.get('boissano');
  assert.ok(distance(unit(hill, 'ar').pos[8], hill.pack.places.Castellaro) < 4);
  assert.ok(distance(unit(coast, 'rk').pos[6], coast.pack.places['Grand Castellaro']) < 4);
  assert.ok(distance(unit(coast, 'rk').pos[7], coast.pack.places.Loano) < 5);
  assert.ok(distance(unit(coast, 'te').pos[9], coast.pack.places.Chartreuse) < 3);
});
test('on the Tanaro the road column turns back before occupying Ceva', () => {
  const b = studies.get('tanaro-1795');
  const march = unit(b, 'se').pos;
  assert.ok(distance(march[3], b.pack.places.Priola) < 3);
  assert.ok(distance(march[5], b.pack.places.Bagnasco) < 3);
  assert.ok(distance(march[7], b.pack.places['Ceva road']) < 3);
  assert.ok(distance(march.at(-1), b.pack.places.Ponte) < 4);
});

test('the 9 April return keeps the coast road detachments out of Cervoni’s 3,048', () => {
  const v = studies.get('voltri');
  assert.equal(v.pack.orderOfBattle.sides[0].people, 2711 + 337);
  assert.equal(unit(v, 'gu').pos[5], null);
  assert.ok(distance(unit(v, 'gu').pos[6], v.pack.places['Capuchin convent']) < 4);
  assert.ok(distance(unit(v, 'gu').pos[7], v.pack.places.Arenzano) < 5);
  assert.ok(unit(v, 'ce').pos.at(-1)[0] < unit(v, 'ra').pos.at(-1)[0]);
});
test('Lezeni stays at Stella when Preiss moves to the ridge after dark', () => {
  const b = studies.get('montenotte-approaches');
  assert.equal(unit(b, 'pr').pos[6], null);
  assert.ok(distance(unit(b, 'pr').pos[7], b.pack.places['Bric Sportiole']) < 4);
  assert.ok(unit(b, 'le').pos.at(-1)[0] > 60);
  assert.ok(distance(unit(b, 'te').pos[7], b.pack.places['Bric Castlas']) < 4);
});
test('Rampon asks for guns on the 11th and only deploys them after the night march', () => {
  const b = studies.get('monte-negino');
  assert.deepEqual(b.story.map(s => s.visibleSymbols), [0, 0, 0, 0, 0, 0, 0, 0, 2]);
  assert.equal(unit(b, 'ne').pos[6], null);
  assert.ok(unit(b, 'ne').pos[7]);
  assert.ok(distance(unit(b, 'ru').pos[2], b.pack.places['Forward work']) < 3);
  assert.ok(distance(unit(b, 'fo').pos[4], b.pack.places['Main redoubt']) < 5);
});

test('Montenotte keeps the 8th Light short of Tavernin until Rondeau is on Castlas', () => {
  const b = studies.get('montenotte');
  const ridge = b.pack.places;
  assert.ok(distance(unit(b, 'me').pos[4], ridge['Bric Tavernin']) > 20);
  assert.ok(distance(unit(b, 'ro').pos[5], ridge['Bric Castlas']) < 3);
  assert.ok(distance(unit(b, 'su').pos[7], ridge['Naso di Gatto']) < 3);
  assert.equal(unit(b, 'su').pos[8], null);
  assert.ok(distance(unit(b, 'ma').pos.at(-1), ridge['Cairo road']) < 5);
  assert.ok(distance(unit(b, 'me').pos.at(-1), ridge['To Ferrania']) < 4);
});

test('Beyrand relieves Ménard at Millesimo before the fight for the ridge', () => {
  const b = studies.get('millesimo');
  const town = b.pack.places.Millesimo;
  assert.ok(distance(unit(b, 'me').pos[3], town) < 4);
  assert.ok(distance(unit(b, 'be').pos[4], town) < 4);
  assert.ok(distance(unit(b, 'me').pos[6], b.pack.places['Bric del Monte']) < 5);
  assert.ok(distance(unit(b, 'va').pos[8], b.pack.places['Cengio Castle']) < 4);
  assert.ok(distance(unit(b, 'pr').pos.at(-1), b.pack.places.Carcare) < 3);
});
test('Cosseria holds through the assault and the 8th Light arrives after the truce', () => {
  const b = studies.get('cosseria');
  const garrison = b.pack.orderOfBattle.sides[1];
  assert.equal(garrison.people, 313 + 597);
  assert.equal(garrison.units.reduce((n, u) => n + u.people, 0), garrison.people);
  assert.ok(b.pack.scenes[5].paths.jo.some(([, x, z]) => distance([x, z], b.pack.places['First enclosure']) < 3));
  assert.ok(unit(b, 'jo').pos[5][1] < -30);
  assert.equal(unit(b, 'me').pos[6], null);
  assert.ok(unit(b, 'me').pos[7]);
  assert.ok(unit(b, 'pr').pos[7][0] < 10 && unit(b, 'pr').pos[8][0] > 120);
});

test('Dego uses the bridge upstream before the columns return by Pra Marenco', () => {
  const b = studies.get('dego');
  const probe = studies.get('dego-reconnaissance');
  assert.equal(probe.pack.terrain.bridges.length, 1);
  assert.ok(unit(probe, 'ce').pos[3][0] > 0 && unit(probe, 'ce').pos[5][0] < -85);
  for (const id of ['cs', 'ce', 'bo', 're']) {
    assert.ok(b.pack.scenes[1].paths[id].some(([, x, z]) => distance([x, z], b.pack.places['Rocchetta bridge']) < 7));
    assert.ok(b.pack.scenes[6].paths[id].some(([, x, z]) => distance([x, z], b.pack.places['Pra Marenco ford']) < 1));
  }
  assert.ok(distance(unit(b, 'ba').pos[6], b.pack.places['River battery']) < 3);
  assert.ok(distance(unit(b, 'ro').pos[3], b.pack.places['Bric del Caret']) < 3);
});
test('Dego on the 15th separates the loss of the redoubt, Causse and the final assault', () => {
  const b = studies.get('dego-second');
  assert.equal(unit(b, 'du').pos[2], null);
  assert.deepEqual(unit(b, 'cs').pos[6], b.pack.scenes[7].paths.nn[0].slice(1, 3));
  assert.equal(unit(b, 'cs').pos[7], null);
  assert.equal(b.pack.scenes[9].paths.ma.filter(([, x]) => x > 48).length, 3);
  assert.equal(unit(b, 'do').pos[11], null);
  assert.ok(distance(unit(b, 'do').pos[12], b.pack.places.Majani) < 3);
  assert.ok(distance(unit(b, 'le').pos[13], b.pack.places['Casan redoubt']) < 2);
  assert.ok(distance(unit(b, 'le').pos[14], b.pack.places['Bric del Caret']) < 6);
});

test('Ceva separates the attack on the ridge from the later occupation of the town', () => {
  const s = studies.get('san-giovanni');
  assert.ok(distance(unit(s, 'ru').pos[3], s.pack.places['San Giovanni']) < 2);
  assert.ok(distance(unit(s, 'co').pos[4], s.pack.places.Montezemolo) < 2);
  assert.ok(distance(unit(s, 'be').pos[6], s.pack.places.Montezemolo) < 2);
  const b = studies.get('ceva');
  assert.equal(b.pack.orderOfBattle.sides[1].units.find(u => u.id === 'vi').people, 2269);
  assert.ok(distance(unit(b, 'rl').pos[6], b.pack.places.Jagonent) < 2);
  assert.ok(distance(unit(b, 'be').pos[8], b.pack.places.Paroldo) < 2);
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 10), 'pontoon');
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 11), 'absent');
  assert.ok(distance(unit(b, 'fo').pos.at(-1), b.pack.places['Fort of Ceva']) < 2);
  assert.ok(distance(unit(b, 'se').pos.at(-1), b.pack.places.Ceva) < 3);
});

test('The Tanaro stops the brigade and Guieu takes another route across the Corsaglia', () => {
  const b = studies.get('corsaglia');
  assert.deepEqual(unit(b, 'jo').pos[3], unit(b, 'jo').pos[2]);
  assert.ok(b.pack.scenes[3].paths.sw.some(([, x]) => x <= 30));
  assert.equal(unit(b, 'sw').pos[4], null);
  assert.equal(bridgeType(b.pack.terrain.bridges[1], 0), 'broken');
  assert.ok(distance(unit(b, 'gi').pos[7], b.pack.places['Stone bridge at Torre']) < 5);
  const s = studies.get('san-michele');
  const by = (i, id, key) => s.pack.scenes[i].paths[id].some(([, x, z]) => distance([x, z], s.pack.places[key]) < 8);
  assert.ok(by(2, 'se', 'Main bridge'));
  assert.ok(by(3, 'lg', 'Goretti aqueduct') && by(4, 'gi', 'Goretti aqueduct'));
  assert.ok(by(4, 'gi', 'Groglio bridge') && by(6, 'fo', 'Ford below the farm'));
  assert.equal(unit(s, 'ru').pos[7], null);
  assert.ok(distance(unit(s, 'gd').pos[8], s.pack.places['Rucchini battery']) < 2);
  assert.ok(by(10, 'du', 'Main bridge') && by(11, 'du', 'Return through the torrent'));
});

test('Mondovì follows the 21 April orders before the report dated the 22nd', () => {
  const b = studies.get('mondovi');
  assert.equal(b.pack.start, '1796-04-21');
  const [wood, stone, village] = b.pack.terrain.bridges;
  assert.equal(bridgeType(wood, 0), 'broken');
  assert.equal(bridgeType(wood, 1), 'timber');
  assert.equal(bridgeType(stone, 0), 'stone');
  assert.equal(bridgeType(village, 4), 'broken');
  assert.equal(bridgeType(village, 5), 'timber');
  assert.ok(distance(unit(b, 'me').pos[5], b.pack.places.Bicocca) < 3);
  const work = studies.get('brichetto');
  const grenadiers = work.pack.orderOfBattle.sides[1].units.filter(u => u.kind === 'Grenadiers');
  const total = grenadiers.reduce((n, u) => n + u.people, 0);
  assert.equal(total, 331 + 510 + 412 + 182);
  assert.equal(b.pack.orderOfBattle.sides[1].units.find(u => u.id === 'di').people, total);
  assert.ok(distance(unit(work, 'dm').pos[6], work.pack.places.Brichetto) > 18);
  assert.ok(distance(unit(work, 'dm').pos[9], work.pack.places.Brichetto) < 6);
});
test('Chaffardon turns Stengel before the 20th passes the Ellero', () => {
  const b = studies.get('ellero');
  assert.equal(b.pack.orderOfBattle.sides[1].units.find(u => u.id === 'ki').people, 125);
  assert.ok(unit(b, 'st').pos[4] && !unit(b, 'wo').pos[4]);
  assert.ok(unit(b, 'wo').pos[5] && !unit(b, 'st').pos[5]);
  assert.ok(unit(b, 'be').pos[5][0] > 79 && unit(b, 'be').pos[6][0] < 0);
  assert.ok(distance(unit(b, 'wo').pos.at(-1), b.pack.places.Carassone) < 2);
});

test('Brempt leaves Cherasco before the garrison and Masséna waits for repairs', () => {
  const b = studies.get('cherasco');
  const span = b.pack.terrain.bridges[4];
  assert.equal(b.pack.orderOfBattle.sides[1].units.find(u => u.id === 'ga').people, 760 + 30);
  assert.ok(unit(b, 'br').pos[4][1] < -60 && unit(b, 'ga').pos[4][1] > -55);
  assert.equal(bridgeType(span, 4), 'pontoon');
  assert.equal(bridgeType(span, 5), 'beams');
  assert.equal(bridgeType(span, 6), 'pontoon');
  assert.ok(unit(b, 'ma').pos[6][1] > -55 && unit(b, 'ma').pos[7][1] < -95);
  assert.ok(distance(unit(b, 'hq').pos[8], b.pack.places['Salmatoris palace']) < 3);
});

test('the Piacenza boats land Lannes while the rear divisions are days away', () => {
  const m = studies.get('po-march');
  assert.ok(distance(unit(m, 'ma').pos.at(-1), m.pack.places.Voghera) < 5);
  assert.ok(unit(m, 'se').pos.at(-1)[0] < -80);
  assert.ok(unit(m, 'da').pos.at(-1)[1] < m.pack.places.Ferry[1]);
  const b = studies.get('piacenza');
  assert.equal(b.pack.orderOfBattle.sides[0].units.find(u => u.id === 'pa').people, 100);
  assert.ok(unit(b, 'la').pos[2][1] > 12 && !unit(b, 'la').pos[3]);
  assert.ok(unit(b, 'la').pos[4][1] < -12 && unit(b, 'hu').pos[4][1] < -50);
  assert.ok(!unit(b, 'fe').pos[4] && unit(b, 'fe').pos[5][0] > unit(b, 'bo').pos[5][0]);
  assert.ok(unit(b, 'ha').pos[7][1] < 0 && unit(b, 'en').pos[7][1] > 0);
  assert.ok(b.pack.terrain.bridges.every(([x]) => x < -90));
});

test('Fombio reverses the first advance before the causeway attack and the divided pursuit', () => {
  const b = studies.get('fombio');
  const p = unit(b, 'pt');
  assert.ok(p.pos[1][1] < 10 && p.pos[2][1] > 30);
  const x = b.pack.places.Fombio[0];
  assert.ok(unit(b, 'le').pos[5][0] < x && unit(b, 'ri').pos[5][0] > x);
  assert.ok(distance(unit(b, 'ce').pos[5], b.pack.places.Causeway) < 5);
  assert.ok(distance(unit(b, 're').pos[8], b.pack.places.Codogno) < 3);
  assert.ok(unit(b, 'ri').pos[8][0] < 56 && unit(b, 'li').pos[8][0] > 56);
  assert.ok(unit(b, 'lo').pos[9][1] < -100 && unit(b, 'cm').pos[9][0] > 100);
});
test('the loss of the Codogno post precedes the fatal volley and the recovery of the guns', () => {
  const b = studies.get('codogno');
  for (const id of ['se', 'so', 'fo', 'sc', 'be']) assert.ok(unit(b, id).pos[1]);
  assert.ok(unit(b, 'gg').pos[2] && !unit(b, 'gg').pos[3] && unit(b, 'gg').pos[5]);
  assert.ok(unit(b, 'lh').pos[4] && !unit(b, 'lh').pos[5]);
  assert.ok(unit(b, 'da').pos[5][0] < unit(b, 'da').pos[4][0]);
  assert.ok(distance(unit(b, 'da').pos.at(-1), b.pack.places.Zorlesco) < 3);
  assert.ok(distance(unit(b, 'rd').pos.at(-1), b.pack.places['Road to Maleo']) < 3);
});

test('the Fombio village attacks repeat before Lanusse reaches San Fiorano', () => {
  const b = studies.get('fombio-causeways');
  const path = b.pack.scenes[3].paths.le;
  assert.ok(path[0][1] > path[1][1] && path[1][1] < path[2][1] && path[2][1] > path[3][1]);
  assert.ok(distance(unit(b, 'le').pos[4], b.pack.places.Fombio) < 4);
  assert.ok(distance(unit(b, 'ce').pos[5], b.pack.places['San Fiorano']) < 3);
  assert.ok(unit(b, 'hr').pos[6][0] < unit(b, 'ne').pos[6][0]);
});
test('seven riders enter Codogno and only the escort stays in the search', () => {
  const b = studies.get('codogno-square');
  const fr = b.pack.orderOfBattle.sides[0].units;
  assert.equal(fr.find(u => u.id === 'es').people, 6);
  assert.ok(unit(b, 'lh').pos[3] && !unit(b, 'lh').pos[4] && unit(b, 'es').pos[5]);
  assert.ok(unit(b, 'cb').pos[4][0] < 0 && unit(b, 'pt').pos[4][0] > 0);
  assert.ok(!unit(b, 'pt').pos[6] && unit(b, 'me').pos[6] && unit(b, 'lt').pos[6]);
});

test('the 500 horse leave the Lodi road and the two formations approach from separate roads', () => {
  const b = studies.get('lodi-road');
  assert.equal(b.pack.orderOfBattle.sides[0].units.find(u => u.id === 'ki').people, 500);
  assert.ok(distance(unit(b, 'ki').pos[4], b.pack.places['Sant’Angelo']) < 2);
  assert.ok(distance(unit(b, 'bl').pos[1], b.pack.places.Crema) < 2);
  assert.ok(distance(unit(b, 'da').pos[4], b.pack.places.Secugnago) < 2);
  assert.ok(unit(b, 'au').pos[6][0] < unit(b, 'da').pos[6][0]);
  assert.ok(unit(b, 'jo').pos[6][0] > unit(b, 'da').pos[6][0]);
});
test('the five grenadiers enter Lodi as the stores cross ahead of the last battalion', () => {
  const b = studies.get('lodi-gates');
  const wall = b.pack.orderOfBattle.sides[0].units.find(u => u.id === 'wa');
  assert.equal(wall.roster.length, 5);
  assert.equal(wall.people, 5);
  assert.ok(unit(b, 'wa').pos[3][1] < b.pack.places['Wall party'][1]);
  assert.ok(unit(b, 'tr').pos[3][1] < -54 && unit(b, 'ro').pos[3][1] > -33);
  assert.ok(unit(b, 'ro').pos[5][1] < -54);
  assert.ok(distance(unit(b, 'ln').pos[6], b.pack.places['San Francesco']) < 3);
});

test('the 2nd Carabiniers head the bridge column and a detachment wades from the sandbank', () => {
  const b = studies.get('lodi');
  const { terrain, places, scenes } = b.pack;
  const [bridge] = terrain.bridges;
  assert.equal(bridgeType(bridge, 5), 'timber');
  assert.equal(terrain.islands[0][4], 'sand');
  assert.ok(landDepth(terrain, ...unit(b, 'sk').pos[6]) > 0);
  assert.ok(landDepth(terrain, ...places['Shallow channel']) < 0);
  assert.ok(passes(scenes[7].paths.sk, places['Shallow channel']));
  assert.ok(unit(b, 'dp').pos[6][1] < unit(b, 'gr').pos[6][1]);
  assert.ok(!unit(b, 'ba').pos[8] && unit(b, 'ms').pos[8][1] > 0);
  assert.ok(unit(b, 'ms').pos[9][1] < 0);
});
test('the Lodi cavalry marker follows Ordener across the ford after the supporting infantry deploy', () => {
  const b = studies.get('lodi-flanks');
  const p = b.pack.places;
  assert.ok(passes(b.pack.scenes[4].paths.or, p['Mozzanica ford']));
  assert.ok(passes(b.pack.scenes[6].paths.be, p['Mozzanica ford']));
  assert.ok(passes(b.pack.scenes[6].paths.ru, p['Rusca’s crossing']));
  assert.ok(unit(b, 'ce').pos[5][0] > unit(b, 'jo').pos[5][0]);
  assert.ok(unit(b, 'cp').pos[7][0] < unit(b, 'cp').pos[6][0]);
  assert.ok(distance(unit(b, 'au').pos[8], p['Left bank exit']) < 2);
});

test('Borghetto keeps the ford open while the wooden span is cut and restores the deck before Dallemagne crosses', () => {
  const b = studies.get('borghetto');
  const { places, terrain, scenes } = b.pack;
  const span = terrain.bridges[0];
  assert.equal(bridgeType(span, 4), 'timber');
  assert.ok(passes(scenes[4].paths.we, places['Wooden bridge']));
  assert.equal(bridgeType(span, 5), 'broken');
  assert.ok(passes(scenes[5].paths.ga, places['Gardanne’s ford']));
  assert.equal(bridgeType(span, 6), 'timber');
  assert.ok(passes(scenes[6].paths.gu, places['Wooden bridge']));
  assert.ok(passes(scenes[7].paths.da, places['Wooden bridge']));
  assert.ok(unit(b, 'ga').pos[8][1] > places['Scaliger castle'][1]);
  assert.ok(unit(b, 'jo').pos[10][1] < places.Valeggio[1]);
});
test('Liptay leaves Peschiera by four roads while Colli separates his horse from his guns', () => {
  const b = studies.get('valeggio');
  const p = b.pack.places;
  for (const [id, town] of [['la', 'Lazise'], ['cl', 'Colà'], ['sa', 'Sandrà']]) {
    assert.ok(distance(unit(b, id).pos[7], p[town]) < 4);
  }
  assert.ok(distance(unit(b, 'li').pos[8], p.Castelnuovo) < 6);
  assert.ok(distance(unit(b, 'in').pos[8], p['Towards Mantua']) < 4);
  assert.ok(distance(unit(b, 'co').pos[8], p.Villafranca) < 5);
  assert.ok(passes(b.pack.scenes[9].paths.sb, p['Adige ferry']));
});

test('the Mantua sector return balances without counting the San Giorgio guard a second time', () => {
  const b = studies.get('mantua-posts');
  const side = b.pack.orderOfBattle.sides[1];
  const strength = (id) => side.units.find(u => u.id === id).people;
  assert.equal(side.people, 13753);
  assert.equal(['ro', 'vu', 'sa', 'ru', 'st'].reduce((sum, id) => sum + strength(id), 0), 12345);
  assert.equal(side.units.reduce((sum, u) => sum + (u.people || 0), 0), side.people);
  assert.equal(strength('po'), undefined);
  assert.equal(strength('fl'), 66);
  assert.equal(strength('hq'), 111);
  const { places, terrain, scenes } = b.pack;
  assert.ok(passes(scenes[5].paths.po, places.Drawbridge));
  for (const bridge of terrain.bridges.slice(1, 3)) {
    assert.equal(bridgeType(bridge, 5), 'timber');
    assert.equal(bridgeType(bridge, 6), 'broken');
  }
  assert.ok(unit(b, 'da').pos[6][0] > places.Drawbridge[0]);
  assert.ok(unit(b, 'da').pos[7][0] > places['Village gate'][0]);
});
test('the mill bridges are restored while Pietole remains broken and San Giorgio is closed', () => {
  const b = studies.get('cerese');
  const { places, terrain, scenes } = b.pack;
  const bridges = terrain.bridges;
  for (const bridge of bridges.slice(5, 7)) {
    assert.equal(bridgeType(bridge, 3), 'timber');
    assert.equal(bridgeType(bridge, 4), 'broken');
    assert.equal(bridgeType(bridge, 5), 'timber');
  }
  for (const p of ['Mill bridge', 'Inner mill bridge']) assert.ok(passes(scenes[5].paths.sc, places[p]));
  assert.equal(bridgeType(bridges[2], 2), 'timber');
  assert.equal(bridgeType(bridges[2], 7), 'absent');
  assert.ok(scenes.every((s, i) => bridgeType(bridges[7], i) === 'broken'));
});

test('the Porto sortie brings the loads in before the guard, under cover of the upper lake boats', () => {
  const b = studies.get('porto-sortie');
  const p = b.pack.places;
  assert.ok(unit(b, 'wa').pos[5][1] > p['Citadel gate'][1]);
  assert.ok(unit(b, 'pe').pos[5][1] < p['Citadel gate'][1]);
  assert.ok(passes(b.pack.scenes[6].paths.pe, p['Citadel gate']));
  assert.ok(unit(b, 'sl').pos[4][0] < p['Upper quay'][0]);
});
test('the three columns outside Pradella remain in action after the parties from Migliaretto return', () => {
  const b = studies.get('pradella');
  assert.ok(unit(b, 'rt').pos[1][1] > b.pack.places['Mill bridge'][1]);
  assert.ok(unit(b, 'rt').pos[5][1] < 0 && unit(b, 'ca').pos[5][1] < 0);
  for (const id of ['fe', 'iv', 'me']) {
    assert.ok(unit(b, id).pos[5][0] < b.pack.places['Pradella road'][0]);
    assert.ok(unit(b, id).pos[7][0] >= b.pack.places.Hornwork[0]);
  }
});

test('the cancelled landing at Migliaretto precedes the new bridge and the advance along both dykes', () => {
  const b = studies.get('migliaretto');
  const { terrain, places, scenes } = b.pack;
  const span = terrain.bridges.at(-1);
  assert.equal(bridgeType(span, 0), 'broken');
  assert.equal(bridgeType(span, 2), 'pontoon');
  assert.ok(unit(b, 'ld').pos[0] && !unit(b, 'ld').pos[1]);
  assert.ok(passes(scenes[3].paths.mu, places['Pietole cut']));
  assert.ok(passes(scenes[3].paths.da, places['Inner bridge']));
  assert.ok(unit(b, 'gi').pos[3][0] > places['Mill island'][0]);
  assert.ok(passes(scenes[5].paths.da, places.Palisades));
  assert.ok(terrain.earthworks.some(([first]) => first === 8));
});
test('the withdrawal leaves the first parallel empty before the patrol enters', () => {
  const b = studies.get('mantua');
  const { places, scenes } = b.pack;
  assert.ok(unit(b, 'gt').pos[8][1] < unit(b, 'gt').pos[7][1]);
  assert.ok(unit(b, 'no').pos[10][0] < 0);
  assert.ok(passes(scenes[11].paths.ch, places['Molino Cerese']));
  assert.ok(passes(scenes[11].paths.gu, places['Molino Cerese']));
  assert.ok(!unit(b, 'pa').pos[11] && distance(unit(b, 'pa').pos[12], places['French parallel']) < 2);
  assert.ok(unit(b, 'se').pos[12][0] < -120);
});
test('the two northern brigades use Goito and the southern convoy crosses the Oglio at Marcaria', () => {
  const b = studies.get('marcaria');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[2].paths.pe, places['Goito bridge']));
  assert.ok(passes(scenes[3].paths.da, places['Goito bridge']));
  assert.ok(passes(scenes[5].paths.wa, places['Oglio bridge']));
  assert.ok(unit(b, 'se').pos[7][0] < places['Oglio bridge'][0]);
  assert.ok(distance(unit(b, 'kl').pos[6], places['Reserve park']) < 5);
});

test('Guieu holds at Salò while Ott goes south and the relief reaches the two guns', () => {
  const b = studies.get('salo');
  const { places } = b.pack;
  assert.ok(distance(unit(b, 'gu').pos[6], places['Old refuge']) < 3);
  assert.ok(distance(unit(b, 'ot').pos[6], places['Ponte San Marco']) < 3);
  assert.ok(distance(unit(b, 'sq').pos[8], places['Gun position']) < 3);
  assert.ok(distance(unit(b, 'la').pos[9], places.Sirmione) < 3);
});
test('at Brescia the right party reaches the fair while the gate party bars the exit', () => {
  const b = studies.get('brescia-1796');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[2].paths.de, places['Porta Pile']));
  assert.ok(distance(unit(b, 'de').pos[3], places['Bergamo gate']) < 4);
  assert.ok(distance(unit(b, 'st').pos[3], places['Campo Fiera']) < 7);
  assert.ok(unit(b, 'le').pos[2][0] > places['East gate'][0]);
  assert.ok(!unit(b, 'in').pos[4]);
});
test('Despinoy places Bertin on the heights before Frontin and Dallemagne enter Lonato', () => {
  const b = studies.get('lonato-july');
  const { places } = b.pack;
  assert.ok(distance(unit(b, 'gr').pos[1], places['Lonato heights']) < 3);
  assert.ok(unit(b, 'be').pos[3][1] < -20);
  assert.ok(unit(b, 'da').pos[3][0] > 40);
  assert.ok(unit(b, 'fr').pos[4][0] < unit(b, 'da').pos[4][0]);
  assert.ok(distance(unit(b, 'da').pos[5], places.Lonato) < 4);
  assert.ok(distance(unit(b, 'ot').pos[7], places['Ponte San Marco']) < 4);
});

test('at Lonato the 18th Light falls back before the 18th and 32nd Line advance from the west', () => {
  const b = studies.get('lonato');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[1].paths.li, places['Fossa Lonata']));
  assert.ok(unit(b, 'li').pos[1][0] < places['Fossa Lonata'][0]);
  for (const id of ['ei', 'ra']) {
    assert.ok(unit(b, id).pos[3][0] < -35);
    assert.ok(unit(b, id).pos[5][0] > places['West gate'][0]);
  }
  assert.ok(distance(unit(b, 'gu').pos[5], places['Lost guns']) < 2);
  assert.ok(unit(b, 'dr').pos[5][0] > unit(b, 'gu').pos[5][0]);
});
test('Reuss reaches the bay after Ocskay is cut off and Malcamp takes men back to Sirmione', () => {
  const b = studies.get('desenzano');
  const { places } = b.pack;
  assert.ok(!unit(b, 'oc').pos[3] && unit(b, 'oc').pos[2]);
  assert.ok(distance(unit(b, 're').pos[3], places.Desenzano) < 4);
  assert.ok(distance(unit(b, 'fl').pos[4], places['Landing place']) < 8);
  assert.ok(distance(unit(b, 'fl').pos[5], places.Sirmione) < 12);
  assert.ok(distance(unit(b, 're').pos[6], places.Gavardo) < 9);
});
test('Guieu reaches the park before the two entries of Dallemagne into Gavardo', () => {
  const b = studies.get('gavardo');
  const { places } = b.pack;
  assert.ok(distance(unit(b, 'gu').pos[2], places['Artillery park']) < 6);
  const entry = unit(b, 'da').pos.map(point => distance(point, places.Gavardo) < 6);
  assert.deepEqual(entry, [false, false, false, true, false, true, false, false]);
  assert.ok(distance(unit(b, 'es').pos[6], places.Gavardo) < 3);
});
test('only the survivors cross at the ford while Knorr turns back to meet Devins', () => {
  const b = studies.get('vobarno');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[4].paths.fo, places['Chiese ford']));
  assert.ok(passes(scenes[5].paths.kn, places['Gavardo bridge']));
  assert.ok(distance(unit(b, 'kn').pos[5], places.Gavardo) < 4);
  assert.ok(unit(b, 'fo').pos[5][1] < places.Sabbio[1]);
});
test('Knorr reaches Ponte San Marco before the envoy arrives in Lonato', () => {
  const b = studies.get('lonato-surrender');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[1].paths.kn, places['Gavardo bridge']));
  assert.ok(passes(scenes[2].paths.po, places['Chiese bridge']));
  assert.ok(distance(unit(b, 'kn').pos[2], places['Ponte San Marco']) < 4);
  assert.ok(!unit(b, 'en').pos[2] && distance(unit(b, 'en').pos[3], places.Lonato) < 3);
  assert.ok(unit(b, 'pt').pos[5] && !unit(b, 'kn').pos[5]);
});

test('the two parties leaving Castiglione divide before Robert goes round and Augereau takes the bridge', () => {
  const b = studies.get('castiglione-august');
  const { places, scenes } = b.pack;
  assert.ok(distance(unit(b, 'va').pos[0], places.Montichiari) < 6);
  assert.ok(distance(unit(b, 'vg').pos[0], places['Ponte San Marco road']) < 6);
  assert.ok(distance(unit(b, 'ro').pos[1], places.Grole) < 5);
  assert.ok(distance(unit(b, 've').pos[3], places.Castle) < 4);
  assert.ok(passes(scenes[4].paths.au, places.Drawbridge));
  assert.ok(!unit(b, 'ki').pos[5] && unit(b, 'ki').pos[6]);
});
test('the redoubt falls before the Austrian second line turns to face Fiorella', () => {
  const b = studies.get('castiglione');
  const { places } = b.pack;
  assert.ok(distance(unit(b, 've').pos[4], places['Monte Medolano']) < 3);
  assert.ok(distance(unit(b, 'fi').pos[4], places.Guidizzolo) < 6);
  assert.ok(unit(b, 'se').pos[5][1] > unit(b, 'se').pos[4][1] + 15);
  assert.ok(unit(b, 'ri').pos[1][1] < 0 && unit(b, 'ri').pos[5][1] > 0);
  assert.ok(distance(unit(b, 'le').pos[8], places['Tower of Solferino']) < 4);
});
test('Marmont’s artillery passes the defile and the two flanks meet near San Cassiano', () => {
  const b = studies.get('monte-medolano');
  const { places, scenes } = b.pack;
  for (const id of ['ar', 'ot']) assert.ok(passes(scenes[1].paths[id], places['The defile']));
  assert.ok(distance(unit(b, 've').pos[4], places.Redoubt) < 3);
  assert.ok(distance(unit(b, 'be').pos[4], places['San Cassiano']) < 11);
  assert.ok(distance(unit(b, 'fi').pos[4], places.Guidizzolo) < 4);
});
test('Schubirz crosses last at Borghetto and only then is the bridge broken', () => {
  const b = studies.get('borghetto-retreat');
  const { places, scenes, terrain } = b.pack;
  for (const [i, id] of [[3, 'ce'], [3, 'lt'], [4, 'ri'], [4, 'sc'], [5, 'we'], [6, 'hu']]) {
    assert.ok(passes(scenes[i].paths[id], places['Borghetto bridge']));
    assert.equal(bridgeType(terrain.bridges[0], i), 'timber');
  }
  assert.equal(bridgeType(terrain.bridges[0], 7), 'broken');
  assert.ok(passes(scenes[7].paths.me, places['Goito bridge']));
});

test('Vaubois comes by the lakes while Victor and Rampon enter Rovereto separately', () => {
  const b = studies.get('rovereto');
  const { places, scenes, terrain } = b.pack;
  assert.equal(terrain.lakes.length, 2);
  assert.ok(isVessel(unit(b, 'bt').icon));
  assert.ok(passes(scenes[0].paths.va, [-82, -32]));
  assert.equal(unit(b, 'na').people, 1011);
  assert.equal(unit(b, 'pr').people, 1700);
  assert.ok(passes(scenes[8].paths.ra, [16, -29]));
  assert.ok(passes(scenes[8].paths.vi, [24, -29]));
  assert.ok(unit(b, 'va').pos[8][0] < places.Adige[0]);
});

test('At Calliano the Preiss battalions leave the highway before the camp is reached', () => {
  const b = studies.get('calliano');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[3].paths.co, places['The wall']));
  assert.ok(passes(scenes[3].paths.pr, places['Track to Beseno']));
  assert.ok(distance(unit(b, 'pr').pos[3], places['Castel Beseno']) < 5);
  assert.ok(passes(scenes[4].paths.co, places.Calliano));
  assert.equal(unit(b, 'sp').people + unit(b, 'vu').people, 4800);
});

test('The 25th at Lavis uses the beams while the mounted party fords the Avisio', () => {
  const b = studies.get('lavis');
  const { places, scenes, terrain, orderOfBattle } = b.pack;
  assert.equal(bridgeType(terrain.bridges[0], 3), 'covered-beams');
  assert.ok(passes(scenes[3].paths.da, places['Avisio bridge']));
  assert.ok(passes(scenes[3].paths.mu, places['Cavalry ford']));
  assert.equal(orderOfBattle.verification.units.mu.commanders[0].rating, 'disputed');
  assert.ok(unit(b, 'va').pos[5][1] > places['Avisio bridge'][1]);
  assert.ok(unit(b, 'da').pos[5][1] < places['Avisio bridge'][1]);
});

test('The Valsorda and Pergine marches meet and leave Vaubois at Lavis', () => {
  const b = studies.get('brenta');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[2].paths.au, places.Valsorda));
  assert.ok(passes(scenes[2].paths.ma, places.Pergine));
  assert.ok(distance(unit(b, 'va').pos.at(-1), places.Lavis) < 2);
  assert.ok(distance(unit(b, 'ma').pos.at(-1), places.Cismon) < 6);
});

test('The 4th detaches a river party before the pursuit beyond Covolo', () => {
  const b = studies.get('primolano');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[3].paths.de, places['Ford of the 4th']));
  assert.ok(distance(unit(b, 'de').pos[3], places['Opposite heights']) < 3);
  assert.ok(passes(scenes[4].paths.dr, places['Gate on the road']));
  assert.ok(unit(b, 'dr').pos[5][1] > unit(b, 'ga').pos[5][1]);
});

test('Bassano keeps the two advanced posts distinct from the camp', () => {
  const b = studies.get('bassano');
  const { places } = b.pack;
  assert.ok(distance(unit(b, 're').pos[0], places.Campolongo) < 3);
  assert.ok(distance(unit(b, 'ba').pos[0], places.Solagna) < 3);
  assert.equal(unit(b, 'se').people, 2307);
  assert.equal(unit(b, 'ba').people, 1817);
  assert.equal(unit(b, 'qu').people, undefined);
  assert.ok(unit(b, 'fo').pos[4][0] < places['Ponte Vecchio'][0]);
  assert.ok(unit(b, 'fo').pos[5][0] > places['Ponte Vecchio'][0]);
});

test('At Bassano the Austrian sortie returns before the 4th Line crosses', () => {
  const b = studies.get('ponte-vecchio');
  const { places, scenes, terrain } = b.pack;
  assert.equal(bridgeType(terrain.bridges[0], 0), 'covered');
  for (const [i, id] of [[1, 'fi'], [2, 'fi'], [3, 'fo'], [4, 'ma']])
    assert.ok(passes(scenes[i].paths[id], places['Ponte Vecchio']));
  assert.ok(unit(b, 'fi').pos[1][0] < places['Ponte Vecchio'][0]);
  assert.ok(unit(b, 'fi').pos[2][0] > places['Ponte Vecchio'][0]);
  assert.ok(unit(b, 'tr').pos[3][1] < unit(b, 'tr').pos[2][1]);
  assert.ok(unit(b, 'ta').pos[6][0] > unit(b, 'tr').pos[6][0]);
});

test('Pijon reaches the Menago before Victor and Ott reopens the Cerea road', () => {
  const b = studies.get('cerea');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[0].paths.pi, places['Ronco ferry']));
  assert.ok(passes(scenes[1].paths.pi, places.Roverchiara));
  assert.ok(distance(unit(b, 'pi').pos[3], places['Menago bridge']) < 4);
  assert.ok(distance(unit(b, 'vi').pos[3], places['Menago bridge']) > 35);
  assert.ok(passes(scenes[6].paths.wu, places['Menago bridge']));
  assert.ok(passes(scenes[7].paths.wu, places.Sanguinetto));
});

test('Juch releases the Cerea prisoners separately before the garrison leaves Legnago', () => {
  const b = studies.get('legnago');
  const { scenes, places } = b.pack;
  assert.equal(unit(b, 'of').people + unit(b, 'pr').people, 736);
  assert.ok(passes(scenes[2].paths.of, places['Mantua gate']));
  assert.ok(passes(scenes[5].paths.pr, places['Mantua gate']));
  assert.ok(passes(scenes[6].paths.ga, places.Bridge));
  assert.ok(passes(scenes[6].paths.ga, places['Porto exit']));
});

test('Wurmser uses Villimpenta and Vogel reaches the rear before Charton forms square', () => {
  const b = studies.get('castellaro');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[1].paths.wu, places.Villimpenta));
  assert.ok(passes(scenes[1].paths.wu, places['Lower bridge']));
  assert.ok(passes(scenes[2].paths.wu, places.Roncoferraro));
  assert.equal(unit(b, 'fu').people, 2484);
  assert.ok(distance(unit(b, 'vo').pos[5], places['Retreat road']) < 2);
  assert.deepEqual(scenes[6].squares, ['ct']);
  assert.ok(!unit(b, 'ct').pos[7]);
});

test('Sahuguet keeps a bridge guard while two roads come under attack', () => {
  const b = studies.get('castellaro-roads');
  const { scenes, places } = b.pack;
  assert.equal(unit(b, 'br').people, 200);
  assert.equal(unit(b, 'ad').people, 80);
  assert.equal(unit(b, 'dg').people, 250);
  assert.ok(passes(scenes[3].paths.st, places['Left road']));
  assert.ok(passes(scenes[3].paths.ct, places['Right road']));
  assert.ok(passes(scenes[7].paths.ev, places.Junction));
  assert.deepEqual(unit(b, 'br').pos[7], unit(b, 'br').pos[0]);
});

test('Ott leaves Mantua by the mills while the 20th Dragoons arrive later', () => {
  const b = studies.get('due-castelli');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[3].paths.ot, places['Mills causeway']));
  assert.ok(passes(scenes[4].paths.ot, places['La Favorita']));
  assert.ok(!unit(b, 'ki').pos[4] && unit(b, 'ki').pos[5]);
  assert.deepEqual(unit(b, 'gu').pos[0], unit(b, 'gu').pos[7]);
});

test('Victor blocks San Giorgio before the retreat through Porto and the boat rescue', () => {
  const b = studies.get('san-giorgio');
  const { scenes, places } = b.pack;
  assert.equal(b.sides[1].people, 7915 + 2452);
  assert.equal(unit(b, 'ar').separate, true);
  assert.match(unit(b, 'pi').name, /18th Light/);
  assert.match(unit(b, 'vi').name, /18th Line/);
  assert.ok(passes(scenes[6].paths.pi, places['Villanova Maiardina']));
  assert.ok(passes(scenes[8].paths.ch, places['Eastern gate']));
  assert.ok(passes(scenes[11].paths.wf, places['Citadel gate']));
  assert.ok(passes(scenes[12].paths.bt, places['Fortress boats']));
  assert.ok(passes(scenes[13].paths.ot, places['Citadel gate']));
  assert.deepEqual(unit(b, 'vi').pos[14].slice(0, 2), places['San Giorgio']);
});

test('the old bed and the main Brenta channel lose their boat bridges separately', () => {
  const b = studies.get('fontaniva');
  const { terrain, scenes, places } = b.pack;
  const types = (step) => terrain.bridges.map((span) => bridgeType(span, step));
  assert.deepEqual(types(0), ['pontoon', 'pontoon']);
  assert.deepEqual(types(1), ['absent', 'pontoon']);
  assert.ok(passes(scenes[3].paths.sp, places['Old bed ford']));
  assert.ok(passes(scenes[5].paths.hu, places['Cavalry ford']));
  assert.deepEqual(types(7), ['absent', 'absent']);
  assert.deepEqual(types(8), ['pontoon', 'pontoon']);
  assert.ok(passes(scenes[8].paths.pr, places['Eastern bridge']));
});

test('Bon clears Nove after the French advance has gone on to Angarano', () => {
  const b = studies.get('nove');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[1].paths.lt, places.Nove));
  assert.ok(unit(b, 'lt').pos[3][1] < 0);
  assert.equal(unit(b, 'no').people, 600);
  assert.ok(!unit(b, 'no').pos[5]);
  assert.ok(passes(scenes[5].paths.ba, places['North exit']));
});

test('the rear guard at Bassano returns at the head of the Fontaniva column', () => {
  const b = studies.get('bassano-november');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[0].paths.le, places['Ponte Vecchio']));
  assert.ok(unit(b, 'le').pos[3][0] > unit(b, 'du').pos[3][0]);
  assert.ok(passes(scenes[5].paths.au, places.Nove));
  assert.ok(passes(scenes[8].paths.pr, places['Eastern bridge']));
  assert.ok(passes(scenes[9].paths.al, places.Vicenza));
});

test('the battalion from Cadine can still use the Trento bridge after San Michele burns', () => {
  const { scenes, terrain, places } = studies.get('cembra').pack;
  assert.equal(bridgeType(terrain.bridges[0], 2), 'broken');
  assert.equal(bridgeType(terrain.bridges[2], 7), 'timber');
  assert.ok(passes(scenes[7].paths.ca, places['Trento bridge']));
  assert.equal(bridgeType(terrain.bridges[2], 8), 'broken');
});

test('the party in trouble at Mori crosses only after the beam is laid', () => {
  const { scenes, terrain, places } = studies.get('calliano-november').pack;
  assert.equal(bridgeType(terrain.bridges[1], 3), 'pontoon');
  assert.equal(bridgeType(terrain.bridges[1], 4), 'broken');
  assert.equal(bridgeType(terrain.bridges[1], 5), 'beams');
  for (const id of ['ga', 'su']) assert.ok(passes(scenes[5].paths[id], places['Below Mori']));
});

test('the pursuit crosses the Fibbio but stops at the stone bridge until the night', () => {
  const { scenes, places, terrain } = studies.get('san-martino').pack;
  assert.ok(passes(scenes[3].paths.li, places['Fibbio bridge']));
  assert.equal(bridgeType(terrain.bridges[1], 4), 'stone');
  assert.ok(scenes[4].paths.li.every(([, x]) => x < places['Vago bridge'][0]));
  assert.ok(passes(scenes[6].paths.li, places['Vago bridge']));
});

test('at Caldiero Dupuy turns Colognola before the arrival of the three columns', () => {
  const b = studies.get('caldiero');
  const { scenes, places } = b.pack;
  const path = scenes[2].paths.du;
  assert.ok(passes(path, places['Heights of Colognola']));
  assert.deepEqual(path.at(-1).slice(1), places.Colognola);
  assert.ok(passes(scenes[2].paths.la, places['Monte Zovo']));
  for (const id of ['br', 'sc', 'pr']) {
    assert.ok(!unit(b, id).pos[4]);
    assert.ok(unit(b, id).pos[5]);
  }
  assert.ok(passes(scenes[9].paths.ga, places['La Rotta']));
});

test('the 75th deploys before covering the retirement over the Illasi', () => {
  const b = studies.get('caldiero');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[9].paths.ro, places['Rally ground']));
  const arrival = id => scenes[10].paths[id].find(([, x, z]) => x === places['Illasi bridge'][0] && z === places['Illasi bridge'][1])[0];
  for (const id of ['au', 'vn', 'du', 'la']) assert.ok(arrival(id) < arrival('ro'));
});

test('the 51st crosses by raft before the bridge at Ronco opens, then only the 18th Line comes back', () => {
  const b = studies.get('ronco');
  const { terrain, places, scenes } = b.pack;
  assert.equal(bridgeType(terrain.bridges[0], 1), 'absent');
  assert.ok(passes(scenes[1].paths.fi, places['Raft passage']));
  assert.equal(bridgeType(terrain.bridges[0], 2), 'pontoon');
  assert.ok(passes(scenes[4].paths.ma, places['Zerpa bend']));
  for (const id of ['ln', 'li']) assert.ok(passes(scenes[4].paths[id], places['Boat bridge']));
  assert.ok(passes(scenes[5].paths.ln, places['Boat bridge']));
  assert.ok(unit(b, 'li').pos[5][0] > places['Chiave Nova'][0]);
});

test('the two roads at Bova and the return from Porcile stay distinct', () => {
  const b = studies.get('porcile');
  const { places, scenes } = b.pack;
  assert.ok(passes(scenes[2].paths.fl, places.Bova));
  assert.ok(passes(scenes[4].paths.gd, places.Porcile));
  assert.ok(passes(scenes[5].paths.gd, places['Ronco bridge']));
  assert.ok(passes(scenes[6].paths.gd, places['Ronco bridge']));
  assert.ok(passes(scenes[7].paths.gr, places.Reeds));
  assert.equal(unit(b, 'dr').people, 20);
  for (const id of ['dr', 'at']) assert.ok(passes(scenes[11].paths[id], places.Porcile));
});

test('Guieu enters from the east after the headquarters party falls back on the western bank', () => {
  const b = studies.get('arcole-bridge');
  const { scenes, places } = b.pack;
  assert.ok(passes(scenes[6].paths.hq, places.Drain));
  assert.ok(passes(scenes[7].paths.br, places['Timber bridge']));
  assert.ok(!unit(b, 'hq').pos[8]);
  for (const id of ['ri', 'le']) {
    assert.ok(scenes[9].paths[id].every(([, x]) => x > 0));
    assert.ok(unit(b, id).pos[10][1] > 100);
  }
  assert.ok(passes(scenes[9].paths.ri, places.Arcole));
});

test('the wading party returns before the lower bridge opens and Ronco is repaired separately', () => {
  const b = studies.get('alpone');
  const { scenes, places, terrain } = b.pack;
  const [main, lower] = terrain.bridges;
  assert.equal(bridgeType(lower, 3), 'absent');
  assert.ok(passes(scenes[3].paths.wa, places['Far bank']));
  assert.deepEqual(scenes[3].paths.wa.at(-1).slice(1), places['Near bank']);
  assert.equal(bridgeType(lower, 4), 'pontoon');
  assert.equal(bridgeType(main, 5), 'broken');
  assert.equal(bridgeType(main, 6), 'pontoon');
  assert.ok(passes(scenes[6].paths.vi, places['Adige bridge']));
  for (const i of [7, 9, 10]) assert.ok(passes(scenes[i].paths.vi, places['Four pontoons']));
  assert.equal(unit(b, 'gu').people, 25);
});

test('Arcole joins all four close views and preserves the order of the first and last crossings', () => {
  const b = studies.get('arcole');
  const { scenes, places, terrain, related } = b.pack;
  for (const id of ['arcole-bridge', 'porcile', 'ronco', 'alpone']) {
    assert.ok(related.includes(id));
    assert.ok(studies.get(id).pack.related.includes('arcole'));
  }
  assert.ok(passes(scenes[2].paths.bg, places['Villanova bridge']));
  assert.ok(passes(scenes[3].paths.gi, places['Albaredo ferry']));
  assert.ok(passes(scenes[5].paths.gi, places.Arcole));
  assert.equal(bridgeType(terrain.bridges[2], 9), 'pontoon');
  assert.equal(bridgeType(terrain.bridges[0], 9), 'broken');
  for (const i of [10, 11, 13]) assert.ok(passes(scenes[i].paths.au, places['Lower bridge']));
  assert.ok(passes(scenes[12].paths.ga, places.Junction));
  assert.ok(passes(scenes[15].paths.ga, places['Arcole bridge']));
  assert.ok(passes(scenes[16].paths.de, places['East end']));
  assert.equal(unit(b, 'es').people, 25);
});

test('Colaud and Lefebvre reach opposite banks before the march on Uckerath', () => {
  const b = studies.get('siegburg');
  const { scenes, places } = b.pack;
  const fords = scenes[1].paths;
  assert(passes(fords.co, places['Meindorf ford']));
  assert(passes(fords.me, places['Menden ford']));
  assert(passes(scenes[2].paths.le, places['Lower Agger']));
  assert(passes(scenes[2].paths.lo, places['Lohmar passage']));
  assert(unit(b, 'co').pos[6][1] > places.Hennef[1]);
  assert(unit(b, 'le').pos[6][1] < places.Happerschoß[1]);
  for (const id of ['le', 'lo'])
    assert(passes(scenes[7].paths[id], places['Blankenberg passage']));
});

test('Gottesheim joins short of the pass while Finke reaches the Neustadt crossing', () => {
  const b = studies.get('kircheib-june');
  const { places } = b.pack;
  for (const id of ['ki', 'go']) assert(unit(b, id).pos[3][0] > places.Pass[0]);
  assert(unit(b, 'fr').pos[3][0] < places.Pass[0]);
  assert(unit(b, 'fi').pos[3][1] > places['Neustadt bridge'][1]);
  assert(unit(b, 'fi').pos[4][1] < places['Neustadt bridge'][1]);
  assert.deepEqual(unit(b, 'go').pos[5].slice(0, 2), places.Wissen.slice(0, 2));
});

test('Altenkirchen follows the printed column list and separates the two mounted attacks', () => {
  const b = studies.get('altenkirchen');
  const troops = b.pack.orderOfBattle.sides[0].units;
  const roster = (id) => troops.find((u) => u.id === id).roster.map((r) => r.name);
  assert.deepEqual(roster('ce').slice(0, 2), ['83rd Line', '105th Line']);
  for (const id of ['so', 'br']) assert(roster(id).includes('25th Light'));
  assert.deepEqual(roster('ca'), ['1st Chasseurs', '6th Chasseurs', '9th Chasseurs']);
  const { scenes, places } = studies.get('wied-bridge').pack;
  for (const [index, id] of [[2, 'le'], [3, 'ca'], [4, 'gr']])
    assert(passes(scenes[index].paths[id], places['Wied bridge']));
  const charge = scenes[4].paths.ca;
  assert(charge.some(([, , z]) => z > charge.at(-1)[2] + 20));
  assert(passes(scenes[5].paths.bu, places.Almersbach));
  assert(passes(scenes[6].paths.ca, places['Eastern shoulder']));
});

test('Grenier crosses in boats a day before the army bridge is ready at Neuwied', () => {
  const b = studies.get('neuwied-june');
  const { scenes, places, terrain } = b.pack;
  const bridge = terrain.bridges[0];
  assert.equal(bridgeType(bridge, 3), 'absent');
  assert.equal(bridgeType(bridge, 4), 'pontoon');
  assert(passes(scenes[3].paths.gr, places['Neuwied passage']));
  assert(passes(scenes[3].paths.lt, places['Leutesdorf passage']));
  for (const id of ['be', 'ch', 'rs']) {
    const path = scenes[6].paths[id];
    assert(passes(path, bridge.slice(0, 2)));
    assert(passes(path, bridge.slice(2, 4)));
  }
  assert(unit(b, 'bo').pos[7][0] < places.Vallendar[0] + 10);
  assert(unit(b, 'rs').pos[7][0] > places.Hadamar[0]);
});

test('Wetzlar keeps the abbey assaults apart from the attack along the Dill', () => {
  const b = studies.get('wetzlar');
  const abbey = b.pack.places['Altenberg Abbey'];
  assert.deepEqual(unit(b, 'ri').pos[3].slice(0, 2), abbey.slice(0, 2));
  assert.deepEqual(unit(b, 'sr').pos[7].slice(0, 2), abbey.slice(0, 2));
  assert.equal(b.pack.orderOfBattle.verification.nafziger.coverage, 'direct');
  const close = studies.get('altenstaedten');
  const { places, scenes } = close.pack;
  assert(passes(scenes[1].paths.fl, places['Dill bank']));
  assert(passes(scenes[1].paths.fr, places.Ravine));
  assert(unit(close, 'we').pos[2][1] > places['Altstädten heights'][1]);
  assert.deepEqual(unit(close, 'we').pos[4].slice(0, 2), places['Altstädten heights'].slice(0, 2));
  assert(passes(scenes[4].paths.in, places['Passage through the wood']));
});

test('Soult keeps both squares together until Ney reaches him, apart from Bastoul', () => {
  const b = studies.get('herborn');
  const { scenes } = b.pack;
  for (const scene of scenes.slice(1, 6)) assert.deepEqual(scene.squares, ['a', 'b']);
  assert.equal(scenes[6].squares, undefined);
  assert(unit(b, 'ny').pos[5][0] > 0);
  assert(unit(b, 'bt').pos[5][0] < -100);
  for (const id of ['ca', 'a', 'b'])
    assert(passes(scenes[7].paths[id], [-93, 8]));
});

test('Tirlet restores the Neuwied passage before the rear guard removes its eastern span', () => {
  const b = studies.get('neuwied-rafts');
  const { scenes, terrain, places } = b.pack;
  const [, east, west] = terrain.bridges;
  assert.deepEqual(scenes.map((_, i) => bridgeType(east, i)), [
    'pontoon', 'pontoon', 'broken', 'broken', 'pontoon', 'pontoon', 'pontoon', 'absent'
  ]);
  assert(scenes.every((_, i) => bridgeType(west, i) === 'pontoon'));
  for (const [i, id] of [[4, 'gr'], [4, 'ch'], [5, 'be'], [6, 'ln'], [6, 'ca']]) {
    assert(passes(scenes[i].paths[id], places['Island landing']));
    assert(passes(scenes[i].paths[id], places['West bank']));
  }
});

test('At Uckerath the mounted attack precedes the climb and Mylius stops at Kircheib', () => {
  const b = studies.get('uckerath');
  const { scenes, places, orderOfBattle } = b.pack;
  assert.equal(orderOfBattle.sides[1].people, 14000);
  assert.equal(orderOfBattle.sides[1].estimate, true);
  for (const id of ['cl', 'ri', 'cr']) {
    const charge = scenes[5].paths[id];
    assert(charge.some(([, x]) => x > charge.at(-1)[1] + 10));
  }
  assert(passes(scenes[6].paths.kl, places.Kircheib));
  const summit = ['kl', 'et', 'ni'].map((id) => unit(b, id).pos[7][0]);
  assert(summit[0] > summit[1] && summit[1] > summit[2]);
  assert.deepEqual(unit(b, 'my').pos.at(-1).slice(0, 2), places.Kircheib.slice(0, 2));
});

test('four parties leave the Bras Mabile and three take separate plank crossings', () => {
  const b = atlas.find((b) => b.id === 'erlenkopf');
  const { scenes, terrain } = b.pack;
  for (const id of ['ab', 'il', 'dc', 'mo']) {
    assert.equal(unit(b, id).icon, 'boat');
    assert(passes(scenes[1].paths[id], [-72, 64]));
  }
  assert(passes(scenes[3].paths.dc, [62, -15]));
  for (const [i, id] of ['aa', 'mm', 'up'].entries()) {
    const bridge = terrain.bridges[i];
    assert.equal(bridgeType(bridge, 4), 'beams');
    assert(passes(scenes[4].paths[id], bridge.slice(2, 4)));
  }
  assert(unit(b, 'ft').pos.at(-2)[0] < 0 && unit(b, 'ft').pos.at(-1)[0] > 0);
});

test('Raglowich returns to the disputed work before Condé charges and the bridge train comes down', () => {
  const b = atlas.find((b) => b.id === 'kehl-redoubts');
  const { places, scenes, terrain } = b.pack;
  const work = places['Swabian battery'].slice(0, 2);
  assert.deepEqual(unit(b, 'ra').pos[4].slice(0, 2), work);
  assert.deepEqual(unit(b, 'ri').pos[5].slice(0, 2), work);
  assert(passes(scenes[5].paths.co, [45, 26]));
  assert(passes(scenes[6].paths.tu, [54, -75]));
  const types = (i) => terrain.bridges.slice(0, 4).map((bridge) => bridgeType(bridge, i));
  assert.deepEqual(types(7), ['broken', 'absent', 'absent', 'beams']);
  assert.deepEqual(types(8), ['broken', 'pontoon', 'pontoon', 'pontoon']);
  for (const bridge of terrain.bridges.slice(1, 3)) {
    assert(passes(scenes[8].paths.lo, bridge.slice(2, 4)));
  }
});

test('Beaupuy returns from Gambsheim before crossing after the mounted column at Kehl', () => {
  const b = atlas.find((b) => b.id === 'kehl');
  const { orderOfBattle, places, scenes, terrain } = b.pack;
  const [ferino, beaupuy] = orderOfBattle.sides[0].units;
  assert.deepEqual([ferino.people, beaupuy.people], [15763, 11729]);
  assert.equal(ferino.people + beaupuy.people, orderOfBattle.sides[0].people);
  assert.deepEqual([ferino.roster.length, beaupuy.roster.length], [11, 8]);
  assert.deepEqual(unit(b, 'be').pos[0].slice(0, 2), places.Gambsheim.slice(0, 2));
  assert(ferino.roster.some((u) => u.name === '4th Dragoons'));
  assert(unit(b, 'dr').pos[6][0] > -20);
  assert(unit(b, 'be').pos[7][0] < -45);
  assert.equal(bridgeType(terrain.bridges[0], 7), 'absent');
  assert.equal(bridgeType(terrain.bridges[0], 8), 'pontoon');
  const crossed = (id) => scenes[8].paths[id].find(([, x]) => x === -23)[0];
  assert(crossed('mo') < crossed('be'));
  assert.deepEqual(unit(b, 'la').pos[9].slice(0, 2), places.Neumühl.slice(0, 2));
});

test('the Kork exit and the Bühl detour belong to separate days', () => {
  const b = atlas.find((b) => b.id === 'willstaett');
  const { scenes, terrain, places } = b.pack;
  assert.equal(terrain.hedges.length, 4);
  assert(passes(scenes[1].paths.an, [-50, -36]));
  assert(passes(scenes[6].paths.rv, places['Reserve road']));
  assert(unit(b, 'fe').pos[7][0] < 0);
  assert(passes(scenes[8].paths.fe, [7, 85]));
});
test('the two 10th demi-brigades take different crossings on the Rench', () => {
  const b = atlas.find((b) => b.id === 'renchen');
  const { scenes, terrain } = b.pack;
  assert(passes(scenes[3].paths.li, terrain.bridges[1].slice(2, 4)));
  assert(passes(scenes[6].paths.ss, terrain.bridges[0].slice(2, 4)));
  assert(unit(b, 'fl').pos[5][0] < unit(b, 'fa').pos[5][0]);
  assert(unit(b, 'fr').pos[5][0] > unit(b, 'fa').pos[5][0]);
  assert(unit(b, 'dn').pos.at(-2)[0] < -60);
});

test('the main attack follows Lecourbe and the chasseurs take the Rastatt bridge intact', () => {
  const b = atlas.find((b) => b.id === 'rastatt');
  const { scenes, terrain } = b.pack;
  assert(passes(scenes[0].paths.le, terrain.bridges[0].slice(2, 4)));
  assert(passes(scenes[2].paths.gr, terrain.bridges[1].slice(2, 4)));
  assert(passes(scenes[4].paths.jo, terrain.bridges[2].slice(2, 4)));
  const bridge = terrain.bridges[3];
  assert.equal(bridgeType(bridge, 6), 'timber');
  const time = id => scenes[6].paths[id].find(([, x, z]) => x === bridge[2] && z === bridge[3])[0];
  assert(time('re') < time('ch') && time('ch') < time('dm'));
});

test('on the Alb the 106th goes back through the grenadiers before Lambert crosses', () => {
  const b = atlas.find((b) => b.id === 'rothensol');
  const { scenes, places } = b.pack;
  const reserve = unit(b, 'la').pos;
  assert(reserve.slice(0, 8).every(([x]) => x < -24));
  assert(unit(b, 'lc').pos[7][0] < unit(b, 'gr').pos[7][0]);
  assert(passes(scenes[8].paths.gr, places['Right path']));
  assert(passes(scenes[8].paths.la, places['Left path']));
  assert(passes(scenes[9].paths.lc, [61, 7]));
  assert(unit(b, 'fa').pos.at(-1)[0] < unit(b, 'ka').pos.at(-1)[0] - 90);
});

test('Decaen takes Malsch twice and gives it up before the five o’clock advance', () => {
  const b = atlas.find((b) => b.id === 'malsch');
  const { scenes, places } = b.pack;
  const village = places.Malsch.slice(0, 2);
  assert(passes(scenes[1].paths.dc, village));
  assert.deepEqual(unit(b, 'sz').pos[2].slice(0, 2), village);
  assert.deepEqual(unit(b, 'dc').pos[3].slice(0, 2), village);
  assert.deepEqual(unit(b, 'sz').pos[4].slice(0, 2), village);
  assert(passes(scenes[5].paths.ar, [-39, -4]));
});
test('the Murg assignments and the two retirement roads remain distinct at Ettlingen', () => {
  const b = atlas.find((b) => b.id === 'ettlingen');
  const { scenes, terrain, orderOfBattle } = b.pack;
  const column = id => orderOfBattle.sides[1].units.find(u => u.id === id);
  assert.deepEqual(['ka', 'sz', 'lt', 'ms'].map(id => column(id).roster.length), [9, 12, 11, 5]);
  assert.equal(column('lt').roster.find(r => r.name === 'Emperor’s Dragoons').role.includes('six squadrons'), true);
  assert(unit(b, 'ms').pos[0] && unit(b, 'ms').pos.slice(1).every(p => !p));
  assert(passes(scenes[8].paths.sz, terrain.bridges[3].slice(2, 4)));
  assert(passes(scenes[8].paths.lt, terrain.bridges[4].slice(2, 4)));
  assert(passes(scenes[8].paths.sc, terrain.bridges[6].slice(2, 4)));
});

test('the cavalry at Dunstelkingen only emerges for the second assault on Laroche', () => {
  const b = atlas.find(b => b.id === 'dunstelkingen');
  const { scenes, orderOfBattle } = b.pack;
  const french = id => orderOfBattle.sides[0].units.find(u => u.id === id);
  assert.equal(french('ca').people, 150);
  assert.deepEqual(french('lr').roster.map(row => row.name), ['21st Light', '31st Line']);
  assert(unit(b, 'sq').pos.slice(0, 6).every(p => !p));
  assert(passes(scenes[6].paths.sq, [-16, 30]));
  assert(unit(b, 'la').pos.slice(4).every(p => !p));
});
test('the train leaves before Houël returns and the rear guard follows Charles a day later', () => {
  const g = atlas.find(b => b.id === 'giengen');
  const b = atlas.find(b => b.id === 'neresheim');
  assert(passes(g.pack.scenes[3].paths.pk, g.pack.places['Aalen road']));
  assert(passes(g.pack.scenes[5].paths.ho, [-60, -51]));
  assert.equal(unit(g, 'pk').pos[5], null);
  const { scenes, terrain } = b.pack;
  assert(passes(scenes[8].paths.ri, terrain.bridges[3].slice(2, 4)));
  for (const [id, scene] of [['ch', 8], ['ht', 8], ['li', 9]]) {
    assert(passes(scenes[scene].paths[id], terrain.bridges[4].slice(2, 4)));
  }
});

test('Deining and Neumarkt keep the late column and the western detachment off the village road', () => {
  const d = atlas.find(b => b.id === 'deining');
  const n = atlas.find(b => b.id === 'neumarkt');
  assert.equal(d.pack.orderOfBattle.sides[0].people, 6000);
  assert(unit(d, 're').pos.slice(0, 4).every(p => !p));
  assert(passes(n.pack.scenes[1].paths.li, n.pack.places.Freystadt));
  assert(passes(n.pack.scenes[4].paths.be, [-15, -45]));
});
test('Schwandorf is delayed and the 23rd forms square after Colaud clears the Vils', () => {
  const a = atlas.find(b => b.id === 'amberg');
  const b = atlas.find(b => b.id === 'amberg-rearguard');
  const { terrain, scenes } = a.pack;
  assert.equal(bridgeType(terrain.bridges[1], 4), 'broken');
  assert.equal(bridgeType(terrain.bridges[1], 5), 'timber');
  assert(passes(scenes[5].paths.sw, [81, 52]));
  assert(passes(b.pack.scenes[0].paths.gr, [17, -29]));
  assert(passes(b.pack.scenes[2].paths.co, [17, -29]));
  assert(passes(b.pack.scenes[3].paths.tl, [7, -52]));
  for (const s of b.pack.scenes.slice(5, 8)) assert.deepEqual(s.squares, ['sq']);
  assert.equal(unit(b, 'sq').pos[8], null);
  assert(unit(b, 'tl').pos[8]);
});

test('the two routes across the Main feed the separate arrivals at Euerfeld', () => {
  const w = atlas.find(b => b.id === 'wurzburg');
  const e = atlas.find(b => b.id === 'euerfeld');
  const { scenes, terrain, orderOfBattle } = w.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.people), [27000, 44000]);
  assert.equal(bridgeType(terrain.bridges[0], 3), 'pontoon');
  assert.equal(bridgeType(terrain.bridges[1], 4), 'swim');
  assert(passes(scenes[4].paths.cu, [20, 15]));
  assert(passes(scenes[4].paths.wt, [22, 18]));
  assert.deepEqual(scenes[7].squares, ['sq']);
  assert(unit(e, 'cu').pos[4] && !unit(e, 'gn').pos[4]);
  assert(unit(e, 'gn').pos[5]);
  assert(passes(e.pack.scenes[7].paths.rs, [31, -15]));
});
test('Simon leaves the valley before the citadel capitulates', () => {
  const b = atlas.find(b => b.id === 'lengfeld');
  const { scenes, places } = b.pack;
  assert(passes(scenes[0].paths.ga, [-92, 6]));
  assert(passes(scenes[6].paths.si, places['Rimpar road']));
  assert(unit(b, 'ga').pos[6] && !unit(b, 'ga').pos[7]);
});

test('Wißmar and Gießen are separate attacks on Grenier', () => {
  const { scenes, places } = studies.get('giessen').pack;
  assert(passes(scenes[2].paths.fo, places['Wißmar ford']));
  assert(passes(scenes[4].paths.fo, places['Wißmar ford']));
  assert(passes(scenes[4].paths.ba, places['Gießen bridge']));
  assert(passes(scenes[7].paths.ba, places['Gießen bridge']));
});
test('Limburg retains the suburb through three attacks before the retreat in fog', () => {
  const { scenes, terrain } = studies.get('limburg-bridges').pack;
  for (const i of [1, 3, 5]) assert(passes(scenes[i].paths.st, terrain.bridges[0].slice(2, 4)));
  assert(passes(scenes[1].paths.wo, terrain.bridges[1].slice(2, 4)));
  assert(passes(scenes[5].paths.st, terrain.bridges[0].slice(0, 2)));
  const b = studies.get('limburg');
  assert(passes(b.pack.scenes[8].paths.ma, [-65, -112]));
  assert(passes(b.pack.scenes[9].paths.br, b.pack.places['Road to Merenberg']));
});
test('three columns cross at Herborn while the right wing stays south of the Dill', () => {
  const { scenes, places } = studies.get('westerwald').pack;
  for (const [id, i] of [['gr', 2], ['ch', 3], ['le', 3]]) {
    assert(passes(scenes[i].paths[id], places.Herborn));
  }
  for (const scene of scenes) {
    if (scene.paths?.ma) assert(!passes(scene.paths.ma, places.Herborn));
  }
});
test('the troops return to the wood and follow the wounded general over the stone arch', () => {
  const b = studies.get('altenkirchen-september').pack;
  const bridge = b.places['Bridge over the Wied'];
  assert(passes(b.scenes[3].paths.re, bridge));
  assert(passes(b.scenes[4].paths.ma, b.places['Forest exit']));
  assert(passes(b.scenes[7].paths.st, bridge));
  assert(passes(b.scenes[8].paths.ma, bridge));
  for (const id of ['altenkirchen', 'wied-bridge', 'altenkirchen-september']) {
    assert.equal(bridgeType(studies.get(id).pack.terrain.bridges[0], 0), 'stone');
  }
  const h = studies.get('hoechstenbach');
  assert(unit(h, 'ma').pos[5] && !unit(h, 'ma').pos[6]);
  assert(unit(h, 'st').pos[6]);
});

test('Poncet takes the ferry before the covering divisions cross the Sieg', () => {
  const b = studies.get('sieg-retreat');
  const { scenes, places } = b.pack;
  assert(passes(scenes[3].paths.fe, places['Rhine ferry']));
  assert(!unit(b, 'po').pos[3] && unit(b, 'po').pos[4][0] < places['Rhine ferry'][0]);
  assert(!unit(b, 'fe').pos[5]);
  for (const [id, i] of [['ch', 1], ['gr', 2], ['be', 5], ['le', 5]]) {
    assert(passes(scenes[i].paths[id], places['Sieg crossing']));
  }
});

test('the Lech ford closes before the guns cross the rebuilt bridge at Hochzoll', () => {
  const { terrain, scenes, places } = studies.get('lechhausen').pack;
  const [ford, , bridge] = terrain.bridges;
  assert.equal(bridgeType(ford, 4), 'ford');
  assert.equal(bridgeType(ford, 5), 'absent');
  assert.equal(bridgeType(bridge, 5), 'broken');
  assert.equal(bridgeType(bridge, 6), 'timber');
  for (const [i, id] of [[2, 'lr'], [3, 'ch'], [3, 'th'], [4, 'ho']]) {
    assert(passes(scenes[i].paths[id], places['Main ford']));
  }
  for (const id of ['gu', 'du']) assert(passes(scenes[6].paths[id], places['Hochzoll bridge']));
  assert(passes(scenes[7].paths.rv, places['Hochzoll bridge']));
});
test('three columns take the Ach defile and only the road column takes the guns through town', () => {
  const { scenes, places } = studies.get('friedberg-heights').pack;
  for (const [i, id] of [[1, 'rd'], [2, 'gu'], [2, 'i1'], [2, 'i2']]) {
    assert(passes(scenes[i].paths[id], places['Ach defile']));
    assert.equal(passes(scenes[2].paths[id], places['Road through town']), id === 'rd' || id === 'gu');
  }
});
test('Ferino takes the Paar bend before the retreat splits', () => {
  const { scenes, places } = studies.get('ottmaring').pack;
  assert(passes(scenes[2].paths.ft, [-40, 38]));
  assert(passes(scenes[3].paths.ft, places.Ottmaring));
  assert(passes(scenes[6].paths.rg, places['Road to Aichach']));
  const b = studies.get('friedberg');
  assert(passes(b.pack.scenes[1].paths.de, b.pack.places['Langweid ford']));
  assert(!unit(b, 'de').pos[6]);
});

test('the Puch charge crosses the stream before the French converge from two directions', () => {
  const { scenes, places } = studies.get('puch').pack;
  assert(passes(scenes[1].paths.av, places['Meadow crossing']));
  assert(passes(scenes[2].paths.gu, places['Guns on the crest']));
  assert(passes(scenes[4].paths.ca, [-15, -4]));
  assert(passes(scenes[4].paths.ch, [2, -10]));
  assert.deepEqual(unit(studies.get('puch'), 'av').pos[5], [-10, -36]);
});
test('two attempts from Langenbruck precede Puch and one follows it before the chapel changes hands', () => {
  const b = studies.get('langenbruck');
  const { scenes, places, terrain } = b.pack;
  assert.deepEqual(terrain.churches[0], places['Sankt Kastl']);
  for (const i of [2, 3, 5]) {
    const route = scenes[i].paths.co;
    assert(route.some(([, , z]) => z >= 12));
    assert(route.at(-1)[2] < 0);
  }
  assert(passes(scenes[4].paths.ca, places['Wet ground']));
  assert(!unit(b, 'ba').pos[4]);
  assert(passes(scenes[6].paths.ba, places['Path to the chapel']));
});
test('at Geisenfeld the two posts fall back while Delmas covers the separate Paar crossing', () => {
  const b = studies.get('geisenfeld');
  const { scenes, places } = b.pack;
  assert(passes(scenes[1].paths.av, [14, -47]));
  assert(passes(scenes[2].paths.vo, places.Ernsgaden));
  assert(passes(scenes[4].paths.pa, [-51, 3]));
  assert(!unit(b, 'vo').pos[5]);
  assert(passes(scenes[7].paths.dl, places['Halt of Delmas']));
});

test('the 21st Light follows the defenders over the old Freising bridge while the mounted pursuit stops in town', () => {
  const b = studies.get('freising');
  const { scenes, places } = b.pack;
  assert(passes(scenes[4].paths.lt, places.Ziegeltor));
  for (const id of ['ho', 'lt']) assert(passes(scenes[5].paths[id], places['Isar bridge']));
  assert(passes(scenes[5].paths.lt, places.Isartor));
  assert(!passes(scenes[5].paths.ch, places['Isar bridge']));
  assert.deepEqual(unit(b, 'lt').pos[6], places['Erding road']);
});
test('the center gives up the Isar crossing after relief and Jordi opens the Moosburg crossing', () => {
  const { scenes, places } = studies.get('isar').pack;
  for (const i of [1, 3]) assert(passes(scenes[i].paths.cy, places['Freising crossing']));
  for (const id of ['jo', 'ms']) assert(passes(scenes[5].paths[id], places['Moosburg crossing']));
  assert(passes(scenes[6].paths.jo, places['Moosburg crossing']));
  assert(!passes(scenes[6].paths.ab, places['City bridge']));
});

test('the Mainburg flanking parties converge after the detachment has fallen back to its guns', () => {
  const { scenes, places } = studies.get('mainburg').pack;
  assert(passes(scenes[1].paths.fh, places['About turn']));
  assert(passes(scenes[2].paths.hu, places['Northern flank']));
  assert(passes(scenes[2].paths.ch, places['Southern flank']));
  assert(passes(scenes[3].paths.fh, places['Line of retreat']));
});
test('Wolfskehl reaches the Dachau park before it can leave and only the rear wagons return', () => {
  const b = studies.get('dachau');
  const { places } = b.pack;
  assert.deepEqual(unit(b, 'wo').pos[0], places.Weilheim);
  assert.deepEqual(unit(b, 'wo').pos[1], places['Night halt']);
  assert.deepEqual(unit(b, 'pa').pos[2], places.Park);
  assert(!unit(b, 'pa').pos[3]);
  assert(unit(b, 'tr').pos[4] && !unit(b, 'wa').pos[4]);
  assert(unit(b, 'wa').pos[5] && !unit(b, 'tr').pos[5]);
});

test('Duhesme returns to Zell before the 7th and 20th pursue beyond the Ach', () => {
  const { scenes, places } = studies.get('zell').pack;
  assert(passes(scenes[2].paths.dh, places['Neuburg bridge']));
  for (const id of ['hu', 'ch']) assert(passes(scenes[5].paths[id], places['Ach crossing']));
  assert(passes(scenes[5].paths.hu, places.Lichtenau));
  assert(passes(scenes[6].paths.ta, places.Bruck));
});
test('Demont finds the hussars at Buch after halting the third battalion behind them', () => {
  const b = studies.get('poettmes');
  const { scenes, places } = b.pack;
  assert(passes(scenes[1].paths.ba, places.Buch));
  assert(passes(scenes[2].paths.de, places.Ehekirchen));
  assert.deepEqual(unit(b, 'th').pos[3], places['Battalion halt']);
  assert(passes(scenes[4].paths.hu, places['High ground']));
  assert(passes(scenes[5].paths.ra, places['Rain road blocked']));
});
test('Desaix and Nauendorf cross at different bridges while Delmas remains south of the Danube', () => {
  const b = studies.get('neuburg');
  const { scenes, places, terrain } = b.pack;
  assert(passes(scenes[1].paths.de, places['Neuburg bridge']));
  const crossing = terrain.bridges[4];
  assert.equal(bridgeType(crossing, 1), 'absent');
  assert.equal(bridgeType(crossing, 2), 'timber');
  assert(passes(scenes[2].paths.na, places['Neustadt crossing']));
  for (const id of ['be', 'ta', 'dh', 'rv']) assert(passes(scenes[3].paths[id], places['Neuburg bridge']));
  assert(unit(b, 'dl').pos.every(p => !p || p[1] > 40));
  assert(passes(scenes[5].paths.dh, places['Neuburg bridge']));
  assert(passes(scenes[7].paths.rv, places['Neuburg bridge']));
});

test('Petrasch’s turning force crosses two rivers while the 68th returns downstream of the Kinzig bridge', () => {
  const { scenes, places } = studies.get('kehl-september').pack;
  assert(passes(scenes[1].paths.ma, places['Willstätt bridge']));
  assert(passes(scenes[2].paths.ma, places['Schutter crossing']));
  assert(passes(scenes[3].paths.ca, places['Kinzig bridge']));
  assert(passes(scenes[4].paths.sc, places['Kinzig ford']));
});
test('Kehl relief crosses both working spans upstream of the old abutment', () => {
  const b = studies.get('kehl-bridges');
  const { scenes, places, terrain } = b.pack;
  assert(places['New landing'][1] > places['Old abutment'][1]);
  assert.equal(bridgeType(terrain.bridges[2], 2), 'broken');
  assert(passes(scenes[2].paths.cu, places['Cut bridge approach']));
  for (const key of ['Small bridge', 'Boat bridge']) {
    assert(passes(scenes[2].paths.ga, places[key]));
    assert(passes(scenes[6].paths.wk, places[key]));
  }
  for (const i of [3, 4, 5]) assert(passes(scenes[i].paths.li, places['Street entrance']));
  assert.deepEqual(unit(b, 'li').pos[6], places.Fort);
});

test('Steinhausen keeps the 44th in the wood and the 106th ahead of the 84th', () => {
  const b = studies.get('steinhausen');
  const { scenes, places } = b.pack;
  assert(passes(scenes[0].paths.mn, places.Sattenbeuren));
  assert.deepEqual(unit(b, 'mn').pos[2], places['Track in the wood']);
  assert(passes(scenes[3].paths.le, places['Forward guns']));
  for (const i of [2, 3, 4, 5]) assert(unit(b, 'le').pos[i][0] > unit(b, 'ee').pos[i][0]);
  assert(passes(scenes[6].paths.rv, places.Muttensweiler));
});
test('Duhesme turns through the woods and the two parts of the Austrian left diverge', () => {
  const b = studies.get('olzreute');
  const { scenes, places } = b.pack;
  assert(passes(scenes[2].paths.du, places['Chapel path']));
  assert(passes(scenes[4].paths.sq, places.Ingoldingen));
  assert(passes(scenes[5].paths.me, places.Oberessendorf));
  assert(passes(scenes[5].paths.co, places.Hochdorf));
  assert.deepEqual(unit(b, 'le').pos[5], unit(b, 'le').pos[1]);
});
test('Appendorf shows only a small party across the river before the bridge is lost', () => {
  const b = studies.get('appendorf');
  const { scenes, places, terrain } = b.pack;
  const bridge = places['Appendorf bridge'];
  assert(passes(scenes[3].paths.fe, bridge));
  for (const u of ['fe', 'wa']) assert(passes(scenes[4].paths[u], bridge));
  assert(unit(b, 'ch').pos[3][0] < bridge[0]);
  assert(unit(b, 'ni').pos[3][0] < unit(b, 'ch').pos[3][0]);
  assert.equal(bridgeType(terrain.bridges[0], 4), 'timber');
  assert.equal(bridgeType(terrain.bridges[0], 6), 'broken');
});

test('Desaix approaches by two roads and borrows horse before his own arrive', () => {
  const b = studies.get('gutershofen');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'av').pos[1], places.Ahlen);
  assert.deepEqual(unit(b, 'rt').pos[1], places.Seekirch);
  assert(passes(scenes[2].paths.av, places.Gutershofen));
  assert(passes(scenes[2].paths.bo, places.Tiefenbach));
  assert.deepEqual(unit(b, 'ho').pos[0], unit(b, 'ho').pos[2]);
  assert(passes(scenes[3].paths.ko, places.Mittelbiberach));
});
test('the party on the Warthausen road reaches Biberach before its parent column', () => {
  const b = studies.get('galgenberg');
  const { scenes, places } = b.pack;
  assert(passes(scenes[1].paths.ri, places.Oberdorf));
  assert(passes(scenes[1].paths.le, places.Birkenhard));
  assert(passes(scenes[2].paths.de, places['Warthausen road']));
  assert(passes(scenes[4].paths.de, places['North gate']));
  for (const key of ['he', 'cv']) assert(passes(scenes[4].paths[key], places['Riß bridge']));
  assert.deepEqual(unit(b, 'le').pos[4], places.Lindenberg);
  assert(passes(scenes[5].paths.le, places['West gate']));
  assert.deepEqual(unit(b, 're').pos[5], places['Town approach']);
});

test('the Schussenried contact precedes the return along the Steinhausen road', () => {
  const b = studies.get('schussenried');
  const attack = studies.get('steinhausen').pack;
  const { scenes, places } = b.pack;
  assert.deepEqual(places.Steinhausen, attack.places.Steinhausen);
  assert.deepEqual(places['Schussen spring'], attack.places['Schussen spring']);
  assert(passes(scenes[0].paths.ba, places.Muttensweiler));
  assert(passes(scenes[2].paths.le, places['Road to Biberach']));
  assert.deepEqual(unit(b, 'ba').pos[3], unit(b, 'ba').pos[4]);
});

test('Grodt keeps both columns on the crossing and ends uncertain tracks in the woods', () => {
  const b = studies.get('grodt');
  const { scenes, places, terrain } = b.pack;
  for (const key of ['lt', 'ba']) assert(passes(scenes[5].paths[key], places['Riß bridge']));
  assert.deepEqual(unit(b, 'wd').pos[6], places['West wood']);
  assert.deepEqual(unit(b, 'dh').pos[6], places['East wood']);
  assert.deepEqual(unit(b, 'ff').pos[6], places.Grodt);
  assert.equal(bridgeType(terrain.bridges[3], 6), 'broken');
  assert(scenes[7].exit.includes('wd') && scenes[7].exit.includes('dh'));
});
test('Biberach keeps Ferino detached and distinguishes two retreats through town', () => {
  const b = studies.get('biberach');
  const { scenes, places } = b.pack;
  assert.deepEqual(b.sides.map(headcount), ['≈39,000', '≈26,000']);
  assert(unit(b, 'fe').pos.every((p) => p[1] > places.Aulendorf[1]));
  assert(passes(scenes[5].paths.de, places.Burren));
  assert(passes(scenes[5].paths.ko, places.Mittelbiberach));
  assert(passes(scenes[7].paths.me, places.Oberessendorf));
  assert(passes(scenes[7].paths.co, places.Hochdorf));
  assert(passes(scenes[9].paths.ko, places['Riß crossing']));
  for (const key of ['lt', 'ba']) assert(passes(scenes[10].paths[key], places['Riß crossing']));
  for (const key of ['de', 'dc']) assert(passes(scenes[12].paths[key], places['Riedlingen crossing']));
});

test('Villingen separates Taponier on the Breg from the move towards the Brigach', () => {
  const b = studies.get('villingen');
  const { scenes, places } = b.pack;
  assert(passes(scenes[2].paths.ta, places.Pfohren));
  assert(passes(scenes[3].paths.ta, places['Brigach bridge']));
  assert(passes(scenes[4].paths.de, places['Villingen bridge']));
  assert(passes(scenes[4].paths.ro, places['Neckar crossing']));
  assert.deepEqual(unit(b, 'ad').pos[5], places.Eisenbach);
});
test('the Höllental separates the three approaches and holds Girard short of Freiburg overnight', () => {
  const b = studies.get('hollental');
  const { scenes, places } = b.pack;
  assert(passes(scenes[2].paths.so, places.Alpersbach));
  assert.deepEqual(unit(b, 'le').pos[4], places['Sankt Märgen']);
  assert(passes(scenes[4].paths.gi, places.Himmelreich));
  assert(passes(scenes[5].paths.gi, [-53, -28]));
  assert(passes(scenes[6].paths.gi, places.Freiburg));
  assert.deepEqual(unit(b, 'gi').pos[6], places['Waldkirch road']);
});

test('Kollnau separates the two valleys from the turn on the right bank', () => {
  const b = studies.get('kollnau');
  const { scenes, places } = b.pack;
  assert(passes(scenes[2].paths.ka, places.Simonswald));
  assert.deepEqual(unit(b, 'si').pos[1], places.Siegelau);
  assert(passes(scenes[3].paths.fl, [-62, 77]));
  assert(passes(scenes[3].paths.fl, [-48, 79]));
  assert.deepEqual(unit(b, 'gi').pos[2], [-4, 33]);
});
test('Waldkirch brings the relief from the south through the wood as Girard leaves', () => {
  const b = studies.get('waldkirch');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'le').pos[0], places['Zähringen road']);
  assert.deepEqual(unit(b, 'le').pos[2], places.Aichberg);
  assert(passes(scenes[2].paths.bu, [-22, -3]));
  assert(passes(scenes[3].paths.gi, [-17, 25]));
  assert(passes(scenes[4].paths.le, [40, 30]));
});

test('Hecklingen keeps the infantry short of the road while Rémy pursues', () => {
  const b = studies.get('hecklingen');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'dr').pos[2], places.Hecklingen);
  assert.deepEqual(unit(b, 'ga').pos[2], [20, 42]);
  assert(passes(scenes[3].paths.cu, [-66, -2]));
  assert.deepEqual(unit(b, 'fo').pos[4], places['Kenzingen road']);
});
test('the two detachments from Lecourbe and the Kandel movement leave distinct posts', () => {
  const b = studies.get('sankt-peter');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'so').pos[0], places.Windeck);
  assert(passes(scenes[1].paths.so, places.Alpersbach));
  assert(passes(scenes[4].paths.gi, places.Simonswald));
  assert.deepEqual(unit(b, 'gl').pos[4], places['Kandel ridge']);
  assert.deepEqual(unit(b, 'po').pos[5], places['Sankt Peter']);
  assert.deepEqual(unit(b, 'co').pos[5], places['Sankt Märgen']);
});

test('the Landeck relief hands the same four positions to the Köndringen study', () => {
  const first = studies.get('landeck');
  const next = studies.get('koendringen');
  for (const [start, end] of [['ga', 'ga'], ['fi', 'fi'], ['re', 're']])
    assert.deepEqual(unit(first, start).pos.at(-1), unit(next, end).pos[0]);
  assert.deepEqual(unit(first, 'mi').pos.at(-1), next.pack.scenes[0].paths.li[0].slice(1));
  assert(passes(first.pack.scenes[2].paths.re, [-28, 59]));
  assert(passes(next.pack.scenes[2].paths.fi, [-28, 59]));
  assert(passes(next.pack.scenes[5].paths.li, next.pack.places.Mundingen));
  assert.deepEqual(unit(next, 'li').pos[5], next.pack.places.Emmendingen);
});

test('Teningen lets the last battalion over before demolition and holds Latour until repair', () => {
  const b = studies.get('teningen');
  const { scenes, terrain, places } = b.pack;
  const bridge = terrain.bridges[0];
  for (const id of ['fi', 'lg', 'de']) {
    assert(passes(scenes[3].paths[id], [-30, 13]));
    assert(passes(scenes[3].paths[id], [-38, 31]));
  }
  assert.deepEqual([3, 4, 5, 6].map(i => bridgeType(bridge, i)), ['timber', 'broken', 'broken', 'timber']);
  assert(passes(scenes[6].paths.ma, [-38, 31]));
  assert.deepEqual(unit(b, 'ma').pos[6], places.Teningen);
});
test('Mundingen keeps the Tennenbach route and the two crossings distinct', () => {
  const b = studies.get('mundingen');
  const { places, terrain, scenes } = b.pack;
  assert.deepEqual(unit(b, 'tu').pos[2], places.Tennenbach);
  assert.deepEqual(unit(b, 'wa').pos[2], places.Mundingen);
  assert(passes(scenes[3].paths.du, [-28, 74]));
  assert.equal(bridgeType(terrain.bridges[0], 4), 'broken');
  assert.equal(bridgeType(terrain.bridges[1], 4), 'timber');
  assert.deepEqual(unit(b, 'du').pos[5], places['Buchholz road']);
  assert.equal(bridgeType(terrain.bridges[0], 6), 'timber');
});

test('Nimburg keeps the small bridge distinct from the exit on the Glotter', () => {
  const b = studies.get('nimburg');
  const { places, terrain, scenes } = b.pack;
  const bridge = terrain.bridges[0];
  assert.deepEqual([0, 2, 4, 5].map(i => bridgeType(bridge, i)), ['stone', 'timber', 'broken', 'timber']);
  assert(passes(scenes[3].paths.gu, [-66, 16]));
  assert(passes(scenes[5].paths.ag, [-28, -15]));
  assert.deepEqual(unit(b, 'ag').pos[8], [-33, -7]);
  assert.deepEqual(unit(b, 'ma').pos[8], [16, -50]);
  assert.deepEqual(unit(b, 'ba').pos[0], places['Bahlingen road']);
});
test('Riegel distinguishes the first demonstration from the later turning movement', () => {
  const b = studies.get('riegel');
  const { scenes, places } = b.pack;
  assert.equal(unit(b, 'fl').pos[1], null);
  assert.deepEqual(unit(b, 'fi').pos[2], places.Bahlingen);
  assert(passes(scenes[3].paths.fl, [-10, 3]));
  assert(passes(scenes[3].paths.fu, [4, 5]));
});

test('Emmendingen keeps the two bridge states, relief and change of command in order', () => {
  const b = studies.get('emmendingen');
  const { places, terrain, scenes } = b.pack;
  const [teningen, town] = terrain.bridges;
  assert.deepEqual(unit(b, 'tu').pos[3], places.Tennenbach);
  assert.deepEqual([4, 5, 6].map(i => bridgeType(teningen, i)), ['timber', 'broken', 'timber']);
  assert.deepEqual([5, 6, 7, 8].map(i => bridgeType(town, i)), ['timber', 'broken', 'broken', 'timber']);
  assert.deepEqual(unit(b, 'du').pos[7], places.Suggental);
  assert.deepEqual(unit(b, 'am').pos[7], places.Denzlingen);
  assert.equal(unit(b, 'wa').pos[8], null);
  assert(passes(scenes[8].paths.ch, [-27, 17]));
  assert.deepEqual(unit(b, 'dc').pos[11], places['Breisach road']);
  assert.deepEqual(unit(b, 'du').pos[11], places.Freiburg);
});

test('Decaen crosses at Breisach before the pursuit and Vandamme closes the passage', () => {
  const b = studies.get('breisach');
  const { places, terrain, scenes } = b.pack;
  assert(passes(scenes[2].paths.dc, places['Old Breisach']));
  assert.deepEqual(unit(b, 'dc').pos[2], places['Neuf-Brisach']);
  assert.equal(unit(b, 'lt').pos[2], null);
  assert(passes(scenes[5].paths.va, places['Old Breisach']));
  assert.deepEqual(unit(b, 'va').pos[5], places.Volgelsheim);
  assert.deepEqual([5, 6].map(i => bridgeType(terrain.bridges[0], i)), ['pontoon', 'absent']);
});

test('Both Freiburg rear guards use the southern gate after the trains and the main bodies', () => {
  const b = studies.get('freiburg-1796');
  const { places, scenes } = b.pack;
  for (const [i, id] of [[0, 'tr'], [1, 'ce'], [1, 'fe'], [4, 'la'], [4, 'ab']]) {
    assert(passes(scenes[i].paths[id], places['Southern gate']));
    assert(passes(scenes[i].paths[id], [-39, 36]));
    assert(passes(scenes[i].paths[id], [-46, 50]));
  }
  assert.equal(unit(b, 'tr').pos[2], null);
  assert.deepEqual(unit(b, 'no').pos[5], places.Martinstor);
  assert.deepEqual(scenes[5].flashes.map(f => f[0]), [0, 1]);
});

test('The Krozingen withdrawal separates the Rhine road, highway and foothill column', () => {
  const b = studies.get('krozingen');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 're').pos[1], places.Tiengen);
  assert.deepEqual(unit(b, 're').pos[2], places.Heitersheim);
  assert(passes(scenes[3].paths.ri, places.Bremgarten));
  assert(passes(scenes[3].paths.pa, places.Buggingen));
  assert(passes(scenes[4].paths.fe, places.Britzingen));
  assert.deepEqual(unit(b, 'fe').pos[4], places.Niederweiler);
  assert.deepEqual(unit(b, 'co').pos[4], places.Hartheim);
  assert.deepEqual(unit(b, 'ad').pos[4], places.Müllheim);
});

test('At Steinenstadt the twenty-five riders reach an intact bridge behind the retiring guard', () => {
  const b = studies.get('steinenstadt');
  const { places, terrain, scenes } = b.pack;
  assert.deepEqual(unit(b, 'hu').pos[1], places['First posts']);
  assert.deepEqual(unit(b, 'en').pos[3], places.Steinenstadt);
  assert.equal(unit(b, 'pi').people, 25);
  assert.equal(unit(b, 'pi').pos[3], null);
  assert.deepEqual(unit(b, 'pi').pos[4], terrain.bridges[0].slice(0, 2));
  assert(passes(scenes[4].paths.vi, terrain.bridges[0].slice(2, 4)));
  assert.equal(bridgeType(terrain.bridges[0], 5), 'timber');
  assert.deepEqual(unit(b, 'ca').pos[7], places.Plain);
});

test('The cavalry stays in the plain and Latour cannot bring his guns to Liel', () => {
  const b = studies.get('liel');
  const { places, terrain, scenes } = b.pack;
  assert(terrain.vines.length > 0);
  assert.deepEqual(unit(b, 'la').pos[2], [17, -1]);
  assert.deepEqual(unit(b, 'ad').pos[2], [58, -9]);
  assert(passes(scenes[3].paths.ad, [22, 11]));
  assert.deepEqual(unit(b, 'du').pos[4], places.Liel);
  assert.deepEqual(unit(b, 'su2').pos[6], places.Sitzenkirch);
  for (const id of ['lg', 'ho']) {
    const p = unit(b, id).pos;
    assert(p.slice(2).every(([x, z]) => x === p[1][0] && z === p[1][1]));
  }
});

test('Ferino attacks first, then gives up Kandern while his men remain on the heights', () => {
  const b = studies.get('kandern');
  const { places } = b.pack;
  assert.deepEqual(unit(b, 'bu2').pos[1], places.Bürgeln);
  assert.deepEqual(unit(b, 'si').pos[2], places['High ground']);
  assert.deepEqual(unit(b, 'na').pos[3], places.Sitzenkirch);
  for (const id of ['we', 'na', 'ea']) assert.notDeepEqual(unit(b, id).pos[5], unit(b, id).pos[6]);
  assert.deepEqual(unit(b, 'na').pos[7], places.Kandern);
  assert.deepEqual(unit(b, 'ka').pos[7], places['Kandern heights']);
  assert.deepEqual(unit(b, 'fe').pos[7], places.Riedlingen);
});

test('Tharreau breaks the bridge at Rheinfelden only after the rear party has crossed', () => {
  const b = studies.get('rheinfelden');
  const { terrain, places, scenes } = b.pack;
  assert(passes(scenes[2].paths.th, places['North landing']));
  assert.deepEqual(unit(b, 're').pos[3], places['North landing']);
  assert.deepEqual([3, 4].map(i => bridgeType(terrain.bridges[0], i)), ['timber', 'broken']);
  assert.equal(bridgeType(terrain.bridges[1], 4), 'covered');
  assert.deepEqual(unit(b, 'th').pos[4], places.Lörrach);
  assert.deepEqual(unit(b, 'ad').pos[4], terrain.bridges[0].slice(0, 2));
});

test('A single boat bridge at Huningue serves the passage and Abbatucci stays forward', () => {
  const b = studies.get('huningue');
  const { places, terrain, scenes } = b.pack;
  assert.equal(terrain.bridges.filter(row => bridgeType(row, 1) === 'pontoon').length, 1);
  for (const [i, id] of [[1, 're'], [2, 'ce'], [3, 'fe'], [4, 'th'], [5, 'lb']]) {
    assert(passes(scenes[i].paths[id], places['Right landing']));
    assert(passes(scenes[i].paths[id], places['Left landing']));
  }
  assert.deepEqual(unit(b, 'ab').pos[6], places.Bridgehead);
  assert.deepEqual(unit(b, 'fu').pos[6], places.Weil);
  assert(terrain.earthworks.some(row => row[0] === 7));
});

test('Schliengen links the two screens on the plain to the late struggle for Kandern', () => {
  const b = studies.get('schliengen');
  const { places, terrain } = b.pack;
  assert(terrain.vines.length > 0);
  for (const [id, i, key] of [
    ['li', 1, 'Bürgeln'], ['si', 3, 'Pass'], ['co', 3, 'Steinenstadt'],
    ['na', 4, 'Sitzenkirch'], ['la', 4, 'Valley approach'], ['na', 7, 'Kandern'],
    ['fe', 7, 'Kandern heights'], ['ka', 7, 'Riedlingen'], ['am', 8, 'Huningue road'],
  ]) assert.deepEqual(unit(b, id).pos[i], places[key]);
  assert.deepEqual(unit(b, 'na').pos[8], places.Kandern);
  assert.equal(unit(b, 'st').pos[8], null);
});

test('The Brest signal separates the commanders from their deputies before the wreck', () => {
  const b = studies.get('brest-1796');
  const { scenes, terrain, places } = b.pack;
  assert.deepEqual(terrain.islands[0].slice(0, 2), places['Grand-Stévenec']);
  assert(unit(b, 'fr').pos[3][0] < 0);
  assert(unit(b, 'bo').pos[3][0] > 0);
  assert(passes(scenes[4].paths.in, [28, 75]));
  assert.deepEqual(unit(b, 'se').pos[4], [23, 54]);
  assert.equal(unit(b, 'se').pos[6], null);
  assert.equal(unit(b, 'dy').pos[5], null);
  assert.deepEqual(unit(b, 'dy').pos[6], [-54, -89]);
});

test('Nestor takes the western exit and the flagship misses a second junction on 8 January', () => {
  const b = studies.get('brest-1796');
  assert(unit(b, 'ne').pos[3][0] < 0);
  assert(unit(b, 'in').pos[3][0] > 0);
  const f = studies.get('fraternite');
  const { places, scenes } = f.pack;
  assert(passes(scenes[5].paths.fr, places['8 January']));
  assert.deepEqual(unit(f, 'sa').pos[5], places['French sails to windward']);
  assert.equal(unit(f, 'sc').pos[5], null);
});

test('Three different boat parties at Bere and no landing of the army staff', () => {
  const b = studies.get('bere-island');
  for (const id of ['pi', 'yo', 'st']) assert.equal(unit(b, id).icon, 'boat');
  assert.equal(unit(b, 'pi').pos[3], null);
  assert.equal(unit(b, 'st').pos[4], null);
  assert.deepEqual(unit(b, 'yo').pos[6], [-17, 8]);
  assert(passes(b.pack.scenes[5].paths.bo, b.pack.places['The hail']));
  assert.deepEqual(unit(b, 'in').pos[6], [15, 16]);
});

test('Bedout leaves the bay, loses three ships of the line and turns back before the later sighting', () => {
  const b = studies.get('shannon');
  assert.deepEqual(unit(b, 'in').pos[3], b.pack.places.Rendezvous);
  assert.equal(unit(b, 'th').pos[1], null);
  assert.equal(unit(b, 'th').pos[3], null);
  assert.equal(unit(b, 'co').pos[3], null);
  assert.equal(unit(b, 'ot').pos[5], null);
  assert.equal(unit(b, 'in').pos[6], null);
  assert.deepEqual(unit(b, 'ot').pos[6], b.pack.places['Later sighting']);
});

test('The boats at Whiddy round the east point and board the merchantman while Trench stays ashore', () => {
  const b = studies.get('whiddy');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'tr').pos[3], places['Young’s Point']);
  assert.deepEqual(unit(b, 'ca').pos[3], places.Beach);
  assert(passes(scenes[3].paths.one, [41, -45]));
  assert(passes(scenes[3].paths.two, [49, -40]));
  assert.deepEqual(unit(b, 'be').pos[4], places.Beaver);
  assert.deepEqual(unit(b, 'one').pos[4], [56, 22]);
  assert.deepEqual(unit(b, 'two').pos[4], [52, 18]);
  assert.equal(unit(b, 'su').pos[7], null);
});

test('Bantry keeps the army afloat as Grouchy leaves and Bedout holds a second council', () => {
  const b = studies.get('bantry');
  const { places, scenes } = b.pack;
  assert.equal(unit(b, 'ar').icon, 'ship');
  assert.equal(unit(b, 'ar').roster.length, 8);
  assert.equal(unit(b, 'bo').pos[7], null);
  assert.deepEqual(unit(b, 'bo').pos[6], places['To the open sea']);
  assert(passes(scenes[6].paths.bo, places.Separation));
  assert.deepEqual(unit(b, 'in').pos[8], places['The last council']);
  assert.deepEqual(unit(b, 'in').pos[9], places['For the Shannon']);
  assert.deepEqual(unit(b, 'po').pos[9], [-19, 25]);
  assert.equal(unit(b, 're').pos[8], null);
  assert.equal(unit(b, 'pt').pos[8], null);
});

test('The frigates reach opposite bows and then take different escape routes in Audierne Bay', () => {
  const action = studies.get('droits-homme');
  assert.equal(action.pack.scenes[1].shipState.dh, 'damaged');
  const north = unit(action, 'am').pos.at(-1);
  const centre = unit(action, 'dh').pos.at(-1);
  const south = unit(action, 'id').pos.at(-1);
  assert(north[1] < centre[1] && centre[1] < south[1]);
  const b = studies.get('audierne');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'am').pos[1], places['Amazon ashore']);
  assert.deepEqual(unit(b, 'dh').pos[1], places['The last anchor']);
  assert.deepEqual(unit(b, 'dh').pos[2], places['Droits de l’Homme ashore']);
  assert.equal(scenes[3].shipState.dh, 'wreck');
  assert(passes(scenes[2].paths.id, places['Back towards the wreck']));
  assert.deepEqual(unit(b, 'id').pos[4], places['Clear of the reefs']);
  assert.equal(unit(b, 'ai').pos[5], null);
  assert.deepEqual(unit(b, 'ai').pos[6], [17, -7]);
});

test('Sundheim forces the Schutter twice while the reserve is crossing the Rhine', () => {
  const b = studies.get('sundheim');
  const { pack } = b;
  const { scenes, places } = pack;
  assert(passes(scenes[2].paths.si, places['Lower bridge']));
  assert(passes(scenes[3].paths.si, places['Lower bridge']));
  assert.deepEqual(unit(b, 'du').pos[3], places['Boat bridge']);
  assert(passes(scenes[4].paths.si, places.Sundheim));
  assert.deepEqual(unit(b, 'ix').pos[4], places.IX);
});

test('At Kehl the pile bridge fails first and the last repair allows evacuation', () => {
  const a = studies.get('kehl-approaches').pack.terrain.bridges;
  assert.equal(bridgeType(a[2], 2), 'timber');
  assert.equal(bridgeType(a[2], 3), 'broken');
  assert.equal(bridgeType(a[0], 3), 'pontoon');
  const { terrain, scenes, places } = studies.get('kehl-siege').pack;
  assert.deepEqual([0, 1, 2, 7, 8, 9, 10].map(i => bridgeType(terrain.bridges[0], i)),
    ['pontoon', 'broken', 'pontoon', 'broken', 'pontoon', 'pontoon', 'broken']);
  assert(passes(scenes[6].paths.ss, places.Redan));
  const escape = scenes[9].paths;
  for (const id of ['gu', 'rs', 'ss', 'fo']) {
    assert(passes(escape[id], places['Pontoon head']));
    assert(passes(escape[id], places['Strasbourg bank']));
  }
  assert.equal(bridgeType(terrain.bridges[2], 9), 'broken');
});

test('At Rivoli the head of the valley force reaches the exit before its train', () => {
  const b = studies.get('rivoli');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'qu').pos[5], places['Plateau exit']);
  assert(passes(scenes[5].paths.ta, places['Dogana bend']));
  assert(passes(scenes[6].paths.qu, places.Osteria));
  assert.deepEqual(unit(b, 'vu').pos[6], places['Valley battery']);
  assert.deepEqual(unit(b, 'ry').pos[6], places.Orza);
  assert(passes(scenes[9].paths.lu, places['Road to Garda']));
});

test('On 15 January the valley rear guard and the mountain column retire on separate tracks', () => {
  const b = studies.get('corona');
  const { places } = b.pack;
  assert.deepEqual(unit(b, 'co').pos[4], places['Descent to Brentino']);
  assert.deepEqual(unit(b, 'sj').pos[4], places.Belluno);
  assert.deepEqual(unit(b, 'sk').pos[4], places['Below the sanctuary']);
  for (const id of ['li', 'ko', 'oc']) assert.equal(unit(b, id).pos[4], null);
});

test('At Angiari the first boats precede the bridge and Point beats the rear guard to the road', () => {
  const b = studies.get('angiari');
  const { places, terrain } = b.pack;
  assert(unit(b, 'bo2').pos[1]);
  assert.deepEqual([1, 2, 7].map(i => bridgeType(terrain.bridges[0], i)), ['absent', 'pontoon', 'broken']);
  assert.deepEqual(unit(b, 'pt').pos[5], places['Road junction']);
  assert.deepEqual(unit(b, 'br').pos[6], places.Dike);
});

test('Wurmser remains in Mantua after Provera capitulates and leaves through Porto', () => {
  const b = studies.get('favorita');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'ot').pos[4], places['Sant’Antonio']);
  assert.deepEqual(unit(b, 'br').pos[5], places['Sant’Antonio']);
  assert.equal(unit(b, 'pr').pos[8], null);
  assert(unit(b, 'wu').pos[8]);
  for (const path of Object.values(scenes[11].paths)) {
    assert(passes(path, places['Citadel end']));
    assert(passes(path, places['Citadel gate']));
    assert(!passes(path, places['San Giorgio']));
  }
});

test('The two passages of the Tagliamento lead towards different villages', () => {
  const b = studies.get('tagliamento');
  const { places, scenes } = b.pack;
  for (const [id, lane] of [['lf', 'Upper'], ['mr', 'Lower']]) {
    assert(passes(scenes[2].paths[id], places[lane + ' ford']));
    assert.deepEqual(unit(b, id).pos[2], places[lane + ' exit']);
  }
  assert.equal(unit(b, 'se').pos[2], null);
  assert.equal(unit(b, 'sh').pos[6], null);
  assert.deepEqual(unit(b, 'se').pos[6], places['Reserve position']);
  assert.deepEqual(unit(b, 'gb').pos[6], places.Gradisca);
});

test('Gradisca falls after the ford and the eastern heights are secured', () => {
  const b = studies.get('gradisca');
  const { scenes, places } = b.pack;
  for (const [scene, id] of [[2, 'an'], [3, 'se']]) {
    assert(passes(scenes[scene].paths[id], places['San Pietro ford']));
    assert(!passes(scenes[scene].paths[id], places['Lower bridge']));
  }
  assert.deepEqual(unit(b, 'ja').pos[4], places.Battery);
  assert.deepEqual(unit(b, 'se').pos[4], places['High ground']);
  assert(unit(b, 'au').pos[4]);
  assert.equal(unit(b, 'au').pos[5], null);
  assert.deepEqual(unit(b, 'gu').pos[6], places.Cormons);
  assert.deepEqual(unit(b, 'be').pos[6], places.Lucinico);
  assert.deepEqual(unit(b, 'se').pos[6], places['Sant’Andrea']);
});

test('The two Alpine barriers are on different roads to Tarvis', () => {
  const b = studies.get('fella');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'la').pos[2], places['Chiusa Veneta']);
  assert(passes(scenes[3].paths.gr, places.Casasola));
  assert(passes(scenes[4].paths.go, places['Austrian Chiusa']));
  assert.deepEqual(unit(b, 'li').pos[5], places.Tarvis);
  assert(passes(scenes[6].paths.gu, places.Pulfero));
  assert.deepEqual(unit(b, 'gu').pos[6], places.Caporetto);
  assert.deepEqual(unit(b, 'cb').pos[6], places.Gorizia);
});

test('Brune recoils, Motte leads over the ice and the trapped train yields after Kluže', () => {
  const b = studies.get('tarvis');
  const { places, scenes } = b.pack;
  const bridge = places['Icy bridge'];
  const atBridge = ([, x, z]) => x === bridge[0] && z === bridge[1];
  assert.equal(scenes[2].paths.br.filter(atBridge).length, 2);
  assert(scenes[3].paths.mo.find(atBridge)[0] < scenes[3].paths.sr.find(atBridge)[0]);
  assert(!passes(scenes[3].paths.nr, bridge));
  assert.deepEqual(unit(b, 'nr').pos[3], places['North slope']);
  assert.deepEqual(unit(b, 'sr').pos[3], places['South slope']);
  assert.deepEqual(unit(b, 'lt').pos[5], places.Tarvis);
  assert(passes(scenes[7].paths.ve, places['Kluže bridge']));
  assert.equal(unit(b, 'kb').pos[7], null);
  assert.deepEqual(unit(b, 'tr').pos[8], places['Pass road']);
  assert.equal(unit(b, 'tr').pos[9], null);
});

test('Neuwied separates the two closed works and both mounted pursuits', () => {
  const b = studies.get('neuwied');
  const { scenes, places } = b.pack;
  assert(passes(scenes[3].paths.hu, places.Interval));
  assert(passes(scenes[3].paths.ne, places['Left passage']));
  assert(passes(scenes[4].paths.du, places['Saynbach crossing']));
  for (const id of ['fw', 'cn']) {
    assert(unit(b, id).pos[4]);
    assert.equal(unit(b, id).pos[5], null);
  }
  assert.deepEqual(unit(b, 'ol').pos[5], places['Olivier’s redoubt']);
  assert.deepEqual(unit(b, 'wa').pos[5], places['Five-gun redoubt']);
  assert.deepEqual(unit(b, 'ri').pos[6], places['Road to Montabaur']);
  assert.deepEqual(unit(b, 'ne').pos[6], places['Near bank']);
  assert(passes(scenes[8].paths.ne, places.Dierdorf));
});

test('Elsnitz uses the town bridge while the turning force crosses at Heuchelheim', () => {
  const b = studies.get('gruningen');
  const { scenes, places } = b.pack;
  for (const id of ['sa', 'ar']) {
    assert(passes(scenes[1].paths[id], places.Ford));
    assert(!passes(scenes[1].paths[id], places['Gießen bridge']));
  }
  assert(passes(scenes[1].paths.el, places['Gießen bridge']));
  assert(passes(scenes[2].paths.ne, places.Steinberg));
  assert.deepEqual(unit(b, 'ne').pos[4], places['Prisoner point']);
  assert.equal(unit(b, 'ne').pos[5], null);
  assert.deepEqual(unit(b, 'so').pos[5], places.Gießen);
});

test('Diersheim requires two water crossings before and after the bridge opens', () => {
  const first = studies.get('diersheim');
  const { scenes, places, terrain } = first.pack;
  assert.equal(bridgeType(terrain.bridges[0], 8), 'absent');
  assert.equal(bridgeType(terrain.bridges[0], 9), 'pontoon');
  assert(passes(scenes[2].paths.gr, places.Ford));
  assert.equal(unit(first, 'hr').pos[6], null);
  assert.deepEqual(unit(first, 'hr').pos[7], places['Reserve landing']);
  assert(passes(scenes[8].paths.hr, places['Artillery crossing']));
  const b = studies.get('diersheim-second');
  assert.equal(bridgeType(b.pack.terrain.bridges[0], 0), 'pontoon');
  assert.deepEqual(b.pack.terrain.lakes, terrain.lakes);
  for (const id of ['gu', 'cc', 'lt', 'du']) {
    assert(passes(b.pack.scenes[0].paths[id], places['Pontoon site']));
  }
  assert(passes(b.pack.scenes[0].paths.gu, places['Artillery crossing']));
  assert(passes(b.pack.scenes[0].paths.lt, places.Footbridge));
  assert(passes(b.pack.scenes[3].paths.le, places['Pontoon site']));
  assert.equal(unit(b, 'bo').pos[4], null);
  assert.deepEqual(unit(b, 'bo').pos[5], places['Gravel island B']);
  assert.deepEqual(unit(b, 'lt').pos[6], places.Hohbühn);
  assert.deepEqual(unit(b, 'wo').pos[7], unit(b, 'wo').pos[0]);
});

test('Cape St Vincent preserves the line ahead, the interval Nelson used and the two ships boarded', () => {
  const b = studies.get('st-vincent');
  const { scenes, places, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [24, 15]);
  const line = ['cu', 'bl', 'pg', 'on', 'cl', 'ir', 'vi', 'eg', 'go', 'bf', 'bt', 'na', 'ca', 'di', 'ex'];
  const south = (id, i) => unit(b, id).pos[i][1];
  assert.deepEqual([...line].sort((a, c) => south(c, 1) - south(a, 1)), line);
  assert(passes(scenes[3].paths.cu, places['Tacking point']));
  assert.equal(scenes[3].shipState.cl, 'damaged');
  const [t, , z] = scenes[5].paths.ca.find(([, x, y]) => x === 16 && y === -18);
  const station = id => south(id, 4) * (1 - t) + south(id, 5) * t;
  assert(station('di') > z && z > station('ex'));
  assert.deepEqual(unit(b, 'si').pos[8], places['San Isidro']);
  assert.deepEqual(unit(b, 'sm').pos[9], places['Salvador del Mundo']);
  for (const [id, name] of [['ca', 'Captain alongside'], ['sn', 'San Nicolás'], ['sj', 'San José']]) {
    assert.deepEqual(unit(b, id).pos[10], places[name]);
    assert.equal(scenes[10].shipState[id], 'damaged');
  }
  assert.equal(scenes[11].shipState.tr, 'dismasted');
  assert.deepEqual(unit(b, 'pe').pos[11], places.Rescue);
});

test('Camperdown puts Story next to De Winter and separates the two breaks and the flagship surrender', () => {
  const b = studies.get('camperdown');
  const { scenes, places, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [16, 16]);
  const dutch = ['ge', 'bs', 'he', 'dv', 'vr', 'st', 'wa', 'ba', 'br', 'le', 'ma', 'ce', 'ju', 'ha', 'al', 'de'];
  const south = id => unit(b, id).pos[1][1];
  assert.deepEqual([...dutch].sort((a, c) => south(a) - south(c)), dutch);
  assert(south('wa') - south('st') > south('st') - south('vr'));
  assert(south('ha') - south('ju') > south('al') - south('ha'));
  assert(passes(scenes[3].paths.mo, places['Rear gap']));
  assert(passes(scenes[4].paths.mt, places['Astern of Delft']));
  assert(passes(scenes[5].paths.ve, places['Center gap']));
  assert(!passes(scenes[5].paths.ve, places['Rear gap']));
  assert.deepEqual(unit(b, 've').pos[6], places['Lee of Vrijheid']);
  assert.equal(scenes[7].shipState.he, 'burning');
  assert.equal(scenes[9].shipState.he, 'damaged');
  assert.equal(scenes[10].shipState.vr, 'dismasted');
  assert(passes(scenes[10].paths.cb, places['Final stand']));
  assert.equal(unit(b, 'cb').pos[11], null);
});

test('Malta separates the four landings, the halt at Żejtun and the two groups of harbor works', () => {
  const b = studies.get('malta');
  const { scenes, places } = b.pack;
  assert(passes(scenes[2].paths.ma, [60, 24]));
  assert.deepEqual(unit(b, 'nb').pos[2], places['Northern works']);
  assert.deepEqual(unit(b, 'vc').pos[4], places.Mdina);
  assert.equal(unit(b, 're').pos[4], null);
  assert(passes(scenes[5].paths.re, places['Heights above Ramla']));
  assert(passes(scenes[6].paths.re, places.Nadur));
  assert(passes(scenes[6].paths.gf, places.Xagħra));
  assert.equal(unit(b, 'be').pos[6], null);
  assert(passes(scenes[7].paths.be, places['Landing inlet']));
  assert.deepEqual(unit(b, 'be').pos[8], places.Żejtun);
  assert.deepEqual(unit(b, 'ft').pos[8], places['Fort Rohan']);
  assert.deepEqual(unit(b, 'ro').pos[9], places['Fort Rohan']);
  assert.deepEqual(unit(b, 'pa').pos[9], places.Paola);
  assert.deepEqual(unit(b, 'ma').pos[11], places.Valletta);
  assert.deepEqual(unit(b, 'be').pos[11], [87, 36]);
  assert.equal(scenes[11].paths.be[1][0], .56);
});

test('Shubra Khit puts two squares beyond the channel and keeps a reserve on the Delta bank', () => {
  const b = studies.get('shubra-khit');
  const { scenes, places, terrain } = b.pack;
  assert.equal(terrain.surface, 'delta');
  assert.equal(scenes[2].shipState.en, 'wreck');
  assert.equal(unit(b, 'en').pos[3], null);
  assert.equal(scenes[4].squares.length, 5);
  const cut = places['Irrigation channel'][1];
  for (const key of ['de', 'bo']) assert(unit(b, key).pos[4][1] > cut);
  for (const key of ['du', 'vi', 're']) assert(unit(b, key).pos[4][1] < cut);
  assert(passes(scenes[1].paths.bo, places['East passage']));
  assert(passes(scenes[6].paths.re, [4, -23]));
  assert.deepEqual(unit(b, 'bo').pos[6], places['Low rise']);
  assert.equal(scenes[7].shipState.ex, 'burning');
  assert.deepEqual(unit(b, 'rs').pos[8], places['Reserve knoll']);
  const front = ['so', 'cex', 'no'].map(key => unit(b, key).pos[8]);
  assert(front[0][0] < front[1][0] && front[1][0] < front[2][0]);
  assert.deepEqual(unit(b, 'za').pos[9], places.Bivouac);
});

test('the Pyramids separates the circuit of Bashtil from the attack by the Nile', () => {
  const b = studies.get('pyramids');
  const { scenes, places, orderOfBattle } = b.pack;
  const left = ['de', 're', 'du', 'vi', 'bo'].map(key => unit(b, key).pos[1][0]);
  assert.deepEqual(left, left.toSorted((x, y) => x - y));
  const vial = orderOfBattle.sides[0].units.find(u => u.id === 'vi');
  assert.deepEqual(vial.roster.map(u => u.name), ['22nd Light Demi-Brigade', '13th Line Demi-Brigade']);
  assert(passes(scenes[2].paths.in, places['Open interval']));
  assert(passes(scenes[2].paths.dy, places.Dyke));
  assert.deepEqual(unit(b, 'ou').pos[3], places['Garden wall']);
  assert.deepEqual(unit(b, 'dy').pos[4], places.Mosque);
  assert(passes(scenes[7].paths.vg, places['Rear angle']));
  assert(passes(scenes[7].paths.bo, places['North works']));
  assert.deepEqual(unit(b, 'ma').pos[8], places['Nile gate']);
  assert.equal(unit(b, 'pe').pos[9], null);
  assert.deepEqual(unit(b, 'du').pos[10], places['Bulaq al-Dakrur']);
  assert.deepEqual(unit(b, 'ib').pos[10], places['Road to Syria']);
});

test('the Nile separates the turn inside Guerrier, the grounding, the explosion and the four escapes', () => {
  const b = studies.get('nile');
  const { scenes, places, terrain, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [13, 13]);
  assert.deepEqual(orderOfBattle.sides[0].units.slice(9, 13).map(u => u.id), ['me', 'gt', 'ge', 'ti']);
  assert(passes(scenes[2].paths.go, places['Foley’s passage']));
  assert(passes(scenes[3].paths.au, places['First interval']));
  for (const id of ['go', 'ze', 'th', 'on', 'au']) {
    const [x, z] = unit(b, id).pos[4];
    assert(z > x - 15);
  }
  const [x, z] = unit(b, 'va').pos[4];
  assert(z < x - 15);
  const onBank = (id, scene) => shoreDistance(terrain.shoals[0], ...unit(b, id).pos[scene]) > 0;
  assert(onBank('cu', 4) && onBank('cu', 10) && !onBank('cu', 11));
  for (const id of ['go', 'th', 'le', 'ax', 'sw', 'ze']) {
    assert(!unit(b, id).pos.some((p, i) => p && onBank(id, i)));
  }
  assert.equal(scenes[7].shipState.be, 'dismasted');
  assert.deepEqual(unit(b, 'le').pos[8], places['Fifth berth']);
  assert.equal(scenes[9].shipState.or, 'burning');
  assert.deepEqual(scenes[10].blast, places['French flagship']);
  assert.equal(scenes[10].shipState.or, 'wreck');
  for (const id of ['he', 'me', 'ti', 'to']) assert(onBank(id, 15));
  for (const id of ['gt', 'ge', 'ju', 'di']) {
    assert(unit(b, id).pos[15][0] > 120);
    assert.equal(unit(b, id).pos[16], null);
  }
  assert.equal(scenes[16].shipState.ti, 'burning');
});

test('Castlebar separates the forward pairs, the town guns and the two stages of the defence of the bridge', () => {
  const b = studies.get('castlebar');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'sh').pos[0], places['Shortall’s guns']);
  assert.deepEqual(unit(b, 'kg').pos[0], places['Kilkenny guns']);
  assert.deepEqual(unit(b, 'bl').pos[4], places['Open square']);
  assert.deepEqual(unit(b, 'lo').pos[4], places.Churchyard);
  assert(passes(scenes[5].paths.ro, places['Stone bridge']));
  assert(passes(scenes[6].paths.sx, places['Stone bridge']));
  assert.deepEqual(unit(b, 'gi').pos[6], places['Stone bridge']);
  assert(unit(b, 'ch').pos[7][1] < places['Stone bridge'][1]);
  assert(passes(scenes[8].paths.ch, places['Stone bridge']));
  assert.deepEqual(unit(b, 'sg').pos[9], places['Road to Hollymount']);
});

test('Ballinamuck separates the two surrenders and keeps Cornwallis off the field', () => {
  const b = studies.get('ballinamuck');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'sa').pos[0], places['Croppies Gap']);
  assert(scenes[2].exit.includes('sa'));
  assert(passes(scenes[2].paths.cp, places['Valley road']));
  assert.deepEqual(unit(b, 'jo').pos[4], places['Bog below the fork']);
  assert(passes(scenes[6].paths.ca, places['Covered approach']));
  assert.deepEqual(unit(b, 'li').pos[7], places['Western brow']);
  assert.deepEqual(unit(b, 're').pos[8], places['Croppies Gap']);
  assert.deepEqual(unit(b, 'hu').pos[8], places['Ground behind the crest']);
  assert(scenes[9].exit.includes('hu'));
  assert.deepEqual(unit(b, 'mg').pos[9], places['Bog edge']);
  assert(!b.pack.orderOfBattle.sides[1].commanders.includes('Cornwallis'));
});

test('Tory Island keeps Anson out of the first attack and Doris out of the battle total', () => {
  const b = studies.get('tory-island');
  const { scenes, places, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [9, 8]);
  assert.equal(scenes[1].shipState.an, 'damaged');
  assert(scenes[2].exit.includes('an'));
  assert.deepEqual(unit(b, 'ca').pos[3], places['Canada’s bearing']);
  assert.deepEqual(unit(b, 'ru').pos[4], places['Robust alongside']);
  assert.deepEqual(unit(b, 'ma').pos[5], places['Across the bow']);
  assert.deepEqual(unit(b, 'be').pos[7], places['Bellone turns away']);
  assert.equal(scenes[8].shipState.be, 'burning');
  assert.deepEqual(unit(b, 'et').pos[9], places['Ethalion abreast']);
  assert(passes(scenes[10].paths.lo, places['Anson’s bow']));
  assert(passes(scenes[11].paths.rs, places['Lee passage']));
  assert.equal(scenes[12].shipState.ho, 'dismasted');
  assert.deepEqual(unit(b, 'do').pos[13], places['Entrance to Lough Swilly']);
});

test('Civita Castellana splits the 15th Light and 19th Chasseurs across the three approaches', () => {
  const b = studies.get('civita-castellana');
  const { scenes, places } = b.pack;
  assert.match(unit(b, 'kl').name, /III\/15th/);
  assert.match(unit(b, 'la').name, /15th/);
  assert.match(unit(b, 'nt').name, /three squadrons/);
  assert.equal(unit(b, 'dr').roster[1].role, 'One company');
  assert(passes(scenes[2].paths.la, places['Rome road bridge']));
  assert(passes(scenes[5].paths.kl, places['Nepi bridge']));
  assert(passes(scenes[5].paths.ne, places['Upper crossing']));
  assert.deepEqual(unit(b, 'kl').pos[8], places['Road behind Saxe']);
  assert(passes(scenes[10].paths.nd, places['Upper crossing']));
  assert.deepEqual(unit(b, 'nd').pos[10], places.Nepi);
  assert.deepEqual(unit(b, 'ga').pos[10], unit(b, 'ga').pos[9]);
});

test('At Jaffa only the square house opens to the assault while the tower holds', () => {
  const b = studies.get('jaffa');
  const { terrain, scenes, places } = b.pack;
  assert.deepEqual(terrain.walls.filter(w => w.length === 5), [[-39, 0, -27, 0, 8]]);
  assert(scenes[2].exit.includes('kl') && scenes[2].exit.includes('mu'));
  assert(passes(scenes[4].paths.ns, places['Low gate']));
  assert(passes(scenes[7].paths.sp, places['Square house']));
  assert(passes(scenes[8].paths.gr, places['Square house']));
  assert.deepEqual(unit(b, 'gr').pos[8], places.Roof);
  assert.deepEqual(unit(b, 'gr').pos[9], unit(b, 'to').pos[8]);
  assert.deepEqual(unit(b, 'bo').pos[10], places.Harbour);
  assert.deepEqual(unit(b, 'pr').pos[11], places.Captives);
  assert.deepEqual(unit(b, 'pr').pos[12], places['Shore south of town']);
  assert.deepEqual(unit(b, 'es').pos[12], places['Gaza road']);
});

test('Acre separates the tower from the curtain and sends the rear guard over the Belus last', () => {
  const b = studies.get('acre');
  const { scenes, places, terrain } = b.pack;
  const bridge = terrain.bridges[0];
  assert.equal(bridgeType(bridge, 1), 'ford');
  assert.equal(bridgeType(bridge, 2), 'timber');
  assert.equal(bridgeType(bridge, 22), 'broken');
  assert(passes(scenes[4].paths.ca, places.Ditch));
  assert(passes(scenes[6].paths.se, places['Mine gallery']));
  assert.deepEqual(terrain.walls.filter(w => w.length === 5).map(w => w[4]), [9, 14]);
  assert(passes(scenes[14].paths.ra, places['New breach']));
  assert.deepEqual(unit(b, 'ra').pos[14], places['House barricades']);
  for (const id of ['la', 'pa', 'bo']) assert(passes(scenes[19].paths[id], [118, 86]));
  for (const id of ['re', 'kl']) assert(passes(scenes[20].paths[id], [118, 86]));
  assert(passes(scenes[21].paths.mu, [118, 86]));
});

test('Mount Tabor joins the dawn squares at noon while Rampon and Vial turn the plain', () => {
  const b = studies.get('mount-tabor');
  const { scenes, places } = b.pack;
  assert(passes(scenes[1].paths.kd, places['The Bazar']));
  assert(passes(scenes[1].paths.kd, places['Eastern pass']));
  assert.deepEqual(unit(b, 'po').pos[2], places['Venoux’s post']);
  assert.deepEqual(scenes[2].squares, ['kd', 'ju']);
  assert.deepEqual(scenes[7].squares, ['kd', 'ju', 'ra', 'vi']);
  assert(scenes[8].exit.includes('ju') && scenes[8].exit.includes('kd'));
  assert.deepEqual(scenes[8].squares, ['sq', 'ra', 'vi']);
  assert.deepEqual(unit(b, 'sq').pos[8], unit(b, 'wa').pos[8]);
  assert.deepEqual(unit(b, 'le').pos[8], places['Mamluk camp']);
  assert.deepEqual(unit(b, 'ra').pos[8], places['Rampon’s approach']);
  assert.deepEqual(unit(b, 'vi').pos[8], places['Vial’s approach']);
  assert(passes(scenes[10].paths.ve, places['Fort at Fula']));
  assert.deepEqual(unit(b, 'vi').pos[11], places.Nuris);
  assert.deepEqual(unit(b, 'wa').pos[12], places.Convent);
});

test('Aboukir separates the village, redoubt and fort, with a second fight at the shrine', () => {
  const b = studies.get('aboukir');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'de').pos[6], places['Western hill']);
  assert(passes(scenes[7].paths.la, places.Wells));
  assert(passes(scenes[10].paths.mu, places['Narrow beach']));
  assert(passes(scenes[12].paths.le, places['Western parapet']));
  assert(passes(scenes[14].paths.tw, places.Gorge));
  assert.deepEqual(unit(b, 'sq').pos[14], places['Fort ditch']);
  assert(passes(scenes[15].paths.mu, places['Pasha’s tent']));
  assert(scenes[16].exit.includes('me'));
  assert(passes(scenes[18].paths.os, places['Western shrine']));
  assert(passes(scenes[19].paths.tw, places['Western shrine']));
  assert.deepEqual(unit(b, 'gd').pos[19], places['Watering beach']);
  assert.deepEqual(unit(b, 'gd').pos[21], places.Castle);
});

test('At Ostrach the restored Jettkofen bridge and the village ford carry different columns', () => {
  const b = studies.get('ostrach');
  const { scenes, places, terrain } = b.pack;
  assert(passes(scenes[5].paths.fo, places.Riedhausen));
  assert.deepEqual(unit(b, 'fo').pos[5], places.Pfrungen);
  assert.equal(bridgeType(terrain.bridges[3], 4), 'broken');
  assert.equal(bridgeType(terrain.bridges[3], 8), 'timber');
  assert(passes(scenes[9].paths.bt, places['Bridge at Ostrach']));
  assert.deepEqual(unit(b, 'bt').pos[9], places['Eastern entrance']);
  assert.equal(bridgeType(terrain.bridges[0], 12), 'broken');
  assert(passes(scenes[12].paths.gr, places['High water']));
  assert(passes(scenes[12].paths.jt, places['Jettkofen bridge']));
  assert(passes(scenes[12].paths.ap, places['Southern ford']));
  assert.equal(bridgeType(terrain.bridges[7], 16), 'timber');
  assert.equal(bridgeType(terrain.bridges[7], 17), 'broken');
});

test('At Stockach the pursuit divides before the grenadiers and cuirassiers reach the plain', () => {
  const b = studies.get('stockach');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'cy').pos[6], places.Worndorf);
  assert(passes(scenes[6].paths.mo, places.Defile));
  assert(passes(scenes[11].paths.na, places.Hirschlanden));
  assert(passes(scenes[14].paths.cy, places.Meßkirch));
  assert(passes(scenes[16].paths.gr, places.Schweingruben));
  assert.deepEqual(unit(b, 'cu').pos[16], places['Gray Forest']);
  assert(passes(scenes[19].paths.ei, places.Ederstetten));
  assert.deepEqual(unit(b, 'ei').pos[19], places['Neuhausen ob Eck']);
  assert(passes(scenes[22].paths.lt, places['Wahlwies bridge']));
});

test('Feldkirch separates the Nofels ford, the Tisis road and the wooded approach to Gallmist', () => {
  const b = studies.get('feldkirch');
  const { scenes, places, terrain } = b.pack;
  assert.equal(bridgeType(terrain.bridges[1], 7), 'ford');
  assert(passes(scenes[4].paths.ht, places['Town bridge']));
  assert(passes(scenes[7].paths.no, places['Nofels ford']));
  assert(passes(scenes[8].paths.ma, places['St Margaret']));
  assert(passes(scenes[9].paths.mi, places.Egelsee));
  assert(passes(scenes[11].paths.dg, places['Road gap']));
  assert(passes(scenes[13].paths.fr, places.Barloch));
  assert(passes(scenes[14].paths.ty, places.Roja));
  assert(passes(scenes[15].paths.je, places.Tisis));
});

test('Winterthur depends on the restored Andelfingen bridge and the lower crossing at Pfungen', () => {
  const b = studies.get('winterthur');
  const { scenes, terrain, places } = b.pack;
  assert(passes(scenes[1].paths.es, places['Thur ford']));
  assert(passes(scenes[3].paths.gp, places['Bridge at Andelfingen']));
  assert.equal(bridgeType(terrain.bridges[0], 4), 'broken');
  assert(passes(scenes[5].paths.ny, places['Pfyn bridge']));
  assert(passes(scenes[8].paths.li, places['Murg bridge']));
  assert(passes(scenes[11].paths.si, places['Pfyn bridge']));
  assert.equal(bridgeType(terrain.bridges[0], 16), 'broken');
  assert.equal(bridgeType(terrain.bridges[0], 17), 'timber');
  assert(passes(scenes[17].paths.ch, places['Bridge at Andelfingen']));
  assert(passes(scenes[20].paths.hm, places['Töss bridge']));
  assert.deepEqual(unit(b, 'hm').pos[20], places.Dättnau);
  assert(passes(scenes[23].paths.na, places['Pfungen bridge']));
});

test('The March and May rosters link directly to the supporting accounts and return', () => {
  const cited = (id, key) => {
    const { sources, orderOfBattle } = studies.get(id).pack;
    return orderOfBattle.verification.units[key].identity.sources.map(i => sources[i - 1][1]);
  };
  assert(cited('stockach', 'mg').some(url => url.includes('/mmoiresdumar02soul/page/n43/')));
  assert(cited('stockach', 'mg').some(url => url.includes('/bub_gb_-feOnggqHewC/page/n197/')));
  const { sources, orderOfBattle } = studies.get('feldkirch').pack;
  const battalion = orderOfBattle.verification.units.je.roster[0];
  assert.equal(battalion.rating, 'limited');
  assert.match(sources[battalion.sources[0] - 1][1], /Battle_of_Feldkirch/);
  assert(cited('winterthur', 'ny').some(url => url.includes('/mmoiresdemassen04massgoog/page/n485/')));
  assert(cited('winterthur', 'cw').some(url => url.includes('/bub_gb_-feOnggqHewC/page/n328/')));
});

test('At First Zürich the diversion to Dübendorf precedes the wading party and trestle bridges', () => {
  const b = studies.get('zurich-first');
  const { scenes, places, terrain, orderOfBattle } = b.pack;
  assert.equal(bridgeType(terrain.bridges[0], 6), 'broken');
  assert(passes(scenes[6].paths.lo, places['Dübendorf bridge']));
  assert(passes(scenes[7].paths.ht, places['Dübendorf bridge']));
  assert(passes(scenes[9].paths.hb, places['Glatt shallows']));
  for (const i of [2, 3]) {
    assert.equal(bridgeType(terrain.bridges[i], 11), 'absent');
    assert.equal(bridgeType(terrain.bridges[i], 12), 'timber');
  }
  assert(passes(scenes[13].paths.wa, places['Lower trestle']));
  assert(passes(scenes[15].paths.lc, places['First battery']));
  assert(passes(scenes[19].paths.ou, places['Fahr crossing']));
  assert(passes(scenes[21].paths.su, places['Sihl bridge']));
  assert.equal(orderOfBattle.verification.units.hc.roster[0].rating, 'disputed');
});

test('Second Zürich separates the ferry from the bridge and the two entries into the lower town', () => {
  const { scenes, terrain, places } = studies.get('zurich-second').pack;
  assert.equal(bridgeType(terrain.bridges[0], 5), 'absent');
  assert.equal(bridgeType(terrain.bridges[0], 6), 'pontoon');
  for (const id of ['hr', 'la', 'ou', 'bt'])
    assert(passes(scenes[6].paths[id], places['Pontoon bridge']));
  assert(passes(scenes[19].paths.ko, places.Glattbrugg));
  assert(passes(scenes[20].paths.mo, places['Sihl gate']));
  assert(passes(scenes[20].paths.kl, places['Baden gate']));
  assert(passes(scenes[21].paths.ma, places['Limmat bridge']));
});

test('On the Linth the swimmers precede the ferry and Grynau is repaired twice', () => {
  const b = studies.get('linth');
  const { scenes, terrain, places } = b.pack;
  const [swim, grynau] = terrain.bridges;
  assert.equal(bridgeType(swim, 3), 'swim');
  assert(passes(scenes[3].paths.ds, places.Swimmers));
  assert.equal(bridgeType(swim, 4), 'absent');
  assert.deepEqual([9, 10, 12, 13].map(i => bridgeType(grynau, i)), ['broken', 'timber', 'broken', 'timber']);
  assert(passes(scenes[11].paths.ld, places.Grynau));
  assert(passes(scenes[13].paths.lp, places.Grynau));
  assert.equal(unit(b, 'fy').pos[15], null);
  assert(unit(b, 'fy').pos[16]);
  assert(passes(scenes[18].paths.tu, places['Amden heights']));
  assert(passes(scenes[18].paths.wg, places['Weesen bridge']));
});

test('The two Reuss crossings at St Gotthard precede the makeshift repair and retreat past Amsteg', () => {
  const b = studies.get('gothard');
  const { scenes, places, terrain } = b.pack;
  assert.equal(terrain.relief.length, 61);
  for (const row of terrain.relief) assert.equal(row.length, 61);
  const field = b.build();
  assert(field.terrain(...places.Hospice) > field.terrain(...places.Airolo));
  assert(field.terrain(...places.Bäzberg) > field.terrain(...places.Andermatt));
  assert(passes(scenes[6].paths.gu, places['Hospental bridge']));
  assert(passes(scenes[8].paths.rs, places['Devil’s Bridge']));
  assert.equal(bridgeType(terrain.bridges[0], 9), 'broken');
  assert(passes(scenes[9].paths.lc, places['Night ford']));
  assert(passes(scenes[13].paths.vo, places['Upper ford']));
  assert.equal(bridgeType(terrain.bridges[0], 14), 'beams');
  assert(passes(scenes[14].paths.ba, places['Devil’s Bridge']));
  assert(passes(scenes[17].paths.da, places['Torrent bridge']));
  assert.equal(bridgeType(terrain.bridges[5], 18), 'broken');
  assert(passes(scenes[19].paths.su, places['Torrent bridge']));
  assert.equal(bridgeType(terrain.bridges[6], 21), 'broken');
});

test('Rosenberg holds the Muota as the eastern column seeks separate crossings on the Linth', () => {
  const b = studies.get('muotatal');
  const { scenes, places, terrain } = b.pack;
  assert(passes(scenes[0].paths.ba, places.Kinzig));
  assert(passes(scenes[5].paths.au, places.Pragel));
  assert.equal(bridgeType(terrain.bridges[1], 14), 'covered');
  assert(passes(scenes[14].paths.x, places['Stone bridge']));
  assert(passes(scenes[15].paths.fr, places['Stone bridge']));
  assert(passes(scenes[17].paths.rw, places['Netstal bridge']));
  assert.equal(bridgeType(terrain.bridges[3], 18), 'broken');
  assert.equal(bridgeType(terrain.bridges[3], 19), 'timber');
  assert(passes(scenes[19].paths.tm, places['Netstal bridge']));
  assert(passes(scenes[20].paths.hv, places['Näfels bridge']));
  assert(passes(scenes[24].paths.mi, places['Schwanden bridge']));
  assert(passes(scenes[27].paths.mi, places['Upper Sernf']));
  assert.deepEqual(unit(b, 'mi').pos[27], places['Panix Pass']);
  assert.equal(unit(b, 'tg').pos[28], null);
});

test('Magnano separates the recovery of Isolalta from the intervention on the Adige', () => {
  const b = studies.get('magnano');
  const { scenes, places } = b.pack;
  assert(passes(scenes[6].paths.av, places.Isolalta));
  assert(passes(scenes[7].paths.se, places.Isolalta));
  assert.equal(unit(b, 'cr').pos[8], null);
  assert.deepEqual(unit(b, 'na').pos[11], places['San Giovanni']);
  assert.deepEqual(unit(b, 'se').pos[12], places.Villafranca);
  assert(passes(scenes[15].paths.vi, places['Villa Fontana']));
  assert.deepEqual(unit(b, 'de').pos[18], places['Isola della Scala']);
});

test('The Adda crossings open separately and before the surrender at Verderio', () => {
  const b = studies.get('cassano');
  const { terrain, scenes, places } = b.pack;
  assert(passes(scenes[2].paths.vu, places['Brivio passage']));
  assert.equal(unit(b, 'bt').icon, 'boat');
  assert.equal(bridgeType(terrain.bridges[2], 4), 'absent');
  assert.equal(bridgeType(terrain.bridges[2], 5), 'pontoon');
  assert(passes(scenes[5].paths.rt, places['Trezzo bridge']));
  assert.equal(bridgeType(terrain.bridges[3], 12), 'absent');
  assert(passes(scenes[13].paths.me, places['Canal crossing']));
  assert(passes(scenes[13].paths.ar, places['Adda bridge']));
  assert(passes(scenes[15].paths.mo, places.Melzo));
  assert.equal(unit(b, 'se').pos[19], null);
});

test('The Trebbia distinguishes the Tidone, the upper fords and Watrin’s return', () => {
  const b = studies.get('trebbia');
  const { scenes, places } = b.pack;
  assert(passes(scenes[0].paths.po, places.Mottaziana));
  assert(passes(scenes[5].paths.ba, places.Breno));
  assert.equal(unit(b, 'ol').pos[6], null);
  assert.deepEqual(unit(b, 'ol').pos[7], places['Borgo Sant’Antonio']);
  assert(passes(scenes[9].paths.ro, places['Approach to Rivalta']));
  assert(passes(scenes[12].paths.po, places.Rivalta));
  assert(passes(scenes[19].paths.wa, places.Calendasco));
  assert(passes(scenes[19].paths.wa, places['Lower ford']));
  assert(passes(scenes[21].paths.ot, places['Nure bridge']));
});

test('Novi covers the relief of the right and the blocked hollow way separately', () => {
  const b = studies.get('novi');
  const { scenes, places } = b.pack;
  assert.equal(unit(b, 'jo').pos[2], null);
  assert(passes(scenes[8].paths.cl, places['Gully crossing']));
  assert.equal(unit(b, 'pa').pos[9], null);
  assert(passes(scenes[14].paths.li, places['Gavi road']));
  assert.equal(unit(b, 'lu').pos[15], null);
  assert(passes(scenes[16].paths.ga, places['Upper Riasco']));
  assert(passes(scenes[17].paths.co, places['Gavi gate']));
  assert.deepEqual(unit(b, 'fa').pos[18], places['Hollow way']);
  assert(passes(scenes[19].paths.mo, places['Riasco bridge']));
});

test('Genola keeps Duhesme separate and distinguishes the bridge from the flight through the Stura', () => {
  const b = studies.get('genola');
  const { scenes, places, terrain } = b.pack;
  assert(passes(scenes[0].paths.vi, places['Cuneo crossing']));
  assert.deepEqual(unit(b, 'el').pos[6], places.Genola);
  assert.deepEqual(unit(b, 'gr').pos[7], places.Centallo);
  assert(passes(scenes[8].paths.du, places['Maira bridge']));
  assert(passes(scenes[9].paths.du, places['Varaita bridge']));
  assert.equal(bridgeType(terrain.bridges[3], 12), 'absent');
  assert.equal(bridgeType(terrain.bridges[3], 13), 'swim');
  assert(passes(scenes[13].paths.sw, places['Unbridged bank']));
});

test('Callantsoog separates the landing from the two naval surrenders', () => {
  const b = studies.get('callantsoog');
  const { scenes, places, terrain } = b.pack;
  assert.equal(terrain.dunes.length, 2);
  assert(passes(scenes[1].paths.bo, places['First boats']));
  assert(passes(scenes[10].paths.ha, places.Nieuwediep));
  assert(passes(scenes[11].paths.mo, places.Huisduinen));
  assert.deepEqual(unit(b, 'mo').pos[11], places['The Helder']);
  assert(scenes[12].exit.includes('fl'));
  assert(scenes[14].exit.includes('ne'));
});

test('Krabbendam separates the houses from the dike and recalls the second battalion', () => {
  const b = studies.get('krabbendam');
  const { scenes, places } = b.pack;
  assert(passes(scenes[4].paths.bo, places.Junction));
  assert.deepEqual(unit(b, 'bo').pos[4], places.Eenigenburg);
  assert.deepEqual(unit(b, 'vt').pos[6], places.Krabbendam);
  assert.deepEqual(unit(b, 'sm').pos[6], [1, -4]);
  assert.deepEqual(unit(b, 'tw').pos[7], places.Burgerbrug);
  assert.deepEqual(unit(b, 'mc').pos[8], places['First houses']);
});

test('Bergen gives the four columns distinct objectives and waits for the repair at Schoorldam', () => {
  const b = studies.get('bergen');
  const { scenes, places, terrain } = b.pack;
  assert.deepEqual(unit(b, 'ab').pos[2], places.Hoorn);
  assert.deepEqual(unit(b, 'dd').pos[5], places.Warmenhuizen);
  assert.deepEqual(unit(b, 'es').pos[8], places.Bergen);
  assert.equal(bridgeType(terrain.bridges[5], 10), 'broken');
  assert.equal(bridgeType(terrain.bridges[5], 11), 'timber');
  assert(scenes[11].exit.includes('he') && scenes[11].exit.includes('ze'));
  assert.deepEqual(unit(b, 'dn').pos[13], places.Oudkarspel);
  assert.deepEqual(unit(b, 'ab').pos[17], places.Schagen);
  assert.deepEqual(unit(b, 'ff').pos[17], [131, 60]);
});

test('Alkmaar distinguishes the two avenues, seizure of the road and occupations on 3 October', () => {
  const b = studies.get('alkmaar');
  const { places } = b.pack;
  assert.deepEqual(unit(b, 'et').pos[6], places.Avenue);
  assert.deepEqual(unit(b, 'nt').pos[9], places['Shell road']);
  assert.deepEqual(unit(b, 'ha').pos[10], places['Gun line']);
  assert.deepEqual(unit(b, 'et').pos[13], places.Bergen);
  assert.deepEqual(unit(b, 'ab').pos[14], places['Egmond aan Zee']);
  assert.deepEqual(unit(b, 'es').pos[14], places['Egmond aan den Hoef']);
  assert.deepEqual(unit(b, 'bu').pos[15], places.Alkmaar);
});

test('Castricum divides the pursuit and reopens the bridge before the counterattack', () => {
  const b = studies.get('castricum');
  const { scenes, places, terrain } = b.pack;
  assert.deepEqual(unit(b, 'cl').pos[2], places.Akersloot);
  assert(passes(scenes[8].paths.dr, places['Western track']));
  assert(passes(scenes[8].paths.pa, places['Eastern road']));
  assert.equal(bridgeType(terrain.bridges[0], 7), 'timber');
  assert.equal(bridgeType(terrain.bridges[0], 8), 'broken');
  assert.equal(bridgeType(terrain.bridges[0], 10), 'timber');
  assert(scenes[8].exit.includes('rg'));
  assert.deepEqual(unit(b, 'rg').pos[10], places['Russian gun line']);
});

test('Heliopolis leaves the small square at Matariya and sends Lagrange back to Cairo', () => {
  const b = studies.get('heliopolis');
  const { places, scenes } = b.pack;
  assert.deepEqual(scenes[1].squares, ['rl', 'rr', 'fa', 'fb', 'sm']);
  assert.deepEqual(scenes[6].squares, ['rl', 'rr', 'fa', 'fb']);
  assert.deepEqual(unit(b, 'sm').pos[9], places.Matariya);
  assert.deepEqual(unit(b, 'ib').pos[5], places.Cairo);
  assert.deepEqual(unit(b, 'le').pos[9], places['El Khanka']);
  assert(passes(scenes[10].paths.lg, places.Matariya));
  assert.deepEqual(unit(b, 'lg').pos[10], places['Northern gate']);
});

test('Savona stays isolated as the two French columns rejoin at Voltri', () => {
  const b = studies.get('liguria-1800');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'ga').pos[4], places.Sassello);
  assert.deepEqual(unit(b, 'ga').pos[8], places.Pontinvrea);
  assert(passes(scenes[9].paths.ga, places.Veirera));
  assert(passes(scenes[10].paths.re, places.Voltri));
  assert(passes(scenes[11].paths.gd, places.Polcevera));
  assert.deepEqual(unit(b, 'fo').pos[11], unit(b, 'fo').pos[1]);
});

test('Genoa separates the two sorties, the capture of the galley and the evacuation', () => {
  const b = studies.get('genoa-siege');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'sp').pos[4], places['Two Brothers']);
  assert.deepEqual(unit(b, 'di').pos[5], places.Diamante);
  assert.deepEqual(unit(b, 'so').pos[7], places['Monte Fasce']);
  assert(passes(scenes[9].paths.ga, places['Two Brothers']));
  assert.deepEqual(unit(b, 'so').pos[10], places['Creto ridge']);
  assert(scenes[11].exit.includes('so'));
  assert(scenes[14].exit.includes('lp'));
  assert.deepEqual(unit(b, 'ma').pos[16], places['River bridge']);
  assert.deepEqual(unit(b, 'ga').pos[17], places['Road to Voltri']);
  assert.deepEqual(unit(b, 'vo').pos[17], places['To the Bocchetta']);
});

test('Lannes precedes the First Consul over the Great St Bernard while Chabran comes from the west', () => {
  const b = studies.get('great-st-bernard');
  const { places, scenes } = b.pack;
  assert(passes(scenes[1].paths.la, places['Great St Bernard']));
  assert.deepEqual(unit(b, 'la').pos[1], places['Saint-Rhémy']);
  assert.deepEqual(unit(b, 'be').pos[2], places.Aosta);
  assert.deepEqual(unit(b, 'na').pos[4], places.Martigny);
  assert(passes(scenes[5].paths.na, places['Great St Bernard']));
  assert(passes(scenes[4].paths.ch, places.Villeneuve));
  assert.deepEqual(unit(b, 'cm').pos[7], places.Aosta);
});

test('Bard separates the mountain bypass, two gun routes and the later breach', () => {
  const b = studies.get('bard');
  const { places, scenes, terrain } = b.pack;
  assert(passes(scenes[2].paths.la, places.Albard));
  assert.deepEqual(unit(b, 'ri').pos[2], places.Albard);
  assert(passes(scenes[5].paths.li, places['Cou ridge']));
  assert(passes(scenes[6].paths.lo, places['Foot of the wall']));
  for (const id of ['ma', 'tr']) assert(passes(scenes[7].paths[id], places['The street']));
  assert.deepEqual(unit(b, 'ar').pos[9], places['Church battery']);
  assert.equal(terrain.walls.filter(w => w[4] === 10).length, 1);
});

test('Montebello alternates possession of Casteggio before Victor’s 96th enters', () => {
  const b = studies.get('montebello');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'sc').pos[0], places.Casteggio);
  assert.deepEqual(unit(b, 'wa').pos[3], places.Casteggio);
  assert.deepEqual(unit(b, 'or').pos[4], places.Casteggio);
  assert.deepEqual(unit(b, 'ct').pos[7], places.Casteggio);
  assert(passes(scenes[7].paths.rv, places['Dordone sector']));
  assert.deepEqual(unit(b, 'sc').pos[8], places.Genestrello);
});

test('Marengo opens the trestle before the grenadiers cross and the Guard falls back', () => {
  const b = studies.get('marengo');
  const { scenes, places, terrain } = b.pack;
  assert.equal(bridgeType(terrain.bridges[4], 7), 'absent');
  assert.equal(bridgeType(terrain.bridges[4], 8), 'timber');
  assert.deepEqual(unit(b, 'lt').pos[8], places.Marengo);
  assert.deepEqual(unit(b, 'rv').pos[9], places.Marengo);
  assert.deepEqual(scenes[11].squares, ['gd']);
  assert.deepEqual(unit(b, 'cc').pos[12], places['Castel Ceriolo']);
  assert.deepEqual(unit(b, 'me').pos[13], places.Alessandria);
});

test('Marengo brings Boudet back before Kellermann cuts into Zach’s column', () => {
  const b = studies.get('marengo');
  const { scenes, places } = b.pack;
  assert(passes(scenes[14].paths.ni, places['Cascina Grossa']));
  assert(scenes[17].exit.includes('ds'));
  assert(passes(scenes[17].paths.ke, places['North of the road']));
  assert(scenes[18].exit.includes('za'));
  assert.deepEqual(unit(b, 'ga').pos[20], places.Marengo);
});

test('Engen distinguishes the reverse at Ehingen from the later entry into Engen', () => {
  const b = studies.get('engen');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'ri').pos[2], places.Watterdingen);
  assert.deepEqual(unit(b, 'bo').pos[8], places.Ehingen);
  assert.deepEqual(unit(b, 'li').pos[8], places.Orchards);
  assert.deepEqual(unit(b, 'bo').pos[9], places.Mühlhausen);
  assert.deepEqual(unit(b, 'gn').pos[9], places.Ehingen);
  assert.deepEqual(unit(b, 'ne').pos[12], places.Stetten);
  assert(passes(scenes[13].paths.br, places['Western wood']));
  assert.deepEqual(unit(b, 'ja').pos[14], places.Engen);
  assert.deepEqual(unit(b, 'bo').pos[14], places.Outskirts);
});

test('Stockach separates Molitor, the two hussar regiments and the late 38th', () => {
  const b = studies.get('stockach-1800');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'mo').pos[3], places.Wahlwies);
  assert.deepEqual(unit(b, 'la').pos[4], places['Bodman heights']);
  assert.deepEqual(unit(b, 'va').pos[4], places['Lake road']);
  for (const id of ['ei', 'ni']) assert(passes(scenes[7].paths[id], places.Stockach));
  assert(passes(scenes[8].paths.ei, places.Pursuit));
  assert.deepEqual(unit(b, 'go').pos[8], places.Eigeltingen);
  assert.deepEqual(unit(b, 'go').pos[9], places.Nellenburg);
});

test('Messkirch holds Montrichard until Molitor attacks and keeps a second front at Boll', () => {
  const b = studies.get('messkirch');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'ar').pos[2], places['Guns at the exit']);
  assert.deepEqual(unit(b, 'ar').pos[3], places['Krumbach wood']);
  assert.deepEqual(unit(b, 'mo').pos[6], places.Messkirch);
  assert(passes(scenes[7].paths.mt, places['Southwest plateau']));
  assert.deepEqual(unit(b, 'mt').pos[7], places['Market street']);
  assert.deepEqual(unit(b, 'lo').pos[9], places['Heudorf wood']);
  assert.deepEqual(unit(b, 're').pos[12], places['Forest point']);
  assert.deepEqual(unit(b, 'ba').pos[13], places['Road to Boll']);
  for (const id of ['rb', 'rc']) assert(passes(scenes[14].paths[id], places.Krumbach));
  assert.deepEqual(unit(b, 'rc').pos[14], places.Boll);
});

test('Biberach sends the 13th and 17th through town after the infantry and hussars ford the Riß', () => {
  const b = studies.get('biberach-1800');
  const { places, scenes, terrain } = b.pack;
  assert(passes(scenes[5].paths.ri, places.Ford));
  for (const id of ['ln', 'hu']) assert(passes(scenes[6].paths[id], places.Ford));
  assert.equal(bridgeType(terrain.bridges[1], 6), 'ford');
  assert.equal(bridgeType(terrain.bridges[1], 7), 'absent');
  assert(passes(scenes[7].paths.dr, places['Town bridge']));
  assert.deepEqual(unit(b, 'dr').pos[7], places['Memmingen road']);
  assert.deepEqual(unit(b, 'br').pos[8], places.Mettenberg);
  assert(passes(scenes[10].paths.bn, places['Northern crossing']));
});

test('Höchstädt opens the Danube in stages before the evening crossings on the Brenz front', () => {
  const b = studies.get('hochstadt');
  const { terrain, places, scenes } = b.pack;
  const [swim, gremheim, blindheim, dillingen, lauingen] = terrain.bridges;
  assert.equal(bridgeType(swim, 2), 'swim');
  assert(passes(scenes[2].paths.sw, places.Swimmers));
  assert.equal(unit(b, 'bt').icon, 'boat');
  assert.equal(bridgeType(gremheim, 2), 'broken');
  assert.equal(bridgeType(gremheim, 3), 'beams');
  assert.deepEqual(unit(b, 'pu').pos[3], places.Gremheim);
  assert.deepEqual(unit(b, 'lv').pos[4], places.Blindheim);
  for (const bridge of [gremheim, blindheim]) assert.equal(bridgeType(bridge, 5), 'timber');
  assert(passes(scenes[9].paths.me, places.Schretzheim));
  for (const bridge of [dillingen, lauingen]) {
    assert.equal(bridgeType(bridge, 11), 'broken');
    assert.equal(bridgeType(bridge, 12), 'timber');
  }
  assert.deepEqual(unit(b, 'mt').pos[13], places.Gundelfingen);
});

test('Ampfing changes command once and sends the dragoons back before the guns escape', () => {
  const b = studies.get('ampfing');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'ds').pos[0], places['Aschau am Inn']);
  assert.deepEqual(unit(b, 'au').pos[3], places.Rattenkirchen);
  assert(scenes[5].exit.includes('ha'));
  assert.deepEqual(scenes[5].paths.bs[0].slice(1), unit(b, 'ha').pos[4]);
  for (const id of ['dg', 'cp']) assert(passes(scenes[7].paths[id], places['Ridge exit']));
  assert.deepEqual(unit(b, 'by').pos[8], places.Sachsenstätt);
  assert.deepEqual(unit(b, 'gj').pos[9], places.Ramsau);
});

test('At Hohenlinden the 48th turns west while Walther holds and the Poles relieve Drouet', () => {
  const b = studies.get('hohenlinden');
  const { places, scenes, terrain } = b.pack;
  assert.equal(terrain.surface, 'snow');
  assert(terrain.roads[0][0] > terrain.roads[1][0]);
  assert.deepEqual(unit(b, 'mc').pos[0], places['Forest exit']);
  assert(passes(scenes[5].paths.ri, places['Saint Christoph']));
  assert.deepEqual(unit(b, 'di').pos[5], places['Gap in the column']);
  assert.deepEqual(unit(b, 'ri').pos[7], places['Road junction']);
  assert.deepEqual(unit(b, 'ri').pos[9], places.Highway);
  assert(unit(b, 'wa').pos[9][0] > places.Maitenbeth[0]);
  assert.deepEqual(unit(b, 'po').pos[11], places['Polish advance']);
  assert.deepEqual(unit(b, 'rs').pos.at(-1), places.Wasserburg);
});

test('The diversion at Pozzolo precedes the main passage above Borghetto', () => {
  const b = studies.get('mincio-1800');
  const { places, scenes, terrain } = b.pack;
  const phase = (n) => terrain.bridges.map(span => bridgeType(span, n - 1));
  assert.deepEqual(phase(2), ['ferry', 'absent', 'timber', 'absent', 'absent']);
  assert.deepEqual(phase(3), ['pontoon', 'absent', 'timber', 'absent', 'absent']);
  assert.deepEqual(unit(b, 'fl').pos[2], places['Borghetto road']);
  assert(passes(scenes[8].paths.co, [-6, 59]));
  assert(passes(scenes[10].paths.ga, [6, 59]));
  assert.deepEqual(phase(12), ['pontoon', 'timber', 'timber', 'ferry', 'absent']);
  assert.deepEqual(phase(13).slice(-2), ['pontoon', 'absent']);
  assert.deepEqual(phase(15).slice(-2), ['pontoon', 'pontoon']);
  assert.deepEqual(unit(b, 'ds').pos[13], places['Wood below Salionze']);
  assert.deepEqual(unit(b, 'bo').pos[15], places['Heights of Valeggio']);
  assert(scenes[17].exit.includes('bp'));
  assert.deepEqual(unit(b, 'le').pos[17], places.Bridgehead);
});

test('Aboukir separates the flat boats, transport boats, later lift and reinforcement of the castle', () => {
  const b = studies.get('aboukir-landing');
  const { places, scenes } = b.pack;
  assert.equal(b.pack.start, '1801-03-08');
  assert(scenes[4].exit.includes('rb'));
  assert.deepEqual(unit(b, 'sp').pos[4], places['Height of the Wells']);
  assert.equal(unit(b, 'gd').pos[5], null);
  assert(scenes[6].exit.includes('gb'));
  assert(scenes[7].exit.includes('lb'));
  assert.deepEqual(scenes[7].paths.ct[0].slice(1), places['Transport beach']);
  assert.equal(unit(b, 'nx').pos[7], null);
  assert.deepEqual(scenes[9].paths.co[0].slice(1), unit(b, 're').pos[8]);
  assert.deepEqual(unit(b, 'lt').pos[10], places['Battery on the spit']);
  assert.deepEqual(unit(b, 'bc').pos[11], places['Blockade line']);
});

test('Mandora separates the two rear guards and the two actions along the canal', () => {
  const b = studies.get('mandora');
  const { places, scenes } = b.pack;
  assert.deepEqual(unit(b, 'lx').pos[0], places.Ruins);
  assert.deepEqual(unit(b, 'si').pos[0], places['Canal guns']);
  assert(passes(scenes[6].paths.lx, places['Coastal track']));
  assert.deepEqual(unit(b, 'dl').pos[6], places['Canal guns']);
  assert.equal(unit(b, 'ft').pos[7], null);
  assert(passes(scenes[8].paths.ft, places['Green Hill']));
  assert.deepEqual(unit(b, 'ft').pos[8], places['Dike bridge']);
  assert.deepEqual(unit(b, 'mo').pos[10], places.Ruins);
});

test('Alexandria adds the new works to the Mandora ridge and separates the charges', () => {
  const b = studies.get('alexandria');
  const { places, terrain, scenes } = b.pack;
  const earlier = studies.get('mandora').pack.terrain;
  assert.deepEqual(terrain.coasts, earlier.coasts);
  assert.deepEqual(terrain.hills, earlier.hills);
  assert(terrain.earthworks.length > earlier.earthworks.length);
  assert.deepEqual(unit(b, 'df').pos[1], unit(b, 'ou').pos[0]);
  assert(passes(scenes[4].paths.rp, places['Outer ditch']));
  assert.deepEqual(unit(b, 'br').pos[10], places['Dike bridge']);
  assert(unit(b, 'bv').pos[9][1] < 0 && unit(b, 'rz').pos[9][1] > 0);
  assert(passes(scenes[11].paths.rz, [21, -13]));
  assert.deepEqual(unit(b, 'si').pos[11], places['Outer ditch']);
  assert.deepEqual(unit(b, 'ab').pos[14], places['Lake depot']);
});

test('The Cairo expedition uses the Menouf canal in both directions and takes the two banks in stages', () => {
  const b = studies.get('cairo-1801');
  const { scenes, places, terrain } = b.pack;
  assert.equal(bridgeType(terrain.bridges[2], 7), 'ferry');
  assert.equal(bridgeType(terrain.bridges[2], 8), 'absent');
  assert(passes(scenes[8].paths.cv, places['Menouf canal']));
  assert(passes(scenes[11].paths.bo, places['Menouf canal']));
  assert(passes(scenes[14].paths.ty, [62, 114]));
  assert.deepEqual(unit(b, 'gt').pos[14], places['Giza gate']);
  assert.deepEqual(unit(b, 'ty').pos[14], places['Fort Sulkowski']);
  assert.deepEqual(unit(b, 'st').pos[15], places.Citadel);
});

test('Coote turns the isthmus by lake, brings ships in from the sea and meets the eastern column', () => {
  const b = studies.get('alexandria-siege');
  const { scenes, places } = b.pack;
  assert.deepEqual(unit(b, 'th').pos[2], places['North work']);
  assert.deepEqual(unit(b, 'nc').pos[2], places['Nole Hill']);
  assert.deepEqual(scenes[4].paths.cv[0].slice(1), places['Landing place']);
  assert(passes(scenes[6].paths.ch, places['Entrance channel']));
  assert.deepEqual(unit(b, 'ch').pos[6], places['Inshore anchorage']);
  assert.deepEqual(unit(b, 'cv').pos[8], places['Lake battery']);
  assert(passes(scenes[11].paths.sm, places['Near the harbour']));
  assert(passes(scenes[15].paths.gn, places.Nicopolis));
  assert.deepEqual(unit(b, 'gn').pos[15], places['Pompey’s Pillar']);
  assert.deepEqual(unit(b, 'sm').pos[15], places['Fort du Vivier']);
});

test('Copenhagen separates the three missed stations, the two changes of flag and the withdrawal', () => {
  const b = studies.get('copenhagen');
  const { scenes, places, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [18, 12]);
  assert.deepEqual(unit(b, 'be').pos[5], places['Edge of the bank']);
  assert.deepEqual(unit(b, 'ru').pos[5], [49, 64]);
  assert(unit(b, 'agm').pos[5][1] > places['Southern spit'][1]);
  assert(passes(scenes[6].paths.el, places['Inside track']));
  assert.deepEqual(unit(b, 'of').pos[8], places.Holsteen);
  assert.equal(scenes[8].shipState.db, 'burning');
  assert.deepEqual(scenes[13].paths.of[0].slice(1), places.Holsteen);
  assert.deepEqual(unit(b, 'el').pos[15], places['Second grounding']);
  assert.deepEqual(scenes[16].blast, places['Northward drift']);
  assert.deepEqual(unit(b, 'be').pos[16], places['Isis anchorage']);
});

test('First Algeciras keeps the two shoals and the distinct British boat missions in order', () => {
  const b = studies.get('algeciras');
  const { places, scenes, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [3, 6]);
  assert.deepEqual(unit(b, 'po').pos[2], places['Pompée at anchor']);
  assert.deepEqual(unit(b, 'ha').pos[4], places['Tack towards shore']);
  assert.deepEqual(unit(b, 'ha').pos[5], places['Northern shoal']);
  assert.deepEqual(unit(b, 'de').pos[7], places['Shallows off the town']);
  assert.deepEqual(unit(b, 'in').pos[7], places['South berth']);
  assert.deepEqual(unit(b, 'po').pos[9], places['Tow line']);
  assert.deepEqual(unit(b, 'au').pos[10], places['Reef edge']);
  assert.equal(scenes[11].shipState.ha, 'dismasted');
  assert.deepEqual(scenes[12].paths.gb[0].slice(1), unit(b, 'cp').pos[11]);
});

test('Second Algeciras separates the tow, mistaken fire, two losses and the surrendered prize', () => {
  const b = studies.get('algeciras-second');
  const { places, scenes, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [9, 5]);
  for (const id of ['ha', 'idn']) {
    assert.ok(unit(b, id).pos[2][1] < places['Punta Carnero'][1]);
    assert.deepEqual(unit(b, id).pos[12], unit(b, id).pos[2]);
  }
  assert.deepEqual(unit(b, 'su').pos[5], places['Line of fire']);
  assert.deepEqual(scenes[6].exchange, [['he', 'rc', 'friendly-fire', 0.25]]);
  assert.equal(scenes[7].shipState.he, 'burning');
  assert.equal(scenes[7].night, 1);
  assert.deepEqual(scenes[8].blast, places['First explosion']);
  assert.equal(scenes[8].shipState.rc, 'wreck');
  assert.equal(scenes[9].shipState.he, 'burning');
  assert.deepEqual(scenes[10].blast, places['Second explosion']);
  assert.equal(scenes[10].shipState.he, 'wreck');
  assert.deepEqual(unit(b, 'an').pos[9], places['The prize']);
  assert.deepEqual(scenes[11].exchange, [['ca', 'an', 'cannon', 1], ['ve', 'an', 'cannon', 1]]);
  assert.ok(scenes[12].night < scenes[7].night);
});

test('Sancti Petri keeps Hood on the shoal until the boats reach him and distinguishes both tows', () => {
  const b = studies.get('sancti-petri');
  const { places, scenes, orderOfBattle } = b.pack;
  assert.deepEqual(orderOfBattle.sides.map(s => s.vessels), [1, 2]);
  assert.deepEqual(scenes[1].exchange, [['fo', 've', 'cannon', 1]]);
  assert.deepEqual(unit(b, 'th').pos[4], places['Raking position']);
  assert.deepEqual(unit(b, 've').pos[5], places.Mainmast);
  for (let n = 6; n <= 10; n++) assert.deepEqual(unit(b, 've').pos[n], places['Rocky shoal']);
  assert.deepEqual(scenes[6].paths.gi[0].slice(1), unit(b, 'ca').pos[5]);
  assert.deepEqual(unit(b, 'gi').pos[7], places.Alongside);
  assert.equal(scenes[7].shipState.ve, 'dismasted');
  for (const [boat, ship] of [['bc', 'ca'], ['bs', 'sp']]) {
    assert.deepEqual(scenes[10].paths[boat][0].slice(1), unit(b, ship).pos[9]);
  }
  assert.deepEqual(unit(b, 'th').pos[10], places['Thames at anchor']);
  assert.deepEqual(unit(b, 'th').pos[11], places['The frigate’s tow']);
  assert.deepEqual(unit(b, 've').pos[11], places['Safe water']);
  assert.deepEqual(unit(b, 've').pos[12], places['Tow changes']);
  assert.ok(unit(b, 'sp').pos[12][1] > unit(b, 've').pos[12][1]);
  assert.equal(scenes[13].shipState.ve, 'damaged');
});

// The renderer draws channels as strips and land as polygons or ellipses. Sample the
// actual legs between scene waypoints, including fast crossings between cues.
function onStrip(x, z, [a, b], [c, d], width) {
  const dx = c - a;
  const dz = d - b;
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a - t * dx, z - b - t * dz) < width / 2;
}

function wet(terrain, x, z, index) {
  const { sea, rivers = [] } = terrain;
  if ((sea || terrain.lakes?.length) && landDepth(terrain, x, z) < 0 && !frozen(terrain, 0, index)) return true;
  return rivers.some(([width, ...line], n) =>
    !frozen(terrain, n + 1, index) && line.some((q, i) => i && onStrip(x, z, line[i - 1], q, width))
  );
}

function* track(path) {
  yield path[0].slice(1);
  for (let i = 1; i < path.length; i++) {
    const [, x, z] = path[i - 1];
    const [, u, v] = path[i];
    const samples = Math.ceil(2 * Math.hypot(u - x, v - z));
    for (let n = 1; n <= samples; n++) yield [x + (n * (u - x)) / samples, z + (n * (v - z)) / samples];
  }
}

// Crossings without a drawn bridge still have to pass the named site.
const crossings = new Map([
  ['cadzand', ['Left passage', 'Right passage']],
  ['sluis', ['Low tide passage']],
  ['sprimont', ['Sougné ford', 'Halleux passage', 'Esneux crossing', 'Nonceveux crossing', 'Chanxhe passage']],
  ['puiflijk', ['Canal crossing']],
  ['venlo-approach', ['Roermond ferry']],
  ['siegburg', ['Meindorf ford', 'Menden ford', 'Lower Agger', 'Lohmar passage', 'Blankenberg passage']],
  ['wied-bridge', ['Lower passage']],
  ['neuwied-june', ['Leutesdorf passage', 'Neuwied passage']],
  ['arcole', ['Albaredo ferry']],
  ['alpone', ['Vial crossing']],
  ['ronco', ['Raft passage']],
  ['fontaniva', ['Old bed ford', 'Upper ford', 'Lower ford', 'Cavalry ford']],
  ['bassano-november', ['Upper ford']],
  ['lavis', ['Cavalry ford']],
  ['cerea', ['Ronco ferry']],
  ['primolano', ['Ford of the 4th']],
  ['vobarno', ['Chiese ford']],
  ['valeggio', ['Adige ferry']],
  ['borghetto', ['Gardanne’s ford']],
  ['po-march', ['Ferry']],
  ['lodi', ['Shallow channel']],
  ['lodi-flanks', ['Mozzanica ford', 'Rusca’s crossing']],
  ['cherasco', ['Alba ferry']],
  ['ellero', ['Ford of the Ellero']],
  ['mondovi', ['Prata crossing', 'Cavalry ford', 'Moline ford', 'Ellero ford']],
  ['san-michele', ['Ford below the farm', 'Return through the torrent']],
  ['corsaglia', ['Tanaro attempt', 'Goretti passage']],
  ['ceva', ['Belbo passage']],
  ['dego', ['Pra Marenco ford']],
  ['dego-second', ['Pra Marenco ford']],
  ['boissano', ['Rusca’s crossing', 'Reserve crossing', 'Coast passage']],
  ['mannheim-crossing', ['Ilvesheim ford']],
  ['carcare', ['Convent ford']],
  ['aywaille', ['Sougné ford', 'Nonceveux passage']],
  ['aldenhoven', ['Mariaweiler ford', 'Southern crossing', 'Winden passage', 'Ratheim passage']],
  ['dueren', ['Mariaweiler passage', 'Düren approach', 'Lendersdorf passage', 'Winden ford']],
  ['ratheim', ['Island passage', 'Evening passage']],
  ['boxtel', ['Upstream sector']],
  ['boxtel-bridges', ['Western passage', 'Upstream crossing', 'Northern passage']],
  ['montcheutin', ['Termes', 'Mouron ford']],
  ['chemille', ['Upper passage', 'Road passage']],
  ['thouars', ['Gué-au-Riche']],
  ['saumur', ['Chacé ford']],
  ['viree-de-galerne', ['First crossing', 'Ancenis passage']],
  ['entrammes', ['Upper passage']],
  ['ceret', ['River bank', 'Arles ford']],
  ['mas-deu', ['Western passage', 'Eastern passage', 'Road crossing']],
  ['perpignan', ['Canal de Perpignan', 'Canal passage']],
  ['villelongue', ['Brouilla ford']],
  ['oms', ['Riucerdà passage']],
  ['le-boulou', ['Brouilla ford', 'Trompettes ford', 'St Jean ford', 'Ortaffa passage']],
  ['olette', ['Crossing near Olette']],
  ['montella', ['Valira crossing']],
  ['llobregat', ['Ford sector']],
  ['black-mountain', ['Boadella passage']],
  ['el-roure', ['Upper passage', 'River bend', 'Lower passage']],
  ['besalu', ['Main road ford']],
  ['pontos', ['Arenys ford', 'Calabuig ford', 'Vilajoan ford', 'Upper fords', 'Torroella ford', 'Armentera passage']],
  ['bascara', ['Vilert ford', 'Torroella ford', 'Sant Miquel ford']],
  ['bellver-1795', ['Passage below Baltarga']],
  ['sare', ['Bidasoa crossing']],
  ['san-marcial', ['Upper ford']],
  ['deba', ['First passage', 'Upper ford']],
  ['nice-1792', ['Lower Var ford']],
  ['sospel-1793', ['La Commenda', 'Castillon ravine']],
  ['utelle-feb', ['Les Moulins', 'Cros ford']],
  ['vesubie', ['Figaret crossing']],
  ['belvedere', ['Lantosque crossing', 'Planchette', 'Lower return', 'Saint-Julien crossing', 'Village crossing', 'Graus crossing']],
  ['perus', ['Upper crossing', 'Lower crossing', 'Nièya ford']],
  ['isola', ['Tinée crossing']],
  ['cogoule', ['Rio ford']],
  ['flaut', ['Gordolasque ford', 'Del Vesco crossing']],
  ['gilette', ['Rabinel ford', 'Lower ford']],
  ['forez', ['Roanne passage', 'Feurs passage']],
  ['avignon', ['Barbentane ferry']],
  ['cadenet', ['Cadenet ferry']],
  ['malbousquet', ['Arènes ford']],
  ['mas-deu-ricardos', ['Western passage', 'Eastern passage', 'Réart', 'Road crossing']],
  ['saorge-1794', ['Bendola crossing']],
  ['menin-breakout', ['Shallow reach']],
  ['courtrai', ['Eastern ford']],
  ['ingelmunster', ['West ford', 'East ford']],
  ['wattrelos', ['Ford near Trieu', 'Lower ford']],
  ['tourcoing-town', ['Southern ford', 'Western ford']],
  ['merbes', ['Swimmers']],
  ['marchienne', ['Soland’s ford', 'Swimmers']],
]);

test('land routes use mapped crossings and ships stay on water or lie still in the ice', () => {
  for (const b of atlas) {
    const terrain = b.pack.terrain;
    if (!terrain.rivers && !terrain.sea && !terrain.lakes?.length) continue;
    const { bridges = [] } = terrain;
    for (const u of b.sides.flatMap((s) => s.units)) {
      for (const [i, pos] of u.pos.entries()) {
        if (!pos) continue;
        const path = b.story[i].paths[u.id] ?? [[0, ...pos]];
        const icebound = isVessel(u.icon) && terrain.sea && frozen(terrain, 0, i) &&
          path.every(([, x, z]) => x === pos[0] && z === pos[1]);
        // Test the centre of a land symbol and the centre of each vessel.
        const offsets = isVessel(u.icon) && u.children ? u.children.map((c) => c.offset) : [[0, 0]];
        for (const [east, south] of track(path)) {
          for (const [dx, dz] of offsets) {
            const x = east + dx;
            const z = south + dz;
            if (wet(terrain, x, z, i) === isVessel(u.icon)) continue;
            if (icebound && landDepth(terrain, x, z) < 0) continue;
            if (!isVessel(u.icon)) {
              if (bridges.some(bridge => {
                const [x1, z1, x2, z2, w] = bridge;
                return !['absent', 'broken'].includes(bridgeType(bridge, i)) && onStrip(x, z, [x1, z1], [x2, z2], w);
              })) continue;
              if (crossings.get(b.id)?.some((key) => distance([x, z], b.pack.places[key]) < 4))
                continue;
            }
            assert.fail(b.id + ' scene ' + (i + 1) + ' · ' + u.id + ' at ' + [x, z]);
          }
        }
      }
    }
  }
});
