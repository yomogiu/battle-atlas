'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const canvas=$('#scene'),ctx=canvas.getContext('2d',{alpha:false}),main=$('main');
const small=()=>matchMedia('(max-width:820px),(max-height:575px)').matches;
// On short phones in landscape the timeline sits beside the map.
const mapBottom=()=>$('#timeline').offsetParent===main?$('#timeline').offsetTop:main.clientHeight;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const prefs={routes:true,artillery:true,hints:true,units:true,places:false,figures:true,effects:!reduced.matches,overhead:false,contours:false};
let battle,world,staticLength,units,step=0,tab='roster',active=null,child=-1,hover=null;
let rosterQuery='';
let customView=false,actors,cam,base,frame,view,zoom=1,px=1,dirty=true,last=0,moving=false;
let playing=false,elapsed=0,speed=1,tick=0,muted=true,audio;
let collapsed=small();
const formatUnit=(u)=>u.short||u.name;
const unitCoord=u=>{
 if(battle.id==='bastille'&&step===5&&fraction()<.39&&u.side===1)return u.pos[step-1];
 return positionAt(world,battle,step,u,fraction())
};
const childCoord=(u,i)=>{let p=unitCoord(u);if(!p||i<0)return p;let [x,z]=p;let c=u.children[i];x+=c[2];z+=c[3];return [x,z,world.terrain(x,z)]};
const getActive=()=>units.find(u=>u.id===active);
const setStatus=(node,title)=>{node.title=title;node.setAttribute('aria-label',title)};
for(let e of $$('[data-icon]'))e.innerHTML=icon(e.dataset.icon);
$('#brandFlag').innerHTML=flagIcon();
$('#compass span').innerHTML=compass;
function chime(tone=440){
 if(muted||!window.AudioContext)return;
 audio??=new AudioContext();
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 let osc=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
 osc.type='triangle';osc.frequency.value=tone;osc.connect(g);g.connect(audio.destination);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.095,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+.23);
 osc.start();osc.stop(now+.24)
}
function setBattle(b,n=0){
 pause();battle=b;step=clamp(n,0,b.stages.length-1);
 active=null;child=-1;hover=null;tab='story';collapsed=small();rosterQuery='';
 units=b.sides.flatMap((side,index)=>side.units.map(u=>({...u,side:index})));
 world=b.build();prefs.contours=false;staticLength=world.faces.length;shadowMap(world);
 document.title=b.name+' · Battle Atlas';
 const [title,...subtitle]=b.name.split(' · ');
 const deck=subtitle.length?'<small> '+attr(subtitle.join(' · '))+'</small>':'';
 const stacked=b.date.length+b.place.length>25;
 $('#mast').innerHTML='<div class="eyebrow">'+attr(b.campaign)+'</div>'+
  '<h1 class="'+(title.length>23?'long':'')+'">'+attr(title)+deck+'</h1>'+
  '<div class="meta'+(stacked?' stacked':'')+'">'+icon('calendar',16)+attr(b.date)+'<span></span>'+icon('pin',16)+attr(b.place)+'</div><button id="collapse"></button>';
 $('#collapse').onclick=()=>fold(!collapsed);
 $('#mast h1').onclick=()=>{if(collapsed)fold(false)};
 $('#stops').classList.toggle('many',b.stages.length>8);
 $('#stops').classList.toggle('dense',b.stages.length>14);
 $('#stops').innerHTML=b.stages.map(([time,name],i)=>'<button data-step="'+(i+1)+'" style="--count:'+b.stages.length+';left:'+i*100/b.stages.length+'%" title="'+attr(time+' · '+name)+'" aria-label="'+attr(time+' '+name)+'"><i></i><span>'+time+'</span></button>').join('');
 $$('#stops button').forEach((e,i)=>e.onclick=ev=>{if(ev.detail===0)jump(i)});
 fold(collapsed);home();setStep(step,false);
}
function fold(state){
 collapsed=state;$('#panel').classList.toggle('folded',state);
 let t=$('#collapse');t.innerHTML=icon(state?'plus':'minus',18);
 t.setAttribute('aria-expanded',!state);setStatus(t,state?'Open battle panel':'Collapse panel');dirty=true
}
function lesson(){return battle.story?.[step]}
function duration(){return (lesson()?.seconds||9)*1000}
function fraction(){return clamp(elapsed/duration(),0,1)}
let beat=-1,once=false,painted=-1,gateState=null,marked=null,labelsDue=true;
function setStep(n,sound=true,at=0){
 step=clamp(n,0,battle.stages.length-1);elapsed=at*duration();tick=performance.now();
 beat=-1;painted=-1;gateState=null;
 const [time,title]=battle.stages[step];
 $('#time').textContent=time;$('#eventName').textContent=title;
 $('#prev').disabled=step===0;$('#next').disabled=step===battle.stages.length-1;
 $$('#stops button').forEach((e,i)=>{e.classList.toggle('current',i===step);e.classList.toggle('done',i<step);if(step===i)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
 sampleScene(true);
 if(active){if(unitCoord(getActive()))focusUnit();else home()}else if(!customView)frameStory();
 renderPanel();buildLabels();progress();dirty=true;transport();
 if(sound)chime(300+step*35);
 try{history.replaceState(null,'','#'+battle.id+'/'+step)}catch{}
}
function sampleScene(force=false){
 const story=lesson(),t=fraction(),sample=prefs.effects?t:floor(t*4)/4;
 const open=t>=(story?.gateAt??0);
 if(force||sample!==painted||gateState!==open){
   const geo=force||gateState!==open;
   if(geo){world.faces.length=staticLength;dirty=true}
   if(geo||story)actors=battle.actors(world,step,battle,prefs.effects?t:(story?.gateAt&&sample===0&&open?.25:sample),geo);
   gateState=open;painted=sample;
   labelsDue=true;
 }
 const cues=story?.cues||[[0,battle.stages[step][2]]];
 let next=0;while(next+1<cues.length&&t>=cues[next+1][0])next++;
 if(beat!==next){
  beat=next;marked=cues[beat];
  const bar=$('#timeline'),oldHeight=bar.offsetHeight;
  $('#eventText').textContent=marked[1];
  $('#event').scrollTop=0;
  if(oldHeight!==bar.offsetHeight)dirty=true;
  $('#beat').textContent=story?(step+1)+' / '+battle.stages.length:'';
  $('#spot b').textContent=marked[2]||'';
  if(playing)narrate();
  labelsDue=true
 }
}
function progress(){
 let value=(step+fraction())/battle.stages.length;
 $('#rail').style.setProperty('--progress',value*100+'%');
 $('#thumb').style.left=value*100+'%';
}
function transport(){
 const end=step===battle.stages.length-1&&fraction()>=1;
 let label=playing?'Pause':end?'Replay':elapsed>0||step>0?'Continue':'Play battle';
 $('#play').innerHTML=icon(playing?'pause':'play',18)+'<span>'+label+'</span>';
 setStatus($('#play'),playing?'Pause timeline':end?'Replay battle':'Play timeline');
 $('#restart').disabled=!playing&&step===0&&elapsed===0;
}
function play(single=false){
 if(playing&&!single){pause();return}
 if(fraction()>=1)setStep(step===battle.stages.length-1?0:step+1,false);
 if(small()&&!collapsed)fold(true);
 playing=true;once=single;tick=performance.now();transport();narrate();chime(470);
}
function pause(){
 playing=false;once=false;cancelSpeech();if(battle)transport()
}
function jump(n,at=0,animate=true){
 const keepPlaying=playing&&!once;
 pause();setStep(n,true,at);
 if(animate)play(!keepPlaying)
}
function replayScene(){pause();setStep(step,false);play(true)}
function goStart(){
 pause();if(active||tab!=='story')switchTab('story');
 home();setStep(0,false);play()
}
function stageSound(prev,now){
 if(muted||!prefs.effects||speed>1.6)return;
 if(actors.blast&&prev<2.55&&now>=2.55)rumble(.47,1.14);
 for(let [i,g] of (actors.guns||[]).entries()){
  if(!g.firing)continue;
  let delay=i*1.18+.13;
  if(floor((prev+delay)/3.15)!==floor((now+delay)/3.15))rumble(g.small?.065:.19,g.small?.17:.56)
 }
}
function rumble(level,seconds){
 if(!audio||audio.state!=='running')return;
 const N=floor(seconds*audio.sampleRate),buffer=audio.createBuffer(1,N,audio.sampleRate),samples=buffer.getChannelData(0);
 let low=0;
 for(let i=0;i<N;i++){
   let k=i/N,n=Math.random()*2-1;
   low=low*.956+n*.044;
   samples[i]=level*(low*3.8+n*.14*(1-k)+.36*sin(2*PI*i/audio.sampleRate*(83-39*k)))*Math.exp(-k*4.2)*min(1,k*110)
 }
 let source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);source.start()
}
let voice,spoken=false,speaking=false;
const synth=window.speechSynthesis;
function findVoice(){
 voice=synth?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
 $('#narrate').hidden=!voice
}
function cancelSpeech(){if(speaking&&synth)synth.cancel();speaking=false}
function narrate(){
 cancelSpeech();
 if(!spoken||!voice||!marked||!playing)return;
 const utterance=new SpeechSynthesisUtterance(marked[1]);
 utterance.voice=voice;utterance.rate=clamp(speed*1.12,.84,1.8);
 speaking=true;synth.speak(utterance)
}
if(synth){findVoice();synth.addEventListener?.('voiceschanged',findVoice)}
$('#narrate').onclick=()=>{
 spoken=!spoken;$('#narrate').setAttribute('aria-pressed',spoken);
 if(spoken&&!playing)play();else narrate()
};

const headcount=BattleKit.headcount;
function countText(entry){
 const n=headcount(entry);
 return n?n+' '+(entry.people===1?'person':'people'):'Headcount unknown'
}
function formationType(u){
 const old=u.strength;
 return [u.kind,old&&!headcount(u)&&!['Unknown','Mixed',u.kind].includes(old)?old:null].filter(Boolean).join(' · ')
}
function sideTitle(i,withTotal=false){
 const army=battle.sides[i],n=[headcount(army),army.vessels?army.vessels+(army.vessels===1?' ship':' ships'):null].filter(Boolean).join(' · ');
 return '<div class="faction" style="--side:var(--'+(i?'red':'blue')+')">'+flagIcon(i)+
   '<span>'+army.name+'</span>'+(withTotal&&n?'<strong>'+n+'</strong>':'')+'</div>'
}
function compareForces(){
 if(!battle.fleetAt&&!battle.sides.every(s=>headcount(s)))return '';
 const label=battle.fleetAt?battle.fleetAt+' · Vessels':(battle.strengthAt||'Reference strength')+' · People';
 return '<button class="comparison" id="compare" title="Open the order of battle"><small>'+attr(label)+'</small>'+
   battle.sides.map((side,i)=>'<span style="--side:var(--'+(i?'red':'blue')+')">'+flagIcon(i)+'<b>'+(side.vessels||headcount(side))+'</b><em class="captionSide">'+side.label+'</em></span>').join('')+'</button>'
}
function strengthLine(u){
 const n=headcount(u),army=battle.sides[u.side];
 if(n)return countText(u)+(battle.strengthAt&&!u.separate?' · '+attr(battle.strengthAt):'');
 if(!u.separate&&headcount(army))return 'Part of '+headcount(army)+' · unit count unknown';
 return BattleKit.isVessel(u.icon)?'Crew size unknown':u.strength==='Disputed'?'Headcount disputed':'Headcount unknown'
}
function reviewNote(){
 const note=battle.pack?.review;
 return note?'<aside class="review"><strong>For review</strong> '+attr(note)+'</aside>':''
}
function rosterMatches(entries,words){
 if(!words.length)return [];
 return entries.flatMap(([name,role],i)=>{
   const text=searchText(name+' '+role);
   return words.every(w=>text.includes(w))?[i]:[]
 })
}
function renderRoster(){
 const summary=(battle.strengthAt?'<div class="countScope">'+attr(battle.strengthAt)+' · People</div>':'')+
   (battle.fleetAt?'<div class="countScope">'+attr(battle.fleetAt)+' · Vessels</div>':'');
 const row=u=>{
   const army=battle.sides[u.side],size=headcount(u);
   const state=u.pos[step]?'':u.pos.findIndex(Boolean)>step?'Enters '+battle.stages[u.pos.findIndex(Boolean)][0]:'Off map';
   const pooled=!u.separate&&headcount(army)&&army.units.filter(v=>!v.separate).every(v=>!headcount(v));
   const value=size||(pooled||BattleKit.isVessel(u.icon)?'':u.strength==='Disputed'?'Disputed':'Unknown');
   const count=(u.children?.length||0)+(u.roster?.length||0);
   return '<button class="row" data-id="'+u.id+'">'+portrait(u.icon,u.side)+
   '<span><b>'+u.name+'</b><small>'+formationType(u)+(count?' · '+count+(count===1?' entry':' entries'):'')+(state?' · '+state:'')+'</small><small class="matches"></small></span>'+
    (value?'<strong class="rowCount'+(size?'':' uncertain')+'">'+value+'</strong>':'')+icon('right',16)+'</button>'
 };
 const groups=battle.sides.map((side,i)=>{
   const members=units.filter(u=>u.side===i&&!u.separate);
   if(!members.length)return '';
   const pooled=headcount(side)&&members.every(u=>!headcount(u));
   return '<div class="group">'+sideTitle(i,true)+
    (pooled?'<div class="countNote">Side total includes the units below.</div>':'')+
    members.map(row).join('')+'</div>'
 }).join('');
 const separate=units.filter(u=>u.separate).sort((a,b)=>Number(!!b.pos[step])-Number(!!a.pos[step]));
 const others=separate.length?'<div class="group apart"><div class="countScope">'+(summary?'Outside the comparison':'Other detachments')+'</div>'+
   battle.sides.map((side,i)=>separate.some(u=>u.side===i)?sideTitle(i)+separate.filter(u=>u.side===i).map(row).join(''):'').join('')+'</div>':'';
 const find=(battle.pack?.theater||units.some(u=>u.roster||u.children))?'<input type="search" id="findUnit" aria-label="Find in this roster" placeholder="Find a commander, unit or ship"><p id="noUnits" hidden>No matching units.</p>':'';
 return summary+find+groups+others+reviewNote()+'<div class="countNote">≈ means approximate. Figures on the map are symbolic.</div><button id="countSources" class="textBtn">'+icon('book',16)+'Sources and map notes</button>'
}
function relatedStudies(){
 const related=(battle.pack?.related||[]).map(id=>atlas.find(b=>b.id===id)).filter(Boolean);
 if(!related.length)return '';
 return '<nav class="related" aria-label="Related studies"><h3>Related studies</h3>'+
   related.map(b=>'<a href="#'+b.id+'/0"><span>'+attr(b.name)+'<small>'+attr(b.date)+'</small></span>'+icon('right',16)+'</a>').join('')+'</nav>'
}
function storyPanel(content){
 const s=lesson();
 if(!s||tab==='overview'){
  content.innerHTML='<div class="copy">'+(s?'<button id="backStory" class="back">'+icon('back',15)+'Battle story</button>':'')+battle.overview.map(p=>'<p>'+p+'</p>').join('')+reviewNote()+'<button class="textBtn">'+icon('book',17)+'Sources and map notes</button>'+relatedStudies()+'</div>';
  if(s)$('#backStory').onclick=()=>switchTab('story');
  content.querySelector('.textBtn').onclick=()=>guide(true);return
 }
 const rows=s.keys.map(([id,hint])=>{
  const u=units.find(v=>v.id===id);
  let title=formatUnit(u);
  let side=u.label||battle.sides[u.side].label||battle.sides[u.side].name;
  return '<button data-id="'+id+'" class="watch" style="--side:var(--'+(u.side?'red':'blue')+')">'+flagIcon(u.side)+'<span><b>'+title+' <em>· '+side+'</em></b><small>'+hint+(u.separate&&headcount(u)?' · '+headcount(u):'')+'</small></span>'+icon('right',15)+'</button>'
 }).join('');
 content.innerHTML='<section class="lesson"><div class="chapter">Scene '+(step+1)+' of '+battle.stages.length+'<button id="sceneReplay">'+icon('reset',15)+'Replay scene</button></div>'+compareForces()+'<p>'+s.why+'</p><div class="follow">'+rows+'</div><button id="overviewLink">'+icon('book',16)+'Battle overview</button></section>';
 if($('#compare'))$('#compare').onclick=()=>{pause();switchTab('roster')};
 if(step===battle.stages.length-1&&battle.pack?.start){
   const sequence=atlas.filter(b=>b.campaign===battle.campaign&&b.pack?.start).sort(byStart);
   const next=sequence[sequence.indexOf(battle)+1];
   if(next){
     const link=document.createElement('a');link.className='textBtn';link.id='nextStudy';
     link.textContent='Next by date · '+next.name;
     link.href='#'+next.id+'/0';content.append(link)
   }
   content.insertAdjacentHTML('beforeend',relatedStudies())
 }
 $('#sceneReplay').onclick=replayScene;$('#overviewLink').onclick=()=>{pause();switchTab('overview')};
 for(let row of $$('.watch'))bindUnit(row);
 content.scrollTop=0
}

function renderPanel(){
 $('#rosterTab').classList.toggle('active',tab==='roster');$('#storyTab').classList.toggle('active',tab!=='roster');
 for(let btn of $$('#tabs button'))btn.setAttribute('aria-pressed',btn.classList.contains('active'));
 let content=$('#content'),scroll=content.scrollTop;
 if(tab!=='roster'){storyPanel(content);return}

 let u=getActive();
 if(!u){
  content.innerHTML=renderRoster();
  $('#countSources').onclick=()=>guide(true);
  const find=$('#findUnit');
  if(find){
    find.value=rosterQuery;
    find.oninput=()=>{
      rosterQuery=find.value;
      const words=searchText(find.value.trim()).split(/\s+/).filter(Boolean);
      for(const row of $$('#content .row')){
        const unit=units.find(v=>v.id===row.dataset.id);
        const text=searchText([unit.name,unit.short,unit.note,unit.kind].join(' '));
        const entries=[...(unit.children||[]),...(unit.roster||[])];
        const matches=rosterMatches(entries,words.filter(word=>!text.includes(word)));
        row.hidden=!words.every(word=>text.includes(word))&&!matches.length;
        const hits=matches.length?matches:rosterMatches(entries,words);
        row.querySelector('.matches').textContent=hits.slice(0,2).map(i=>entries[i].slice(0,2).join(' · ')).join(' / ')+(hits.length>2?' +'+(hits.length-2):'');
        row.dataset.child=hits.length===1&&hits[0]<unit.children?.length?hits[0]:-1
      }
      for(const group of $$('#content .group'))group.hidden=!group.querySelector('.row:not([hidden])');
      $('#noUnits').hidden=!!$('#content .row:not([hidden])')
    };
    if(rosterQuery)find.oninput()
  }
  $$('.row').forEach(e=>bindUnit(e));content.scrollTop=scroll;return
 }
 let loc=u.locations[min(step,u.locations.length-1)];
 let label=loc||'Off map at this time';
 let kids=u.children||[];
 const names=u.roster||[];
 const terms=searchText(rosterQuery.trim()).split(/\s+/).filter(Boolean);
 const context=searchText([u.name,u.short,u.note,u.kind].join(' '));
 const specific=terms.filter(w=>!context.includes(w));
 const hits=new Set(rosterMatches(names,specific.length?specific:terms));
 const roster=names.length?'<h3>Roster</h3><small>Individual positions are unverified.</small><ul class="rosterNames">'+
   names.map(([name,role],i)=>'<li'+(hits.has(i)?' class="hit"':'')+'>'+attr(name)+'<small>'+attr(role)+'</small></li>').join('')+'</ul>':'';
 content.innerHTML='<div class="detail"><button class="back">'+icon('back',15)+'All forces</button>'+sideTitle(u.side)+'<div class="unitHead">'+portrait(u.icon,u.side)+'<div><h2>'+u.name+'</h2><small>'+formationType(u)+'</small><b class="detailCount">'+strengthLine(u)+'</b></div></div><div class="note">'+battle.stages[step][0]+' · '+label+'</div><p>'+u.note+'</p>'+
  (!loc?'<button id="arrival" class="textBtn">View at '+battle.stages[u.pos.findIndex(Boolean)][0]+'</button>':'<button id="locate" class="textBtn">'+icon('focus',16)+'Center on unit</button>')+
  (kids.length?'<h3>'+(BattleKit.isVessel(u.icon)?'Vessels and groups':'Selected formations')+'</h3>'+kids.map(([n,d],i)=>'<button class="child '+(child===i?'chosen':'')+'"><span>'+n+'<small>'+d+'</small></span>'+icon('focus',16)+'</button>').join(''):'')+
  roster+'<button id="unitSources" class="textBtn">'+icon('book',16)+'Sources and map notes</button></div>';
 $('#unitSources').onclick=()=>guide(true);
 $('.back').onclick=()=>switchTab('roster');
 if($('#arrival'))$('#arrival').onclick=()=>{jump(u.pos.findIndex(Boolean));if(small())fold(true)};
 if($('#locate'))$('#locate').onclick=()=>{child=-1;focusUnit();buildLabels();renderPanel();if(small())fold(true)};
 $$('.child').forEach((btn,i)=>btn.onclick=()=>{if(!loc)jump(u.pos.findIndex(Boolean),0,false);child=i;focusUnit();buildLabels();renderPanel();if(small())fold(true)});
 content.scrollTop=scroll
 if(!scroll&&hits.size)content.querySelector('.rosterNames .hit')?.scrollIntoView({block:'center'})
}
function switchTab(next){
 tab=next;if(active)home();else if(!customView)frameStory();active=null;hover=null;child=-1;$('#content').scrollTop=0;renderPanel();buildLabels()
}
function bindUnit(e){
 e.onmouseenter=()=>{hover=e.dataset.id;highlight()};
 e.onmouseleave=()=>{hover=null;highlight()};
 e.onclick=()=>pick(e.dataset.id,Number(e.dataset.child??-1))
}
function pick(id,sub=-1){
 document.body.classList.remove('expanded');screenState();pause();chime();active=id;hover=null;child=sub;tab='roster';$('#content').scrollTop=0;
 focusUnit();renderPanel();buildLabels();fold(false);
}
function highlight(){
 for(let e of $$('.unitTag')){
  e.classList.toggle('lit',(hover||active)===e.dataset.id);
  e.classList.toggle('dimmed',!!active&&active!==e.dataset.id)
 }
}
function buildLabels(){
 let list=$('#labels');list.replaceChildren();
 if(prefs.units){
 for(let u of [...units].sort((a,b)=>Number(b.id===active)-Number(a.id===active))){
  const s=lesson();
  if(s&&tab==='story'&&!s.keys.some(k=>k[0]===u.id))continue;
  let chosen=u.id===active,pos=childCoord(u,chosen?child:-1);
  if(!pos)continue;
  let tag=document.createElement('button');tag.className='unitTag';tag.dataset.id=u.id;
  tag.style.setProperty('--side','var(--'+(u.side?'red':'blue')+')');
  tag.innerHTML=flagIcon(u.side)+(chosen&&child>=0?u.children[child][0]:formatUnit(u));
  if(tab==='roster'&&headcount(u)&&!(chosen&&child>=0)&&(!battle.strengthAt||u.separate||battle.strengthAt.includes(battle.stages[step][0])))tag.innerHTML+='<span class="mapCount">'+headcount(u)+'</span>';
  tag.coords=pos;tag.lift=u.lift||0;tag.style.visibility='hidden';tag.title=u.name+' · '+strengthLine(u);list.append(tag);bindUnit(tag);
 }}
 if(prefs.places)for(let [name,...pos] of battle.places){
  let e=document.createElement('div');e.className='place';e.textContent=name;e.coords=pos;e.style.visibility='hidden';list.append(e)
 }
 highlight();dirty=true
}
function placeLabels(){
 let occupied=[],maxY=mapBottom()-9;let svg='';
 const labelGap=maxY<300?7:11;
 const figures=[];
 let landmark;
 if(prefs.figures&&actors.shipCount){
  for(const f of actors.figures)if(BattleKit.isVessel(f.icon)){
    const [x,y]=cam.point(f.x,f.z,f.h),s=shipScale(cam.scale,f,actors);
    figures.push([(x-9*s)*px,(y-18*s)*px,(x+9*s)*px,(y+s)*px])
  }
 }
 const story=tab==='story'&&battle.pack?.fitScenes;
 if(story&&prefs.figures)for(const f of actors.flags){
   const [x,y]=cam.point(f.x,f.z,f.h),s=cam.scale*f.size;
   figures.push([(x-1.75*s)*px,(y-10*s)*px,(x+6.5*s)*px,(y+s)*px])
 }
 if(story&&prefs.hints&&marked?.[2]&&!prefs.places){
   const [x,y]=cam.point(...marked.slice(3));
   figures.push([x*px-20,y*px-19,x*px+20,y*px+19])
   landmark=positionHint([],figures,maxY);
   if(landmark)occupied.push(landmark)
 }
 const box=$('#panel'),tools=$('#tools');
 const panelX=box.offsetLeft+box.offsetWidth+4,panelY=box.offsetTop+box.offsetHeight+4;
 const toolsX=tools.offsetLeft-6,toolsY=tools.offsetTop-4,width=main.clientWidth;
 for(let tag of $('#labels').children){
  if(tag.dataset.id){
   const u=units.find(u=>u.id===tag.dataset.id);
   const p=childCoord(u,u.id===active?child:-1);
   if(p)tag.coords=p;
  }
  let [x,y]=cam.point(...tag.coords);x*=px;y*=px;
  let w=tag.offsetWidth,h=tag.offsetHeight,unit=tag.dataset.id;
  let l=round(x-w/2),t=round(y-h-(unit?clamp(cam.scale*px*3.75,16,52):0));
  if(!unit)t+=h*.5;
  if(unit&&world.hasRelief&&!active)t-=clamp(round(3.8*cam.scale*px),9,34);
  let topAnchor=t;
  if(unit&&tag.lift&&!prefs.overhead)t-=round(clamp(cam.scale*px*tag.lift,18,75));
  if(tab==='story'&&unit&&tag.lift>=13&&!prefs.overhead){
    l+=round(min(92,cam.scale*px*17));t+=22
  }
  const valid=(l,t)=>l>=5&&l+w<=width-5&&t+h<maxY&&t>=6&&
    (l>panelX||t>panelY)&&(l+w<toolsX||(t+h<toolsY&&t>94))&&
    occupied.every(B=>l>B[2]+5||l+w<B[0]-5||t>B[3]+labelGap||t+h<B[1]-labelGap);
  let found=false;
  if(x>0&&x<width&&y>0&&y<maxY+15){
    const candidates=unit?[t,topAnchor,topAnchor-43,topAnchor-85,topAnchor-122]:[t];
    if(unit&&story)candidates.push(round(y+20),round(y+63),round(y+106));
    // Prefer a short leader to covering a ship, a flag or the landmark.
    const offsets=unit&&(figures.length||story)?[0,round(w*.65),-round(w*.65)]:[0];
    let fallback;
    for(const dx of offsets){
      const left=clamp(l+dx,6,width-w-6);
      for(const top of candidates){
        if(!valid(left,top))continue;
        fallback??=[left,top];
        if(figures.some(B=>left<=B[2]&&left+w>=B[0]&&top<=B[3]&&top+h>=B[1]))continue;
        found=true;l=left;t=top;break
      }
      if(found)break
    }
    if(!found&&fallback){[l,t]=fallback;found=true}
    // On a short screen a long name may have only one gap between the
    // mast, tools and earlier labels. Use their edges as final candidates.
    if(!found&&unit&&story){
      const tops=[7,panelY+1,maxY-h-1,...occupied.flatMap(b=>[b[1]-h-labelGap-1,b[3]+labelGap+1])];
      const lefts=[clamp(l,6,toolsX-w-1),6,panelX+1,toolsX-w-1,width-w-6,...occupied.flatMap(b=>[b[0]-w-6,b[2]+6])];
      lefts.sort((a,b)=>abs(a-l)-abs(b-l));
      for(const top of tops.sort((a,b)=>abs(a-y)-abs(b-y))){
        const left=lefts.find(a=>valid(a,top)&&(top>=y+9||top+h<=y-13||a>x+9||a+w<x-9));
        if(left!==undefined){found=true;l=left;t=top;break}
      }
    }
  }
  tag.style.visibility=found?'visible':'hidden';if(!found)continue;
  if(unit){
    const below=t>y;
    tag.classList.toggle('below',below);
    let end=round(y+(below?3:-clamp(cam.scale*px*2.3,9,34))),start=below?t-5:t+h+5,mid=round(l+w/2);
    if(abs(end-start)>10||abs(mid-x)>10)svg+='<path d="M'+mid+' '+start+'L'+round(x)+' '+end+'" stroke="#301f25" stroke-width="3"/><path d="M'+mid+' '+start+'L'+round(x)+' '+end+'" stroke="#ffe9b3" stroke-width="1.4"/><circle cx="'+round(x)+'" cy="'+end+'" r="3" fill="#ffdf93" stroke="#241823" stroke-width="1.5"/>';
  }
  tag.style.transform='translate('+l+'px,'+t+'px)';occupied.push([l,t,l+w,t+h])
 }
 if($('#leaders').dataset.layout!==svg){$('#leaders').innerHTML=svg;$('#leaders').dataset.layout=svg}
 if(!landmark)positionHint(occupied,figures,maxY);
}
function positionHint(occupied,figures,maxY){
 const spot=$('#spot');spot.hidden=true;
 if(!prefs.hints||!marked?.[2]||active||prefs.places||tab!=='story')return;
 const [u,v]=cam.point(...marked.slice(3));
 const x=round(u*px),y=round(v*px),width=main.clientWidth,box=$('#panel');
 if(x<12||x>width-12||y<10||y>maxY-5||x<box.offsetLeft+box.offsetWidth&&y<box.offsetTop+box.offsetHeight)return;
 spot.hidden=false;
 spot.style.transform='translate('+x+'px,'+y+'px)';
 const badge=$('#spot b');badge.style.visibility='hidden';
 const w=badge.offsetWidth,h=badge.offsetHeight;
 const lower=marked[2]==='La Lune'||marked[2]==='Governor’s court';
 const mid=clamp(x-w/2,6,width-w-9)-x;
 const sides=[[22,-h/2],[-w-22,-h/2]],up=[mid,-h-20],down=[mid,19];
 const options=lower?[down,...sides,up]:[up,...sides,down];
 for(let dx of [-w-14,14])options.push([dx,-h-14],[dx,14]);
 for(const dx of [0,-w])options.push([dx,20],[dx,-h-20]);
 let best;
 for(let [a,b] of options){
   let l=a+x,t=b+y;
   if(l<5||l+w>width-8||t<8||t+h>maxY||l<box.offsetLeft+box.offsetWidth&&t<box.offsetTop+box.offsetHeight||l+w>$('#tools').offsetLeft-7&&t+h>$('#tools').offsetTop-2)continue;
   if(occupied.some(B=>l<B[2]+4&&l+w>B[0]-4&&t<B[3]+6&&t+h>B[1]-6))continue;
   best??=[a,b];
   if(figures.some(B=>l<B[2]&&l+w>B[0]&&t<B[3]&&t+h>B[1]))continue;
   best=[a,b];break
 }
 if(best){
   const [a,b]=best.map(round);
   badge.style.transform='translate('+a+'px,'+b+'px)';badge.style.visibility='visible';
   return [x+a-5,y+b-6,x+a+w+5,y+b+h+6]
 }
}
function frameStory(){
 const shot=tab==='story'&&!prefs.overhead?lesson()?.camera:null;
 view=(shot||battle.view).slice(0,5);zoom=shot?.[5]||1;dirty=true
}
// Fit the entire movement, not the instantaneous positions. A stable camera
// during playback also makes the same view reproducible when seeking.
function fitScene(usable,available,scale){
 const s=lesson();
 if(!battle.pack?.fitScenes||tab!=='story'||customView||prefs.overhead||s.camera)return;
 const [,,,angle,tilt]=battle.view;
 const projection=camera(0,0,1,angle,tilt,0,0,0);
 const watched=new Set(s.keys.map(([id])=>id));
 const action=[],rest=[];
 for(const u of units){
   const end=u.pos[step];if(!end)continue;
   const path=s.paths[u.id],points=!step||path||watched.has(u.id)?action:rest;
   for(const [,x,z,h=0] of path||[[0,...end]]){
     points.push(projection.point(x,z,world.terrain(x,z)+h));
     for(const [,,a,b] of u.children||[])points.push(projection.point(x+a,z+b,world.terrain(x+a,z+b)+h))
   }
 }
 for(const cue of s.cues)if(cue.length>2)action.push(projection.point(...cue.slice(3)));
 const fit=points=>{
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const l=min(...xs),r=max(...xs),t=min(...ys),b=max(...ys);
   return {x:(l+r)/2,y:(t+b)/2,k:min((usable-28)/(r-l+12),(available-64)/(b-t+14),scale*2.35)}
 };
 const whole=fit(action.concat(rest)),detail=fit(action);
 // Keep nearby stationary groups in context. Only leave out distant groups
 // when they would substantially reduce the scale of the scene.
 const {x,y,k}=detail.k>whole.k*1.33?detail:whole;
 zoom=clamp(k/scale,.58,2.35);
 const [east,south]=projection.unproject(x,y-22/(scale*zoom));
 view=[east,south,0,angle,tilt]
}
function home(){
 customView=false;prefs.overhead=false;frameStory();layerButtons();dirty=true
}
function focusUnit(){
 let u=getActive();if(!u)return;
 let p=childCoord(u,child);if(!p)return;
 [view[0],view[1],view[2]]=p;view[3]=battle.view[3];view[4]=.89;
 zoom=child<0?1.68:2.5;
 let angles=u.focus?.(step);
 if(angles)[view[3],view[4]]=angles;
 dirty=true
}
function scaleBy(k,x,y){
 customView=true;
 let old=zoom;zoom=clamp(zoom*k,.58,3.5);
 if(cam&&x!=null){
  let [a,b]=cam.unproject(x/px,y/px);
  view[0]+=(a-view[0])*(1-old/zoom);view[1]+=(b-view[1])*(1-old/zoom)
 }
 dirty=true
}
function renderScene(){
 const W=main.clientWidth,H=main.clientHeight,T=mapBottom();
 main.style.setProperty('--actual-bar', (H-T)+'px');
 const offset=collapsed||small()||document.body.classList.contains('expanded')?0:$('#panel').offsetLeft+$('#panel').offsetWidth;
 let top=small()?58:0,right=small()?20:46;
 let usable=W-offset-right,available=T-top;
 const scale=small()?min(usable/(battle.phoneSpan||135),available/(prefs.overhead?158:103)):
   min(usable/battle.view[5],available/(prefs.overhead?161:battle.view[6]));
 if(scale>0)fitScene(usable,available,scale);
 let s=zoom*scale;
 const [a,b,c,d]=battle.bounds;
 view[0]=clamp(view[0],a,b);view[1]=clamp(view[1],c,d);
 let tilt=prefs.overhead?1.545:view[4];
 let size=moving?2.25:clamp(W/940,1.25,2.2);
 let w=round(W/size),h=round(H/size);px=W/w;
 if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
 cam=camera(w,h,s/px,view[3],tilt,view[0],view[1],view[2],(offset+usable*.5)/px,(top+available*.51)/px);
 base=renderMap(world,cam,actors.weather,prefs.contours);
 frame=new ImageData(new Uint8ClampedArray(base.pixels.buffer),w,h);
 $('#compass span').style.transform='rotate('+(-view[3]*180/PI)+'deg)';
 $('#zoomIn').disabled=zoom>=3.5;$('#zoomOut').disabled=zoom<=.58;
 dirty=false;labelsDue=true;
}
function loop(now){
 if(playing){
  const before=elapsed/1000;
  elapsed=min(duration(),elapsed+clamp(now-tick,0,240)*speed);tick=now;
  stageSound(before,elapsed/1000);
  if(elapsed>=duration()){
   if(once||step===battle.stages.length-1){sampleScene();pause();transport();last=-Infinity}
   else setStep(step+1)
  }
  progress()
 }
 if(dirty||now-last>(playing?30:100)||labelsDue){
  const clock=elapsed/1000;
  sampleScene();
  if(dirty)renderScene();
  if(labelsDue){
    placeLabels();
    labelsDue=false;
  }
  last=now;
  ctx.putImageData(frame,0,0);
  if(prefs.routes)drawRoutes(ctx,cam,world,battle,step,fraction(),prefs.effects?clock:0,active);
  actors.figures.sort((a,b)=>((a.z-b.z)*cam.c-(a.x-b.x)*cam.s)*cam.a+(a.h-b.h)*cam.b);
  drawActors(ctx,base,cam,actors,prefs.effects?clock:0,active,hover,prefs.figures,prefs.effects,child);
  if(prefs.artillery)drawBattle(ctx,cam,base,actors,clock,prefs.effects);
 }
 requestAnimationFrame(loop)
}

function guide(notes=false){
 pause();closeMenus();
 const modal=$('#manual');
 const sources=battle.sources.map(([title,link,scope])=>
   '<a href="'+attr(link)+'" target="_blank" rel="noopener noreferrer">'+attr(title)+icon('link',16)+'</a><small>'+attr(scope)+'</small>').join('');
 $('#guideText').innerHTML=[
  '<h3>Find a study</h3>',
  '<p>Open <b>Battles</b> to look for a commander, regiment, ship or place. Choose a year or theater to narrow the list. Use <b>With ships</b> to include river crossings and landings, <b>Naval charts</b> for open water and island maps, or <b>Vessel totals</b> to compare fleets.</p>',
  '<p>Choose <b>For review</b> to see disputed details and sources together. Export saves the notes for the results on screen. Open <b>Battle overview</b> to find related studies in the campaign.</p>',
  '<h3>Play the battle</h3>',
  '<p>Press Play to follow the whole battle. Choose a time or scene number to watch one scene, or drag the gold marker to move through it. Replay scene repeats that chapter. The return button starts the battle again.</p>',
  '<p>Blue and red arrows follow the groups named in Battle story. A gold ring marks the landmark or event in the caption. The speaker turns on sound effects. Read aloud uses a local English voice when one is available.</p>',
  '<h3>Exploring the map</h3>',
  '<dl><dt>Rotate and tilt</dt><dd>Drag the map</dd><dt>Pan</dt><dd>Shift + drag or two fingers</dd><dt>Zoom</dt><dd>Scroll, pinch or + / −</dd><dt>Face north</dt><dd>Select the compass</dd><dt>Reset view</dt><dd>Home</dd><dt>Play or pause</dt><dd>Space</dd><dt>Change event</dt><dd>Left / right arrow</dd></dl>',
  '<p>Select a formation on the map or in the roster to follow its position. Battle story labels the groups in the scene. Order of battle restores the full set of unit labels. Use Map layers for an overhead view or place names.</p>',
  '<h3>Reading the roster</h3>',
  '<p>The ≈ sign marks estimates. Side totals include their listed formations. Separate detachments fall outside the comparison. The reference time stays fixed as you play. A vessel total may count only ships of the line, even when the roster includes smaller escorts.</p>',
  '<p>Choose a formation or squadron to find its companies, captains and ships. Select a mapped entry to focus on it. A list headed Roster records people or groups whose individual positions remain uncertain. Some names come from service records that cover several days.</p>',
  '<h3 id="notes">'+attr(battle.name)+(battle.pack?.theater?' · '+attr(battle.pack.theater):'')+'</h3>',
  '<p>'+attr(battle.accuracy)+'</p>',reviewNote(),
  '<p>Times and paths are approximate. Each marker represents a position. One figure can stand for many people, and a ship or boat may represent a group of vessels. Mounted figures identify parties on horseback. Flags and colors distinguish sides. Smoke and flashes illustrate the sequence of events.</p>',
  '<h3>Sources</h3>',sources||'<p>No references supplied. Treat this entry as a study draft.</p>'
 ].join('');
 modal.showModal();modal.scrollTop=notes?$('#notes').offsetTop-15:0
}
function closeMenus(){
 for(let id of ['layers','battles']){let b=$('#'+id);b.setAttribute('aria-expanded',false);$('#'+b.getAttribute('aria-controls')).hidden=true}
}
function popup(id){
 const e=$('#'+id),m=$('#'+e.getAttribute('aria-controls')),open=m.hidden;closeMenus();if(!open)return;
 e.setAttribute('aria-expanded',true);m.hidden=false;
 m.style.left=clamp(e.getBoundingClientRect().left,10,document.documentElement.clientWidth-m.offsetWidth-10)+'px';
}
function layerButtons(){
 let options={routes:'Movement arrows',artillery:'Battle effects',hints:'Story highlights',units:'Unit labels',places:'Place names',figures:'People, ships and flags',effects:'Smooth motion',overhead:'Overhead view'};
 if(world.hasRelief)options.contours='Relief lines';
 $('#layerMenu').innerHTML='<h2>Map layers</h2>'+Object.entries(options).map(([k,v])=>'<button class="choice" role="checkbox" aria-checked="'+prefs[k]+'" data-k="'+k+'">'+v+'<i>'+(prefs[k]?icon('check',15):'')+'</i></button>').join('');
 $$('.choice').forEach(e=>e.onclick=()=>{
  let k=e.dataset.k;prefs[k]=!prefs[k];if(k==='overhead'&&!active&&!customView)frameStory();painted=-1;layerButtons();buildLabels();$('.choice[data-k="'+k+'"]').focus()
 })
}
$('#guide').onclick=()=>guide();$('#dismiss').onclick=()=>$('#manual').close();
$('#manual').onclick=e=>{const d=$('#manual'),r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()};
$('#layers').onclick=()=>popup('layers');$('#battles').onclick=()=>{if($('#battleMenu').hidden)renderLibrary();popup('battles')};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popup,#battles,#layers'))closeMenus()});
$('#sound').onclick=()=>{muted=!muted;$('#sound').innerHTML=icon(muted?'mute':'sound');setStatus($('#sound'),muted?'Enable sound':'Mute sound');chime(590)};
$('#fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.body.classList.toggle('expanded');screenState()}
};
function screenState(){let full=!!document.fullscreenElement||document.body.classList.contains('expanded');$('#fullscreen').innerHTML=icon(full?'shrink':'expand');setStatus($('#fullscreen'),full?'Exit full screen':'Full screen');dirty=true}
document.addEventListener('fullscreenchange',screenState);
$('#prev').onclick=()=>jump(step-1);$('#next').onclick=()=>jump(step+1);
$('#restart').onclick=goStart;
$('#play').onclick=()=>play();$('#speed').onclick=()=>{speed=({1:1.5,1.5:2,2:.5})[speed]||1;$('#speed').textContent=speed+'×';chime(440)};
$('#rosterTab').onclick=()=>switchTab('roster');$('#storyTab').onclick=()=>switchTab('story');
$('#compass').onclick=()=>{customView=true;view[3]=0;dirty=true};$('#zoomIn').onclick=()=>scaleBy(1.22);$('#zoomOut').onclick=()=>scaleBy(1/1.22);
$('#rotate').onclick=()=>{customView=true;view[3]+=PI/4;dirty=true};$('#home').onclick=home;
let settle;
const track=$('#track');
let scrub=null;
function seek(e){
 const b=track.getBoundingClientRect(),n=battle.stages.length;
 const q=clamp((e.clientX-b.left)/b.width,0,1)*n;
 const i=min(n-1,floor(q));
 if(i!==step)setStep(i,false,q-i);
 else{elapsed=(q-i)*duration();sampleScene();progress();transport();last=-Infinity}
}
track.onpointerdown=e=>{
 if(!e.isPrimary)return;
 scrub={x:e.clientX,button:e.target.closest('button'),drag:false,continuous:playing&&!once};
 track.setPointerCapture(e.pointerId);pause();
};
track.onpointermove=e=>{
 if(!scrub||!track.hasPointerCapture(e.pointerId))return;
 if(abs(e.clientX-scrub.x)>3)scrub.drag=true;
 if(scrub.drag)seek(e)
};
track.onpointerup=e=>{
 if(!scrub)return;
 if(scrub.drag||!scrub.button)seek(e);
 else{setStep($$('#stops button').indexOf(scrub.button));play(!scrub.continuous)}
 scrub=null
};
track.onpointercancel=()=>{scrub=null};

function interaction(){
 customView=true;moving=true;dirty=true;clearTimeout(settle);settle=setTimeout(()=>{moving=false;dirty=true},135)
}
function pan(dx,dy){
 let a=dx/(cam.scale*px),b=dy/(cam.b*cam.scale*px);
 view[0]-=a*cam.c-b*cam.s;view[1]-=a*cam.s+b*cam.c;dirty=true
}
const pointers=new Map();let dragged=false;
function pinch(){let [a,b]=pointers.values();return [Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)/2,(a.y+b.y)/2]}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);canvas.classList.add('moving');
 pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY});dragged=pointers.size>1
};
canvas.onpointermove=e=>{
 let point=pointers.get(e.pointerId);if(!point)return;
 let dx=e.offsetX-point.x,dy=e.offsetY-point.y;
 if(!dragged&&abs(dx)+abs(dy)<3)return;
 let two=pointers.size===2,prev=two&&pinch();point.x=e.offsetX;point.y=e.offsetY;dragged=true;
 if(two){
  let [d,x,y]=pinch();if(prev[0]>2)scaleBy(d/prev[0]);pan(x-prev[1],y-prev[2]);
 }else if(e.shiftKey||e.buttons===2||e.buttons===4)pan(dx,dy);
 else {view[3]-=dx*.0065;if(!prefs.overhead)view[4]=clamp(view[4]+dy*.004,.28,1.37)}
 interaction()
};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);canvas.classList.remove('moving');
 if(!dragged&&prefs.figures){
  let X=e.offsetX/px,Y=e.offsetY/px;
  let f,nearest=Infinity;
  for(const q of actors.figures){
    if(!q.visible)continue;
    const d=Math.hypot(q.screen[0]-X,q.screen[1]-Y);
    if(d<nearest&&d<max(6,cam.scale*(BattleKit.isVessel(q.icon)?3.6:1.6))){nearest=d;f=q}
  }
  if(f)pick(f.id,f.squadron?f.sub:-1);
 }
};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);canvas.classList.remove('moving')};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(-clamp(e.deltaY,-160,160)*.002),e.offsetX,e.offsetY);interaction()},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&$('.popup:not([hidden])')){closeMenus();$('#battles').focus();return}
 if($('dialog[open]')||e.target.matches('input,textarea,select')||e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.code==='Escape'){
  if($('.popup:not([hidden])'))closeMenus();else if(active)switchTab('roster');else if(small())fold(true);
  document.body.classList.remove('expanded');screenState();return
 }
 if(e.code==='Space'&&(playing||!e.target.closest('button')||e.target.closest('#stops')))play();
 else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){jump(clamp(step+(e.code==='ArrowRight'?1:-1),0,battle.stages.length-1))}
 else if(e.key==='+'||e.key==='=')scaleBy(1.2);
 else if(e.key==='-')scaleBy(1/1.2);
 else if(e.code==='KeyR')$('#rotate').click();
 else if(e.code==='Home')home();else return;
 e.preventDefault()
});
let previousSmall=small();
addEventListener('resize',()=>{if(small()!==previousSmall){previousSmall=small();fold(previousSmall)}dirty=true;closeMenus()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
document.fonts.ready.then(()=>{dirty=true});
initWorkshop();
function openLocation(){
 const [key,initial]=location.hash.slice(1).split('/');
 const entry=atlas.find(b=>b.id===(key||document.body.dataset.start));
 if(!entry&&battle)return;
 closeMenus();
 setBattle(entry||atlas[0],Number.parseInt(initial,10)||0)
}
addEventListener('hashchange',openLocation);
openLocation();
requestAnimationFrame(loop);
