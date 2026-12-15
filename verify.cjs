require('./catalog.cjs').sync();
// Run with a modern Node installation. No browser or third-party packages required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const names=Array.from(read('dist/index.html').matchAll(/<script src="([^"]+)"/g),m=>'dist/'+m[1]);
let code='';
for(const script of names){
  const body=read(script); new vm.Script(body,{filename:script});
  if(!script.endsWith('viewer.js')&&!script.endsWith('workshop.js'))code+=body+'\n';
}
code+=read('examples/training-field.js')+'\n';
const test=()=>{
  const ids=new Set();
  for(const b of atlas){
    assert(!ids.has(b.id));ids.add(b.id);
    assert(b.stages.length>=2);
    let list=b.sides.flatMap(s=>s.units);
    assert.equal(new Set(list.map(u=>u.id)).size,list.length);
    for(let u of list){
      assert.equal(u.pos.length,b.stages.length);
      assert(u.pos.some(Boolean));
      assert(u.locations.length);
      for(let p of u.pos)if(p)assert(p.length>=2&&p.every(Number.isFinite));
    }
    let W=b.build();assert(W.faces.length);
    shadowMap(W);
    let n=W.faces.length;
    for(let [i,stage] of b.stages.entries()){
      W.faces.length=n;
      let state=b.actors(W,i,b);
      for(let f of state.figures){
        assert([f.x,f.z,f.h].every(Number.isFinite));
        assert(list.find(u=>u.id===f.id)?.pos[i]);
      }
      for(let u of list)if(u.pos[i]){
        assert(state.figures.some(f=>f.id===u.id));
        (u.children||[]).forEach((_,k)=>assert(state.figures.some(f=>f.id===u.id&&f.sub===k)))
      }
      const [x,z,y,yaw,tilt]=b.view;
      const c=camera(288,180,1.55,yaw,i%2?1.52:tilt,x,z,y);
      const frame=renderMap(W,c,state.weather,!!W.hasRelief);
      assert.equal(frame.depth.filter(p=>p< -9000).length,0);
      assert(new Set(frame.pixels).size>35);
      const ctx={fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite))}};
      const noop=()=>{};
      for(const key of ['scale','translate','rotate','lineTo','moveTo','setLineDash','save','restore','stroke','beginPath','closePath','fill'])ctx[key]=noop;
      if(b.story){
        const lesson=b.story[i];
        assert(lesson.seconds>0);
        assert.equal(lesson.cues[0][0],0);
        for(const [id] of lesson.keys)assert(list.some(u=>u.id===id&&u.pos[i]));
        const count=W.faces.length;
        for(const key of Object.keys(lesson.paths)){
          const route=lesson.paths[key];
          assert(route.length>=2);
          assert(route.every(([t,x,z],j)=>[t,x,z].every(Number.isFinite)&&t>=0&&t<=1&&(!j||t>route[j-1][0])));
          const u=list.find(u=>u.id===key);
          assert.deepEqual(positionAt(W,b,i,u,1).slice(0,2),u.pos[i].slice(0,2));
        }
        for(let fraction of [0,.16,.19,.35,.5,.71,.9,1]){
          const cast=b.actors(W,i,b,fraction,false);
          assert.equal(W.faces.length,count);
          assert(cast.figures.every(f=>[f.x,f.z,f.h].every(Number.isFinite)));
          const sec=lesson.seconds*fraction;
          drawRoutes(ctx,c,W,b,i,fraction,sec,null);
          drawActors(ctx,frame,c,cast,sec,null,null,true,true);
          drawBattle(ctx,c,frame,cast,sec,true,true);
          if(b.id==='valmy'&&i===2)assert.deepEqual(new Set(cast.guns.filter(g=>g.firing).map(g=>g.side)),new Set([0,1]));
          if(b.id==='valmy'&&i===4&&fraction===.35)assert(cast.blast&&!cast.guns.some(g=>g.firing));
          if(b.id==='valmy'&&i===6)assert(!cast.guns.some(g=>g.firing));
        }
      }
      drawActors(ctx,frame,c,state,1,null,null,true,true);
      console.log(b.id,stage[0],'OK');
    }
  }
};
vm.runInNewContext(code+'\n('+test.toString()+')()',{assert,console,URL,TextEncoder});
