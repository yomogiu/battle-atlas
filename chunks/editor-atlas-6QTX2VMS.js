import{$a as Ce,Aa as Se,E as d,F as oe,G as re,H as de,Ia as ae,J as ie,Ja as Oe,L as he,fb as Be,g as ue,gb as Ee,hb as Ae,jb as Fe,kb as Te,l as me,lb as Re,ma as ye,n as ge,na as ke,o as we,p as be,s as ve,za as xe}from"./chunk-atlas-C7BS7LBK.js";function Ne(t,i,{chapter:o,unitId:s,initial:P,pos:S}){let B=structuredClone(i),y=B.scenes[o],e=B.orderOfBattle.sides.flatMap(b=>b.units).find(b=>b.id===s),z=t(B),v=z.sides.flatMap(b=>b.units).find(b=>b.id===s).pos[o-1];if(P){e.at=S,delete e.location;for(let b of B.scenes){if(b.enter?.[s]){delete b.enter[s];break}if(b.move?.[s]||b.paths?.[s]||b.exit?.includes(s))break}}else{if(y.exit?.includes(s)&&(y.exit=y.exit.filter(b=>b!==s)),y.paths?.[s]){let b=y.paths[s].at(-1);[b[1],b[2]]=S}else if(!o&&e.at==null)e.at=S,y.enter&&delete y.enter[s];else{let b=!o||v?"move":"enter";(y[b]??={})[s]=S}y.locations&&delete y.locations[s]}for(let b of B.scenes.slice(P?0:o+1)){if(b.paths?.[s]){let A=b.paths[s][0];[A[1],A[2]]=S;break}if(b.move?.[s]||b.enter?.[s]||b.exit?.includes(s))break}return t(B).pack}function Me(t,i){t?.coastStages&&(t.coastStages=t.coastStages.filter(o=>o.scene<i));for(let o of t?.bridges??[])o[5]&&typeof o[5]=="object"&&delete o[5][i];for(let o of t?.gates??[])o[5]===i?o.length=5:o[6]===i&&o[6]--;t?.walls&&(t.walls=t.walls.filter(o=>{if(Array.isArray(o[5])){if(o[5][0]===i)return!1;o[5][1]===i&&o[5][1]--,o[5][2]===i&&o[5].pop()}else o.length>4&&o.at(-1)===i&&o.pop();return!0})),t?.towers&&(t.towers=t.towers.filter(o=>o[3]===i?!1:(o[4]===i&&o[4]--,o[5]===i&&o.pop(),!0)));for(let o of["earthworks","trophies","rockSteps"])t?.[o]&&(t[o]=t[o].filter(([s])=>s!==i));t?.ditches&&(t.ditches=t.ditches.filter(o=>o[4]!==i));for(let o of t?.woods??[])o[5]===i&&o.pop();t?.monuments&&(t.monuments=t.monuments.filter(o=>!["grave-lion","burial-mound"].includes(o[2])||o[3]!==i));for(let o of t?.monuments??[])["theatre","zeus-stoa"].includes(o[2])&&o.at(-1)===i&&o.pop();if(t?.farms&&(t.farms=t.farms.filter(o=>{if(Array.isArray(o[3])){if(o[3][0]===i)return!1;o[3][1]===i&&o[3].pop()}else o[3]===i&&o.pop();return!0})),t?.excavations){t.excavations=t.excavations.filter(o=>o[3]!==i);for(let o of t.excavations)o[4]===i&&(o[4]=null)}for(let o of["ice","drained"])if(t?.[o]){t[o]=t[o].filter(([,s])=>s<i);for(let s of t[o])s[2]=Math.min(s[2],i-1)}for(let o of["floods","causewayStages","siegeRamps","wagonLines","spikeFrames","ladders","shelters","shipyards","harbourWorks","bitumen","coins","shrines","discardedArms"])if(t?.[o]){t[o]=t[o].filter(([s])=>s<i);for(let s of t[o])s[1]=Math.min(s[1],i-1)}}function Ue(t){return`Create a Battle Atlas v2 JSON file for [battle, date and war]. Research the landscape, order of battle and timeline using reliable primary or historical sources. Include the HTTPS links with their scope. Write an engaging 5–8 scene playthrough with concise captions, causes and consequences. Give a start date (YYYY-MM-DD for CE, or YYYY BCE, YYYY-MM BCE or YYYY-MM-DD BCE such as 0334-05 BCE), optional theater, and a review note identifying uncertain placements, strengths and times. Set fitScenes to true for automatic story framing. For a sea chart set terrain.sea to true and use islands [east,south,eastRadius,southRadius]. Use icon ship for sailing ships, boat for open boats, rider for mounted parties, wagon for horse transport, balloon for a tethered balloon, citizen for civilians. For ancient ranks choose pikeman, silver-shield, spearman, hoplite, javelineer, peltast, slinger, stone-thrower, iranian-stone-thrower, archer, sapper, stone-carrier, woodcutter, swimmer, diver, wading-foot, linked-foot, raised-kit, wading-rider, floating-pack, shield-float, spear-swimmer, castaway, unarmed-foot, sleeping-foot, armed-sleeper, shield-cover, capped-spearman, egyptian-spearman, iranian-spearman, iranian-archer, iranian-slinger, iranian-unarmed, indian-spearman, indian-archer, indian-unarmed, indian-king, indian-drummer, indian-suppliant, italic-foot, libyan-javelineer, coastal-spearman, provisioner, fire-jar, court-woman, draped-woman, disguised-woman, armoured-queen, drum-bearer, two-trumpets, cloaked-civilian, herald, olive-bearer, lancer, mounted-javelineer, mounted-sword, swordsman, axeman, mounted-infantry, mounted-family, loose-horse, pack-animal, tethered-horse, cattle, dromedary, sheep, mantled-javelineer, mantled-civilian, babylonian, iranian-rider, armoured-rider, horse-archer, indian-rider. Use regional dress only when supported. For one ancient figure per marker choose chariot, royal-chariot, attendant-chariot, royal-rider, scythed-chariot, seized-chariot, royal-team, indian-chariot, covered-cart, loose-cart, timber-team, hull-cart, sawyers, on-shield, shield-carry, fallen, bier, litter, camel-messenger, firebrand, kneeling-sword, kneeling-spear, elephant, elephant-crew, royal-elephant, loose-elephant, tower-elephant, galley, light-galley, heavy-galley, artillery-galley, merchantman, fireship, sailing-fireship, ram-barge, bridge-ship, tower-pair, engine-pair, guard-boat, screened-boat, spiked-boom, punt, dugout, hide-raft, reed-raft, workboat, ladder-bearer, siege-tower, hide-tower, wheel-screen, padded-screen, battering-ram, catapult. Keep sawyers stationary at their log and keep hide-tower, wheel-screen and padded-screen fixed in place. For modern formation symbols choose infantry, tank, artillery, transport, aircraft, warship, carrier or submarine. Omit rows and columns for these symbols. Keep altitude and depth in the notes. Give dated unit equipment as an array of objects with type, asOf, scope, optional integer count and one-based sources such as [1]. Omit unknown counts and keep equipment separate from people. Modern figures include infantry-figure, tank-figure, tank-destroyer, armoured-carrier, artillery-figure, jeep, truck, ambulance, train, fortification, radar, control, observer, barrage, fighter, bomber, heavy-bomber, transport-plane, glider, warship-figure, transport-ship, landing-craft, assault-boat, river-ferry, tank-raft, tracked-landing-vehicle and submarine-figure. Use transport for a motor transport symbol and transport-plane for powered transport aircraft. Use airfields and factories as point lists, towns as [x,z,buildingCount] and railways as lists of points. Put sides, strengthAt and fleetAt inside orderOfBattle. Use vessels on both sides with fleetAt for a comparable ship count. Name the highest field command engaged on each side. If side.name is broader, add side.command with name and sources (one-based source numbers). Show the formation directing the maneuver, such as a division. Keep smaller units in the order of battle. Give a separate label to a detachment when its independent movement matters. For major maneuvers involving several map units, orderOfBattle.maneuvers can provide a label and formations, each with name, short, units (existing IDs on one side) and sources. Group each unit at most once. Use commanders as a list of supported names on each side or unit, omitting uncertain assignments. Each unit can have children, an array of objects with name, role and offset [east,south] for mapped subdivisions. Use roster, an array of objects with only name and role, for people or groups without individual positions. Do not invent units or sources. Output only a valid .json file, no code changes.

Use the attached fictional example as a structural model. Use a unique lowercase slug, 2 sides and at least 2 scenes. Supply numeric people for each sourced headcount (side or unit), with estimate:true when approximate. Use kind for organizational descriptions such as 4 companies. Omit unsupported headcounts. Set strengthAt to the time and place for the comparison and separate:true on units outside it. Never add a parent to its own detachments. Coordinates are [east,south] in a compressed field, north up, roughly -70 to 70 horizontally and -45 to 45 vertically. Keep relative heights and crossings. Each hill or grove is [x,z,eastRadius,southRadius,height or tree count]. Roads and rivers are [width, point, point, ...], bridges [x,z,x2,z2,width], walls [x,z,x2,z2] with an optional fifth value for the scene when that section falls, farms [x,z,buildingCount]. Unit at, scene move and enter accept a place name or [x,z]. Omit at for late arrivals, use enter to place them, exit is a list of IDs. Omitted units hold. For bends use a single paths entry for that unit, e.g. {"west":[[0,-30,10],[0.5,-20,0],[0.9,0,0]]}. Start at prior endpoint. Optional watch maps present IDs to short actions. For multiple beats supply cues only, e.g. [[0,"First caption","Bridge"],[0.5,"Next caption","East bank"]]. Use seconds for duration. Optional exchange pairs show symbolic smoke. See the example for all required metadata.

`+JSON.stringify(t,null,2)}function Le({u:t,order:i,redSide:o,field:s,select:P,append:S,row:B,button:y,markEdit:e,drawForm:z,form:v,changeFigure:b,addUnit:A}){let R=i.sides.find(a=>a.units.includes(t));function j(a,h){let u=s({names:a.commanders?.join(`
`)},"names",h+" · one per line",2);u.placeholder="Leave blank if uncertain",s(a,"commandNote","Command changes or uncertainty",2),u.oninput=()=>{let C=u.value.split(`
`).map(O=>O.trim()).filter(Boolean);C.length?a.commanders=C:delete a.commanders,e()}}let K=B();s(R,"name","Side name",0,K),s(R,"label","Short label",0,K),R.command&&s(R.command,"name","Field command");let Z=i.maneuvers?.formations.find(a=>a.units.includes(t.id));Z&&S("p","Maneuver group · "+Z.name+". Edit the grouping and its sources in JSON."),i.mainFormations?.flat().some(a=>a===t.id||a?.units?.includes(t.id))&&S("p","Linked in Main formations. Edit this selection and its sources in JSON."),j(R,"Side commanders");function $(a,h){let u=B(),C=s(a,"people",h,0,u);C.type="number",C.min=1,C.max=99999999,C.placeholder="Unknown";let O=P("Count",[["exact","Reported"],["estimate","Estimate"]],a.estimate?"estimate":"exact",F=>{a.people!=null&&(a.estimate=F==="estimate"),e()},u);C.oninput=()=>{C.value===""?(delete a.people,delete a.estimate):(a.people=Number(C.value),a.estimate=O.value==="estimate"),e()}}s(i,"strengthAt","Comparison place and time").oninput=a=>{a.target.value?i.strengthAt=a.target.value:delete i.strengthAt,e()},$(R,"Side total (people)");let Q=B();s(i,"fleetAt","Vessel comparison",0,Q);let I=s(R,"vessels","Side total (vessels)",0,Q);I.type="number",I.min=1,I.max=99999,I.oninput=()=>{I.value?R.vessels=Number(I.value):delete R.vessels,e()},S("p","For a fleet comparison, describe which vessels count and enter a total for each side."),s(t,"name","Formation name"),j(t,"Unit commanders"),s(t,"short","Map label"),s(t,"kind","Formation type or company count"),P("Map figure",[["","Side default"],["citizen","Civilian"],["guard","Guard"],["swiss","Swiss"],["prussian","Prussian"],["veteran","Veteran"],["officer","Officer"],["rider","Mounted"],["wagon","Wagon train"],["balloon","Tethered balloon"],["ship","Ship"],["boat","Open boat"],...Object.entries(ue).map(([a,h])=>[a,"Ancient · "+h]),...ge.map(([a,h])=>[a,"Symbol · "+h]),...Object.entries(me)],t.icon||"",a=>b(t,a)),$(t,"Unit size (people)"),s(t,"strengthNote","Strength note"),P("Unit in side total",[["in","Included"],["out","Separate detachment"]],t.separate?"out":"in",a=>{t.separate=a==="out",e()}),S("p","Enter the inclusive side total once. Leave unknown headcounts blank."),s(t,"note","Formation notes",3),S("h3","Equipment"),S("p","Give the date and scope for each report. Leave unknown counts blank. Use source numbers from Battle.");for(let[a,h]of(t.equipment??[]).entries()){let Y=function(){O.value===""?delete h.count:h.count=O.valueAsNumber,"count"in h&&F.value==="estimate"?h.estimate=!0:delete h.estimate,e()},u=s(h,"type","Equipment type");u.dataset.entry="equipment",s(h,"asOf","Inventory date or time"),s(h,"scope","Inventory scope").placeholder="e.g. serviceable vehicles at dawn";let C=B(),O=s(h,"count","Equipment count",0,C);O.type="number",O.min=0,O.max=99999999,O.placeholder="Unknown";let F=P("Equipment precision",[["reported","Reported"],["estimate","Estimate"]],h.estimate?"estimate":"reported",Y,C);O.oninput=Y;let q=s({refs:h.sources?.join(", ")},"refs","Source numbers");q.placeholder="e.g. 1, 3",q.pattern="[ ]*[0-9]+([ ]*,[ ]*[0-9]+)*[ ]*",q.oninput=()=>{q.value.trim()?h.sources=q.value.split(",").map(Number):delete h.sources,e()},y("Remove equipment",()=>{t.equipment.splice(a,1),t.equipment.length||delete t.equipment,e(),z()})}y("Add equipment",()=>{(t.equipment??=[]).push({type:"",asOf:"",scope:""}),e(),z();let a=v.querySelectorAll('[data-entry="equipment"]');a[a.length-1].focus()}).disabled=t.equipment?.length>=40;function ee(a,h){let u=t[a]??[];for(let[O,F]of u.entries()){let Y=B();if(s(F,"name","Name",0,Y).dataset.entry=a,s(F,"role","Role or command",0,Y),y("Remove",()=>{u.splice(O,1),u.length||delete t[a],e(),z()},Y),h){let q=B();["East offset","South offset"].forEach((W,V)=>{let J=s(F.offset,V,W,0,q);J.type="number",J.min=-150,J.max=150,J.step="any",J.required=!0,J.oninput=()=>{F.offset[V]=J.valueAsNumber,e()}})}}let C=y(h?"Add mapped entry":"Add roster entry",()=>{let O={name:"",role:""};h&&(O.offset=[0,0]),(t[a]??=[]).push(O),e(),z();let F=v.querySelectorAll('input[data-entry="'+a+'"]');F[F.length-1]?.focus()});C.disabled=u.length>=(h?18:100)}S("p","Mapped entries move with this unit. Offsets give positions relative to the unit marker."),ee("children",!0),S("p","Roster entries are searchable and have no separate position or headcount."),ee("roster",!1);let _=B();i.sides.forEach((a,h)=>y(h===o?"Add red unit":"Add blue unit",()=>A(a),_))}function Pe(){let t,i,o;function s({working:P,b:S,page:B,chapter:y,unitId:e}){let z=d("#plan"),v=z.getContext("2d"),b=z.width,A=z.height,R=B==="roster",j=R?0:y,K=JSON.stringify([P.terrain,S.view,Ce(P.terrain,j)]);if(o!==K){let a=S.build(j);Te(a),t=Fe(b,A,ae(b/(S.view[5]*1.16),A/(S.view[6]*1.27)),0,xe/2,S.view[0],S.view[1],0);let h=Re(a,t);i=new ImageData(new Uint8ClampedArray(h.pixels.buffer),b,A),o=K}v.putImageData(i,0,0);let Z=S.sides.flatMap(a=>a.units).sort((a,h)=>(a.id===e)-(h.id===e)),$=(a,h)=>t.point(a,h).slice(0,2),Q=[],I=[],ee=(a,h,u,C,O=!1)=>{I.push([h-14,u-14,h+14,u+14]);let F={name:a,x:h,y:u,color:C};O?Q.unshift(F):Q.push(F)};function _({name:a,x:h,y:u,color:C}){v.font="bold 18px DM, sans-serif",v.textAlign="center";let O=ae(v.measureText(a).width+15,214),F=!C;for(let Y of F?[36,-32,66,-62]:[-25,38,-57,70,-88,103]){let q=Oe(h,O/2+3,b-O/2-3),W=u+Y,V=q-O/2,J=W-19;if(!(J<0||J+26>A||I.some(([N,ce,se,ne])=>V<se+3&&V+O>N-3&&J<ne+3&&J+26>ce-3))){F||(v.strokeStyle="#fff4d5",v.lineWidth=2,v.beginPath(),v.moveTo(h,u+Math.sign(Y)*10),v.lineTo(q,W),v.stroke()),v.fillStyle=C||"#382f28bb",v.fillRect(V,J,O,26),v.fillStyle="#fff6da",v.fillText(a,q,W,O-12),I.push([V,J,V+O,J+26]);break}}}for(let a of Z){let h=R?typeof a.at=="string"?P.places[a.at]:a.at:a.pos[j],u=a.id===e;if(u&&(d("#east").value=h?.[0]??"",d("#south").value=h?.[1]??"",d("#mapHelp").textContent=B==="features"?"Use the pointer to read coordinates, then enter them in a shape.":B==="file"?"Switch to Scenes after editing to refresh the map.":R?"Click to set the starting position. Use Scenes to add movement.":"Click to set the destination in scene "+(j+1)+". Later scenes inherit it until the unit moves again."),!h)continue;let C=a.colorIndex?"#af3029":"#204da4",O=S.story[j].paths[a.id];!R&&O&&(v.beginPath(),O.forEach(([,q,W],V)=>V?v.lineTo(...$(q,W)):v.moveTo(...$(q,W))),v.strokeStyle="#fff1c3",v.lineWidth=8,v.stroke(),v.strokeStyle=C,v.lineWidth=5,v.stroke());let[F,Y]=$(...h);if(we(a.icon))be((q,W,V,J,N)=>{v.fillStyle=N,v.fillRect(Math.round(F)-20+q*2,Math.round(Y)-14+W*2,V*2,J*2)},a.icon,a.colorIndex,u);else for(let[q,W]of[[u?14:9,"#211826"],[u?11:7,u?"#ffd151":"#fff2c9"],[6,C]])v.beginPath(),v.arc(F,Y,q,0,Se),v.fillStyle=W,v.fill();ee(ve(a,R?void 0:S.story[j]),F,Y,C,u)}Q.forEach(_);for(let[a,h,u]of S.places){let[C,O]=$(h,u);Z.some(F=>F.pos[j]&&Math.hypot(F.pos[j][0]-h,F.pos[j][1]-u)<3)||_({name:a,x:C,y:O})}}return{draw:s,get camera(){return t}}}function pe(t){return[...(t.sides??[]).flatMap(i=>i.command??[]),...t.maneuvers?.formations??[],...(t.mainFormations??[]).flat().filter(i=>i&&typeof i=="object"),...(t.deployments??[]).flatMap(i=>i.sides.flatMap(o=>[o,...o.sectors]))]}function fe(t){return new Set(pe(t).flatMap(i=>i.sources??[]))}function De(t,i){let o=t.orderOfBattle,s=i+1;if(fe(o).has(s))throw new Error("A command or deployment cites source "+s+". Update its references in JSON first.");let P=o.sides.flatMap(y=>y.units),S=P.find(y=>y.equipment?.some(e=>e.sources?.includes(s)));if(S)throw new Error("Remove the equipment reference in "+S.name+" before deleting this source.");let B=P.flatMap(y=>y.equipment??[]);for(let y of[...pe(o),...B])y.sources&&(y.sources=y.sources.map(e=>e>s?e-1:e));t.sources.splice(i,1)}function qe(t){let i=0;for(let o of pe(t.orderOfBattle)){if(!o.studies)continue;let s=o.studies.filter(P=>t.related?.includes(P));i+=o.studies.length-s.length,s.length?o.studies=s:delete o.studies}return i}function ze(t){let{deployments:i,mainFormations:o}=t.orderOfBattle;if(i?.at(-1)?.from>t.scenes.length&&i.pop(),!!o)for(let[s,P]of o.entries()){if(!P)continue;let S=P.filter(B=>!(B.from>t.scenes.length));if(!S.length){delete t.orderOfBattle.mainFormations;return}for(let B of S)B.to>t.scenes.length&&(B.to=t.scenes.length),B.sector&&!i?.some((y,e)=>y.from<=(B.to??t.scenes.length)&&(i[e+1]?.from??1/0)>(B.from??1)&&y.sides[s].sectors.some(z=>z.name===B.sector&&z.at))&&delete B.sector;o[s]=S}}var le={version:2,id:"river-crossing",name:"River Crossing",campaign:"Practice",date:"Day one",place:"River valley",overview:"A fictional exercise in following two formations across changing ground.",accuracy:"This example is fictional. Replace this note with what the evidence supports and where accounts differ.",sources:[],terrain:{hills:[[-47,-8,27,34,11],[51,25,24,27,9]],woods:[[-34,30,20,12,90],[45,-34,23,13,105],[-65,-43,26,12,80]],rivers:[[9,[-12,-130],[6,-50],[0,0],[-9,43],[4,130]]],roads:[[4,[-140,22],[-40,0],[33,0],[130,-19]]],bridges:[[-7,0,7,0,6]],farms:[[-31,-19,3],[29,16,2]]},places:{"Western hill":[-47,-8],Bridge:[0,0],"East bank":[15,0],"Eastern hill":[51,25]},scenes:[{time:"08:00",title:"The approach",why:"The river divides the field. Both groups are close to the only crossing.",caption:"Watch the blue ranks descend the hill and approach the river.",focus:"Bridge",move:{west:[-16,0]}},{time:"09:00",title:"A brief exchange",why:"The two groups are still on opposite banks.",caption:"The smoke marks an exchange across the river.",focus:"East bank",exchange:[["west","east"]]},{time:"10:00",title:"The road opens",why:"As the red brigade leaves the river, the blue division reaches the opposite bank.",caption:"Follow the red brigade back to the hill and the blue division across the bridge.",focus:"Eastern hill",move:{east:"Eastern hill",west:"East bank"}}],orderOfBattle:{strengthAt:"River crossing · 09:00",sides:[{name:"Blue army",people:1200,estimate:!0,units:[{id:"west",name:"Western division",kind:"Division",people:1200,estimate:!0,at:"Western hill",children:[{name:"First",role:"Battalion",offset:[0,-4]},{name:"Second",role:"Battalion",offset:[0,4]}],columns:4}]},{name:"Red army",people:800,estimate:!0,units:[{id:"east",name:"Eastern brigade",kind:"Brigade",people:800,estimate:!0,at:"East bank"}]}]}};var je=`<dialog class="paper" id="workshop" aria-labelledby="workTitle">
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
`;var We=`#workshop {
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
`;function Ft({atlas:t,bundled:i,compile:o,loadStudy:s,openStudy:P,closeMenus:S,onOpen:B}){let y=new Map,e,z=null,v=null,b="",A="story",R=0,j=null,K=!1,Z=Pe(),$=0,Q=0;function I(n){d("#workshop").setAttribute("aria-busy",n),d(".workBody").inert=n;for(let l of oe(".workFoot button, .workTools button"))l.disabled=n}function ee(){let n=document.createElement("style");n.textContent=We,document.head.append(n),document.body.insertAdjacentHTML("beforeend",je);for(let m of oe("#workshop [data-icon]"))m.innerHTML=he(m.dataset.icon);d("#closeWork").onclick=()=>d("#workshop").close(),d("#workshop").onclose=()=>{$++,Q++,d(".workBody").inert&&u(""),I(!1),_(),A==="file"&&(j=d("#sourcePack")?.value??j)},d("#workBase").onchange=async m=>{let p=m.target.value;if(!p||(m.target.value="",K&&!window.confirm("Replace your current draft? Export it first to keep your edits.")))return;let M=++$;I(!0),u("Loading template…");try{if(p==="starter")return F(le);let U=await s(t.find(r=>r.id===p));M===$&&F(U.pack,U.local?U.id:null)}catch{M===$&&u("Could not load that template. Select it again to retry.",!0)}finally{M===$&&I(!1)}},d("#importPack").onclick=()=>d("#filePack").click(),d("#filePack").onchange=async m=>{let p=Array.from(m.target.files||[]);if(p[0]){m.target.value="";try{if(p.reduce((g,E)=>g+E.size,0)>5*1024*1024)throw Error("Choose a smaller batch of files, up to 5 MB.");let U=[];for(let g of p)try{let E=JSON.parse(await g.text());for(let k of Array.isArray(E)?E:[E])U.push(o(k))}catch(E){throw Error(g.name+" · "+E.message)}if(!U.length)throw Error("No battles found.");if(U.length>1)return a(U);let r=U[0];if(K&&!window.confirm("Replace the unsaved draft with "+r.name+"?"))return;F(r.pack),u("Opened "+r.name+". Preview or save a copy.")}catch(U){u(U.message,!0)}}},d("#exportPack").onclick=()=>C(()=>{Y();let{pack:m}=o(e);de(m.id+".json",JSON.stringify(m,null,2),"application/json"),u("Exported a portable battle file.")}),d("#getPrompt").onclick=async()=>{let m=Ue(le);try{await navigator.clipboard.writeText(m),u("Prompt copied. Paste it into a chat and name your next battle.")}catch{de("Battle-Atlas-prompt.txt",m,"text/plain"),u("Saved a study prompt with an example file.")}},d("#savePack").onclick=()=>q(!0),d("#previewPack").onclick=()=>q(!1);for(let m of oe("#workTabs button"))m.onclick=()=>C(()=>{m.dataset.page!==A&&(Y(),A=m.dataset.page,G())});d("#editUnit").onchange=m=>{b=m.target.value,G()};for(let m of["east","south"])d("#"+m).onchange=()=>se([Number(d("#east").value),Number(d("#south").value)]);let l=d("#plan"),c=m=>{let p=l.getBoundingClientRect();return Z.camera.unproject((m.clientX-p.left)*l.width/p.width,(m.clientY-p.top)*l.height/p.height).map(Math.round)};l.onpointermove=m=>{Z.camera&&(d("#coords").textContent=c(m).join(", "))},l.onpointerleave=()=>{d("#coords").textContent="North is up"},l.onclick=m=>{Z.camera&&A!=="file"&&A!=="features"&&se(c(m))}}function _(){d("#batchReview").hidden=!0,d("#workshop").classList.remove("reviewing"),d("#saveBatch").onclick=null}function a(n){let l=new Set(t.map(M=>M.id)),c=[],m=d("#batchList");m.replaceChildren();for(let M of n){let U=l.has(M.id);l.add(M.id),U||c.push(M);let r=document.createElement("p");r.textContent=(U?"Skip duplicate · ":"")+M.name+" · "+M.campaign+" · "+M.story.length+" scenes",m.append(r)}d("#batchReview").hidden=!1,d("#workshop").classList.add("reviewing"),d("#workshop").scrollTop=0,d("#batchStatus").textContent="",d("#cancelBatch").onclick=_;let p=d("#saveBatch");p.disabled=!c.length,p.textContent="Save "+c.length+" new studies",p.onclick=()=>{try{ke(localStorage,c)}catch{d("#batchStatus").textContent="Unable to save this batch. Check storage and duplicate IDs. No changes made.";return}for(let M of c)t.push({...M,local:!0});A==="file"&&(j=null,A="story",K=!1),_(),d("#workshop").close(),P(t.find(M=>M.id===c[0].id),0),u("Collection added to Wars.")}}function h(n){S(),B(),d("#workBase").innerHTML='<option value="">New or existing battle…</option><option value="starter">New from River Crossing</option>'+t.filter(l=>l.editable!==!1&&l!==z).map(l=>'<option value="'+l.id+'">'+(l.local?"Edit ":"Copy ")+re(l.name)+"</option>").join(""),!(n&&n.id!==v&&K&&!window.confirm("Replace the unsaved draft?"))&&(n&&n.id!==v?F(n.pack,n.id):e?G():F(le),d("#workshop").showModal(),d("#workshop").scrollTop=0)}function u(n,l=!1){let c=d("#result");c.textContent=n,c.classList.toggle("error",l)}function C(n){try{n()}catch(l){u(l.message,!0)}}function O(n){let l=n.slice(0,39),c=l,m=1;for(;t.some(p=>p.id===c);)c=l+"-"+ ++m;return c}function F(n,l=null){y.clear(),e=JSON.parse(JSON.stringify(n)),v=l,!v&&t.some(c=>c.id===e.id)&&(delete e.orderOfBattle.verification,e.id=O(e.id+"-copy"),e.name=e.name.slice(0,82)+" (copy)"),A="story",R=0,j=null,K=!1,b=e.orderOfBattle.sides[0].units[0].id,u(l?"Editing a local copy. Save to update it.":"Draft only. Export a file to use it on other devices."),G()}function Y(){let n=d("#fields :invalid");if(n)throw n.reportValidity(),Error("Check the highlighted field.");if(A!=="file")return;e=o(d("#sourcePack").value).pack,j=null,R=ae(R,e.scenes.length-1),W().some(c=>c.id===b)||(b=W()[0].id),u("Valid file · "+e.scenes.length+" scenes · "+W().length+" formations")}function q(n){C(()=>{Y();let l=o(e);if(i.has(l.id))throw Error("Choose a new battle ID in Battle. Built-in studies are protected.");let c=t.find(m=>m.id===l.id&&m.local);if(c&&v!==c.id)throw Error("This ID is already saved. Use a different ID in Battle.");if(n){try{ye(localStorage,l)}catch{throw Error("Browser storage is unavailable or full. Export JSON to keep your battle.")}l.local=!0,v=l.id,K=!1}else c&&(l.id=O(l.id+"-preview"),l.name+=" (preview)");z&&(t.splice(t.indexOf(z),1),z=null),n||(z=l),n&&c?t[t.indexOf(c)]=l:t.push(l),d("#workshop").close(),P(l,n?0:R),u(n?"Saved in this browser. Export a backup for other devices.":"Preview only. Save here to keep this battle.")})}let W=()=>e.orderOfBattle.sides.flatMap(n=>n.units),V=()=>W().find(n=>n.id===b),J=()=>e.scenes[R];function N(){if(K=!0,A!=="file"&&e.orderOfBattle.verification){delete e.orderOfBattle.verification,u("Draft changed. Review the sources again before adding evidence ratings.");return}u("Unsaved changes · Preview to check the playthrough.")}function ce(n,l){let c=ie(l);if(c&&!ie(n.icon)){let m={};for(let p of["columns","rows"])p in n&&(m[p]=n[p],delete n[p]);y.set(n.id,m)}else!c&&ie(n.icon)&&y.has(n.id)&&(Object.assign(n,y.get(n.id)),y.delete(n.id));l?n.icon=l:delete n.icon,N(),ne()}function se(n){C(()=>{Y(),e=Ne(o,e,{chapter:R,unitId:b,initial:A==="roster",pos:n}),N(),G()})}async function ne(){let n=++Q,l=d("#plan");try{let c=o(e);if(c.pack.terrain?.preset&&(l.inert=!0,await s(c),n!==Q))return;Z.draw({working:e,b:c,page:A,chapter:R,unitId:b}),l.inert=!1}catch(c){if(n!==Q)return;l.inert=!0,l.getContext("2d").clearRect(0,0,l.width,l.height),u(c.message,!0)}}function G(){let n=d("#fields"),l=e.redSide??1;n.replaceChildren();for(let r of oe("#workTabs button"))r.setAttribute("aria-pressed",r.dataset.page===A);for(let r of["east","south","editUnit"])d("#"+r).disabled=["file","features"].includes(A);d("#editUnit").innerHTML=e.orderOfBattle.sides.map((r,g)=>'<optgroup label="'+re(r.name)+'">'+r.units.map(E=>'<option value="'+E.id+'">'+(g===l?"Red":"Blue")+" · "+re(E.short||E.name)+"</option>").join("")+"</optgroup>").join(""),d("#editUnit").value=b;let c=(r,g="",E=n)=>{let k=document.createElement(r);return k.textContent=g,E.append(k),k},m=()=>{let r=c("div");return r.className="workRow",r};function p(r,g,E,k=0,T=n){let L=c("label",E,T),D=c(k?"textarea":"input","",L);return k&&(D.rows=k),D.value=r[g]??"",D.oninput=()=>{!D.value&&["short","strengthNote","commandNote","note","label","kind","start","theater","review","fleetAt"].includes(g)?delete r[g]:r[g]=D.value,N()},D}function M(r,g,E=n){let k=c("button",r,E);return k.onclick=()=>C(g),k}function U(r,g,E,k,T=n){let L=c("label",r,T),D=c("span","",L);D.className="choose";let X=c("select","",D);return X.setAttribute("aria-label",r),g.forEach(([w,f])=>{let x=c("option",f,X);x.value=w}),X.value=E,X.onchange=()=>k(X.value),c("i","",D).innerHTML=he("down",16),X}if(A==="file"){let r=c("textarea");r.id="sourcePack",r.setAttribute("aria-label","Battle JSON"),r.spellcheck=!1,r.value=j??JSON.stringify(e,null,2),r.oninput=()=>{j=r.value,N()},M("Check file or import collection",()=>{let g=JSON.parse(r.value);if(Array.isArray(g)){if(!g.length)throw Error("No studies found.");if(r.value.length>5242880)throw Error("Use a batch under 5 MB.");return a(g.map(o))}Y(),G()}),c("p","Paste one battle or an array of battles here.")}else if(A==="overview"){let T=function(){E.type=k||e.start&&e.start.length<10?"text":"date",E.placeholder=k?"0334 or 0334-05":"YYYY-MM-DD",E.value=e.start?.replace(" BCE","")??""};p(e,"name","Battle name"),p(e,"id","Unique ID"),p(e,"campaign","War or campaign");let r=m();p(e,"date","Date",0,r),p(e,"place","Place",0,r);let g=m(),E=p(e,"start","Sort date",0,g),k=e.start?.endsWith(" BCE")??!1,L=E.oninput=()=>{E.value?e.start=E.value+(k?" BCE":""):delete e.start,N()};T(),U("Era",[["ce","CE"],["bce","BCE"]],k?"bce":"ce",w=>{k=w==="bce",L(),T()},g),p(e,"theater","Theater",0,g),U("Red side",e.orderOfBattle.sides.map((w,f)=>[f,w.name]),l,w=>{e.redSide=Number(w),N(),G()}),U("Story framing",[["fixed","Map view"],["fit","Fit movements to screen"]],e.fitScenes?"fit":"fixed",w=>{e.fitScenes=w==="fit",N()}),p(e,"review","For review",3);let D=p({ids:e.related?.join(", ")},"ids","Related study IDs, separated by commas");if(D.oninput=()=>{let w=D.value.split(",").map(f=>f.trim()).filter(Boolean);w.length?e.related=w:delete e.related,N()},e.orderOfBattle.deployments&&(c("p","Removing a related study also removes links to it in Deployments."),D.onchange=()=>{let w=qe(e);w&&u("Removed links from Deployments · "+w)}),Array.isArray(e.overview)?e.overview.forEach((w,f)=>p(e.overview,f,"Overview "+(f+1),3)):p(e,"overview","Overview",3),p(e,"accuracy","Reconstruction limits",3),!e.terrain?.preset){U("Ground cover",[["","Fields and pastures"],["upland","Mountain pasture and rock"],["alpine","Rock and high snow"],["snow","Snow to the valley floor"],["arid","Sand and dry ridges"],["saline","Dry salt plain"],["sandstone","Banded sandstone and desert sand"],["delta","Cultivated floodplain"],...Object.entries(Be),["urban","Urban ground"]],e.terrain?.surface??"",f=>{let x=e.terrain??={};f?x.surface=f:delete x.surface,N()}),U("Tree cover",[["","Match the ground cover"],...Object.entries(Ee)],e.terrain?.treeStyle??"",f=>{let x=e.terrain??={};f?x.treeStyle=f:delete x.treeStyle,N()}),U("Farm buildings",[["","Match the ground cover"],...Object.entries(Ae)],e.terrain?.houseStyle??"",f=>{let x=e.terrain??={};f?x.houseStyle=f:delete x.houseStyle,N()}),e.terrain?.sea&&U("Causeway edges",[["","Earth"],["mole","Stone and stakes"]],e.terrain.causewayStyle??"",f=>{f?e.terrain.causewayStyle=f:delete e.terrain.causewayStyle,N()});let w=m();U("Add map feature",[["","Choose feature"],["hills","Hill"],["woods","Grove"],["reeds","Reed bed"],["farms","Farmstead"],["mills","Windmill"],["churches","Church or chapel"],["temples","Greek temple"],["monuments","Ancient landmark"],["shelters","Camp shelter"],["shipyards","Shipyard or beached ships"],...e.terrain?.sea?[["harbourWorks","Harbour works by scene"]]:[],["bitumen","Floating asphalt"],["roads","Road"],["causeways","Raised causeway"],["causewayStages","Causeway by scene"],["siegeRamps","Siege ramp"],["wagonLines","Wagon barrier by scene"],["marshes","Marsh or wet meadow"],["floods","Temporary flooding"],["dunes","Sand dunes"],["scree","Loose rock on land"],["grain","Standing grain"],["mud","Muddy ground"],["towers","Wall tower"],["trophies","Greek field trophy"],["shrines","Sanctuaries and dedications"],["discardedArms","Discarded shields and weapons"],["coins","Coins on the ground"],["ladders","Scaling ladder"],["rockSteps","Footholds in rock"],["spikeFrames","Spiked frames or chains"],["excavations","Shaft, well or cistern"],["rivers","River"],...e.terrain?.rivers?.length?[["drained","Drained channel"]]:[],["lakes","Lake or pond"],...e.terrain?.sea||e.terrain?.lakes?.length?[["shoals","Shallow water"],["rocks","Rocks in the water"]]:[],...e.terrain?.sea||e.terrain?.rivers?.length||e.terrain?.lakes?.length?[["ice","Ice cover"]]:[],["bridges","Bridge"],["walls","Stone wall"],["gates","Gate leaf"],["hedges","Hedgerow"],["vines","Vine row"],["ditches","Drainage ditch"],["earthworks","Earthwork"],["places","Named place"]],"",f=>{if(!f)return;let x=e.terrain??={};if(f==="places"){let H=e.places??={},te="Place "+(Object.keys(H).length+1);for(;te in H;)te+="a";H[te]=[0,0]}else(x[f]??=[]).push({hills:[0,0,15,18,7],harbourWorks:[1,e.scenes.length,"cable",[0,0],[0,18]],woods:[0,0,12,9,43],reeds:[0,0,7,4,32],farms:[0,0,1],mills:[0,0],churches:[0,0],temples:[0,0,"east"],monuments:[0,0,"ishtar"],shelters:[1,e.scenes.length,0,0,"tent","south"],shipyards:[1,e.scenes.length,0,0,"north","stocks",2],bitumen:[1,e.scenes.length,0,0,5,3],roads:[4,[-80,3],[80,3]],causeways:[4,[-50,7],[-15,7],[9,1],[42,3]],siegeRamps:[1,e.scenes.length,8,[0,30,0],[0,9,4],[0,3,0]],causewayStages:[2,e.scenes.length,5,[30,0],[-12,0]],wagonLines:[1,e.scenes.length,[-20,5],[-1,5]],marshes:[[-34,1],[-14,-18],[27,-10],[34,13],[5,20],[-21,23]],floods:[2,e.scenes.length,[[-25,-8],[22,-10],[19,9],[-17,15]]],towers:[0,0,"curtain"],trophies:[e.scenes.length,0,0],coins:[e.scenes.length,e.scenes.length,-7,6],shrines:[1,e.scenes.length,12,8,"altar"],discardedArms:[e.scenes.length,e.scenes.length,4,-4,"shields"],ladders:[1,e.scenes.length,[-6,4],[-6,0],5],rockSteps:[2,[12,5],[3,-4]],spikeFrames:[1,1,[-9,4],[9,4]],excavations:[0,0,"shaft",1,2],grain:[[-20,-15],[20,-15],[20,15],[-20,15]],mud:[[-20,-8],[20,-11],[15,6],[0,10],[-20,8]],dunes:[[-35,-25],[-18,-22],[-12,5],[-16,23],[-30,27],[-27,1]],rivers:[8,[0,-80],[0,80]],ice:[x.rivers?.length?1:0,1,e.scenes.length],drained:[1,2,e.scenes.length],lakes:[[-16,0],[-8,-8],[11,-7],[16,4],[0,10],[-12,7]],shoals:[[-10,-3],[6,-6],[13,3],[0,8],[-8,4]],scree:[0,0,8,3,16],rocks:[0,0,8,3,12],bridges:[-6,3,6,3,5],walls:[-20,0,0,0],gates:[0,0,4,0,"left",2],hedges:[-20,6,0,6],vines:[-20,10,0,10],ditches:[-20,9,0,9],earthworks:[1,[-20,14],[-10,10],[0,14]]}[f]);f==="lakes"&&x.lakeLevels&&x.lakeLevels.push(0),N(),A="features",G(),n.scrollTop=n.scrollHeight},w),M("Place features",()=>{A="features",G()},w)}let X=fe(e.orderOfBattle);for(let[w,f]of e.sources.entries()){p(f,0,"Source "+(w+1)),p(f,1,"HTTPS link"),p(f,2,"What it supports");let x=M("Remove source",()=>{De(e,w),N(),G()});X.has(w+1)&&(x.disabled=!0,x.textContent="Cited in order of battle",x.title="Update command, formation or deployment references in JSON before removing this source.")}M("Add source",()=>{e.sources.push(["","",""]),N(),G(),n.scrollTop=n.scrollHeight})}else if(A==="features"){c("p","Use the map coordinates to edit each feature. Click Apply to redraw.");let r={hills:"East, south, two radii, height",reeds:"East, south, two radii and 1–150 clumps of tall reeds. Place on marshes or along the banks of the channel.",woods:"East, south, two radii, tree count and optional first scene with trees cut down.",shoals:"Outline a submerged bank in a sea or lake with at least three points.",harbourWorks:'First and last visible scenes, "cable", "chain", "trees", "stones" or "sails", then two points 3–60 units apart. For moorings start at the ship and finish at the anchor.',scree:"East, south, two radii and a count of 1–80 stones. Water, roads, walls and buildings remain clear.",rocks:"East, south, two radii and a count of 1–80 rocks. Only rocks centred in the water are drawn.",farms:"East, south, buildings and optional first scene in ruins. Use [first standing scene] or [first standing scene, first scene in ruins] to add houses later.",mills:"East, south coordinates for the windmill base",churches:"East, south coordinates for the church or chapel",shelters:'First and last scenes, east, south, "tent", "pavilion", "council", "hut" or "gallery" and optional entrance direction. A gallery runs 12 units back from its working end.',bitumen:"First and last scenes, east, south, east and south radii (1–16). Allow open water around the entire mass.",shipyards:'First and last scenes, east, south, direction towards water, "stocks", "sheds" or "beached", bays (1–8). Allow 24 units on level land by 7 per bay (4 for sheds).',monuments:'East, south and landmark. Use "ishtar" for the double gate facing north, "esagila" for the temple courts, "etemenanki" for the ruined base or "apadana" for the audience hall of Susa. At Xanthus use "harpy" for the pillar tomb or "nereid" for the colonnaded tomb. Use "apollo" for the long Doric temple at Corinth, "fountain" for the two chambers at Megara. Use "artemision" for the cutaway at Ephesus and "polias" for the Ionic porch and plan at Priene. Use "argos-hall" for the columned hall at Argos. Athens has "parthenon", "erechtheion", "hephaistos" and "dionysus". The last draws a close view of the theatre on level ground. Use "grave-lion" for the monument at Chaeronea or "burial-mound" for the tumulus. Append their first scene to show them after the fighting. Use "zeus-stoa" for the east-facing stoa in the Agora. Append a scene number to dedicate a shield there. Use "feast" for two sets of couches and tables with a clear central aisle or "andron" for a cutaway Greek dining room with an entrance on the south side. For "theatre" you may append the scene that removes the outer wall and a later scene to rebuild it.',temples:'East, south coordinates followed by the porch direction. Use "east", "west", "north" or "south".',roads:"Width, then points",causeways:"Width across the top, then points. End at each bridge approach.",siegeRamps:"First and last scenes, width, then [east, south, rise] points. Start and end at zero rise.",causewayStages:"First and last scenes, width, then points. Use a separate row for each stage.",wagonLines:"First and last scenes, then two endpoints at least three units apart.",marshes:"Outline wet ground with at least three points. The last connects to the first.",floods:"First and last flooded scenes, then an outline with at least three points. Count from one.",towers:'East, south, then "curtain" for a square stone tower, "round" for a circular one, "mudbrick" or "timber". Optional first and last standing scenes and a later scene for clearing rubble. Count from one.',grain:"Outline the crop with at least three points.",trophies:"First visible scene, east and south coordinates for a victory trophy.",coins:"First and last scenes, east and south for gold pieces on the ground. Leave three units clear on dry land.",shrines:"First and last scenes, east, south, then house, altar, pillar, wreathed, melqart or panoply. Leave six units of dry ground clear for a shrine building or the two pillars of Melqart and three for other objects.",discardedArms:"First and last scenes, east, south, then shields, weapons or spears-and-swords. Leave three units clear on dry ground.",ladders:"First and last scenes, foot and head points, then height above the ground at the head.",spikeFrames:'First and last visible scenes, then two endpoints. For iron spikes linked by chains add "chain" as the fifth value. Otherwise use timber frames on level ground.',rockSteps:"First scene, then the points at the bottom and top of the climb.",excavations:'East, south, "shaft", "well" or "cistern", first scene and completion scene. Completion opens a shaft or well and covers a cistern. Use null to keep the first state.',mud:"Outline the muddy ground with at least three points.",dunes:"Outline the sand with at least three points. Add hills to shape the ridges.",rivers:"Width, then points",ice:"River number, first scene, last scene. Count from one. Use zero for the sea and all lakes.",drained:"River number, first scene with exposed silt, last dry scene. Count from one.",lakes:"Trace the shore with at least three points. The last connects to the first.",bridges:'Two endpoints, width and optional type. Choose "timber", "stone", "steel", "arch", "bailey", "pontoon", "flooded", "ford", "scoured", "swim", "ferry", "boom", "beams", "covered", "covered-beams", "broken" or "absent". To change by scene use {"1":"broken","4":"timber"}.',gates:'Hinge east and south, free end east and south when closed, then "left" or "right" looking from the hinge. Add the first and optional last open scene. Omit both dates to leave this half shut.',walls:'Two endpoints, optional "curtain", "parapet" (a wall walk survives a breach), "mudbrick", "earth", "brick-on-stone", "revetment" (a terrace wall) or "palisade", then a breach scene or [first standing, last standing, optional clearance]',hedges:"Two endpoints, with a separate segment after each gap",vines:"Two endpoints for one row of vines. Leave gaps for roads.",ditches:"Two endpoints and optional first scene for the ditch",earthworks:"First visible scene number, then at least two points",places:"East, south, optional label height"};M("Apply and return",()=>{o(e),A="overview",G()});for(let[g,E]of Object.entries(r)){let k=g==="places"?e.places:e.terrain?.[g];if(!(!k||!Object.keys(k).length)){c("b",g),c("p",E);for(let[T,L]of Object.entries(k)){if(g==="places"){let w=p({k:T},"k","Name");w.oninput=null,w.onchange=()=>C(()=>{let f=w.value.trim();if(!f||f in k||/[<]/.test(f))throw Error("Choose a new place name.");k[f]=k[T],delete k[T];for(let x of W())x.at===T&&(x.at=f);for(let x of e.scenes){x.focus===T&&(x.focus=f);for(let H of x.cues||[])H[2]===T&&(H[2]=f);for(let H of[x.move,x.enter])for(let te in H||{})H[te]===T&&(H[te]=f)}N(),G()})}if(g==="lakes"){let w=p({level:e.terrain.lakeLevels?.[T]??0},"level","Lake height above sea level");w.type="number",w.min="0",w.max="35",w.step="any",w.oninput=()=>{let f=e.terrain.lakeLevels??=k.map(()=>0);f[T]=Number(w.value),N()}}let D=m(),X=p({v:JSON.stringify(L)},"v","Shape",0,D);X.oninput=()=>{try{k[T]=JSON.parse(X.value),X.setCustomValidity(""),N()}catch{X.setCustomValidity("Check the array."),u("Enter a valid JSON array.",!0)}},M("Remove",()=>{g==="places"?delete k[T]:k.splice(T,1);let w=e.terrain;if(g==="rivers"){let f=Number(T)+1;for(let x of["ice","drained"])if(w?.[x]){w[x]=w[x].filter(([H])=>H!==f);for(let H of w[x])H[0]>f&&H[0]--}}if(g==="rivers"||g==="lakes"){let f=g==="rivers"?"flow":"drift",x=Number(T)+1;for(let H of e.scenes)H[f]?.[0]===x?delete H[f]:H[f]?.[0]>x&&H[f][0]--}g==="lakes"&&w.lakeLevels&&(w.lakeLevels.splice(T,1),k.length||delete w.lakeLevels),w?.ice&&g==="lakes"&&!w.sea&&!k.length&&(w.ice=w.ice.filter(([f])=>f!==0)),N(),G()},D)}}}}else if(A==="roster")Le({u:V(),order:e.orderOfBattle,redSide:l,field:p,select:U,append:c,row:m,button:M,markEdit:N,drawForm:G,form:n,changeFigure:ce,addUnit:r=>{let g="unit-"+(W().length+1);for(;W().some(E=>E.id===g);)g+="a";r.units.push({id:g,name:"New formation",kind:"Formation",at:[e.orderOfBattle.sides.indexOf(r)?26:-26,20]}),b=g,N(),G()}});else{let r=J(),g=m();U("Scene",e.scenes.map((L,D)=>[D,D+1+" · "+L.title]),R,L=>{R=+L,G()},g);let E=M("Add scene",()=>{e.scenes.push({time:"Later",title:"Next event",why:"Explain why this moment mattered.",caption:"Describe what changes on the map."}),R=e.scenes.length-1,N(),G()},g);E.disabled=e.scenes.length>=32;let k=m();p(r,"time","Time",0,k);let T=p(r,"seconds","Seconds",0,k);if(T.type="number",T.min=3,T.max=180,T.placeholder="Auto",T.oninput=()=>{T.value?r.seconds=Number(T.value):delete r.seconds,N()},p(r,"title","Scene title"),r.cues?r.cues.forEach((L,D)=>p(L,1,"Caption "+(D+1),3)):(p(r,"caption","Caption",3),U("Highlight",[["","None"],...Object.keys(e.places||{}).map(L=>[L,L])],r.focus??"",L=>{L?r.focus=L:delete r.focus,N()})),p(r,"why","Why it matters",3),r.watch)for(let L in r.watch)p(r.watch,L,"Action · "+L);if(r.mapLabels)for(let L in r.mapLabels)p(r.mapLabels,L,"Map label · "+L);R===e.scenes.length-1&&R>1&&M("Remove last scene",()=>{Me(e.terrain,e.scenes.length),e.scenes.pop(),ze(e),R--,N(),G()})}n.scrollTop=0,ne()}return ee(),{open:h,get preview(){return z}}}export{Ft as createWorkshop};
