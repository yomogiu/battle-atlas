// Browser-only workshop. A pending preview and a saved study are distinct.
const attr=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const shelf='battle-atlas:pack:1:';
const bundled=new Set(atlas.map(b=>b.id));
// Keep draft layout edits out of the portable ship/boat format. Key by ID
// because the JSON tab and placement tool both replace the unit objects.
const landLayouts=new Map();
let working,previewEntry=null,editingId=null,unitId='',page='story',chapter=0,raw=null,changed=false;
let planImage,planKey,planCam;
function initWorkshop(){
 try{
   for(let key of Object.keys(localStorage).filter(k=>k.startsWith(shelf)).sort()){
     try{
       const b=BattleKit.compile(localStorage.getItem(key));
       if(key!==shelf+b.id||atlas.some(it=>it.id===b.id))continue;
       atlas.push({...b,local:true})
     }catch{ /* Skip an unreadable entry without affecting other studies. */ }
   }
 }catch{/* File viewers may block local storage. Import and export still work. */}
 $('#closeWork').onclick=()=>$('#workshop').close();
 $('#workshop').onclose=()=>{dismissBatch();if(page==='file')raw=$('#sourcePack')?.value??raw};
 $('#workBase').onchange=e=>{
   const value=e.target.value;if(!value)return;e.target.value='';
   if(changed&&!window.confirm('Replace your current draft? Export it first to keep your edits.'))return;
   if(value==='starter')loadDraft(starterPack);
   else{
     const b=atlas.find(a=>a.id===value);
     loadDraft(b.pack,b.local?b.id:null)
   }
 };
 $('#importPack').onclick=()=>$('#filePack').click();
 $('#filePack').onchange=async e=>{
   const files=Array.from(e.target.files||[]),f=files[0];if(!f)return;e.target.value='';
   try{
     if(files.reduce((a,v)=>a+v.size,0)>5*1024*1024)throw Error('Choose a smaller batch of files, up to 5 MB.');
     const batch=[];
     for(let file of files){
       try{
         const data=JSON.parse(await file.text());
         for(const item of Array.isArray(data)?data:[data])batch.push(BattleKit.compile(item))
       }catch(err){throw Error(file.name+' · '+err.message)}
     }
     if(!batch.length)throw Error('No battles found.');
     if(batch.length>1)return reviewBatch(batch);
     const b=batch[0];
     if(changed&&!window.confirm('Replace the unsaved draft with '+b.name+'?'))return;
     loadDraft(b.pack);message('Opened '+b.name+'. Preview or save a copy.')
   }catch(err){message(err.message,true)}
 };
 $('#exportPack').onclick=()=>safely(()=>{
   syncRaw();download(working.id+'.json',JSON.stringify(working,null,2),'application/json');
   message('Exported a portable battle file.')
 });
 $('#getPrompt').onclick=async()=>{
   const text=studyBrief();
   try{await navigator.clipboard.writeText(text);message('Prompt copied. Paste it into a chat and name your next battle.')}
   catch{download('Battle-Atlas-prompt.txt',text,'text/plain');message('Saved a study prompt with an example file.')}
 };
 $('#savePack').onclick=()=>commitDraft(true);
 $('#previewPack').onclick=()=>commitDraft(false);
 for(const t of $$('#workTabs button'))t.onclick=()=>safely(()=>{
   if(t.dataset.page===page)return;
   syncRaw();page=t.dataset.page;drawForm()
 });
 $('#editUnit').onchange=e=>{unitId=e.target.value;drawForm()};
 for(const id of ['east','south'])$('#'+id).onchange=()=>placeUnit([Number($('#east').value),Number($('#south').value)]);
 const map=$('#plan');
 const xy=e=>{
   const rect=map.getBoundingClientRect();
   return planCam.unproject((e.clientX-rect.left)*map.width/rect.width,(e.clientY-rect.top)*map.height/rect.height).map(Math.round)
 };
 map.onpointermove=e=>{if(planCam)$('#coords').textContent=xy(e).join(', ')};
 map.onpointerleave=()=>{$('#coords').textContent='North is up'};
 map.onclick=e=>{if(planCam&&page!=='file'&&page!=='features')placeUnit(xy(e))};
}
function dismissBatch(){
 $('#batchReview').hidden=true;$('#workshop').classList.remove('reviewing');$('#saveBatch').onclick=null
}
function reviewBatch(batch){
 const used=new Set(atlas.map(b=>b.id)),pending=[];
 const list=$('#batchList');list.replaceChildren();
 for(let b of batch){
   let exists=used.has(b.id);used.add(b.id);
   if(!exists)pending.push(b);
   const line=document.createElement('p');line.textContent=(exists?'Skip duplicate · ':'')+b.name+' · '+b.campaign+' · '+b.story.length+' scenes';list.append(line)
 }
 $('#batchReview').hidden=false;$('#workshop').classList.add('reviewing');$('#workshop').scrollTop=0;
 $('#batchStatus').textContent='';$('#cancelBatch').onclick=dismissBatch;
 const save=$('#saveBatch');save.disabled=!pending.length;save.textContent='Save '+pending.length+' new studies';
 save.onclick=()=>{
   const written=[];
   try{
     for(let b of pending){
       const id=shelf+b.id;
       if(localStorage.getItem(id)!==null)throw Error('Conflict');
       localStorage.setItem(id,JSON.stringify(b.pack));written.push(id)
     }
   }catch{
     for(let key of written)localStorage.removeItem(key);
     $('#batchStatus').textContent='Unable to save this batch. Check storage and duplicate IDs. No changes made.';return
   }
   for(let b of pending)atlas.push({...b,local:true});
   if(page==='file'){raw=null;page='story';changed=false}dismissBatch();$('#workshop').close();setBattle(atlas.find(b=>b.id===pending[0].id));
   message('Collection added to Battles.')
 }
}
// Keep the timeline consistent across the library, review queue and next-study link.
function byStart(a,b){
 const date=(a.pack?.start||'9999').localeCompare(b.pack?.start||'9999');
 const april19=['lexington','concord','battle-road'];
 return date||april19.indexOf(a.id)-april19.indexOf(b.id)||a.id.localeCompare(b.id)
}
function withShips(b){
 return b.pack?.terrain?.sea||b.sides.some(s=>s.units.some(u=>BattleKit.isVessel(u.icon)))
}
function searchText(s){
 return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’‘'ʼ]/g,'')
   .replace(/ł/g,'l').replace(/ø/g,'o').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss')
   .replace(/[–—‑-]/g,' ')
}
const libraryFilter={query:'',theater:'',year:'',water:'',review:false};
function renderLibrary(){
 const menu=$('#battleMenu'),state=libraryFilter;
 const rows=atlas.map((b,i)=>{
   const roster=b.sides.flatMap(s=>[s.name,...s.units.flatMap(u=>[u.name,u.short,u.kind,u.note,...(u.children||[]).flatMap(c=>c.slice(0,2)),...(u.roster||[]).flat()])]);
   const terms=[b.name,b.place,b.date,b.campaign,b.id,b.pack?.theater,...roster,...b.overview,
     ...b.places.map(p=>p[0]),...b.stages.flat(),...b.sources.flatMap(([name,,scope])=>[name,scope]),
     ...b.story?.flatMap(s=>[s.why,...s.cues.flatMap(c=>c.slice(1,3))])||[],
     withShips(b)?'ship':'',b.pack?.terrain?.sea?'naval sea':'',b.fleetAt?'fleet '+b.fleetAt:'',
     b.pack?.review?'review '+b.pack.review:''];
   return {b,i,title:searchText(b.name+' '+b.id),terms:searchText(terms.join(' '))}
 }).sort((a,b)=>byStart(a.b,b.b));
 const options=(values,key)=>{
   const choices=[...new Set(values.filter(Boolean))].sort();
   if(!choices.includes(state[key]))state[key]='';
   return choices.map(v=>'<option'+(v===state[key]?' selected':'')+'>'+attr(v)+'</option>').join('')
 };
 menu.innerHTML='<div class="shelfTop"><h2>Battles</h2><button id="newStudy">'+icon('plus',17)+'Workshop</button></div>'+
   '<div class="shelfFilter"><input type="search" id="filterBattles" aria-label="Search battles" value="'+attr(state.query)+'" placeholder="Battle, commander, regiment or ship">'+
   '<div class="shelfSelect"><select id="libraryYear" aria-label="Start year"><option value="">All years</option>'+options(rows.map(({b})=>b.pack?.start?.slice(0,4)),'year')+'</select>'+
   '<select id="libraryTheater" aria-label="Theater"><option value="">All theaters</option>'+options(rows.map(({b})=>b.pack?.theater),'theater')+'</select></div>'+
   '<div class="shelfToggles"><select id="libraryWater" aria-label="Naval studies">'+
   '<option value="">All studies</option><option value="sea">Naval charts</option><option value="ships">With ships</option>'+
   '<option value="vessels">Vessel totals</option></select><button id="reviewOnly" aria-pressed="'+state.review+'">For review</button>'+
   '<button id="clearLibrary">Clear</button></div></div><div id="libraryList"></div>'+
   (atlas.some(b=>b.local)?'<button id="backup" class="textBtn">Export saved studies</button>':'');
 if($('#backup'))$('#backup').onclick=()=>download('My-Battle-Atlas.json',JSON.stringify(atlas.filter(b=>b.local).map(b=>b.pack),null,2),'application/json');
 function review({pack,sources}){
   if(!state.review)return '';
   return '<div class="queueNote">'+attr(pack.review)+'<details><summary>Sources ('+sources.length+')</summary>'+
     sources.map(([title,url,scope])=>'<a href="'+attr(url)+'" target="_blank" rel="noopener noreferrer">'+attr(title)+'</a><small>'+attr(scope)+'</small>').join('')+
     '</details></div>'
 }
 function filter(){
   const words=searchText(state.query.trim()).split(/\s+/);
   const groups=new Map();
   // Prefer a match in the title over a passing reference in another study.
   // Retain the campaign chronology within each set of results.
   const inTitle=row=>words.every(word=>row.title.includes(word));
   const ordered=words[0]?[...rows.filter(inTitle),...rows.filter(row=>!inTitle(row))]:rows;
   for(const {b,i,terms} of ordered){
     if(state.year&&!b.pack?.start?.startsWith(state.year))continue;
     if(state.theater&&state.theater!==b.pack?.theater)continue;
     if(state.water==='sea'&&!b.pack?.terrain?.sea)continue;
     if(state.water==='ships'&&!withShips(b))continue;
     if(state.water==='vessels'&&!b.fleetAt||state.review&&!b.pack?.review)continue;
     if(!words.every(word=>terms.includes(word)))continue;
     if(!groups.has(b.campaign))groups.set(b.campaign,[]);
     groups.get(b.campaign).push([b,i])
   }
   const filtered=[...groups.values()].flat();
   $('#clearLibrary').disabled=!Object.values(state).some(Boolean);
   $('#libraryList').innerHTML=(state.review&&filtered.length?'<button id="exportReview" class="textBtn">Export '+filtered.length+' review note'+(filtered.length===1?'':'s')+'</button>':'')+
    ([...groups].map(([campaign,entries])=>'<h3>'+attr(campaign)+' · '+entries.length+'</h3>'+
     entries.map(([b,i])=>'<div class="shelfRow"><button class="menuRow" data-i="'+i+'"'+(battle===b?' aria-current="true"':'')+'><span>'+attr(b.name)+(withShips(b)?' <em class="seaTag">'+(b.pack?.terrain?.sea?'Naval':'Ships')+'</em>':'')+
       '<small>'+attr(b.date)+' · '+attr(b.place)+(b.local?' · Local':b===previewEntry?' · Preview':'')+'</small></span>'+(battle===b?icon('check',18):'')+'</button>'+
       (b.local?'<button class="editLocal" data-i="'+i+'">Edit</button>':'')+'</div>'+review(b)).join('')).join('')||'<p>No matching battles.</p>');
   if($('#exportReview'))$('#exportReview').onclick=()=>{
     const notes=filtered.map(([b])=>({id:b.id,name:b.name,date:b.date,review:b.pack.review,sources:b.sources}));
     download('Battle-Atlas-review.json',JSON.stringify(notes,null,2),'application/json')
   };
   for(const e of $$('.menuRow'))e.onclick=()=>{closeMenus();if(battle!==atlas[e.dataset.i])setBattle(atlas[e.dataset.i]);chime()};
   for(const e of $$('.editLocal'))e.onclick=()=>openWorkshop(atlas[e.dataset.i]);
   $('#libraryList').scrollTop=0
 }
 $('#filterBattles').oninput=e=>{state.query=e.target.value;filter()};
 $('#libraryYear').onchange=e=>{state.year=e.target.value;filter()};
 $('#libraryTheater').onchange=e=>{state.theater=e.target.value;filter()};
 $('#libraryWater').value=state.water;
 $('#libraryWater').onchange=e=>{state.water=e.target.value;filter()};
 $('#reviewOnly').onclick=e=>{
   state.review=!state.review;e.currentTarget.setAttribute('aria-pressed',state.review);filter()
 };
 $('#clearLibrary').onclick=()=>{
   Object.assign(state,{query:'',theater:'',year:'',water:'',review:false});
   renderLibrary();$('#filterBattles').focus()
 };
 $('#newStudy').onclick=()=>openWorkshop();
 filter()
}
function download(filename,text,type){
 const src=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
 a.href=src;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(src),5000)
}
function studyBrief(){
 return 'Create a Battle Atlas v1 JSON file for [battle, date and war]. Research the landscape, order of battle and timeline using reliable primary or historical sources. Include the HTTPS links with their scope. Write an engaging 5–8 scene playthrough with concise captions, causes and consequences. Give a start date (YYYY-MM-DD), optional theater, and a review note identifying uncertain placements, strengths and times. Set fitScenes to true for automatic story framing. For a sea chart set terrain.sea to true and use islands [east,south,eastRadius,southRadius]. Use icon ship or boat for vessels with one figure per marker, rider for mounted parties, citizen for civilians. Use vessels on both sides with fleetAt for a comparable ship count. For units include children [name,role,eastOffset,southOffset] for mapped subdivisions and roster [name,role] for entries without individual positions. Both are arrays of entries. Do not invent units or sources. Output only a valid .json file, no code changes.\n\nUse the attached fictional example as a structural model. Use a unique lowercase slug, 2 sides and at least 2 scenes. Supply numeric people for each sourced headcount (side or unit), with estimate:true when approximate. Use kind for organizational descriptions such as 4 companies. Omit unsupported headcounts. Set strengthAt to the time and place for the comparison and separate:true on units outside it. Never add a parent to its own detachments. Coordinates are [east,south] in a compressed field, north up, roughly -70 to 70 horizontally and -45 to 45 vertically. Keep relative heights and crossings. Each hill or grove is [x,z,eastRadius,southRadius,height or tree count]. Roads and rivers are [width, point, point, ...], bridges [x,z,x2,z2,width], walls [x,z,x2,z2], farms [x,z,buildingCount]. Unit at, scene move and enter accept a place name or [x,z]. Omit at for late arrivals, use enter to place them, exit is a list of IDs. Omitted units hold. For bends use a single paths entry for that unit, e.g. {"west":[[0,-30,10],[0.5,-20,0],[0.9,0,0]]}. Start at prior endpoint. Optional watch maps present IDs to short actions. For multiple beats supply cues only, e.g. [[0,"First caption","Bridge"],[0.5,"Next caption","East bank"]]. Use seconds for duration. Optional exchange pairs show symbolic smoke. See the example for all required metadata.\n\n'+JSON.stringify(starterPack,null,2)
}
function openWorkshop(entry){
 closeMenus();pause();
 $('#workBase').innerHTML='<option value="">New or existing battle…</option><option value="starter">New from River Crossing</option>'+atlas.filter(b=>b.pack&&b!==previewEntry).map(b=>'<option value="'+b.id+'">'+(b.local?'Edit ':'Copy ')+attr(b.name)+'</option>').join('');
 if(entry&&entry.id!==editingId&&changed&&!window.confirm('Replace the unsaved draft?'))return;
 if(entry&&entry.id!==editingId)loadDraft(entry.pack,entry.id);
 else if(!working)loadDraft(starterPack);
 else drawForm();
 $('#workshop').showModal();$('#workshop').scrollTop=0;
}
function message(s,error=false){
 const el=$('#result');el.textContent=s;el.classList.toggle('error',error)
}
function safely(fn){
 try{fn()}catch(e){message(e.message,true)}
}
function unique(id){
 let base=id.slice(0,39),next=base,i=1;
 while(atlas.some(b=>b.id===next))next=base+'-'+(++i);
 return next
}
function loadDraft(input,existing=null){
 landLayouts.clear();
 working=JSON.parse(JSON.stringify(input));editingId=existing;
 if(!editingId&&atlas.some(b=>b.id===working.id)){
   working.id=unique(working.id+'-copy');working.name=working.name.slice(0,82)+' (copy)'
 }
 page='story';chapter=0;raw=null;changed=false;unitId=working.sides[0].units[0].id;
 message(existing?'Editing a local copy. Save to update it.':'Draft only. Export a file to use it on other devices.');
 drawForm()
}
function syncRaw(){
 const invalid=$('#fields :invalid');if(invalid){invalid.reportValidity();throw Error('Check the highlighted field.')}
 if(page!=='file')return;
 const b=BattleKit.compile($('#sourcePack').value);
 working=b.pack;raw=null;chapter=min(chapter,working.scenes.length-1);
 if(!allUnits().some(u=>u.id===unitId))unitId=allUnits()[0].id;
 message('Valid file · '+working.scenes.length+' scenes · '+allUnits().length+' formations')
}
function commitDraft(save){
 safely(()=>{
   syncRaw();
   const b=BattleKit.compile(working);
   if(bundled.has(b.id))throw Error('Choose a new battle ID in Battle. Built-in studies are protected.');
   const existing=atlas.find(e=>e.id===b.id&&e.local);
   if(existing&&editingId!==existing.id)throw Error('This ID is already saved. Use a different ID in Battle.');
   if(save){
     try{localStorage.setItem(shelf+b.id,JSON.stringify(working))}catch{throw Error('Browser storage is unavailable or full. Export JSON to keep your battle.')}
     b.local=true;editingId=b.id;changed=false
   }else if(existing){b.id=unique(b.id+'-preview');b.name+=' (preview)'}
   if(previewEntry){atlas.splice(atlas.indexOf(previewEntry),1);previewEntry=null}
   if(!save)previewEntry=b;
   if(save&&existing)atlas[atlas.indexOf(existing)]=b;else atlas.push(b);
   $('#workshop').close();setBattle(b,save?0:chapter);
   message(save?'Saved in this browser. Export a backup for other devices.':'Preview only. Save here to keep this battle.')
 })
}
const allUnits=()=>working.sides.flatMap(side=>side.units);
const chosen=()=>allUnits().find(u=>u.id===unitId);
const workScene=()=>working.scenes[chapter];
function markEdit(){changed=true;message('Unsaved changes · Preview to check the playthrough.')}
function changeFigure(u,value){
 const vessel=BattleKit.isVessel(value);
 if(vessel&&!BattleKit.isVessel(u.icon)){
   const layout={};
   for(const key of ['columns','rows'])if(key in u){layout[key]=u[key];delete u[key]}
   landLayouts.set(u.id,layout)
 }else if(!vessel&&BattleKit.isVessel(u.icon)&&landLayouts.has(u.id)){
   Object.assign(u,landLayouts.get(u.id));
   landLayouts.delete(u.id)
 }
 if(value)u.icon=value;else delete u.icon;
 markEdit()
}
function placeUnit(pos){
 safely(()=>{
   syncRaw();
   const draft=JSON.parse(JSON.stringify(working)),s=draft.scenes[chapter];
   const u=draft.sides.flatMap(side=>side.units).find(u=>u.id===unitId);
   const b=BattleKit.compile(draft),before=b.sides.flatMap(side=>side.units).find(q=>q.id===unitId).pos[chapter-1];
   if(page==='roster'){
     u.at=pos;delete u.location;
     for(let item of draft.scenes){
       if(item.enter?.[unitId]){delete item.enter[unitId];break}
       if(item.move?.[unitId]||item.paths?.[unitId]||item.exit?.includes(unitId))break
     }
   }else{
     if(s.exit?.includes(unitId))s.exit=s.exit.filter(k=>k!==unitId);
     if(s.paths?.[unitId]){
       const end=s.paths[unitId].at(-1);[end[1],end[2]]=pos
     }else if(!chapter&&u.at==null){
       u.at=pos;if(s.enter)delete s.enter[unitId]
     }else{
       const key=!chapter||before?'move':'enter';(s[key]??={})[unitId]=pos
     }
     if(s.locations)delete s.locations[unitId]
   }
   // Connect a hand-authored next path to its new starting position.
   for(let item of draft.scenes.slice(page==='roster'?0:chapter+1)){
     if(item.paths?.[unitId]){
       const start=item.paths[unitId][0];[start[1],start[2]]=pos;break
     }
     if(item.move?.[unitId]||item.enter?.[unitId]||item.exit?.includes(unitId))break
   }
   BattleKit.compile(draft);working=draft;markEdit();drawForm()
 })
}
function drawMap(){
 safely(()=>{
  const b=BattleKit.compile(working),map=$('#plan'),c=map.getContext('2d'),w=map.width,h=map.height;
  const key=JSON.stringify([working.terrain,b.view]);
  if(planKey!==key){
    const world=b.build();shadowMap(world);
    planCam=camera(w,h,min(w/(b.view[5]*1.16),h/(b.view[6]*1.27)),0,PI/2,b.view[0],b.view[1],0);
    const frame=renderMap(world,planCam);
    planImage=new ImageData(new Uint8ClampedArray(frame.pixels.buffer),w,h);planKey=key
  }
  c.putImageData(planImage,0,0);
  const first=page==='roster',i=first?0:chapter;
  const units=b.sides.flatMap(side=>side.units).sort((a,b)=>(a.id===unitId)-(b.id===unitId));
  const point=(x,z)=>planCam.point(x,z).slice(0,2);
  const labels=[],occupied=[];
  const label=(name,x,y,color,selected=false)=>{
    occupied.push([x-14,y-14,x+14,y+14]);
    const item={name,x,y,color};if(selected)labels.unshift(item);else labels.push(item)
  };
  function caption({name,x,y,color}){
    c.font='bold 18px DM, sans-serif';c.textAlign='center';
    const len=min(c.measureText(name).width+15,214);
    const land=!color;
    for(const dy of (land?[36,-32,66,-62]:[-25,38,-57,70,-88,103])){
      const tx=clamp(x,len/2+3,w-len/2-3),ty=y+dy;
      const a=tx-len/2,b=ty-19;
      if(b<0||b+26>h||occupied.some(([l,t,r,d])=>a<r+3&&a+len>l-3&&b<d+3&&b+26>t-3))continue;
      if(!land){
        c.strokeStyle='#fff4d5';c.lineWidth=2;
        c.beginPath();c.moveTo(x,y+Math.sign(dy)*10);c.lineTo(tx,ty);c.stroke()
      }
      c.fillStyle=color||'#382f28bb';c.fillRect(a,b,len,26);c.fillStyle='#fff6da';c.fillText(name,tx,ty,len-12);
      occupied.push([a,b,a+len,b+26]);break
    }
  }
  for(const u of units){
    const p=first?(typeof u.at==='string'?working.places[u.at]:u.at):u.pos[i];
    const selected=u.id===unitId;
    if(selected){
      $('#east').value=p?.[0]??'';$('#south').value=p?.[1]??'';
      $('#mapHelp').textContent=page==='features'?'Use the pointer to read coordinates, then enter them in a shape.':page==='file'?'Switch to Scenes after editing to refresh the map.':first?'Click to set the starting position. Use Scenes to add movement.':'Click to set the destination in scene '+(i+1)+'. Later scenes inherit it until the unit moves again.'
    }
    if(!p)continue;
    const color=u.side?'#af3029':'#204da4';
    const path=b.story[i].paths[u.id];
    if(!first&&path){
      c.beginPath();path.forEach(([,x,z],j)=>j?c.lineTo(...point(x,z)):c.moveTo(...point(x,z)));
      c.strokeStyle='#fff1c3';c.lineWidth=8;c.stroke();c.strokeStyle=color;c.lineWidth=5;c.stroke()
    }
    const [x,y]=point(...p);
    for(let [r,fill] of [[selected?14:9,'#211826'],[selected?11:7,selected?'#ffd151':'#fff2c9'],[6,color]]){
      c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
    }
    label(u.short||u.name,x,y,color,selected)
  }
  labels.forEach(caption);
  for(let [name,x,z] of b.places){
    const [a,d]=point(x,z);
    if(units.some(u=>u.pos[i]&&Math.hypot(u.pos[i][0]-x,u.pos[i][1]-z)<3))continue;
    caption({name,x:a,y:d})
  }
 })
}
function drawForm(){
 const form=$('#fields');form.replaceChildren();
 for(let e of $$('#workTabs button'))e.setAttribute('aria-pressed',e.dataset.page===page);
 for(let id of ['east','south','editUnit'])$('#'+id).disabled=['file','features'].includes(page);
 $('#editUnit').innerHTML=working.sides.map((side,i)=>'<optgroup label="'+attr(side.name)+'">'+side.units.map(u=>'<option value="'+u.id+'">'+(i?'Red':'Blue')+' · '+attr(u.short||u.name)+'</option>').join('')+'</optgroup>').join('');
 $('#editUnit').value=unitId;
 const append=(tag,content='',root=form)=>{
   const el=document.createElement(tag);el.textContent=content;root.append(el);return el
 };
 const row=()=>{const e=append('div');e.className='workRow';return e};
 function field(o,k,label,rows=0,root=form){
   const wrap=append('label',label,root),e=append(rows?'textarea':'input','',wrap);
   if(rows)e.rows=rows;
   e.value=o[k]??'';e.oninput=()=>{if(!e.value&&['short','strength','note','label','kind','start','theater','review','fleetAt'].includes(k))delete o[k];else o[k]=e.value;markEdit()};
   return e
 }
 function button(text,fn,root=form){
   const el=append('button',text,root);el.onclick=()=>safely(fn);return el
 }
 function select(title,opts,value,fn,root=form){
   const wrap=append('label',title,root);const choice=append('span','',wrap);choice.className='choose';
   const el=append('select','',choice);el.setAttribute('aria-label',title);
   opts.forEach(([key,name])=>{let opt=append('option',name,el);opt.value=key});
   el.value=value;el.onchange=()=>fn(el.value);
   append('i','',choice).innerHTML=icon('down',16);return el
 }
 if(page==='file'){
   const box=append('textarea');box.id='sourcePack';box.setAttribute('aria-label','Battle JSON');box.spellcheck=false;
   box.value=raw??JSON.stringify(working,null,2);box.oninput=()=>{raw=box.value;markEdit()};
   button('Check file or import collection',()=>{const value=JSON.parse(box.value);if(Array.isArray(value)){if(!value.length)throw Error('No studies found.');if(box.value.length>5242880)throw Error('Use a batch under 5 MB.');return reviewBatch(value.map(BattleKit.compile))}syncRaw();drawForm()});
   append('p','Paste one battle or an array of battles here.')
 }else if(page==='overview'){
   field(working,'name','Battle name');field(working,'id','Unique ID');
   field(working,'campaign','War or campaign');
   let pair=row();field(working,'date','Date',0,pair);field(working,'place','Place',0,pair);
   const dates=row();field(working,'start','Sort date',0,dates).type='date';field(working,'theater','Theater',0,dates);
   select('Story framing',[['fixed','Map view'],['fit','Fit movements to screen']],working.fitScenes?'fit':'fixed',value=>{
     working.fitScenes=value==='fit';markEdit()
   });
   field(working,'review','For review',3);
   const related=field({ids:working.related?.join(', ')},'ids','Related study IDs, separated by commas');
   related.oninput=()=>{
     const ids=related.value.split(',').map(s=>s.trim()).filter(Boolean);
     if(ids.length)working.related=ids;else delete working.related;
     markEdit()
   };
   if(Array.isArray(working.overview))working.overview.forEach((v,i)=>field(working.overview,i,'Overview '+(i+1),3));
   else field(working,'overview','Overview',3);
   field(working,'accuracy','Reconstruction limits',3);
   if(!working.terrain?.preset){
     const add=row();
     select('Add map feature',[['','Choose feature'],['hills','Hill'],['woods','Grove'],['farms','Farmstead'],['roads','Road'],['rivers','River'],['bridges','Bridge'],['walls','Stone wall'],['places','Named place']], '',kind=>{
       if(!kind)return;
       const spec=working.terrain??={};
       if(kind==='places'){
         const places=working.places??={};
         let id='Place '+(Object.keys(places).length+1);while(id in places)id+='a';places[id]=[0,0]
       }else (spec[kind]??=[]).push({hills:[0,0,15,18,7],woods:[0,0,12,9,43],farms:[0,0,1],roads:[4,[-80,3],[80,3]],rivers:[8,[0,-80],[0,80]],bridges:[-6,3,6,3,5],walls:[-20,0,0,0]}[kind]);
       markEdit();page='features';drawForm();form.scrollTop=form.scrollHeight
     },add);
     button('Place features',()=>{page='features';drawForm()},add)
   }
   for(let [i,src] of working.sources.entries()){
     field(src,0,'Source '+(i+1));field(src,1,'HTTPS link');field(src,2,'What it supports');
     button('Remove source',()=>{working.sources.splice(i,1);markEdit();drawForm()})
   }
   button('Add source',()=>{working.sources.push(['','','']);markEdit();drawForm();form.scrollTop=form.scrollHeight});
 }else if(page==='features'){
   append('p','Use the map coordinates to edit each feature. Click Apply to redraw.');
   const info={hills:'East, south, two radii, height',woods:'East, south, two radii, trees',farms:'East, south, buildings',roads:'Width, then points',rivers:'Width, then points',bridges:'Two endpoints, width',walls:'Two endpoints',places:'East, south, optional label height'};
   button('Apply and return',()=>{BattleKit.compile(working);page='overview';drawForm()});
   for(let [kind,desc] of Object.entries(info)){
     const group=kind==='places'?working.places:working.terrain?.[kind];
     if(!group||!Object.keys(group).length)continue;
     append('b',kind);append('p',desc);
     for(let [k,v] of Object.entries(group)){
       if(kind==='places'){
         const e=field({k},'k','Name');e.oninput=null;
         e.onchange=()=>safely(()=>{
           const name=e.value.trim();if(!name||name in group||/[<]/.test(name))throw Error('Choose a new place name.');
           group[name]=group[k];delete group[k];
           for(const u of allUnits())if(u.at===k)u.at=name;
           for(const s of working.scenes){
             if(s.focus===k)s.focus=name;
             for(const cue of s.cues||[])if(cue[2]===k)cue[2]=name;
             for(const moves of [s.move,s.enter])for(const key in moves||{})if(moves[key]===k)moves[key]=name
           }
           markEdit();drawForm()
         })
       }
       const pair=row(),e=field({v:JSON.stringify(v)},'v','Shape',0,pair);
       e.oninput=()=>{try{group[k]=JSON.parse(e.value);e.setCustomValidity('');markEdit()}catch{e.setCustomValidity('Check the array.');message('Enter a valid JSON array.',true)}};
       button('Remove',()=>{if(kind==='places')delete group[k];else group.splice(k,1);markEdit();drawForm()},pair)
     }
   }
 }else if(page==='roster'){
   const u=chosen(),side=working.sides.find(s=>s.units.includes(u));
   const pair=row();field(side,'name','Side name',0,pair);field(side,'label','Short label',0,pair);
   function peopleInput(obj,title){
     const pair=row(),amount=field(obj,'people',title,0,pair);
     amount.type='number';amount.min=1;amount.max=99999999;amount.placeholder='Unknown';
     const accuracy=select('Count', [['exact','Reported'],['estimate','Estimate']],obj.estimate?'estimate':'exact',v=>{
       if(obj.people!=null)obj.estimate=v==='estimate';markEdit()
     },pair);
     amount.oninput=()=>{
       if(amount.value===''){delete obj.people;delete obj.estimate}
       else {obj.people=Number(amount.value);obj.estimate=accuracy.value==='estimate'}
       markEdit()
     }
   }
   field(working,'strengthAt','Comparison place and time').oninput=e=>{if(e.target.value)working.strengthAt=e.target.value;else delete working.strengthAt;markEdit()};
   peopleInput(side,'Side total (people)');
   const fleet=row();
   field(working,'fleetAt','Vessel comparison',0,fleet);
   const vessels=field(side,'vessels','Side total (vessels)',0,fleet);
   vessels.type='number';vessels.min=1;vessels.max=99999;
   vessels.oninput=()=>{if(vessels.value)side.vessels=Number(vessels.value);else delete side.vessels;markEdit()};
   append('p','For a fleet comparison, describe which vessels count and enter a total for each side.');
   field(u,'name','Formation name');field(u,'short','Map label');field(u,'kind','Formation type or company count');
   select('Map figure', [['','Side default'],['citizen','Civilian'],['guard','Guard'],['swiss','Swiss'],['prussian','Prussian'],['veteran','Veteran'],['officer','Officer'],['rider','Mounted'],['ship','Ship'],['boat','Open boat']],u.icon||'',value=>changeFigure(u,value));
   peopleInput(u,'Unit size (people)');
   if('strength' in u)field(u,'strength','Legacy strength label');
   select('Unit in side total', [['in','Included'],['out','Separate detachment']],u.separate?'out':'in',v=>{u.separate=v==='out';markEdit()});
   append('p','Enter the inclusive side total once. Leave unknown headcounts blank.');
   field(u,'note','Formation notes',3);
   append('p','List people or contingents whose individual positions are unknown. These records are searchable within this formation.');
   for(const [i,record] of (u.roster||[]).entries()){
     const pair=row();field(record,0,'Name',0,pair);field(record,1,'Role or command',0,pair);
     button('Remove',()=>{u.roster.splice(i,1);if(!u.roster.length)delete u.roster;markEdit();drawForm()},pair)
   }
   button('Add roster entry',()=>{(u.roster??=[]).push(['','']);markEdit();drawForm();form.scrollTop=form.scrollHeight});
   const add=row();
   working.sides.forEach((s,i)=>button(i?'Add red unit':'Add blue unit',()=>{
     let id='unit-'+(allUnits().length+1);while(allUnits().some(u=>u.id===id))id+='a';
     s.units.push({id,name:'New formation',at:[i?26:-26,20]});unitId=id;markEdit();drawForm()
   },add));
   append('p','Select another formation below the map. Add battalions and more detailed routes in JSON.')
 }else{
   const s=workScene(),pick=row();
   select('Scene',working.scenes.map((q,i)=>[i,(i+1)+' · '+q.title]),chapter,v=>{chapter=+v;drawForm()},pick);
   const plus=button('Add scene',()=>{
     working.scenes.push({time:'Later',title:'Next event',why:'Explain why this moment mattered.',caption:'Describe what changes on the map.'});
     chapter=working.scenes.length-1;markEdit();drawForm()
   },pick);plus.disabled=working.scenes.length>=32;
   const line=row();field(s,'time','Time',0,line);
   const seconds=field(s,'seconds','Seconds',0,line);seconds.type='number';seconds.min=3;seconds.max=180;seconds.placeholder='Auto';
   seconds.oninput=()=>{if(seconds.value)s.seconds=Number(seconds.value);else delete s.seconds;markEdit()};
   field(s,'title','Scene title');
   if(s.cues)s.cues.forEach((cue,i)=>field(cue,1,'Caption '+(i+1),3));
   else{
     field(s,'caption','Caption',3);
     select('Highlight',[['','None'],...Object.keys(working.places||{}).map(k=>[k,k])],s.focus??'',v=>{if(v)s.focus=v;else delete s.focus;markEdit()})
   }
   field(s,'why','Why it matters',3);
   if(s.watch)for(let k in s.watch)field(s.watch,k,'Action · '+k);
   if(chapter===working.scenes.length-1&&chapter>1)button('Remove last scene',()=>{working.scenes.pop();chapter--;markEdit();drawForm()});
 }
 form.scrollTop=0;drawMap()
}
