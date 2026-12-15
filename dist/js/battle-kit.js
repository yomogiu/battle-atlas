// Battle Atlas v1. Plain data only. The same compiler runs in the browser and Node.
// All runtime objects are derived here, so a scene only describes what changes.
const BattleKit=(()=>{
 const limit=512*1024;
 const isVessel=icon=>icon==='ship'||icon==='boat';
 function check(test,error){if(!test)throw Error(error)}
 function str(value,path,cap=800){
   check(typeof value==='string'&&value.trim()&&value.length<=cap&&!/[<\u0000]/.test(value),path+' needs plain text (1–'+cap+' characters).');return value
 }
 function slug(value,path='id'){
   check(typeof value==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(value)&&!Object.hasOwn(Object.prototype,value),path+' needs a unique lowercase ID, using letters, digits and hyphens.');return value
 }
 function obj(value,path,fields){
   check(value&&typeof value==='object'&&!Array.isArray(value),path+' needs an object.');
   for(const key of Object.keys(value)){
     check(!['__proto__','constructor','prototype'].includes(key)&&(!fields||fields.split(' ').includes(key)),path+' has an unknown field “'+key+'”.')
   }
   return value
 }
 function list(v,path,lo,hi=lo){check(Array.isArray(v)&&v.length>=lo&&v.length<=hi,path+' needs '+(lo===hi?lo:lo+'–'+hi)+' entries.');return v}
 function num(v,path,a=-150,b=150){check(Number.isFinite(v)&&v>=a&&v<=b,path+' must be between '+a+' and '+b+'.');return v}
 function count(v,path,a,b){check(Number.isInteger(v),path+' must be an integer.');return num(v,path,a,b)}
 function tuple(v,path,a,b=a){list(v,path,a,b).forEach(n=>num(n,path));return v}
 function point(v,p){return tuple(v,p,2)}
 function range(v,path){return num(v,path,0,1)}
 function cameraCheck(v,p,shot=false){
   list(v,p,shot?6:7).forEach((x,i)=>num(x,p,i===4?.28:i>=5?(shot?.58:60):-150,i===4?1.56:i>=5?(shot?3.5:250):150))
 }
 function terrainCheck(spec){
   obj(spec,'terrain','seed preset sea islands hills rivers roads woods farms bridges walls');
   if(spec.preset!==undefined){check(spec.preset==='valmy'&&Object.keys(spec).length===1,'Use the valmy preset by itself or define field features.');return}
   if('sea' in spec)check(typeof spec.sea==='boolean','sea must be true or false.');
   for(const island of list(spec.islands??[],'islands',0,24)){
     check(spec.sea,'Islands need a sea.');
     tuple(island,'island',4);
     for(let r of island.slice(2))num(r,'island radius',2,150)
   }
   if(spec.seed!==undefined)count(spec.seed,'seed',0,2147483647);
   for(let kind of ['hills','rivers','roads','woods','farms','bridges','walls']){
     let total=0;
     for(let [i,v] of list(spec[kind]??[],kind,0,40).entries()){
       const k=kind+'['+i+']';
       if(['rivers','roads'].includes(kind)){
         list(v,k,3,40);num(v[0],k+' width',.5,30);
         for(let n=1;n<v.length;n++){
           point(v[n],k);
           if(n>1){
             const len=Math.hypot(v[n][0]-v[n-1][0],v[n][1]-v[n-1][1]);
             check(len>.01,k+' has a repeated point.');total+=len*Math.ceil(v[0]/2.5)
           }
         }
         check(total<15000,'Reduce the total length or width of '+kind+'.')
       }else if(kind==='farms'){
         tuple(v,k,2,3);total+=count(v[2]??1,k,1,15);check(total<=120,'Too many buildings.')
       }else{
         list(v,k,kind==='walls'?4:5);tuple(v.slice(0,4),k,4);
         if(kind==='hills'||kind==='woods'){
           num(v[2],k+' radius',2,150);num(v[3],k+' radius',2,150);
           if(kind==='woods'){total+=count(v[4],k,1,500);check(total<=3000,'Too many trees.')}
           else {total+=abs(num(v[4],k,-25,35));check(total<=120,'Check the combined hill heights.')}
         }else{
           check(Math.hypot(v[0]-v[2],v[1]-v[3])>.1,k+' needs two distinct ends.');
           if(kind==='bridges')num(v[4],k,1,18)
         }
       }
     }
   }
 }
 // Headcounts are explicit reference strengths. Never infer people from
 // symbols, company counts, or parent and child entries added together.
 function verifyPeople(v,p){
   if(v.people!==undefined)count(v.people,p+' headcount',1,99999999);
   if(v.estimate!==undefined)check(typeof v.estimate==='boolean'&&v.people!==undefined,p+' needs a numeric headcount for its estimate.');
 }
 function headcount(v){
   if(Number.isInteger(v.people))return (v.estimate?'≈':'')+v.people.toLocaleString('en-US');
   // Version 1 allowed descriptive strengths. Only read unambiguous headcounts.
   const old=String(v.strength||'').trim().match(/^(≈|~)?\s*(\d{1,3}(?:,\d{3})+|\d+)\s*(?:people|persons|men|soldiers|troops)?$/i);
   if(!old)return null;
   const n=Number(old[2].replaceAll(',',''));
   return Number.isSafeInteger(n)&&n>0?(old[1]?'≈':'')+n.toLocaleString('en-US'):null
 }
 function compile(input){
   const data=typeof input==='string'?input:JSON.stringify(input);
   check(data?.length<=limit&&new TextEncoder().encode(data).length<=limit,'Choose a JSON file under 512 KB.');
   const pack=JSON.parse(data);
   obj(pack,'Battle','version id name campaign date place overview accuracy sources terrain places sides scenes view bounds phoneSpan symbols strengthAt fleetAt theater review start related fitScenes');
   if('fitScenes' in pack)check(typeof pack.fitScenes==='boolean','fitScenes must be true or false.');
   if('theater' in pack)str(pack.theater,'Theater',60);
   if('fleetAt' in pack)str(pack.fleetAt,'Fleet reference',90);
   if('review' in pack)str(pack.review,'review');
   if('start' in pack)check(/^\d{4}-\d{2}-\d{2}$/.test(str(pack.start,'start',10))&&Number.isFinite(Date.parse(pack.start))&&new Date(pack.start).toISOString().startsWith(pack.start),'Use YYYY-MM-DD for start.');
   if('strengthAt' in pack)str(pack.strengthAt,'Strength reference',90);
   check(pack.version===1,'Expected Battle Atlas version 1.');slug(pack.id);
   if(pack.related!==undefined){
     const otherIds=new Set([pack.id]);
     for(const id of list(pack.related,'related',1,12)){
       slug(id,'Related study');
       check(!otherIds.has(id),'Related studies must have distinct IDs and exclude this battle.');
       otherIds.add(id)
     }
   }
   for(const k of ['name','campaign','date','place'])str(pack[k],k,90);
   str(pack.accuracy,'accuracy');
   const overview=typeof pack.overview==='string'?[pack.overview]:pack.overview;
   list(overview,'overview',1,12).forEach(x=>str(x,'overview'));
   for(const ref of list(pack.sources,'sources',0,40)){
     list(ref,'source',3);str(ref[0],'Source title');str(ref[1],'Source URL',2000);str(ref[2],'Source scope');
     check(/^https:\/\/[^\s"'<>]+$/i.test(ref[1]),'Sources need a public HTTPS link.');
     const url=new URL(ref[1]);check(!url.username&&!url.password&&url.hostname,'Use an HTTPS source without credentials.')
   }
   const terrain=pack.terrain??{};terrainCheck(terrain);
   const view=pack.view??[0,0,3,.32,.72,165,105],bounds=pack.bounds??[-120,120,-120,120];
   cameraCheck(view,'view');tuple(bounds,'bounds',4);
   check(bounds[0]<bounds[1]&&bounds[2]<bounds[3],'Check the map bounds.');
   num(pack.phoneSpan??150,'phoneSpan',50,250);
   const landmarks=obj(pack.places??{},'places');
   check(Object.keys(landmarks).length<=100,'Limit places to 100.');
   const places=Object.entries(landmarks).map(([key,p])=>[str(key,'Place name',70),...tuple(p,key,2,3)]);
   function resolve(p,k){
     if(typeof p!=='string')return point(p,k);
     check(Object.hasOwn(landmarks,p),k+' references unknown place “'+p+'”.');return landmarks[p].slice(0,2)
   }
   const ids=new Map(),current=new Map(),location=new Map();
   let figureCount=0;
   const sides=list(pack.sides,'sides',2).map((side,index)=>{
     obj(side,'side','name label flag units people estimate vessels');verifyPeople(side,'Side '+(index+1));str(side.name,'Side name',60);
     if('vessels' in side)count(side.vessels,'Vessels',1,99999);
     const label=str(side.label??side.name,'Side label',60);
     const flag=side.flag??(index?'red':'blue');
     check(['blue','red','france','eagle','paris','king','guards','none'].includes(flag),'Unknown flag style.');
     const units=list(side.units,side.name+' units',1,50).map(u=>{
       obj(u,'unit','id name short kind strength note icon at location columns rows children roster lift label people estimate separate');
       verifyPeople(u,u.id||'Unit');
       if('separate' in u)check(typeof u.separate==='boolean',u.id+' separate must be true or false.');
       if(u.people!=null&&side.people!=null&&!u.separate)check(u.people<=side.people,u.id+' exceeds its side total. Check the reference strength or mark the unit separate.');
       const id=slug(u.id,'Unit ID');check(!ids.has(id),'Duplicate unit “'+id+'”.');str(u.name,id+' name',80);
       for(const f of ['short','kind','strength','location','label'])if(f in u)str(u[f],id+' '+f,100);
       if('note' in u)str(u.note,id+' note');
       const icon=u.icon??(index?'swiss':'guard');
       check(isVessel(icon)||['citizen','swiss','guard','prussian','veteran','officer','rider'].includes(icon),id+' has an unknown icon.');
       if('lift' in u)num(u.lift,id+' lift',0,22);
       if(u.children!==undefined)for(let c of list(u.children,id+' children',1,18)){
         list(c,id+' child',4);str(c[0],id+' child name',80);str(c[1],id+' child type',90);point(c.slice(2),id+' child offset')
       }
       // Some returns give names without positions. These entries are searchable
       // within the formation and never contribute markers or extra headcounts.
       if(u.roster!==undefined)for(const entry of list(u.roster,id+' roster',1,100)){
         list(entry,id+' roster entry',2);
         str(entry[0],id+' roster name',90);str(entry[1],id+' roster role',120)
       }
       const columns=count(u.columns??(isVessel(icon)?1:icon==='rider'?2:8),id+' columns',1,20),rows=count(u.rows??(isVessel(icon)||icon==='rider'?1:3),id+' rows',1,12);
       if(isVessel(icon))check(rows===1&&columns===1,'Use one ship or boat per marker or child.');
       figureCount+=rows*columns*(u.children?.length||1);
       if(u.at!=null)current.set(id,resolve(u.at,id+' start'));
       location.set(id,u.location??(typeof u.at==='string'?u.at:null));
       const unit={kind:'Formation',strength:'Unknown',note:side.name,...u,icon,columns,rows,pos:[],locations:[],side:index};
       ids.set(id,unit);return unit
     });
     return {name:side.name,label,flag,people:side.people,estimate:side.estimate,vessels:side.vessels,units}
   });
   check(pack.fleetAt?sides.every(s=>s.vessels):sides.every(s=>!s.vessels),'Supply vessel counts for both sides and describe the comparison in fleetAt.');
   check(figureCount<=3500,'Reduce the number of representative figures.');
   const symbols=list(pack.symbols??[],'symbols',0,40);
   symbols.forEach(v=>{tuple(v,'symbol',5);count(v[0],'symbol side',0,1)});
   const story=list(pack.scenes,'scenes',2,32).map((s,i)=>{
     const p='Scene '+(i+1);
     obj(s,p,'time title seconds why caption focus cues watch move enter exit locations paths camera mist smoke exchange blast visibleSymbols follow flashes lull scatter trim');
     str(s.time,p+' time',12);str(s.title,p+' title',95);str(s.why,p+' why');
     if(s.camera!==undefined)cameraCheck(s.camera,p+' camera',true);
     num(s.mist??0,p+' mist',0,.5);
     const paths=Object.create(null),used=new Set();
     const known=id=>{check(ids.has(id),p+' references unknown unit “'+id+'”.');return ids.get(id)};
     const live=id=>{const u=known(id);check(current.has(id),p+' needs '+id+' on the map. Add a start or an entry.');return u};
     const change=id=>{known(id);check(!used.has(id),p+' changes '+id+' twice.');used.add(id)};
     for(const id of list(s.exit??[],p+' exit',0,100)){change(id);live(id);current.delete(id);location.delete(id)}
     for(const kind of ['enter','move','paths']){
       for(const [id,v] of Object.entries(obj(s[kind]??{},p+' '+kind))){
         change(id);const k=p+' '+id;
         if(kind==='paths'){
           let last=-1;
           const path=list(v,k+' path',2,64).map(a=>{
             tuple(a,k+' waypoint',3,4);check(range(a[0],k)>last,k+' path times must increase.');last=a[0];return a
           });
           const prior=current.get(id);
           check(!prior||prior.every((n,j)=>n===path[0][j+1]),k+' path should begin at the previous position ['+prior+'].');
           paths[id]=path;current.set(id,path.at(-1).slice(1,3));
         }else{
           const dest=resolve(v,k);
           if(kind==='move'){live(id);paths[id]=[[0,...current.get(id)],[.85,...dest]]}
           else check(!current.has(id),k+' is already on the map. Use move.');
           current.set(id,dest)
         }
         const end=current.get(id);
         location.set(id,typeof v==='string'?v:places.find(q=>q[1]===end[0]&&q[2]===end[1])?.[0])
       }
     }
     for(let [id,label] of Object.entries(obj(s.locations??{},p+' locations'))){live(id);location.set(id,str(label,p+' location',95))}
     for(const [id,u] of ids){
       const q=current.get(id);u.pos.push(q||null);u.locations.push(q?(location.get(id)||'On the field'):null)
     }
     const keys=Object.entries(obj(s.watch??{},p+' watch'));
     for(const [id,hint] of keys){live(id);str(hint,p+' action',95)}
     if(!keys.length)for(const id of [...new Set([...Object.keys(paths),...current.keys()])].slice(0,2)){
       keys.push([id,live(id).locations[i]])
     }
     check(keys.length,p+' has no units on the field.');
     check(!s.cues||!('caption' in s||'focus' in s),p+' uses both cues and a simple caption.');
     if(s.focus!==undefined)str(s.focus,p+' focus',80);
     const timeline=s.cues??[[0,s.caption,...(s.focus?[s.focus]:[])]];
     let last=-1;
     const cues=list(timeline,p+' cues',1,12).map((cue,j)=>{
       const k=p+' cue '+(j+1);
       list(cue,k,2,6);const [start,text,label,...where]=cue;
       check(range(start,k)>last&&(j||start===0),k+' must follow the previous cue. Start the first cue at 0.');last=start;
       str(text,k+' caption',360);if(cue.length===2)return cue;
       str(label,k+' landmark',80);
       if(!where.length){resolve(label,k);return [start,text,label,...landmarks[label]]}
       tuple(where,k,2,3);return cue
     });
     const seconds=num(s.seconds??clamp(Math.ceil(cues.reduce((a,c)=>a+c[1].split(/\s+/).length,0)/2.6),10,55),p+' seconds',3,180);
     for(const v of list(s.smoke??[],p+' smoke',0,30))point(v,p+' smoke');
     if(s.blast)point(s.blast,p+' blast');
     for(let pair of list(s.exchange??[],p+' exchange',0,12)){
       list(pair,p+' exchange',2,4);check(live(pair[0]).side!==live(pair[1]).side,p+' exchange needs opposing sides.');
       if(pair.length===4)range(pair[3],p+' reply cue');
       if(pair.length>=3)check(['cannon','small'].includes(pair[2]),p+' unknown effect style.')
     }
     if(s.follow){list(s.follow,p+' follow',3);live(s.follow[0]);point(s.follow.slice(1),p+' follow')}
     if(s.scatter){list(s.scatter,p+' scatter',2);count(s.scatter[1],p,0,(live(s.scatter[0]).children?.length||1)-1)}
     if(s.trim){list(s.trim,p+' trim',3);const u=live(s.trim[0]);count(s.trim[1],p,0,(u.children?.length||1)-1);count(s.trim[2],p,1,u.columns)}
     if(s.lull){tuple(s.lull,p+' lull',2);check(range(s.lull[0],p)<range(s.lull[1],p),p+' lull must end after it starts.')}
     const n=count(s.visibleSymbols??symbols.length,p+' visibleSymbols',0,symbols.length);
     if(s.flashes!=='all')for(const v of list(s.flashes??[],p+' flashes',0,60)){
       tuple(v,p+' flash',3);count(v[0],p,0,n-1);check(range(v[1],p)<range(v[2],p),p+' flash interval reversed.')
     }
     return {...s,cues,seconds,keys,paths,visibleSymbols:n}
   });
   for(let u of ids.values())check(u.pos.some(Boolean),u.id+' never appears. Give it a start or an entry.');
   function build(){
     const scene=terrain.preset==='valmy'?valmy():makeField(terrain);
     // Ground-level labels always follow the generated surface.
     for(const v of [...places,...story.flatMap(s=>s.cues.filter(c=>c.length>2))]){
       const i=typeof v[0]==='number'?3:1;
       if(v.length===i+2)v.push(scene.terrain(v[i],v[i+1])+1);
     }
     return scene
   }
   return {id:pack.id,name:pack.name,campaign:pack.campaign,place:pack.place,date:pack.date,accuracy:pack.accuracy,
     sources:pack.sources,strengthAt:pack.strengthAt,fleetAt:pack.fleetAt,overview,pack:JSON.parse(data),sides,places,view,bounds,phoneSpan:pack.phoneSpan??150,
     symbols,story,stages:story.map(s=>[s.time,s.title,s.cues[0][1]]),build,actors:fieldActors}
 }
 return Object.freeze({compile,limit,slug,headcount,isVessel})
})();
