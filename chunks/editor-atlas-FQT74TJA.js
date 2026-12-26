import{A as ae,C as de,Qa as Oe,Va as Be,Wa as Te,Xa as Ce,c as ue,da as be,e as me,ea as xe,f as we,g as ge,j as ve,pa as ye,qa as ke,v as c,w as te,x as se,y as ce,ya as oe,za as Se}from"./chunk-atlas-SZ4NS6UT.js";function Ne(o,y,{chapter:x,unitId:s,initial:F,pos:k}){let B=structuredClone(y),b=B.scenes[x],e=B.orderOfBattle.sides.flatMap(m=>m.units).find(m=>m.id===s),q=o(B),g=q.sides.flatMap(m=>m.units).find(m=>m.id===s).pos[x-1];if(F){e.at=k,delete e.location;for(let m of B.scenes){if(m.enter?.[s]){delete m.enter[s];break}if(m.move?.[s]||m.paths?.[s]||m.exit?.includes(s))break}}else{if(b.exit?.includes(s)&&(b.exit=b.exit.filter(m=>m!==s)),b.paths?.[s]){let m=b.paths[s].at(-1);[m[1],m[2]]=k}else if(!x&&e.at==null)e.at=k,b.enter&&delete b.enter[s];else{let m=!x||g?"move":"enter";(b[m]??={})[s]=k}b.locations&&delete b.locations[s]}for(let m of B.scenes.slice(F?0:x+1)){if(m.paths?.[s]){let T=m.paths[s][0];[T[1],T[2]]=k;break}if(m.move?.[s]||m.enter?.[s]||m.exit?.includes(s))break}return o(B).pack}function Re(o){return`Create a Battle Atlas v2 JSON file for [battle, date and war]. Research the landscape, order of battle and timeline using reliable primary or historical sources. Include the HTTPS links with their scope. Write an engaging 5–8 scene playthrough with concise captions, causes and consequences. Give a start date (YYYY-MM-DD), optional theater, and a review note identifying uncertain placements, strengths and times. Set fitScenes to true for automatic story framing. For a sea chart set terrain.sea to true and use islands [east,south,eastRadius,southRadius]. Use icon ship for sailing ships, boat for open boats, rider for mounted parties, wagon for horse transport, balloon for a tethered balloon, citizen for civilians. For modern formation symbols choose infantry, tank, artillery, transport, aircraft, warship, carrier or submarine. Omit rows and columns for these symbols. Keep altitude and depth in the notes. Give dated unit equipment as an array of objects with type, asOf, scope, optional integer count and one-based sources such as [1]. Omit unknown counts and keep equipment separate from people. Modern figures include infantry-figure, tank-figure, tank-destroyer, armoured-carrier, artillery-figure, jeep, truck, ambulance, train, fortification, radar, control, observer, barrage, fighter, bomber, heavy-bomber, transport-plane, glider, warship-figure, transport-ship, landing-craft, assault-boat, river-ferry, tank-raft, tracked-landing-vehicle and submarine-figure. Use transport for a motor transport symbol and transport-plane for powered transport aircraft. Use airfields and factories as point lists, towns as [x,z,buildingCount] and railways as lists of points. Put sides, strengthAt and fleetAt inside orderOfBattle. Use vessels on both sides with fleetAt for a comparable ship count. Name the highest field command engaged on each side. If side.name is broader, add side.command with name and sources (one-based source numbers). Show the formation directing the maneuver, such as a division. Keep smaller units in the order of battle. Give a separate label to a detachment when its independent movement matters. For major maneuvers involving several map units, orderOfBattle.maneuvers can provide a label and formations, each with name, short, units (existing IDs on one side) and sources. Group each unit at most once. Use commanders as a list of supported names on each side or unit, omitting uncertain assignments. Each unit can have children, an array of objects with name, role and offset [east,south] for mapped subdivisions. Use roster, an array of objects with only name and role, for people or groups without individual positions. Do not invent units or sources. Output only a valid .json file, no code changes.

Use the attached fictional example as a structural model. Use a unique lowercase slug, 2 sides and at least 2 scenes. Supply numeric people for each sourced headcount (side or unit), with estimate:true when approximate. Use kind for organizational descriptions such as 4 companies. Omit unsupported headcounts. Set strengthAt to the time and place for the comparison and separate:true on units outside it. Never add a parent to its own detachments. Coordinates are [east,south] in a compressed field, north up, roughly -70 to 70 horizontally and -45 to 45 vertically. Keep relative heights and crossings. Each hill or grove is [x,z,eastRadius,southRadius,height or tree count]. Roads and rivers are [width, point, point, ...], bridges [x,z,x2,z2,width], walls [x,z,x2,z2] with an optional fifth value for the scene when that section falls, farms [x,z,buildingCount]. Unit at, scene move and enter accept a place name or [x,z]. Omit at for late arrivals, use enter to place them, exit is a list of IDs. Omitted units hold. For bends use a single paths entry for that unit, e.g. {"west":[[0,-30,10],[0.5,-20,0],[0.9,0,0]]}. Start at prior endpoint. Optional watch maps present IDs to short actions. For multiple beats supply cues only, e.g. [[0,"First caption","Bridge"],[0.5,"Next caption","East bank"]]. Use seconds for duration. Optional exchange pairs show symbolic smoke. See the example for all required metadata.

`+JSON.stringify(o,null,2)}function Ee({u:o,order:y,redSide:x,field:s,select:F,append:k,row:B,button:b,markEdit:e,drawForm:q,form:g,changeFigure:m,addUnit:T}){let R=y.sides.find(t=>t.units.includes(o));function D(t,p){let f=s({names:t.commanders?.join(`
`)},"names",p+" · one per line",2);f.placeholder="Leave blank if uncertain",s(t,"commandNote","Command changes or uncertainty",2),f.oninput=()=>{let O=f.value.split(`
`).map(S=>S.trim()).filter(Boolean);O.length?t.commanders=O:delete t.commanders,e()}}let K=B();s(R,"name","Side name",0,K),s(R,"label","Short label",0,K),R.command&&s(R.command,"name","Field command");let Q=y.maneuvers?.formations.find(t=>t.units.includes(o.id));Q&&k("p","Maneuver group · "+Q.name+". Edit the grouping and its sources in JSON."),y.mainFormations?.flat().some(t=>t===o.id||t?.units?.includes(o.id))&&k("p","Linked in Main formations. Edit this selection and its sources in JSON."),D(R,"Side commanders");function $(t,p){let f=B(),O=s(t,"people",p,0,f);O.type="number",O.min=1,O.max=99999999,O.placeholder="Unknown";let S=F("Count",[["exact","Reported"],["estimate","Estimate"]],t.estimate?"estimate":"exact",C=>{t.people!=null&&(t.estimate=C==="estimate"),e()},f);O.oninput=()=>{O.value===""?(delete t.people,delete t.estimate):(t.people=Number(O.value),t.estimate=S.value==="estimate"),e()}}s(y,"strengthAt","Comparison place and time").oninput=t=>{t.target.value?y.strengthAt=t.target.value:delete y.strengthAt,e()},$(R,"Side total (people)");let X=B();s(y,"fleetAt","Vessel comparison",0,X);let I=s(R,"vessels","Side total (vessels)",0,X);I.type="number",I.min=1,I.max=99999,I.oninput=()=>{I.value?R.vessels=Number(I.value):delete R.vessels,e()},k("p","For a fleet comparison, describe which vessels count and enter a total for each side."),s(o,"name","Formation name"),D(o,"Unit commanders"),s(o,"short","Map label"),s(o,"kind","Formation type or company count"),F("Map figure",[["","Side default"],["citizen","Civilian"],["guard","Guard"],["swiss","Swiss"],["prussian","Prussian"],["veteran","Veteran"],["officer","Officer"],["rider","Mounted"],["wagon","Wagon train"],["balloon","Tethered balloon"],["ship","Ship"],["boat","Open boat"],...me.map(([t,p])=>[t,"Symbol · "+p]),...Object.entries(ue)],o.icon||"",t=>m(o,t)),$(o,"Unit size (people)"),s(o,"strengthNote","Strength note"),F("Unit in side total",[["in","Included"],["out","Separate detachment"]],o.separate?"out":"in",t=>{o.separate=t==="out",e()}),k("p","Enter the inclusive side total once. Leave unknown headcounts blank."),s(o,"note","Formation notes",3),k("h3","Equipment"),k("p","Give the date and scope for each report. Leave unknown counts blank. Use source numbers from Battle.");for(let[t,p]of(o.equipment??[]).entries()){let L=function(){S.value===""?delete p.count:p.count=S.valueAsNumber,"count"in p&&C.value==="estimate"?p.estimate=!0:delete p.estimate,e()},f=s(p,"type","Equipment type");f.dataset.entry="equipment",s(p,"asOf","Inventory date or time"),s(p,"scope","Inventory scope").placeholder="e.g. serviceable vehicles at dawn";let O=B(),S=s(p,"count","Equipment count",0,O);S.type="number",S.min=0,S.max=99999999,S.placeholder="Unknown";let C=F("Equipment precision",[["reported","Reported"],["estimate","Estimate"]],p.estimate?"estimate":"reported",L,O);S.oninput=L;let U=s({refs:p.sources?.join(", ")},"refs","Source numbers");U.placeholder="e.g. 1, 3",U.pattern="[ ]*[0-9]+([ ]*,[ ]*[0-9]+)*[ ]*",U.oninput=()=>{U.value.trim()?p.sources=U.value.split(",").map(Number):delete p.sources,e()},b("Remove equipment",()=>{o.equipment.splice(t,1),o.equipment.length||delete o.equipment,e(),q()})}b("Add equipment",()=>{(o.equipment??=[]).push({type:"",asOf:"",scope:""}),e(),q();let t=g.querySelectorAll('[data-entry="equipment"]');t[t.length-1].focus()}).disabled=o.equipment?.length>=40;function _(t,p){let f=o[t]??[];for(let[S,C]of f.entries()){let L=B();if(s(C,"name","Name",0,L).dataset.entry=t,s(C,"role","Role or command",0,L),b("Remove",()=>{f.splice(S,1),f.length||delete o[t],e(),q()},L),p){let U=B();["East offset","South offset"].forEach((z,Y)=>{let H=s(C.offset,Y,z,0,U);H.type="number",H.min=-150,H.max=150,H.step="any",H.required=!0,H.oninput=()=>{C.offset[Y]=H.valueAsNumber,e()}})}}let O=b(p?"Add mapped entry":"Add roster entry",()=>{let S={name:"",role:""};p&&(S.offset=[0,0]),(o[t]??=[]).push(S),e(),q();let C=g.querySelectorAll('input[data-entry="'+t+'"]');C[C.length-1]?.focus()});O.disabled=f.length>=(p?18:100)}k("p","Mapped entries move with this unit. Offsets give positions relative to the unit marker."),_("children",!0),k("p","Roster entries are searchable and have no separate position or headcount."),_("roster",!1);let Z=B();y.sides.forEach((t,p)=>b(p===x?"Add red unit":"Add blue unit",()=>T(t),Z))}function Ae(){let o,y,x;function s({working:F,b:k,page:B,chapter:b,unitId:e}){let q=c("#plan"),g=q.getContext("2d"),m=q.width,T=q.height,R=B==="roster",D=R?0:b,K=JSON.stringify([F.terrain,k.view,Oe(F.terrain,D)]);if(x!==K){let t=k.build(D);Te(t),o=Be(m,T,oe(m/(k.view[5]*1.16),T/(k.view[6]*1.27)),0,ye/2,k.view[0],k.view[1],0);let p=Ce(t,o);y=new ImageData(new Uint8ClampedArray(p.pixels.buffer),m,T),x=K}g.putImageData(y,0,0);let Q=k.sides.flatMap(t=>t.units).sort((t,p)=>(t.id===e)-(p.id===e)),$=(t,p)=>o.point(t,p).slice(0,2),X=[],I=[],_=(t,p,f,O,S=!1)=>{I.push([p-14,f-14,p+14,f+14]);let C={name:t,x:p,y:f,color:O};S?X.unshift(C):X.push(C)};function Z({name:t,x:p,y:f,color:O}){g.font="bold 18px DM, sans-serif",g.textAlign="center";let S=oe(g.measureText(t).width+15,214),C=!O;for(let L of C?[36,-32,66,-62]:[-25,38,-57,70,-88,103]){let U=Se(p,S/2+3,m-S/2-3),z=f+L,Y=U-S/2,H=z-19;if(!(H<0||H+26>T||I.some(([M,le,ie,ne])=>Y<ie+3&&Y+S>M-3&&H<ne+3&&H+26>le-3))){C||(g.strokeStyle="#fff4d5",g.lineWidth=2,g.beginPath(),g.moveTo(p,f+Math.sign(L)*10),g.lineTo(U,z),g.stroke()),g.fillStyle=O||"#382f28bb",g.fillRect(Y,H,S,26),g.fillStyle="#fff6da",g.fillText(t,U,z,S-12),I.push([Y,H,Y+S,H+26]);break}}}for(let t of Q){let p=R?typeof t.at=="string"?F.places[t.at]:t.at:t.pos[D],f=t.id===e;if(f&&(c("#east").value=p?.[0]??"",c("#south").value=p?.[1]??"",c("#mapHelp").textContent=B==="features"?"Use the pointer to read coordinates, then enter them in a shape.":B==="file"?"Switch to Scenes after editing to refresh the map.":R?"Click to set the starting position. Use Scenes to add movement.":"Click to set the destination in scene "+(D+1)+". Later scenes inherit it until the unit moves again."),!p)continue;let O=t.colorIndex?"#af3029":"#204da4",S=k.story[D].paths[t.id];!R&&S&&(g.beginPath(),S.forEach(([,U,z],Y)=>Y?g.lineTo(...$(U,z)):g.moveTo(...$(U,z))),g.strokeStyle="#fff1c3",g.lineWidth=8,g.stroke(),g.strokeStyle=O,g.lineWidth=5,g.stroke());let[C,L]=$(...p);if(we(t.icon))ge((U,z,Y,H,M)=>{g.fillStyle=M,g.fillRect(Math.round(C)-20+U*2,Math.round(L)-14+z*2,Y*2,H*2)},t.icon,t.colorIndex,f);else for(let[U,z]of[[f?14:9,"#211826"],[f?11:7,f?"#ffd151":"#fff2c9"],[6,O]])g.beginPath(),g.arc(C,L,U,0,ke),g.fillStyle=z,g.fill();_(ve(t,R?void 0:k.story[D]),C,L,O,f)}X.forEach(Z);for(let[t,p,f]of k.places){let[O,S]=$(p,f);Q.some(C=>C.pos[D]&&Math.hypot(C.pos[D][0]-p,C.pos[D][1]-f)<3)||Z({name:t,x:O,y:S})}}return{draw:s,get camera(){return o}}}function pe(o){return[...(o.sides??[]).flatMap(y=>y.command??[]),...o.maneuvers?.formations??[],...(o.mainFormations??[]).flat().filter(y=>y&&typeof y=="object"),...(o.deployments??[]).flatMap(y=>y.sides.flatMap(x=>[x,...x.sectors]))]}function fe(o){return new Set(pe(o).flatMap(y=>y.sources??[]))}function Me(o,y){let x=o.orderOfBattle,s=y+1;if(fe(x).has(s))throw new Error("A command or deployment cites source "+s+". Update its references in JSON first.");let F=x.sides.flatMap(b=>b.units),k=F.find(b=>b.equipment?.some(e=>e.sources?.includes(s)));if(k)throw new Error("Remove the equipment reference in "+k.name+" before deleting this source.");let B=F.flatMap(b=>b.equipment??[]);for(let b of[...pe(x),...B])b.sources&&(b.sources=b.sources.map(e=>e>s?e-1:e));o.sources.splice(y,1)}function Fe(o){let y=0;for(let x of pe(o.orderOfBattle)){if(!x.studies)continue;let s=x.studies.filter(F=>o.related?.includes(F));y+=x.studies.length-s.length,s.length?x.studies=s:delete x.studies}return y}function Pe(o){let{deployments:y,mainFormations:x}=o.orderOfBattle;if(y?.at(-1)?.from>o.scenes.length&&y.pop(),!!x)for(let[s,F]of x.entries()){if(!F)continue;let k=F.filter(B=>!(B.from>o.scenes.length));if(!k.length){delete o.orderOfBattle.mainFormations;return}for(let B of k)B.to>o.scenes.length&&(B.to=o.scenes.length),B.sector&&!y?.some((b,e)=>b.from<=(B.to??o.scenes.length)&&(y[e+1]?.from??1/0)>(B.from??1)&&b.sides[s].sectors.some(q=>q.name===B.sector&&q.at))&&delete B.sector;x[s]=k}}var re={version:2,id:"river-crossing",name:"River Crossing",campaign:"Practice",date:"Day one",place:"River valley",overview:"A fictional exercise in following two formations across changing ground.",accuracy:"This example is fictional. Replace this note with what the evidence supports and where accounts differ.",sources:[],terrain:{hills:[[-47,-8,27,34,11],[51,25,24,27,9]],woods:[[-34,30,20,12,90],[45,-34,23,13,105],[-65,-43,26,12,80]],rivers:[[9,[-12,-130],[6,-50],[0,0],[-9,43],[4,130]]],roads:[[4,[-140,22],[-40,0],[33,0],[130,-19]]],bridges:[[-7,0,7,0,6]],farms:[[-31,-19,3],[29,16,2]]},places:{"Western hill":[-47,-8],Bridge:[0,0],"East bank":[15,0],"Eastern hill":[51,25]},scenes:[{time:"08:00",title:"The approach",why:"The river divides the field. Both groups are close to the only crossing.",caption:"Watch the blue ranks descend the hill and approach the river.",focus:"Bridge",move:{west:[-16,0]}},{time:"09:00",title:"A brief exchange",why:"The two groups are still on opposite banks.",caption:"The smoke marks an exchange across the river.",focus:"East bank",exchange:[["west","east"]]},{time:"10:00",title:"The road opens",why:"As the red brigade leaves the river, the blue division reaches the opposite bank.",caption:"Follow the red brigade back to the hill and the blue division across the bridge.",focus:"Eastern hill",move:{east:"Eastern hill",west:"East bank"}}],orderOfBattle:{strengthAt:"River crossing · 09:00",sides:[{name:"Blue army",people:1200,estimate:!0,units:[{id:"west",name:"Western division",kind:"Division",people:1200,estimate:!0,at:"Western hill",children:[{name:"First",role:"Battalion",offset:[0,-4]},{name:"Second",role:"Battalion",offset:[0,4]}],columns:4}]},{name:"Red army",people:800,estimate:!0,units:[{id:"east",name:"Eastern brigade",kind:"Brigade",people:800,estimate:!0,at:"East bank"}]}]}};var Ue=`<dialog class="paper" id="workshop" aria-labelledby="workTitle">
  <div class="dialogHead">
    <h2 id="workTitle">Battle workshop</h2>
    <button id="closeWork" aria-label="Close workshop"><i data-icon="close"></i></button>
  </div>
  <div class="workTools">
    <label class="choose"
      ><select id="workBase" aria-label="Start from a template"></select
      ><i data-icon="down"></i
    ></label>
    <button id="importPack">Open JSON</button
    ><input id="filePack" multiple type="file" accept=".json,application/json" hidden />
    <button id="exportPack">Export JSON</button>
    <button id="getPrompt">Copy study prompt</button>
  </div>
  <section id="batchReview" hidden>
    <h3>Import a collection</h3>
    <p>New studies will be saved in this browser. Existing battles will stay unchanged.</p>
    <div id="batchList"></div>
    <button id="saveBatch">Add studies</button> <button id="cancelBatch">Cancel</button>
    <p id="batchStatus" role="status"></p>
  </section>
  <div class="workBody">
    <section id="planning">
      <div class="chartHead"><b>Map from above</b><span id="coords">North is up</span></div>
      <canvas
        width="760"
        height="510"
        id="plan"
        aria-label="Placement map. Choose a unit and click its destination, or use the coordinate fields."
      ></canvas>
      <div class="chartHead">
        <label class="choose"
          ><select id="editUnit" aria-label="Map unit"></select
          ><i data-icon="down"></i
        ></label>
        <label>East <input type="number" id="east" min="-150" max="150" /></label>
        <label>South <input type="number" id="south" min="-150" max="150" /></label>
      </div>
      <div id="mapHelp"></div>
    </section>
    <section id="editing">
      <div id="workTabs">
        <button data-page="story">Scenes</button><button data-page="roster">Forces</button>
        <button data-page="overview">Battle</button><button data-page="file">JSON</button>
      </div>
      <div id="fields"></div>
    </section>
  </div>
  <div class="workFoot">
    <div id="result" role="status"></div>
    <button id="previewPack">Preview</button>
    <button id="savePack" class="gold">Save in browser</button>
  </div>
</dialog>
`;var qe=`#workshop {
  width: min(1080px, 96vw);
  max-height: 95dvh;
  overflow: auto;
  padding: 0;
  user-select: text;
}
#workshop::backdrop {
  background: #10111edb;
}
#workshop .dialogHead {
  padding: 13px 20px;
}
#workshop .workFoot button.gold {
  background: linear-gradient(#ffe89d, #ffc768);
  color: #1a1b27;
  border: 2px solid #241e26;
  box-shadow: 0 2px #754117;
}
.workTools,
.workFoot {
  padding: 12px 20px;
  flex-wrap: wrap;
}
.workTools {
  background: #ebd5ab88;
  border-bottom: 1px solid var(--line);
}
.workTools .choose {
  flex: 1;
  max-width: 330px;
  min-width: 170px;
  margin-right: auto;
}
.workBody {
  display: grid;
  grid-template-columns: 1.34fr 1fr;
  gap: 21px;
  padding: 16px 20px;
}
#planning,
#editing,
#fields,
.workRow label,
.choose {
  min-width: 0;
}
.chartHead {
  padding: 0 0 10px;
  flex-wrap: wrap;
}
.chartHead b {
  margin: 0;
}
#coords {
  font-size: 0.86rem;
  color: #66523a;
}
#plan {
  width: 100%;
  display: block;
  aspect-ratio: 760/510;
  border: 2px solid #242331;
  image-rendering: pixelated;
  cursor: crosshair;
  margin-bottom: 12px;
  border-radius: 3px;
}
.choose {
  display: block;
  position: relative;
}
.choose i {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  right: 8px;
  pointer-events: none;
}
#workshop select {
  padding-right: 31px;
  text-overflow: ellipsis;
  cursor: pointer;
  font-size: 0.91rem;
  font-weight: 620;
}
#workshop textarea {
  resize: vertical;
  display: block;
}
#workshop label {
  font-weight: 730;
  font-size: 0.87rem;
  color: #63472f;
}
.chartHead .choose {
  flex: 1;
  min-width: 148px;
}
#planning .chartHead input {
  width: 66px;
  margin-left: 3px;
  font-size: 0.91rem;
  padding: 6px;
}
#fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: min(445px, 52dvh);
  overflow-y: auto;
  padding: 0 6px 5px 1px;
}
#fields > * {
  flex: none;
}
#fields label > * {
  margin-top: 3px;
}
#workTabs {
  gap: 4px;
  margin-bottom: 13px;
}
#workshop #workTabs button {
  flex: 1;
  padding: 6px;
}
.workRow {
  align-items: end;
}
.workRow label {
  flex: 1;
}
#workshop #sourcePack {
  font:
    14px/1.4 ui-monospace,
    monospace;
  min-height: min(36dvh, 355px);
  white-space: pre;
  resize: vertical;
}
#mapHelp,
#result,
#fields p {
  font-size: 0.9rem;
  font-weight: 520;
  line-height: 1.36;
  color: #70523a;
}
#workshop #result.error {
  color: #a02d1b;
  font-weight: 730;
}
.workFoot {
  border-top: 1px solid var(--line);
}
#result {
  flex: 1;
  min-width: 170px;
  overflow-wrap: anywhere;
}
@media (max-width: 820px) {
  #workshop .dialogHead {
    padding: 10px 14px;
  }
  .workBody {
    grid-template-columns: 1fr;
    padding: 10px 13px;
    gap: 10px;
  }
  #planning {
    width: min(100%, 500px);
    margin: auto;
  }
  #plan {
    max-height: 32dvh;
    max-width: 47.68dvh;
    margin: 0 auto 10px;
  }
  .workTools,
  .workFoot {
    padding: 10px 13px;
    gap: 6px;
  }
  #workshop .workTools button,
  #workshop .workFoot button {
    font-size: 0.86rem;
    padding: 6px 8px;
  }
  .workTools .choose {
    max-width: 100%;
    flex-basis: 100%;
  }
  #fields {
    max-height: none;
    overflow: visible;
    padding: 0;
  }
  #workshop .workFoot {
    position: sticky;
    bottom: 0;
    background: #f7e6c3;
    z-index: 1;
    box-shadow: 0 -2px 5px #15140e18;
  }
  #result {
    flex-basis: 100%;
    font-size: 0.84rem;
  }
}
@media (max-height: 735px) and (min-width: 821px) {
  #plan {
    width: min(100%, 52dvh);
    margin: 0 auto 10px;
  }
  .workBody {
    padding: 11px 17px;
  }
  #fields {
    max-height: calc(95dvh - 265px);
    min-height: 230px;
  }
  .workTools,
  .workFoot {
    padding: 8px 17px;
  }
}
@media (max-width: 460px) {
  #workshop {
    width: calc(100vw - 14px);
    max-width: calc(100vw - 14px);
  }
  #workshop .dialogHead h2 {
    font-size: 1.8rem;
  }
  #workshop .workTools button,
  #workshop .workFoot button {
    font-size: 0.875rem;
    padding: 5px 7px;
    flex: 1;
  }
  #getPrompt {
    flex-basis: 100%;
  }
  .chartHead .choose {
    flex-basis: 100%;
  }
  #workshop #workTabs button {
    padding: 6px 3px;
    font-size: 0.875rem;
  }
  #fields .workRow {
    flex-wrap: wrap;
  }
  #fields .workRow label {
    min-width: 96px;
  }
  #workshop .workFoot {
    position: static;
  }
  #workTabs {
    flex-wrap: wrap;
  }
}
#workshop.reviewing :is(.workTools, .workBody, .workFoot) {
  display: none;
}
#batchReview {
  padding: 20px;
}
#batchReview p {
  margin: 10px 0;
  line-height: 1.42;
}
#batchList {
  margin: 14px 0;
  max-height: 50dvh;
  overflow: auto;
}
#batchList p {
  border-top: 1px solid var(--line);
  padding-top: 10px;
}
#saveBatch:disabled {
  opacity: 0.6;
}
`;function xt({atlas:o,bundled:y,compile:x,loadStudy:s,openStudy:F,closeMenus:k,onOpen:B}){let b=new Map,e,q=null,g=null,m="",T="story",R=0,D=null,K=!1,Q=Ae(),$=0,X=0;function I(i){c("#workshop").setAttribute("aria-busy",i),c(".workBody").inert=i;for(let a of te(".workFoot button, .workTools button"))a.disabled=i}function _(){let i=document.createElement("style");i.textContent=qe,document.head.append(i),document.body.insertAdjacentHTML("beforeend",Ue);for(let h of te("#workshop [data-icon]"))h.innerHTML=de(h.dataset.icon);c("#closeWork").onclick=()=>c("#workshop").close(),c("#workshop").onclose=()=>{$++,X++,c(".workBody").inert&&f(""),I(!1),Z(),T==="file"&&(D=c("#sourcePack")?.value??D)},c("#workBase").onchange=async h=>{let d=h.target.value;if(!d||(h.target.value="",K&&!window.confirm("Replace your current draft? Export it first to keep your edits.")))return;let A=++$;I(!0),f("Loading template…");try{if(d==="starter")return C(re);let P=await s(o.find(n=>n.id===d));A===$&&C(P.pack,P.local?P.id:null)}catch{A===$&&f("Could not load that template. Select it again to retry.",!0)}finally{A===$&&I(!1)}},c("#importPack").onclick=()=>c("#filePack").click(),c("#filePack").onchange=async h=>{let d=Array.from(h.target.files||[]);if(d[0]){h.target.value="";try{if(d.reduce((v,E)=>v+E.size,0)>5*1024*1024)throw Error("Choose a smaller batch of files, up to 5 MB.");let P=[];for(let v of d)try{let E=JSON.parse(await v.text());for(let N of Array.isArray(E)?E:[E])P.push(x(N))}catch(E){throw Error(v.name+" · "+E.message)}if(!P.length)throw Error("No battles found.");if(P.length>1)return t(P);let n=P[0];if(K&&!window.confirm("Replace the unsaved draft with "+n.name+"?"))return;C(n.pack),f("Opened "+n.name+". Preview or save a copy.")}catch(P){f(P.message,!0)}}},c("#exportPack").onclick=()=>O(()=>{L();let{pack:h}=x(e);ce(h.id+".json",JSON.stringify(h,null,2),"application/json"),f("Exported a portable battle file.")}),c("#getPrompt").onclick=async()=>{let h=Re(re);try{await navigator.clipboard.writeText(h),f("Prompt copied. Paste it into a chat and name your next battle.")}catch{ce("Battle-Atlas-prompt.txt",h,"text/plain"),f("Saved a study prompt with an example file.")}},c("#savePack").onclick=()=>U(!0),c("#previewPack").onclick=()=>U(!1);for(let h of te("#workTabs button"))h.onclick=()=>O(()=>{h.dataset.page!==T&&(L(),T=h.dataset.page,W())});c("#editUnit").onchange=h=>{m=h.target.value,W()};for(let h of["east","south"])c("#"+h).onchange=()=>ie([Number(c("#east").value),Number(c("#south").value)]);let a=c("#plan"),l=h=>{let d=a.getBoundingClientRect();return Q.camera.unproject((h.clientX-d.left)*a.width/d.width,(h.clientY-d.top)*a.height/d.height).map(Math.round)};a.onpointermove=h=>{Q.camera&&(c("#coords").textContent=l(h).join(", "))},a.onpointerleave=()=>{c("#coords").textContent="North is up"},a.onclick=h=>{Q.camera&&T!=="file"&&T!=="features"&&ie(l(h))}}function Z(){c("#batchReview").hidden=!0,c("#workshop").classList.remove("reviewing"),c("#saveBatch").onclick=null}function t(i){let a=new Set(o.map(A=>A.id)),l=[],h=c("#batchList");h.replaceChildren();for(let A of i){let P=a.has(A.id);a.add(A.id),P||l.push(A);let n=document.createElement("p");n.textContent=(P?"Skip duplicate · ":"")+A.name+" · "+A.campaign+" · "+A.story.length+" scenes",h.append(n)}c("#batchReview").hidden=!1,c("#workshop").classList.add("reviewing"),c("#workshop").scrollTop=0,c("#batchStatus").textContent="",c("#cancelBatch").onclick=Z;let d=c("#saveBatch");d.disabled=!l.length,d.textContent="Save "+l.length+" new studies",d.onclick=()=>{try{xe(localStorage,l)}catch{c("#batchStatus").textContent="Unable to save this batch. Check storage and duplicate IDs. No changes made.";return}for(let A of l)o.push({...A,local:!0});T==="file"&&(D=null,T="story",K=!1),Z(),c("#workshop").close(),F(o.find(A=>A.id===l[0].id),0),f("Collection added to Wars.")}}function p(i){k(),B(),c("#workBase").innerHTML='<option value="">New or existing battle…</option><option value="starter">New from River Crossing</option>'+o.filter(a=>a.editable!==!1&&a!==q).map(a=>'<option value="'+a.id+'">'+(a.local?"Edit ":"Copy ")+se(a.name)+"</option>").join(""),!(i&&i.id!==g&&K&&!window.confirm("Replace the unsaved draft?"))&&(i&&i.id!==g?C(i.pack,i.id):e?W():C(re),c("#workshop").showModal(),c("#workshop").scrollTop=0)}function f(i,a=!1){let l=c("#result");l.textContent=i,l.classList.toggle("error",a)}function O(i){try{i()}catch(a){f(a.message,!0)}}function S(i){let a=i.slice(0,39),l=a,h=1;for(;o.some(d=>d.id===l);)l=a+"-"+ ++h;return l}function C(i,a=null){b.clear(),e=JSON.parse(JSON.stringify(i)),g=a,!g&&o.some(l=>l.id===e.id)&&(delete e.orderOfBattle.verification,e.id=S(e.id+"-copy"),e.name=e.name.slice(0,82)+" (copy)"),T="story",R=0,D=null,K=!1,m=e.orderOfBattle.sides[0].units[0].id,f(a?"Editing a local copy. Save to update it.":"Draft only. Export a file to use it on other devices."),W()}function L(){let i=c("#fields :invalid");if(i)throw i.reportValidity(),Error("Check the highlighted field.");if(T!=="file")return;e=x(c("#sourcePack").value).pack,D=null,R=oe(R,e.scenes.length-1),z().some(l=>l.id===m)||(m=z()[0].id),f("Valid file · "+e.scenes.length+" scenes · "+z().length+" formations")}function U(i){O(()=>{L();let a=x(e);if(y.has(a.id))throw Error("Choose a new battle ID in Battle. Built-in studies are protected.");let l=o.find(h=>h.id===a.id&&h.local);if(l&&g!==l.id)throw Error("This ID is already saved. Use a different ID in Battle.");if(i){try{be(localStorage,a)}catch{throw Error("Browser storage is unavailable or full. Export JSON to keep your battle.")}a.local=!0,g=a.id,K=!1}else l&&(a.id=S(a.id+"-preview"),a.name+=" (preview)");q&&(o.splice(o.indexOf(q),1),q=null),i||(q=a),i&&l?o[o.indexOf(l)]=a:o.push(a),c("#workshop").close(),F(a,i?0:R),f(i?"Saved in this browser. Export a backup for other devices.":"Preview only. Save here to keep this battle.")})}let z=()=>e.orderOfBattle.sides.flatMap(i=>i.units),Y=()=>z().find(i=>i.id===m),H=()=>e.scenes[R];function M(){if(K=!0,T!=="file"&&e.orderOfBattle.verification){delete e.orderOfBattle.verification,f("Draft changed. Review the sources again before adding evidence ratings.");return}f("Unsaved changes · Preview to check the playthrough.")}function le(i,a){let l=ae(a);if(l&&!ae(i.icon)){let h={};for(let d of["columns","rows"])d in i&&(h[d]=i[d],delete i[d]);b.set(i.id,h)}else!l&&ae(i.icon)&&b.has(i.id)&&(Object.assign(i,b.get(i.id)),b.delete(i.id));a?i.icon=a:delete i.icon,M(),ne()}function ie(i){O(()=>{L(),e=Ne(x,e,{chapter:R,unitId:m,initial:T==="roster",pos:i}),M(),W()})}async function ne(){let i=++X,a=c("#plan");try{let l=x(e);if(l.pack.terrain?.preset&&(a.inert=!0,await s(l),i!==X))return;Q.draw({working:e,b:l,page:T,chapter:R,unitId:m}),a.inert=!1}catch(l){if(i!==X)return;a.inert=!0,a.getContext("2d").clearRect(0,0,a.width,a.height),f(l.message,!0)}}function W(){let i=c("#fields"),a=e.redSide??1;i.replaceChildren();for(let n of te("#workTabs button"))n.setAttribute("aria-pressed",n.dataset.page===T);for(let n of["east","south","editUnit"])c("#"+n).disabled=["file","features"].includes(T);c("#editUnit").innerHTML=e.orderOfBattle.sides.map((n,v)=>'<optgroup label="'+se(n.name)+'">'+n.units.map(E=>'<option value="'+E.id+'">'+(v===a?"Red":"Blue")+" · "+se(E.short||E.name)+"</option>").join("")+"</optgroup>").join(""),c("#editUnit").value=m;let l=(n,v="",E=i)=>{let N=document.createElement(n);return N.textContent=v,E.append(N),N},h=()=>{let n=l("div");return n.className="workRow",n};function d(n,v,E,N=0,w=i){let r=l("label",E,w),u=l(N?"textarea":"input","",r);return N&&(u.rows=N),u.value=n[v]??"",u.oninput=()=>{!u.value&&["short","strengthNote","commandNote","note","label","kind","start","theater","review","fleetAt"].includes(v)?delete n[v]:n[v]=u.value,M()},u}function A(n,v,E=i){let N=l("button",n,E);return N.onclick=()=>O(v),N}function P(n,v,E,N,w=i){let r=l("label",n,w),u=l("span","",r);u.className="choose";let J=l("select","",u);return J.setAttribute("aria-label",n),v.forEach(([j,G])=>{let V=l("option",G,J);V.value=j}),J.value=E,J.onchange=()=>N(J.value),l("i","",u).innerHTML=de("down",16),J}if(T==="file"){let n=l("textarea");n.id="sourcePack",n.setAttribute("aria-label","Battle JSON"),n.spellcheck=!1,n.value=D??JSON.stringify(e,null,2),n.oninput=()=>{D=n.value,M()},A("Check file or import collection",()=>{let v=JSON.parse(n.value);if(Array.isArray(v)){if(!v.length)throw Error("No studies found.");if(n.value.length>5242880)throw Error("Use a batch under 5 MB.");return t(v.map(x))}L(),W()}),l("p","Paste one battle or an array of battles here.")}else if(T==="overview"){d(e,"name","Battle name"),d(e,"id","Unique ID"),d(e,"campaign","War or campaign");let n=h();d(e,"date","Date",0,n),d(e,"place","Place",0,n);let v=h();d(e,"start","Sort date",0,v).type="date",d(e,"theater","Theater",0,v),P("Red side",e.orderOfBattle.sides.map((w,r)=>[r,w.name]),a,w=>{e.redSide=Number(w),M(),W()}),P("Story framing",[["fixed","Map view"],["fit","Fit movements to screen"]],e.fitScenes?"fit":"fixed",w=>{e.fitScenes=w==="fit",M()}),d(e,"review","For review",3);let E=d({ids:e.related?.join(", ")},"ids","Related study IDs, separated by commas");if(E.oninput=()=>{let w=E.value.split(",").map(r=>r.trim()).filter(Boolean);w.length?e.related=w:delete e.related,M()},e.orderOfBattle.deployments&&(l("p","Removing a related study also removes links to it in Deployments."),E.onchange=()=>{let w=Fe(e);w&&f("Removed links from Deployments · "+w)}),Array.isArray(e.overview)?e.overview.forEach((w,r)=>d(e.overview,r,"Overview "+(r+1),3)):d(e,"overview","Overview",3),d(e,"accuracy","Reconstruction limits",3),!e.terrain?.preset){P("Ground cover",[["","Fields and pastures"],["upland","Mountain pasture and rock"],["alpine","Rock and high snow"],["snow","Snow to the valley floor"]],e.terrain?.surface??"",r=>{let u=e.terrain??={};r?u.surface=r:delete u.surface,M()});let w=h();P("Add map feature",[["","Choose feature"],["hills","Hill"],["woods","Grove"],["farms","Farmstead"],["mills","Windmill"],["churches","Church or chapel"],["roads","Road"],["causeways","Raised causeway"],["marshes","Marsh or wet meadow"],["floods","Temporary flooding"],["dunes","Sand dunes"],["rivers","River"],["lakes","Lake or pond"],...e.terrain?.sea||e.terrain?.rivers?.length||e.terrain?.lakes?.length?[["ice","Ice cover"]]:[],["bridges","Bridge"],["walls","Stone wall"],["hedges","Hedgerow"],["vines","Vine row"],["ditches","Drainage ditch"],["earthworks","Earthwork"],["places","Named place"]],"",r=>{if(!r)return;let u=e.terrain??={};if(r==="places"){let J=e.places??={},j="Place "+(Object.keys(J).length+1);for(;j in J;)j+="a";J[j]=[0,0]}else(u[r]??=[]).push({hills:[0,0,15,18,7],woods:[0,0,12,9,43],farms:[0,0,1],mills:[0,0],churches:[0,0],roads:[4,[-80,3],[80,3]],causeways:[4,[-50,7],[-15,7],[9,1],[42,3]],marshes:[[-34,1],[-14,-18],[27,-10],[34,13],[5,20],[-21,23]],floods:[2,e.scenes.length,[[-25,-8],[22,-10],[19,9],[-17,15]]],dunes:[[-35,-25],[-18,-22],[-12,5],[-16,23],[-30,27],[-27,1]],rivers:[8,[0,-80],[0,80]],ice:[u.rivers?.length?1:0,1,e.scenes.length],lakes:[[-16,0],[-8,-8],[11,-7],[16,4],[0,10],[-12,7]],bridges:[-6,3,6,3,5],walls:[-20,0,0,0],hedges:[-20,6,0,6],vines:[-20,10,0,10],ditches:[-20,9,0,9],earthworks:[1,[-20,14],[-10,10],[0,14]]}[r]);M(),T="features",W(),i.scrollTop=i.scrollHeight},w),A("Place features",()=>{T="features",W()},w)}let N=fe(e.orderOfBattle);for(let[w,r]of e.sources.entries()){d(r,0,"Source "+(w+1)),d(r,1,"HTTPS link"),d(r,2,"What it supports");let u=A("Remove source",()=>{Me(e,w),M(),W()});N.has(w+1)&&(u.disabled=!0,u.textContent="Cited in order of battle",u.title="Update command, formation or deployment references in JSON before removing this source.")}A("Add source",()=>{e.sources.push(["","",""]),M(),W(),i.scrollTop=i.scrollHeight})}else if(T==="features"){l("p","Use the map coordinates to edit each feature. Click Apply to redraw.");let n={hills:"East, south, two radii, height",woods:"East, south, two radii, trees",farms:"East, south, buildings",mills:"East, south coordinates for the windmill base",churches:"East, south coordinates for the church or chapel",roads:"Width, then points",causeways:"Width across the top, then points. End at each bridge approach.",marshes:"Outline wet ground with at least three points. The last connects to the first.",floods:"First and last flooded scenes, then an outline with at least three points. Count from one.",dunes:"Outline the sand with at least three points. Add hills to shape the ridges.",rivers:"Width, then points",ice:"River number, first scene, last scene. Count from one. Use zero for the sea and all lakes.",lakes:"Trace the shore with at least three points. The last connects to the first.",bridges:'Two endpoints, width and optional type. Choose "timber", "stone", "steel", "arch", "bailey", "pontoon", "flooded", "ford", "swim", "ferry", "beams", "covered", "covered-beams", "broken" or "absent". To change by scene use {"1":"broken","4":"timber"}.',walls:"Two endpoints and an optional scene number when the wall is breached",hedges:"Two endpoints, with a separate segment after each gap",vines:"Two endpoints for one row of vines. Leave gaps for roads.",ditches:"Two endpoints, with a separate segment after each gap",earthworks:"First visible scene number, then at least two points",places:"East, south, optional label height"};A("Apply and return",()=>{x(e),T="overview",W()});for(let[v,E]of Object.entries(n)){let N=v==="places"?e.places:e.terrain?.[v];if(!(!N||!Object.keys(N).length)){l("b",v),l("p",E);for(let[w,r]of Object.entries(N)){if(v==="places"){let j=d({k:w},"k","Name");j.oninput=null,j.onchange=()=>O(()=>{let G=j.value.trim();if(!G||G in N||/[<]/.test(G))throw Error("Choose a new place name.");N[G]=N[w],delete N[w];for(let V of z())V.at===w&&(V.at=G);for(let V of e.scenes){V.focus===w&&(V.focus=G);for(let ee of V.cues||[])ee[2]===w&&(ee[2]=G);for(let ee of[V.move,V.enter])for(let he in ee||{})ee[he]===w&&(ee[he]=G)}M(),W()})}let u=h(),J=d({v:JSON.stringify(r)},"v","Shape",0,u);J.oninput=()=>{try{N[w]=JSON.parse(J.value),J.setCustomValidity(""),M()}catch{J.setCustomValidity("Check the array."),f("Enter a valid JSON array.",!0)}},A("Remove",()=>{v==="places"?delete N[w]:N.splice(w,1);let j=e.terrain;if(j?.ice&&v==="rivers"){let G=Number(w)+1;j.ice=j.ice.filter(([V])=>V!==G);for(let V of j.ice)V[0]>G&&V[0]--}j?.ice&&v==="lakes"&&!j.sea&&!N.length&&(j.ice=j.ice.filter(([G])=>G!==0)),M(),W()},u)}}}}else if(T==="roster")Ee({u:Y(),order:e.orderOfBattle,redSide:a,field:d,select:P,append:l,row:h,button:A,markEdit:M,drawForm:W,form:i,changeFigure:le,addUnit:n=>{let v="unit-"+(z().length+1);for(;z().some(E=>E.id===v);)v+="a";n.units.push({id:v,name:"New formation",kind:"Formation",at:[e.orderOfBattle.sides.indexOf(n)?26:-26,20]}),m=v,M(),W()}});else{let n=H(),v=h();P("Scene",e.scenes.map((r,u)=>[u,u+1+" · "+r.title]),R,r=>{R=+r,W()},v);let E=A("Add scene",()=>{e.scenes.push({time:"Later",title:"Next event",why:"Explain why this moment mattered.",caption:"Describe what changes on the map."}),R=e.scenes.length-1,M(),W()},v);E.disabled=e.scenes.length>=32;let N=h();d(n,"time","Time",0,N);let w=d(n,"seconds","Seconds",0,N);if(w.type="number",w.min=3,w.max=180,w.placeholder="Auto",w.oninput=()=>{w.value?n.seconds=Number(w.value):delete n.seconds,M()},d(n,"title","Scene title"),n.cues?n.cues.forEach((r,u)=>d(r,1,"Caption "+(u+1),3)):(d(n,"caption","Caption",3),P("Highlight",[["","None"],...Object.keys(e.places||{}).map(r=>[r,r])],n.focus??"",r=>{r?n.focus=r:delete n.focus,M()})),d(n,"why","Why it matters",3),n.watch)for(let r in n.watch)d(n.watch,r,"Action · "+r);if(n.mapLabels)for(let r in n.mapLabels)d(n.mapLabels,r,"Map label · "+r);R===e.scenes.length-1&&R>1&&A("Remove last scene",()=>{for(let u of e.terrain?.bridges??[])u[5]&&typeof u[5]=="object"&&delete u[5][e.scenes.length];let r=e.terrain;for(let u of r?.walls??[])u[4]===e.scenes.length&&u.pop();if(r?.earthworks&&(r.earthworks=r.earthworks.filter(([u])=>u!==e.scenes.length)),r?.ice){r.ice=r.ice.filter(([,u])=>u<e.scenes.length);for(let u of r.ice)u[2]=Math.min(u[2],e.scenes.length-1)}if(r?.floods){r.floods=r.floods.filter(([u])=>u<e.scenes.length);for(let u of r.floods)u[1]=Math.min(u[1],e.scenes.length-1)}e.scenes.pop(),Pe(e),R--,M(),W()})}i.scrollTop=0,ne()}return _(),{open:p,get preview(){return q}}}export{xt as createWorkshop};
