import{A as se,C as ce,P as ve,Q as be,Qa as Se,Va as Oe,Wa as Be,Xa as Te,c as he,e as ue,f as me,g as we,j as ge,pa as xe,qa as ye,v as c,w as ee,x as ne,y as le,ya as te,za as ke}from"./chunk-atlas-UBRNT2FW.js";function Ce(i,S,{chapter:a,unitId:g,initial:R,pos:B}){let C=structuredClone(S),h=C.scenes[a],e=C.orderOfBattle.sides.flatMap(m=>m.units).find(m=>m.id===g),L=i(C),b=L.sides.flatMap(m=>m.units).find(m=>m.id===g).pos[a-1];if(R){e.at=B,delete e.location;for(let m of C.scenes){if(m.enter?.[g]){delete m.enter[g];break}if(m.move?.[g]||m.paths?.[g]||m.exit?.includes(g))break}}else{if(h.exit?.includes(g)&&(h.exit=h.exit.filter(m=>m!==g)),h.paths?.[g]){let m=h.paths[g].at(-1);[m[1],m[2]]=B}else if(!a&&e.at==null)e.at=B,h.enter&&delete h.enter[g];else{let m=!a||b?"move":"enter";(h[m]??={})[g]=B}h.locations&&delete h.locations[g]}for(let m of C.scenes.slice(R?0:a+1)){if(m.paths?.[g]){let x=m.paths[g][0];[x[1],x[2]]=B;break}if(m.move?.[g]||m.enter?.[g]||m.exit?.includes(g))break}return i(C).pack}function Ne(i){return`Create a Battle Atlas v2 JSON file for [battle, date and war]. Research the landscape, order of battle and timeline using reliable primary or historical sources. Include the HTTPS links with their scope. Write an engaging 5–8 scene playthrough with concise captions, causes and consequences. Give a start date (YYYY-MM-DD), optional theater, and a review note identifying uncertain placements, strengths and times. Set fitScenes to true for automatic story framing. For a sea chart set terrain.sea to true and use islands [east,south,eastRadius,southRadius]. Use icon ship for sailing ships, boat for open boats, rider for mounted parties, wagon for horse transport, balloon for a tethered balloon, citizen for civilians. For modern formation symbols choose infantry, tank, artillery, transport, aircraft, warship, carrier or submarine. Omit rows and columns for these symbols. Keep altitude and depth in the notes. Give dated unit equipment as an array of objects with type, asOf, scope, optional integer count and one-based sources such as [1]. Omit unknown counts and keep equipment separate from people. Modern figures include infantry-figure, tank-figure, tank-destroyer, armoured-carrier, artillery-figure, jeep, truck, ambulance, train, fortification, radar, control, observer, barrage, fighter, bomber, heavy-bomber, transport-plane, glider, warship-figure, transport-ship, landing-craft, assault-boat, river-ferry, tank-raft, tracked-landing-vehicle and submarine-figure. Use transport for a motor transport symbol and transport-plane for powered transport aircraft. Use airfields and factories as point lists, towns as [x,z,buildingCount] and railways as lists of points. Put sides, strengthAt and fleetAt inside orderOfBattle. Use vessels on both sides with fleetAt for a comparable ship count. Name the highest field command engaged on each side. If side.name is broader, add side.command with name and sources (one-based source numbers). Show the formation directing the maneuver, such as a division. Keep smaller units in the order of battle. Give a separate label to a detachment when its independent movement matters. For major maneuvers involving several map units, orderOfBattle.maneuvers can provide a label and formations, each with name, short, units (existing IDs on one side) and sources. Group each unit at most once. Use commanders as a list of supported names on each side or unit, omitting uncertain assignments. Each unit can have children, an array of objects with name, role and offset [east,south] for mapped subdivisions. Use roster, an array of objects with only name and role, for people or groups without individual positions. Do not invent units or sources. Output only a valid .json file, no code changes.

Use the attached fictional example as a structural model. Use a unique lowercase slug, 2 sides and at least 2 scenes. Supply numeric people for each sourced headcount (side or unit), with estimate:true when approximate. Use kind for organizational descriptions such as 4 companies. Omit unsupported headcounts. Set strengthAt to the time and place for the comparison and separate:true on units outside it. Never add a parent to its own detachments. Coordinates are [east,south] in a compressed field, north up, roughly -70 to 70 horizontally and -45 to 45 vertically. Keep relative heights and crossings. Each hill or grove is [x,z,eastRadius,southRadius,height or tree count]. Roads and rivers are [width, point, point, ...], bridges [x,z,x2,z2,width], walls [x,z,x2,z2] with an optional fifth value for the scene when that section falls, farms [x,z,buildingCount]. Unit at, scene move and enter accept a place name or [x,z]. Omit at for late arrivals, use enter to place them, exit is a list of IDs. Omitted units hold. For bends use a single paths entry for that unit, e.g. {"west":[[0,-30,10],[0.5,-20,0],[0.9,0,0]]}. Start at prior endpoint. Optional watch maps present IDs to short actions. For multiple beats supply cues only, e.g. [[0,"First caption","Bridge"],[0.5,"Next caption","East bank"]]. Use seconds for duration. Optional exchange pairs show symbolic smoke. See the example for all required metadata.

`+JSON.stringify(i,null,2)}function Re({u:i,order:S,field:a,select:g,append:R,row:B,button:C,markEdit:h,drawForm:e,form:L,changeFigure:b,addUnit:m}){let x=S.sides.find(p=>p.units.includes(i));function P(p,r){let k=a({names:p.commanders?.join(`
`)},"names",r+" · one per line",2);k.placeholder="Leave blank if uncertain",a(p,"commandNote","Command changes or uncertainty",2),k.oninput=()=>{let d=k.value.split(`
`).map(O=>O.trim()).filter(Boolean);d.length?p.commanders=d:delete p.commanders,h()}}let q=B();a(x,"name","Side name",0,q),a(x,"label","Short label",0,q),x.command&&a(x.command,"name","Field command");let I=S.maneuvers?.formations.find(p=>p.units.includes(i.id));I&&R("p","Maneuver group · "+I.name+". Edit the grouping and its sources in JSON."),S.mainFormations?.flat().some(p=>p===i.id||p?.units?.includes(i.id))&&R("p","Linked in Main formations. Edit this selection and its sources in JSON."),P(x,"Side commanders");function X(p,r){let k=B(),d=a(p,"people",r,0,k);d.type="number",d.min=1,d.max=99999999,d.placeholder="Unknown";let O=g("Count",[["exact","Reported"],["estimate","Estimate"]],p.estimate?"estimate":"exact",N=>{p.people!=null&&(p.estimate=N==="estimate"),h()},k);d.oninput=()=>{d.value===""?(delete p.people,delete p.estimate):(p.people=Number(d.value),p.estimate=O.value==="estimate"),h()}}a(S,"strengthAt","Comparison place and time").oninput=p=>{p.target.value?S.strengthAt=p.target.value:delete S.strengthAt,h()},X(x,"Side total (people)");let K=B();a(S,"fleetAt","Vessel comparison",0,K);let j=a(x,"vessels","Side total (vessels)",0,K);j.type="number",j.min=1,j.max=99999,j.oninput=()=>{j.value?x.vessels=Number(j.value):delete x.vessels,h()},R("p","For a fleet comparison, describe which vessels count and enter a total for each side."),a(i,"name","Formation name"),P(i,"Unit commanders"),a(i,"short","Map label"),a(i,"kind","Formation type or company count"),g("Map figure",[["","Side default"],["citizen","Civilian"],["guard","Guard"],["swiss","Swiss"],["prussian","Prussian"],["veteran","Veteran"],["officer","Officer"],["rider","Mounted"],["wagon","Wagon train"],["balloon","Tethered balloon"],["ship","Ship"],["boat","Open boat"],...ue.map(([p,r])=>[p,"Symbol · "+r]),...Object.entries(he)],i.icon||"",p=>b(i,p)),X(i,"Unit size (people)"),a(i,"strengthNote","Strength note"),g("Unit in side total",[["in","Included"],["out","Separate detachment"]],i.separate?"out":"in",p=>{i.separate=p==="out",h()}),R("p","Enter the inclusive side total once. Leave unknown headcounts blank."),a(i,"note","Formation notes",3),R("h3","Equipment"),R("p","Give the date and scope for each report. Leave unknown counts blank. Use source numbers from Battle.");for(let[p,r]of(i.equipment??[]).entries()){let E=function(){O.value===""?delete r.count:r.count=O.valueAsNumber,"count"in r&&N.value==="estimate"?r.estimate=!0:delete r.estimate,h()},k=a(r,"type","Equipment type");k.dataset.entry="equipment",a(r,"asOf","Inventory date or time"),a(r,"scope","Inventory scope").placeholder="e.g. serviceable vehicles at dawn";let d=B(),O=a(r,"count","Equipment count",0,d);O.type="number",O.min=0,O.max=99999999,O.placeholder="Unknown";let N=g("Equipment precision",[["reported","Reported"],["estimate","Estimate"]],r.estimate?"estimate":"reported",E,d);O.oninput=E;let D=a({refs:r.sources?.join(", ")},"refs","Source numbers");D.placeholder="e.g. 1, 3",D.pattern="[ ]*[0-9]+([ ]*,[ ]*[0-9]+)*[ ]*",D.oninput=()=>{D.value.trim()?r.sources=D.value.split(",").map(Number):delete r.sources,h()},C("Remove equipment",()=>{i.equipment.splice(p,1),i.equipment.length||delete i.equipment,h(),e()})}C("Add equipment",()=>{(i.equipment??=[]).push({type:"",asOf:"",scope:""}),h(),e();let p=L.querySelectorAll('[data-entry="equipment"]');p[p.length-1].focus()}).disabled=i.equipment?.length>=40;function Q(p,r){let k=i[p]??[];for(let[O,N]of k.entries()){let E=B();if(a(N,"name","Name",0,E).dataset.entry=p,a(N,"role","Role or command",0,E),C("Remove",()=>{k.splice(O,1),k.length||delete i[p],h(),e()},E),r){let D=B();["East offset","South offset"].forEach((J,U)=>{let z=a(N.offset,U,J,0,D);z.type="number",z.min=-150,z.max=150,z.step="any",z.required=!0,z.oninput=()=>{N.offset[U]=z.valueAsNumber,h()}})}}let d=C(r?"Add mapped entry":"Add roster entry",()=>{let O={name:"",role:""};r&&(O.offset=[0,0]),(i[p]??=[]).push(O),h(),e();let N=L.querySelectorAll('input[data-entry="'+p+'"]');N[N.length-1]?.focus()});d.disabled=k.length>=(r?18:100)}R("p","Mapped entries move with this unit. Offsets give positions relative to the unit marker."),Q("children",!0),R("p","Roster entries are searchable and have no separate position or headcount."),Q("roster",!1);let _=B();S.sides.forEach((p,r)=>C(r?"Add red unit":"Add blue unit",()=>m(p),_))}function Ee(){let i,S,a;function g({working:R,b:B,page:C,chapter:h,unitId:e}){let L=c("#plan"),b=L.getContext("2d"),m=L.width,x=L.height,P=C==="roster",q=P?0:h,I=JSON.stringify([R.terrain,B.view,Se(R.terrain,q)]);if(a!==I){let r=B.build(q);Be(r),i=Oe(m,x,te(m/(B.view[5]*1.16),x/(B.view[6]*1.27)),0,xe/2,B.view[0],B.view[1],0);let k=Te(r,i);S=new ImageData(new Uint8ClampedArray(k.pixels.buffer),m,x),a=I}b.putImageData(S,0,0);let X=B.sides.flatMap(r=>r.units).sort((r,k)=>(r.id===e)-(k.id===e)),K=(r,k)=>i.point(r,k).slice(0,2),j=[],Q=[],_=(r,k,d,O,N=!1)=>{Q.push([k-14,d-14,k+14,d+14]);let E={name:r,x:k,y:d,color:O};N?j.unshift(E):j.push(E)};function p({name:r,x:k,y:d,color:O}){b.font="bold 18px DM, sans-serif",b.textAlign="center";let N=te(b.measureText(r).width+15,214),E=!O;for(let D of E?[36,-32,66,-62]:[-25,38,-57,70,-88,103]){let J=ke(k,N/2+3,m-N/2-3),U=d+D,z=J-N/2,$=U-19;if(!($<0||$+26>x||Q.some(([F,re,oe,ie])=>z<oe+3&&z+N>F-3&&$<ie+3&&$+26>re-3))){E||(b.strokeStyle="#fff4d5",b.lineWidth=2,b.beginPath(),b.moveTo(k,d+Math.sign(D)*10),b.lineTo(J,U),b.stroke()),b.fillStyle=O||"#382f28bb",b.fillRect(z,$,N,26),b.fillStyle="#fff6da",b.fillText(r,J,U,N-12),Q.push([z,$,z+N,$+26]);break}}}for(let r of X){let k=P?typeof r.at=="string"?R.places[r.at]:r.at:r.pos[q],d=r.id===e;if(d&&(c("#east").value=k?.[0]??"",c("#south").value=k?.[1]??"",c("#mapHelp").textContent=C==="features"?"Use the pointer to read coordinates, then enter them in a shape.":C==="file"?"Switch to Scenes after editing to refresh the map.":P?"Click to set the starting position. Use Scenes to add movement.":"Click to set the destination in scene "+(q+1)+". Later scenes inherit it until the unit moves again."),!k)continue;let O=r.side?"#af3029":"#204da4",N=B.story[q].paths[r.id];!P&&N&&(b.beginPath(),N.forEach(([,J,U],z)=>z?b.lineTo(...K(J,U)):b.moveTo(...K(J,U))),b.strokeStyle="#fff1c3",b.lineWidth=8,b.stroke(),b.strokeStyle=O,b.lineWidth=5,b.stroke());let[E,D]=K(...k);if(me(r.icon))we((J,U,z,$,F)=>{b.fillStyle=F,b.fillRect(Math.round(E)-20+J*2,Math.round(D)-14+U*2,z*2,$*2)},r.icon,r.side,d);else for(let[J,U]of[[d?14:9,"#211826"],[d?11:7,d?"#ffd151":"#fff2c9"],[6,O]])b.beginPath(),b.arc(E,D,J,0,ye),b.fillStyle=U,b.fill();_(ge(r,P?void 0:B.story[q]),E,D,O,d)}j.forEach(p);for(let[r,k,d]of B.places){let[O,N]=K(k,d);X.some(E=>E.pos[q]&&Math.hypot(E.pos[q][0]-k,E.pos[q][1]-d)<3)||p({name:r,x:O,y:N})}}return{draw:g,get camera(){return i}}}function de(i){return[...(i.sides??[]).flatMap(S=>S.command??[]),...i.maneuvers?.formations??[],...(i.mainFormations??[]).flat().filter(S=>S&&typeof S=="object"),...(i.deployments??[]).flatMap(S=>S.sides.flatMap(a=>[a,...a.sectors]))]}function pe(i){return new Set(de(i).flatMap(S=>S.sources??[]))}function Ae(i,S){let a=i.orderOfBattle,g=S+1;if(pe(a).has(g))throw new Error("A command or deployment cites source "+g+". Update its references in JSON first.");let R=a.sides.flatMap(h=>h.units),B=R.find(h=>h.equipment?.some(e=>e.sources?.includes(g)));if(B)throw new Error("Remove the equipment reference in "+B.name+" before deleting this source.");let C=R.flatMap(h=>h.equipment??[]);for(let h of[...de(a),...C])h.sources&&(h.sources=h.sources.map(e=>e>g?e-1:e));i.sources.splice(S,1)}function Me(i){let S=0;for(let a of de(i.orderOfBattle)){if(!a.studies)continue;let g=a.studies.filter(R=>i.related?.includes(R));S+=a.studies.length-g.length,g.length?a.studies=g:delete a.studies}return S}function Fe(i){let{deployments:S,mainFormations:a}=i.orderOfBattle;if(S?.at(-1)?.from>i.scenes.length&&S.pop(),!!a)for(let[g,R]of a.entries()){if(!R)continue;let B=R.filter(C=>!(C.from>i.scenes.length));if(!B.length){delete i.orderOfBattle.mainFormations;return}for(let C of B)C.to>i.scenes.length&&(C.to=i.scenes.length),C.sector&&!S?.some((h,e)=>h.from<=(C.to??i.scenes.length)&&(S[e+1]?.from??1/0)>(C.from??1)&&h.sides[g].sectors.some(L=>L.name===C.sector&&L.at))&&delete C.sector;a[g]=B}}var ae={version:2,id:"river-crossing",name:"River Crossing",campaign:"Practice",date:"Day one",place:"River valley",overview:"A fictional exercise in following two formations across changing ground.",accuracy:"This example is fictional. Replace this note with what the evidence supports and where accounts differ.",sources:[],terrain:{hills:[[-47,-8,27,34,11],[51,25,24,27,9]],woods:[[-34,30,20,12,90],[45,-34,23,13,105],[-65,-43,26,12,80]],rivers:[[9,[-12,-130],[6,-50],[0,0],[-9,43],[4,130]]],roads:[[4,[-140,22],[-40,0],[33,0],[130,-19]]],bridges:[[-7,0,7,0,6]],farms:[[-31,-19,3],[29,16,2]]},places:{"Western hill":[-47,-8],Bridge:[0,0],"East bank":[15,0],"Eastern hill":[51,25]},scenes:[{time:"08:00",title:"The approach",why:"The river divides the field. Both groups are close to the only crossing.",caption:"Watch the blue ranks descend the hill and approach the river.",focus:"Bridge",move:{west:[-16,0]}},{time:"09:00",title:"A brief exchange",why:"The two groups are still on opposite banks.",caption:"The smoke marks an exchange across the river.",focus:"East bank",exchange:[["west","east"]]},{time:"10:00",title:"The road opens",why:"As the red brigade leaves the river, the blue division reaches the opposite bank.",caption:"Follow the red brigade back to the hill and the blue division across the bridge.",focus:"Eastern hill",move:{east:"Eastern hill",west:"East bank"}}],orderOfBattle:{strengthAt:"River crossing · 09:00",sides:[{name:"Blue army",people:1200,estimate:!0,units:[{id:"west",name:"Western division",kind:"Division",people:1200,estimate:!0,at:"Western hill",children:[{name:"First",role:"Battalion",offset:[0,-4]},{name:"Second",role:"Battalion",offset:[0,4]}],columns:4}]},{name:"Red army",people:800,estimate:!0,units:[{id:"east",name:"Eastern brigade",kind:"Brigade",people:800,estimate:!0,at:"East bank"}]}]}};var Pe=`<dialog class="paper" id="workshop" aria-labelledby="workTitle">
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
`;var Ue=`#workshop {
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
`;function bt({atlas:i,bundled:S,compile:a,loadStudy:g,openStudy:R,closeMenus:B,onOpen:C}){let h=new Map,e,L=null,b=null,m="",x="story",P=0,q=null,I=!1,X=Ee(),K=0,j=0;function Q(s){c("#workshop").setAttribute("aria-busy",s),c(".workBody").inert=s;for(let o of ee(".workFoot button, .workTools button"))o.disabled=s}function _(){let s=document.createElement("style");s.textContent=Ue,document.head.append(s),document.body.insertAdjacentHTML("beforeend",Pe);for(let n of ee("#workshop [data-icon]"))n.innerHTML=ce(n.dataset.icon);c("#closeWork").onclick=()=>c("#workshop").close(),c("#workshop").onclose=()=>{K++,j++,c(".workBody").inert&&d(""),Q(!1),p(),x==="file"&&(q=c("#sourcePack")?.value??q)},c("#workBase").onchange=async n=>{let T=n.target.value;if(!T||(n.target.value="",I&&!window.confirm("Replace your current draft? Export it first to keep your edits.")))return;let M=++K;Q(!0),d("Loading template…");try{if(T==="starter")return E(ae);let t=await g(i.find(u=>u.id===T));M===K&&E(t.pack,t.local?t.id:null)}catch{M===K&&d("Could not load that template. Select it again to retry.",!0)}finally{M===K&&Q(!1)}},c("#importPack").onclick=()=>c("#filePack").click(),c("#filePack").onchange=async n=>{let T=Array.from(n.target.files||[]);if(T[0]){n.target.value="";try{if(T.reduce((A,y)=>A+y.size,0)>5*1024*1024)throw Error("Choose a smaller batch of files, up to 5 MB.");let t=[];for(let A of T)try{let y=JSON.parse(await A.text());for(let v of Array.isArray(y)?y:[y])t.push(a(v))}catch(y){throw Error(A.name+" · "+y.message)}if(!t.length)throw Error("No battles found.");if(t.length>1)return r(t);let u=t[0];if(I&&!window.confirm("Replace the unsaved draft with "+u.name+"?"))return;E(u.pack),d("Opened "+u.name+". Preview or save a copy.")}catch(t){d(t.message,!0)}}},c("#exportPack").onclick=()=>O(()=>{D();let{pack:n}=a(e);le(n.id+".json",JSON.stringify(n,null,2),"application/json"),d("Exported a portable battle file.")}),c("#getPrompt").onclick=async()=>{let n=Ne(ae);try{await navigator.clipboard.writeText(n),d("Prompt copied. Paste it into a chat and name your next battle.")}catch{le("Battle-Atlas-prompt.txt",n,"text/plain"),d("Saved a study prompt with an example file.")}},c("#savePack").onclick=()=>J(!0),c("#previewPack").onclick=()=>J(!1);for(let n of ee("#workTabs button"))n.onclick=()=>O(()=>{n.dataset.page!==x&&(D(),x=n.dataset.page,H())});c("#editUnit").onchange=n=>{m=n.target.value,H()};for(let n of["east","south"])c("#"+n).onchange=()=>oe([Number(c("#east").value),Number(c("#south").value)]);let o=c("#plan"),w=n=>{let T=o.getBoundingClientRect();return X.camera.unproject((n.clientX-T.left)*o.width/T.width,(n.clientY-T.top)*o.height/T.height).map(Math.round)};o.onpointermove=n=>{X.camera&&(c("#coords").textContent=w(n).join(", "))},o.onpointerleave=()=>{c("#coords").textContent="North is up"},o.onclick=n=>{X.camera&&x!=="file"&&x!=="features"&&oe(w(n))}}function p(){c("#batchReview").hidden=!0,c("#workshop").classList.remove("reviewing"),c("#saveBatch").onclick=null}function r(s){let o=new Set(i.map(M=>M.id)),w=[],n=c("#batchList");n.replaceChildren();for(let M of s){let t=o.has(M.id);o.add(M.id),t||w.push(M);let u=document.createElement("p");u.textContent=(t?"Skip duplicate · ":"")+M.name+" · "+M.campaign+" · "+M.story.length+" scenes",n.append(u)}c("#batchReview").hidden=!1,c("#workshop").classList.add("reviewing"),c("#workshop").scrollTop=0,c("#batchStatus").textContent="",c("#cancelBatch").onclick=p;let T=c("#saveBatch");T.disabled=!w.length,T.textContent="Save "+w.length+" new studies",T.onclick=()=>{try{be(localStorage,w)}catch{c("#batchStatus").textContent="Unable to save this batch. Check storage and duplicate IDs. No changes made.";return}for(let M of w)i.push({...M,local:!0});x==="file"&&(q=null,x="story",I=!1),p(),c("#workshop").close(),R(i.find(M=>M.id===w[0].id),0),d("Collection added to Wars.")}}function k(s){B(),C(),c("#workBase").innerHTML='<option value="">New or existing battle…</option><option value="starter">New from River Crossing</option>'+i.filter(o=>o.editable!==!1&&o!==L).map(o=>'<option value="'+o.id+'">'+(o.local?"Edit ":"Copy ")+ne(o.name)+"</option>").join(""),!(s&&s.id!==b&&I&&!window.confirm("Replace the unsaved draft?"))&&(s&&s.id!==b?E(s.pack,s.id):e?H():E(ae),c("#workshop").showModal(),c("#workshop").scrollTop=0)}function d(s,o=!1){let w=c("#result");w.textContent=s,w.classList.toggle("error",o)}function O(s){try{s()}catch(o){d(o.message,!0)}}function N(s){let o=s.slice(0,39),w=o,n=1;for(;i.some(T=>T.id===w);)w=o+"-"+ ++n;return w}function E(s,o=null){h.clear(),e=JSON.parse(JSON.stringify(s)),b=o,!b&&i.some(w=>w.id===e.id)&&(delete e.orderOfBattle.verification,e.id=N(e.id+"-copy"),e.name=e.name.slice(0,82)+" (copy)"),x="story",P=0,q=null,I=!1,m=e.orderOfBattle.sides[0].units[0].id,d(o?"Editing a local copy. Save to update it.":"Draft only. Export a file to use it on other devices."),H()}function D(){let s=c("#fields :invalid");if(s)throw s.reportValidity(),Error("Check the highlighted field.");if(x!=="file")return;e=a(c("#sourcePack").value).pack,q=null,P=te(P,e.scenes.length-1),U().some(w=>w.id===m)||(m=U()[0].id),d("Valid file · "+e.scenes.length+" scenes · "+U().length+" formations")}function J(s){O(()=>{D();let o=a(e);if(S.has(o.id))throw Error("Choose a new battle ID in Battle. Built-in studies are protected.");let w=i.find(n=>n.id===o.id&&n.local);if(w&&b!==w.id)throw Error("This ID is already saved. Use a different ID in Battle.");if(s){try{ve(localStorage,o)}catch{throw Error("Browser storage is unavailable or full. Export JSON to keep your battle.")}o.local=!0,b=o.id,I=!1}else w&&(o.id=N(o.id+"-preview"),o.name+=" (preview)");L&&(i.splice(i.indexOf(L),1),L=null),s||(L=o),s&&w?i[i.indexOf(w)]=o:i.push(o),c("#workshop").close(),R(o,s?0:P),d(s?"Saved in this browser. Export a backup for other devices.":"Preview only. Save here to keep this battle.")})}let U=()=>e.orderOfBattle.sides.flatMap(s=>s.units),z=()=>U().find(s=>s.id===m),$=()=>e.scenes[P];function F(){if(I=!0,x!=="file"&&e.orderOfBattle.verification){delete e.orderOfBattle.verification,d("Draft changed. Review the sources again before adding evidence ratings.");return}d("Unsaved changes · Preview to check the playthrough.")}function re(s,o){let w=se(o);if(w&&!se(s.icon)){let n={};for(let T of["columns","rows"])T in s&&(n[T]=s[T],delete s[T]);h.set(s.id,n)}else!w&&se(s.icon)&&h.has(s.id)&&(Object.assign(s,h.get(s.id)),h.delete(s.id));o?s.icon=o:delete s.icon,F(),ie()}function oe(s){O(()=>{D(),e=Ce(a,e,{chapter:P,unitId:m,initial:x==="roster",pos:s}),F(),H()})}async function ie(){let s=++j,o=c("#plan");try{let w=a(e);if(w.pack.terrain?.preset&&(o.inert=!0,await g(w),s!==j))return;X.draw({working:e,b:w,page:x,chapter:P,unitId:m}),o.inert=!1}catch(w){if(s!==j)return;o.inert=!0,o.getContext("2d").clearRect(0,0,o.width,o.height),d(w.message,!0)}}function H(){let s=c("#fields");s.replaceChildren();for(let t of ee("#workTabs button"))t.setAttribute("aria-pressed",t.dataset.page===x);for(let t of["east","south","editUnit"])c("#"+t).disabled=["file","features"].includes(x);c("#editUnit").innerHTML=e.orderOfBattle.sides.map((t,u)=>'<optgroup label="'+ne(t.name)+'">'+t.units.map(A=>'<option value="'+A.id+'">'+(u?"Red":"Blue")+" · "+ne(A.short||A.name)+"</option>").join("")+"</optgroup>").join(""),c("#editUnit").value=m;let o=(t,u="",A=s)=>{let y=document.createElement(t);return y.textContent=u,A.append(y),y},w=()=>{let t=o("div");return t.className="workRow",t};function n(t,u,A,y=0,v=s){let l=o("label",A,v),f=o(y?"textarea":"input","",l);return y&&(f.rows=y),f.value=t[u]??"",f.oninput=()=>{!f.value&&["short","strengthNote","commandNote","note","label","kind","start","theater","review","fleetAt"].includes(u)?delete t[u]:t[u]=f.value,F()},f}function T(t,u,A=s){let y=o("button",t,A);return y.onclick=()=>O(u),y}function M(t,u,A,y,v=s){let l=o("label",t,v),f=o("span","",l);f.className="choose";let G=o("select","",f);return G.setAttribute("aria-label",t),u.forEach(([W,V])=>{let Y=o("option",V,G);Y.value=W}),G.value=A,G.onchange=()=>y(G.value),o("i","",f).innerHTML=ce("down",16),G}if(x==="file"){let t=o("textarea");t.id="sourcePack",t.setAttribute("aria-label","Battle JSON"),t.spellcheck=!1,t.value=q??JSON.stringify(e,null,2),t.oninput=()=>{q=t.value,F()},T("Check file or import collection",()=>{let u=JSON.parse(t.value);if(Array.isArray(u)){if(!u.length)throw Error("No studies found.");if(t.value.length>5242880)throw Error("Use a batch under 5 MB.");return r(u.map(a))}D(),H()}),o("p","Paste one battle or an array of battles here.")}else if(x==="overview"){n(e,"name","Battle name"),n(e,"id","Unique ID"),n(e,"campaign","War or campaign");let t=w();n(e,"date","Date",0,t),n(e,"place","Place",0,t);let u=w();n(e,"start","Sort date",0,u).type="date",n(e,"theater","Theater",0,u),M("Story framing",[["fixed","Map view"],["fit","Fit movements to screen"]],e.fitScenes?"fit":"fixed",v=>{e.fitScenes=v==="fit",F()}),n(e,"review","For review",3);let A=n({ids:e.related?.join(", ")},"ids","Related study IDs, separated by commas");if(A.oninput=()=>{let v=A.value.split(",").map(l=>l.trim()).filter(Boolean);v.length?e.related=v:delete e.related,F()},e.orderOfBattle.deployments&&(o("p","Removing a related study also removes links to it in Deployments."),A.onchange=()=>{let v=Me(e);v&&d("Removed links from Deployments · "+v)}),Array.isArray(e.overview)?e.overview.forEach((v,l)=>n(e.overview,l,"Overview "+(l+1),3)):n(e,"overview","Overview",3),n(e,"accuracy","Reconstruction limits",3),!e.terrain?.preset){M("Ground cover",[["","Fields and pastures"],["upland","Mountain pasture and rock"],["alpine","Rock and high snow"],["snow","Snow to the valley floor"]],e.terrain?.surface??"",l=>{let f=e.terrain??={};l?f.surface=l:delete f.surface,F()});let v=w();M("Add map feature",[["","Choose feature"],["hills","Hill"],["woods","Grove"],["farms","Farmstead"],["mills","Windmill"],["churches","Church or chapel"],["roads","Road"],["causeways","Raised causeway"],["marshes","Marsh or wet meadow"],["floods","Temporary flooding"],["dunes","Sand dunes"],["rivers","River"],["lakes","Lake or pond"],...e.terrain?.sea||e.terrain?.rivers?.length||e.terrain?.lakes?.length?[["ice","Ice cover"]]:[],["bridges","Bridge"],["walls","Stone wall"],["hedges","Hedgerow"],["vines","Vine row"],["ditches","Drainage ditch"],["earthworks","Earthwork"],["places","Named place"]],"",l=>{if(!l)return;let f=e.terrain??={};if(l==="places"){let G=e.places??={},W="Place "+(Object.keys(G).length+1);for(;W in G;)W+="a";G[W]=[0,0]}else(f[l]??=[]).push({hills:[0,0,15,18,7],woods:[0,0,12,9,43],farms:[0,0,1],mills:[0,0],churches:[0,0],roads:[4,[-80,3],[80,3]],causeways:[4,[-50,7],[-15,7],[9,1],[42,3]],marshes:[[-34,1],[-14,-18],[27,-10],[34,13],[5,20],[-21,23]],floods:[2,e.scenes.length,[[-25,-8],[22,-10],[19,9],[-17,15]]],dunes:[[-35,-25],[-18,-22],[-12,5],[-16,23],[-30,27],[-27,1]],rivers:[8,[0,-80],[0,80]],ice:[f.rivers?.length?1:0,1,e.scenes.length],lakes:[[-16,0],[-8,-8],[11,-7],[16,4],[0,10],[-12,7]],bridges:[-6,3,6,3,5],walls:[-20,0,0,0],hedges:[-20,6,0,6],vines:[-20,10,0,10],ditches:[-20,9,0,9],earthworks:[1,[-20,14],[-10,10],[0,14]]}[l]);F(),x="features",H(),s.scrollTop=s.scrollHeight},v),T("Place features",()=>{x="features",H()},v)}let y=pe(e.orderOfBattle);for(let[v,l]of e.sources.entries()){n(l,0,"Source "+(v+1)),n(l,1,"HTTPS link"),n(l,2,"What it supports");let f=T("Remove source",()=>{Ae(e,v),F(),H()});y.has(v+1)&&(f.disabled=!0,f.textContent="Cited in order of battle",f.title="Update command, formation or deployment references in JSON before removing this source.")}T("Add source",()=>{e.sources.push(["","",""]),F(),H(),s.scrollTop=s.scrollHeight})}else if(x==="features"){o("p","Use the map coordinates to edit each feature. Click Apply to redraw.");let t={hills:"East, south, two radii, height",woods:"East, south, two radii, trees",farms:"East, south, buildings",mills:"East, south coordinates for the windmill base",churches:"East, south coordinates for the church or chapel",roads:"Width, then points",causeways:"Width across the top, then points. End at each bridge approach.",marshes:"Outline wet ground with at least three points. The last connects to the first.",floods:"First and last flooded scenes, then an outline with at least three points. Count from one.",dunes:"Outline the sand with at least three points. Add hills to shape the ridges.",rivers:"Width, then points",ice:"River number, first scene, last scene. Count from one. Use zero for the sea and all lakes.",lakes:"Trace the shore with at least three points. The last connects to the first.",bridges:'Two endpoints, width and optional type. Choose "timber", "stone", "steel", "arch", "bailey", "pontoon", "flooded", "ford", "swim", "ferry", "beams", "covered", "covered-beams", "broken" or "absent". To change by scene use {"1":"broken","4":"timber"}.',walls:"Two endpoints and an optional scene number when the wall is breached",hedges:"Two endpoints, with a separate segment after each gap",vines:"Two endpoints for one row of vines. Leave gaps for roads.",ditches:"Two endpoints, with a separate segment after each gap",earthworks:"First visible scene number, then at least two points",places:"East, south, optional label height"};T("Apply and return",()=>{a(e),x="overview",H()});for(let[u,A]of Object.entries(t)){let y=u==="places"?e.places:e.terrain?.[u];if(!(!y||!Object.keys(y).length)){o("b",u),o("p",A);for(let[v,l]of Object.entries(y)){if(u==="places"){let W=n({k:v},"k","Name");W.oninput=null,W.onchange=()=>O(()=>{let V=W.value.trim();if(!V||V in y||/[<]/.test(V))throw Error("Choose a new place name.");y[V]=y[v],delete y[v];for(let Y of U())Y.at===v&&(Y.at=V);for(let Y of e.scenes){Y.focus===v&&(Y.focus=V);for(let Z of Y.cues||[])Z[2]===v&&(Z[2]=V);for(let Z of[Y.move,Y.enter])for(let fe in Z||{})Z[fe]===v&&(Z[fe]=V)}F(),H()})}let f=w(),G=n({v:JSON.stringify(l)},"v","Shape",0,f);G.oninput=()=>{try{y[v]=JSON.parse(G.value),G.setCustomValidity(""),F()}catch{G.setCustomValidity("Check the array."),d("Enter a valid JSON array.",!0)}},T("Remove",()=>{u==="places"?delete y[v]:y.splice(v,1);let W=e.terrain;if(W?.ice&&u==="rivers"){let V=Number(v)+1;W.ice=W.ice.filter(([Y])=>Y!==V);for(let Y of W.ice)Y[0]>V&&Y[0]--}W?.ice&&u==="lakes"&&!W.sea&&!y.length&&(W.ice=W.ice.filter(([V])=>V!==0)),F(),H()},f)}}}}else if(x==="roster")Re({u:z(),order:e.orderOfBattle,field:n,select:M,append:o,row:w,button:T,markEdit:F,drawForm:H,form:s,changeFigure:re,addUnit:t=>{let u="unit-"+(U().length+1);for(;U().some(A=>A.id===u);)u+="a";t.units.push({id:u,name:"New formation",kind:"Formation",at:[e.orderOfBattle.sides.indexOf(t)?26:-26,20]}),m=u,F(),H()}});else{let t=$(),u=w();M("Scene",e.scenes.map((l,f)=>[f,f+1+" · "+l.title]),P,l=>{P=+l,H()},u);let A=T("Add scene",()=>{e.scenes.push({time:"Later",title:"Next event",why:"Explain why this moment mattered.",caption:"Describe what changes on the map."}),P=e.scenes.length-1,F(),H()},u);A.disabled=e.scenes.length>=32;let y=w();n(t,"time","Time",0,y);let v=n(t,"seconds","Seconds",0,y);if(v.type="number",v.min=3,v.max=180,v.placeholder="Auto",v.oninput=()=>{v.value?t.seconds=Number(v.value):delete t.seconds,F()},n(t,"title","Scene title"),t.cues?t.cues.forEach((l,f)=>n(l,1,"Caption "+(f+1),3)):(n(t,"caption","Caption",3),M("Highlight",[["","None"],...Object.keys(e.places||{}).map(l=>[l,l])],t.focus??"",l=>{l?t.focus=l:delete t.focus,F()})),n(t,"why","Why it matters",3),t.watch)for(let l in t.watch)n(t.watch,l,"Action · "+l);if(t.mapLabels)for(let l in t.mapLabels)n(t.mapLabels,l,"Map label · "+l);P===e.scenes.length-1&&P>1&&T("Remove last scene",()=>{for(let f of e.terrain?.bridges??[])f[5]&&typeof f[5]=="object"&&delete f[5][e.scenes.length];let l=e.terrain;for(let f of l?.walls??[])f[4]===e.scenes.length&&f.pop();if(l?.earthworks&&(l.earthworks=l.earthworks.filter(([f])=>f!==e.scenes.length)),l?.ice){l.ice=l.ice.filter(([,f])=>f<e.scenes.length);for(let f of l.ice)f[2]=Math.min(f[2],e.scenes.length-1)}if(l?.floods){l.floods=l.floods.filter(([f])=>f<e.scenes.length);for(let f of l.floods)f[1]=Math.min(f[1],e.scenes.length-1)}e.scenes.pop(),Fe(e),P--,F(),H()})}s.scrollTop=0,ie()}return _(),{open:k,get preview(){return L}}}export{bt as createWorkshop};
