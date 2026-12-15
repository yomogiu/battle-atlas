// Discover new files automatically. Emit a static data module so file:// also works.
const path=require('node:path'),fs=require('node:fs'),kit=require('./kit.cjs');
const root=path.join(__dirname,'packs');
const read=p=>kit.compile(fs.readFileSync(p,'utf8')).pack;
const starter=read(path.join(__dirname,'examples/starter.json'));
function sync(){
 const ids=new Set(['bastille']);
 const all=fs.readdirSync(root).filter(n=>n.endsWith('.json')).sort().map(n=>{
   try{
     const p=read(path.join(root,n));
     if(ids.has(p.id))throw Error('Duplicate ID '+p.id);
     ids.add(p.id);
     return p
   }catch(e){throw Error(n+' • '+e.message)}
 });
 const json=v=>JSON.stringify(JSON.stringify(v)).replaceAll('<','\\u003c');
 const js='// Generated from packs/ and examples/starter.json by catalog.cjs\n'+
    'const starterPack=JSON.parse('+json(starter)+');\n'+
    'for(const entry of JSON.parse('+json(all)+'))atlas.push(BattleKit.compile(entry));\n';
 fs.writeFileSync(path.join(__dirname,'dist/battles/packs.js'),js);
 return all
}
module.exports={sync,starter};
if(require.main===module)console.log(sync().map(b=>b.id).join(', '));
