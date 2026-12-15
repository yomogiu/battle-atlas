const assert=require('node:assert/strict'),kit=require('./kit.cjs');
const json=p=>JSON.parse(JSON.stringify(p));
const sample=require('./examples/starter.json');
const b=kit.compile(sample);
const u=b.sides[0].units[0];
assert.deepEqual(json(u.pos),[[-16,0],[-16,0],[15,0]]);
assert.deepEqual(json(b.story[0].paths.west),[[0,-47,-8],[.85,-16,0]]);
assert.equal(b.story[0].cues[0].length,5);
const W=b.build();
assert.equal(b.story[0].cues[0].length,6);
assert.equal(b.story[0].cues[0][5],W.terrain(0,0)+1);
assert.deepEqual(json(kit.positionAt(W,b,0,u,.425)).slice(0,2),[-31.5,-4]);
assert.deepEqual(json(b.pack),sample);
assert.equal(b.actors(W,1,b,.4).guns.length,6);
const invalid=[
 [p=>p.version=0,/version/],
 [p=>p.terrain.roads[0][2]=p.terrain.roads[0][1],/repeated/],
 [p=>p.sides[1].units[0].id='west',/Duplicate/],
 [p=>p.sides[1].units[0].at='missing',/unknown place/],
 [p=>p.scenes[0].enter={west:[6,1]},/already/],
 [p=>p.scenes[0].move.unknown=[0,0],/unknown unit/],
 [p=>p.scenes[1].paths={west:[[0,0,0],[.9,5,5]]},/previous position/],
 [p=>p.scenes[1].paths={west:[[.6,-16,0],[.3,5,5]]},/increase/],
 [p=>p.scenes[2].watch={other:'Go'},/unknown unit/],
 [p=>p.name='<script>',/plain text/],
 [p=>p.sources=[['Fake','javascript:bad','Check']],/HTTPS/],
 [p=>p.scenes[0].seconds=-2,/seconds/],
 [p=>p.scenes[0].moves={},/unknown field/],
 [p=>p.sides[0].units[0].rows=1000,/between/],
 [p=>p.scenes[0].paths=JSON.parse('{"__proto__":[]}'),/unknown field/]
];
for(let [fn,match] of invalid){let bad=json(sample);fn(bad);assert.throws(()=>kit.compile(bad),match)}
const conc=kit.compile(require('./packs/concord.json')),world=conc.build();
assert.equal(conc.sides[1].units[0].pos[4],null);
assert.deepEqual(json(conc.sides[1].units[3].pos[4]),[66,26]);
assert.equal(conc.actors(world,2,conc,.3).guns.filter(g=>g.firing).length,3);
assert.equal(conc.actors(world,2,conc,.6).guns.filter(g=>g.firing).length,6);
const val=kit.compile(require('./packs/valmy.json')),V=val.build();
const a=json(val.actors(V,4,val,.37));
val.actors(V,1,val,.6);
assert.deepEqual(json(val.actors(V,4,val,.37)),a);
console.log('Pack validation, continuity, relief, deterministic replay and effects passed.');
// No strength inference from rank, number of companies, or sprite density.
assert.deepEqual(json(conc.sides.map(kit.headcount)),['≈400','≈96']);
const [provincials,regulars]=conc.sides;
assert.deepEqual(json(provincials.units.map(kit.headcount)),['≈38','≈360']);
assert.equal(regulars.units.filter(u=>!u.separate).length,2);
assert(regulars.units.filter(u=>!u.separate).every(u=>kit.headcount(u)===null));
const farm=regulars.units.find(u=>u.id==='search');
assert.equal(kit.headcount(farm),'≈120');assert(farm.separate);
assert.equal(kit.headcount(regulars.units.find(u=>u.id==='relief')),null);
assert.deepEqual(json(val.sides.map(kit.headcount)),['≈36,000','≈34,000']);
for(const strength of ['4 companies','2 lines','3 regiments','Part of ≈400','Unknown','Disputed'])assert.equal(kit.headcount({strength}),null);
assert.equal(kit.headcount({strength:'82 men'}),'82');
assert.equal(kit.headcount({strength:'~1,200'}),'≈1,200');
for(const people of [-1,1.2,'2 companies',null,0]){
 const bad=json(sample);bad.sides[0].people=people;
 assert.throws(()=>kit.compile(bad),/headcount/);
}
const after=kit.compile(json(conc.pack));
assert.equal(kit.headcount(after.sides[1].units.find(u=>u.id==='search')),'≈120');
assert.equal(kit.headcount(after.sides[1]),'≈96');
console.log('Strength normalization, shared totals and separate detachments passed.');
const naval=require('./packs/valcour-island.json');
const fleet=kit.compile(naval);
const afloat=fleet.actors(fleet.build(),0,fleet,0.5);
assert(afloat.figures.length>0&&afloat.figures.every(f=>f.icon==='ship'));
assert.deepEqual([...new Set(afloat.figures.map(f=>f.side))],[0,1]);
assert.equal(afloat.flags.length,0);
for(const [edit,match] of [
 [p=>p.start='1776-02-31',/YYYY/],
 [p=>p.review='<bad>',/plain text/],
 [p=>p.terrain.sea=false,/Islands/],
 [p=>p.terrain.islands=[[0,0,-1,5]],/radius/],
 [p=>p.sides[0].units[0].rows=2,/one ship/]
]){
 const bad=json(naval);edit(bad);assert.throws(()=>kit.compile(bad),match);
}
console.log('Naval markers, chart validation, chronology and review fields passed.');
