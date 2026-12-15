#!/usr/bin/env node
// The command line uses the same compiler and renderer as the workshop.
const fs=require('node:fs'),path=require('node:path'),kit=require('./kit.cjs');
const {starter,sync}=require('./catalog.cjs');
const [cmd,...args]=process.argv.slice(2);
function walk(name){
 return fs.statSync(name).isDirectory()
   ? fs.readdirSync(name).sort().filter(n=>n.endsWith('.json')).map(n=>path.join(name,n))
   : [name]
}
function inspect(filename,ids){
 const b=kit.compile(fs.readFileSync(filename,'utf8'));
 if(ids.has(b.id))throw Error('Duplicate ID '+b.id);
 ids.add(b.id);
 const world=b.build(),units=b.sides.flatMap(side=>side.units);
 kit.shadowMap(world);
 let seconds=0;
 for(const [n,s] of b.story.entries()){
   const [x,z,y,yaw,tilt,zoom]=s.camera||[...b.view.slice(0,5),1];
   const cam=kit.camera(268,164,Math.min(268/b.view[5],164/b.view[6])*zoom,yaw,tilt,x,z,y);
   const map=kit.renderMap(world,cam,s.mist);
   if(new Set(map.pixels).size<35)throw Error('Scene '+(n+1)+' has too little terrain in view.');
   for(const t of [0,.15,.33,.49,.5,.75,.88,1]){
     const cast=b.actors(world,n,b,t);
     for(const unit of units)if(unit.pos[n]){
       const p=kit.positionAt(world,b,n,unit,t);
       if(!p.every(Number.isFinite)||!cast.figures.some(f=>f.id===unit.id))throw Error('Missing '+unit.id+' in scene '+(n+1))
     }
   }
   seconds+=s.seconds
 }
 console.log(b.id+'  ✓  '+b.campaign+' · '+b.story.length+' scenes · '+units.length+' units · '+seconds+' seconds · '+b.sources.length+' sources');
 if(!b.sources.length)console.log('  Draft only. No historical references supplied.');
}
function run(){
 if(cmd==='new'){
   const id=kit.slug(args[0]),filename=args[1]||id+'.json';
   if(id==='bastille')throw Error('Reserved ID bastille');
   const pack={...starter,id,name:id.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ')};
   fs.writeFileSync(filename,JSON.stringify(pack,null,2)+'\n',{flag:'wx'});
   console.log('Created '+filename+'. Replace the practice data and use node atlas.cjs check '+filename);
 }else if(cmd==='check'){
   const ids=new Set(['bastille']),files=(args.length?args:[path.join(__dirname,'packs')]).flatMap(walk);
   if(!files.length)throw Error('No JSON files found.');
   for(let f of files)try{inspect(f,ids)}catch(e){console.error(f+' • '+e.message);process.exitCode=1}
 }else if(cmd==='build'){
   require('./verify.cjs');
   require('./build.cjs');
   console.log('Ready in out/. Open out/index.html in your browser.');
 }else if(cmd==='list'){
   console.log('bastille   Storming of the Bastille · bespoke scene');
   for(let p of sync())console.log(p.id+'   '+p.name+' · '+p.campaign)
 }else{
   console.log('node atlas.cjs new <id> [filename]\nnode atlas.cjs check [files or directories]\nnode atlas.cjs list\nnode atlas.cjs build');
   if(cmd)process.exitCode=1
 }
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}
