// All figures are sampled from the same scene clock, including during seeks.
// A fixed seed keeps each individual in the same place within its formation.
function transit(path,t){
 let i=1;
 while(i<path.length-1&&path[i][0]<t)i++;
 const [a,x,z,h=0]=path[i-1],[b,u,v,k=0]=path[i];
 const p=clamp((t-a)/(b-a),0,1);
 return [mix(x,u,p),mix(z,v,p),mix(h,k,p)]
}
function positionAt(W,battle,step,u,t){
 let pos=u.pos[step];if(!pos)return null;
 const path=battle.story?.[step].paths[u.id];
 let [x,z,h]=path?transit(path,t):pos;
 return [x,z,path?W.terrain(x,z)+h:(h??W.terrain(x,z))]
}
function parisActors(W,step,battle,t=1,geometry=true){
  const r=randomSource(14),figures=[],flags=[],guns=[],clouds=[...W.smoke];
  const scene=battle.story[step],opened=scene.gateAt===undefined||t>=scene.gateAt;
  const add=(x,z,h,icon,id,walking=false,scale=1)=>figures.push({x,z,h,icon,id,seed:r(),walking,scale});
  const group=(x,z,w,d,count,icon='citizen',id='crowd',h=.2)=>{
    for(let i=0;i<count;i++)add(x+(r()-.5)*w,z+(r()-.5)*d,h,icon,id)
  };
  // Street, passage, outer bridge, court, causeway and inner court form one route.
  const lane=[[0,-51,-54],[114,-51,60],[124,-47,70],[166,-5,70],[173,0,65],[198,0,40],[221,0,17]];
  const foot=(d,dx,dz)=>{
    const [x,z]=transit(lane,d);
    if(d<123)return [x+dx,z+dz*.35,.2];
    if(d<171)return [x+dx*.35,z+dz*(d>141&&d<158?.56:1),.54];
    return [x+dx*.6,z+dz*.35,d>203?.7:.43]
  };
  const travel=(a,b,t)=>mix(a,b,clamp(t,0,1));
  const leading=[81,141,171,126,142,220];
  const start=step===0?26:leading[step-1];
  let progress=step===2?(t-.16)/.73:step===3?t/.82:step===5?t/.88:t/.81;
  const front=travel(start,leading[step],progress);
  for(let i=0;i<151;i++){
    let fraction=r(),jitter=r()*2-1,offset=r()*2-1;
    let d=front*(1-fraction**1.5);
    if(i>75&&step===0&&i>75+floor(progress*80)){r();continue}
    if(step===3&&i%7===0)d=start*(1-fraction**1.5);
    if(step===4&&i%7===0)d=171*(1-fraction**1.5);
    const [x,z,h]=foot(d,jitter*4.6,offset*4.1);
    add(x,z,h,'citizen','crowd',progress>=0&&progress<1,.92)
  }
  for(let f of [.39,.87]){const [x,z,h]=foot(front*f,-1,1);flags.push({x,z,h,style:'paris',size:.72})}
  if(step===1)group(0,7,4,5,3,'citizen','crowd',.6);
  if(step>=4){
    const g=step===4?travel(68,173,t/.68):travel(173,196,(t-.13)/.53);
    for(let i=0;i<17;i++){
      const [x,z,h]=foot(g-floor(i/3)*2.18,(i%3-1)*2.37,(i%3-1)*2.3);
      add(x,z,h,'guard','guards',g<173||step===5&&g<196);
    }
    const [x,z,h]=foot(g-1,0,0);flags.push({x,z,h,style:'guards',size:.9});
    for(let i=0;i<2;i++){
      let [X,Z,H]=foot(min(g,173)-i*4.7,-2.3,-2.35);
      guns.push({x:X,z:Z,h:H,side:0,target:[0,38,3.8],firing:step===4&&t>.63,facing:g<122?[0,1]:g<163?[1,0]:[0,-1]})
    }
  }
  if(step<5||t<.39){
    for(let [x,z] of [[-14,-33],[-14,-11],[-14,11],[-14,33],[13,33],[18,9],[18,-9],[13,-33]]){
      for(let i=0;i<4;i++)add(x+cos(i*PI/2+.6)*4.2,z+sin(i*PI/2+.6)*4.2,20.5,'veteran','veterans')
    }
    for(let j=-2;j<=2;j++)add(j*1.63,29,1,'swiss','swiss');
    for(let j=0;j<6;j++)add(8,22-j*3,.55,'swiss','swiss');
  }else{
    group(-7,0,3,10,7,'veteran','veterans',.7);group(8,16,3,12,6,'swiss','swiss',.7);
    flags.push({x:-14,z:-33,h:22,style:'paris',size:1.17})
  }
  // Static geometry is rebuilt only when a bridge changes state.
  if(geometry){
    const plank=bricks('#986039',32,32,32,4,34);
    if(step<2||step===2&&!opened)W.block(-19.55,67,1,7,.17,5.45,plank);
    else W.block(-24.2,67,7.4,7,.15,.36,plank);
    if(step<5||!opened){
      W.block(-3.5,37.2,7,.45,.1,6.4,plank,'#452e22');
      for(let y of [1.4,4.9])W.block(-3.55,37.67,7.1,.25,y,y+.32,'#433335')
    }else W.block(-3.4,35.6,6.8,5.6,.12,.26,plank);
  }
  // Non-interactive cues for the exchange around the gate.
  if(step===3||step===4){
    guns.push({x:-3,z:37,h:4,side:1,small:true,target:[-7,69,1],firing:true},
              {x:3,z:37,h:6,side:1,small:true,target:[0,64,1],firing:true},
              {x:-10,z:69,h:2,side:0,small:true,target:[-2,37,5],firing:true})
  }
  return {figures,flags:[...(step<5||t<.39?W.flags:[]),...flags],clouds,guns}
}
const uniforms={guard:'#254894',swiss:'#c7352b',veteran:'#244875',prussian:'#293853',officer:'#253b6a'};
const people=['#e7c298','#c94026','#2056ad','#995335','#4e758e','#f8e5b8','#694649','#245f80'];
function paintShip(pixel,side,selected=false,icon='ship'){
  const ink='#392938',stripe=side?'#ce3224':'#234bac';
  if(icon==='boat'){
    // Open boats share the pennant of the ship or shore party they serve.
    pixel(3,4,1,10,ink);pixel(4,4,6,3,stripe);pixel(4,7,5,1,'#fff3ce');
    for(const x of [6,10,14]){
      pixel(x-1,9,3,5,ink);pixel(x,10,1,2,'#f8d39e');pixel(x-1,12,3,2,'#fff3ce')
    }
    pixel(1,13,18,2,ink);pixel(2,15,16,2,ink);pixel(4,17,12,2,ink);
    pixel(2,14,16,1,'#c4823c');pixel(4,15,12,2,stripe);pixel(6,17,8,1,'#ca945a');
    pixel(1,19,18,1,selected?'#ffe34c':'#bce5db');return
  }
  pixel(1,15,18,2,ink);pixel(3,17,14,2,ink);
  pixel(2,15,16,1,'#c4823c');pixel(4,17,12,1,stripe);
  for(const x of [5,11,16]){
    const y=x===11?1:4;
    pixel(x,y,1,14-y,ink);pixel(x-3,y+3,6,1,ink);
    pixel(x-2,y+4,4,9-y,'#fff3ce');pixel(x-3,10,1,3,'#e1be85');
    pixel(x-2,13,4,1,'#bb864b')
  }
  pixel(11,1,6,2,stripe);pixel(0,13,3,1,ink);pixel(2,14,2,1,ink);
  pixel(1,19,18,1,selected?'#ffe34c':'#bce5db')
}
// Side-on miniature shared by the map and the roster. The coat follows the
// atlas color key. Each pair of diagonal legs moves together at a trot.
function paintRider(pixel,side,selected=false,stride=0){
  const ink='#2d202b',coat=side?'#c83827':'#285aca',body='#a45c35',light='#db9154';
  const step=round(stride),bob=round(abs(stride));
  const block=(x,y,w,h,c)=>pixel(x,y-bob,w,h,c);
  pixel(2,18,15,1,selected?'#ffe252':'#3e302a99');
  for(const [x,d] of [[4,-1],[6,1],[12,1],[14,-1]]){
    pixel(x,14-bob,2,3+bob,ink);
    pixel(x+d*step,16,2,2,ink);
    pixel(x+d*step,17,2,1,'#734331')
  }
  block(1,11,3,4,ink);block(0,13,2,4,ink);
  block(3,9,11,7,ink);block(2,10,14,5,ink);
  block(3,11,12,3,body);block(4,10,10,1,light);block(4,14,10,1,'#773c2a');
  block(12,7,5,5,ink);block(13,5,4,4,ink);block(14,4,1,2,ink);block(16,4,1,2,ink);
  block(16,7,3,4,ink);block(18,8,2,3,ink);
  block(13,8,3,5,body);block(14,6,2,3,light);block(16,8,2,2,body);
  block(15,7,1,1,ink);block(17,8,1,2,'#f6cf7c');
  block(5,9,7,4,ink);block(6,10,5,2,coat);block(6,12,5,1,'#f5c66c');
  block(6,2,5,8,ink);block(7,2,3,3,'#ffbd7e');block(6,5,4,1,'#f6e7c6');
  block(6,6,4,3,coat);block(9,7,4,1,ink);block(9,7,2,1,coat);block(12,7,1,1,'#ffe0a0');
  block(8,9,3,1,'#f6e7c6');block(9,10,2,4,ink);block(10,13,2,1,ink);
  block(6,1,5,2,ink);block(5,2,7,1,ink);block(6,1,1,1,'#ffcf60')
}
// Use the most recent moving leg so a pause, a seek or a turn of the map
// keeps the same bearing. Stationary units have no recorded bearing.
function riderDirection(battle,step,id,t){
  for(let i=step;i>=0;i--){
    const path=battle.story[i].paths[id];
    if(!path)continue;
    for(let j=path.length-1;j>0;j--){
      const [at,x,z]=path[j-1],[,u,v]=path[j];
      if(i===step&&at>t||u===x&&v===z)continue;
      return [u-x,v-z]
    }
  }
}
// Keep crowded anchorages legible, including fleets of individually selectable ships.
function shipScale(scale,figure,actors){
  const k=clamp(scale*.295*figure.scale,.42,3.5);
  return figure.squadron||actors.shipCount>10?max(.51,k*1.13):max(.7,k*1.7)
}
function drawActors(ctx,base,cam,actors,time,active,hover,showTroops,showEffects,child=-1){
  const {w,h,depth}=base,S=cam.scale;
  const rect=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(round(x),round(y),max(1,round(a)),max(1,round(b)))};
  const show=(p,d)=>p[0]>-40&&p[0]<w+40&&p[1]>-40&&p[1]<h+80&&(depth[clamp(round(p[0]),0,w-1)+clamp(round(p[1]),0,h-1)*w]<p[2]+d);
  if(showTroops){
    for(let f of actors.figures){
      const {x,z,h,icon,id,seed}=f;
      let p=cam.point(x,z,h),y=p[1],u=p[0],k=clamp(S*.295*(f.scale||1),.42,3.5);
      f.screen=[u,y-5*k];f.visible=show(p,2.5)||show(cam.point(x,z,h+2.45),1.2);
      if(!f.visible)continue;
      let selected=(hover||active)===id&&(child===-1||child===f.sub);
      if(active&&!selected)ctx.globalAlpha=.46;
      if(icon==='rider'){
        const bearing=f.direction?f.direction[0]*cam.c+f.direction[1]*cam.s:0;
        const left=abs(bearing)<.01?!!f.side:bearing<0;
        const trot=f.walking&&showEffects?sin(time*12+seed*6):0;
        k=max(.58,k);
        f.screen=[u,y-8*k];
        paintRider((a,b,c,d,color)=>rect(u+(left?10-a-c:a-10)*k,y+(b-18)*k,c*k,d*k,color),f.side,selected,trot);
        ctx.globalAlpha=1;
        continue
      }
      if(BattleKit.isVessel(icon)){
        // Match the pixel miniature in the roster. Pennants indicate the atlas side.
        k=shipScale(S,f,actors);
        f.screen=[u,y-7*k];
        paintShip((a,b,c,d,color)=>rect(u+(a-10)*k,y+(b-19)*k,c*k,d*k,color),f.side,selected,icon);
        ctx.globalAlpha=1;
        continue
      }
      rect(u-k*3,y-k,7*k,2*k,selected?'#ffda62':'#3e302aa6');
      let civilian=icon==='citizen',jacket=uniforms[icon]||people[floor(seed*people.length)];
      let hat=civilian?(seed<.45?'#ad281c':seed>.87?'#ebc292':'#422831'):'#211f32';
      let stride=f.walking&&showEffects?sin(time*12+seed*6):0;
      let Y=round(y-11*k-abs(stride)*k*.9-(sin(time*2+seed*13)>.76?.5:0));
      const R=(a,b,c,d,color)=>rect(u+(a-3)*k,Y+b*k,c*k,d*k,color);
      R(1,4,5,5,'#322633');R(1-stride,9,2,2,'#241f32');R(4+stride,9,2,2,'#2b2431');
      R(1,5,4,3,jacket);R(2,5,1,3,'#f4deaf');R(1,7,4,1,civilian?jacket:'#e7c69d');
      R(1,1,5,4,'#33253a');R(2,2,3,3,'#ef9d5f');R(2,2,1,2,'#ffda96');
      R(1,0,4,2,hat);R(0,1,6,1,hat);
      if(!civilian){R(0,0,1,1,'#ffe0a0');R(4,0,1,1,'#e54a38')}
      if(selected)R(1,-2,4,1,'#ffdb44');
      ctx.globalAlpha=1;
    }
    for(let {x,z,h,style,size} of actors.flags){
      let p=cam.point(x,z,h);if(!show(p,3.5))continue;
      let X=round(p[0]),Y=round(p[1]),l=S*size,high=round(Y-l*9.6),width=round(6.15*l);
      rect(X-1,high,2,9.6*l,'#392a2c');rect(X,high,1,9.6*l,'#c68b44');rect(X-1,high-2,3,3,'#ffce44');
      for(let i=1;i<=width;i++){
        let t=i/width,d=round(l*(.29*sin(t*6-time*2.6)+.16*t)),top=high+d+1,hei=round(3.83*l);
        let col=style==='blue'?'#2b59b6':style==='red'?'#d5422d':style==='king'?'#fff2cf':style==='eagle'?'#f2e6c3':style==='france'?(t<.34?'#2053b4':t<.66?'#fff6d9':'#d53921'):style==='guards'?'#17429a':t<.5?'#1847ad':'#e12a1b';
        rect(X+i,top,1,hei+2,'#5b4038');rect(X+i,top+1,1,hei,col);
        if(style==='king'||style==='eagle'){
          let k=(t*17)|0,pattern=['00000000100000000','00000001110000000','00000100100100000','00001110101110000','00001011111010000','00000001110000000','00000011111000000','00000000100000000'];
          for(let j=0;j<8;j++)if(pattern[j][k]==='1')rect(X+i,top+1+(j+1)*hei/10,1,Math.ceil(hei/10),style==='king'?'#cb8715':'#201a2b')
        }
        if(style==='guards'){rect(X+i,top+hei*.41,1,hei*.22,'#fff7dc');if(abs(t-.5)<.08)rect(X+i,top,1,hei,'#fff7dc')}
        if(t>.58&&t<.74)rect(X+i,top+1,1,hei,'#3013402b');
      }
    }
  }
  if(showEffects)for(let {x,z,h,big} of actors.clouds){
    let p=cam.point(x,z,h);if(!show(p,3))continue;
    for(let i=0;i<(big?12:6);i++){
      let q=(i/(big?12:6)+time*.108+abs(x+z)*.37)%1,l=S*(big?1.28:.78);
      ctx.globalAlpha=(1-q)*.43;
      let a=p[0]-q*q*l*6+sin(q*7+x)*l,b=p[1]-q*l*10;
      rect(a,b,(2+q)*l,(1+q)*l,'#f8e9ce');rect(a+l*.5,b-.6*l,(1+q)*l,2*l,'#ffefd9')
    }
  }
  ctx.globalAlpha=1;
}

// Generic formation and animated symbol sampler. There are no battle IDs or dates here.
function fieldActors(W,step,battle,t=1){
 const figures=[],flags=[],guns=[],clouds=[...W.smoke],r=randomSource(20);
 const scene=battle.story[step],points=new Map();
 let shipCount=0;
 for(const [side,army] of battle.sides.entries())for(let u of army.units){
   const pos=positionAt(W,battle,step,u,t);if(!pos)continue;
   const [x,z,h]=pos,path=scene.paths[u.id];
   points.set(u.id,{side,x,z,h});
   const walking=path?.some(([at,x,z],i)=>i>0&&t>=path[i-1][0]&&t<at&&
     (x!==path[i-1][1]||z!==path[i-1][2]));
   const scatter=scene.scatter?.[0]===u.id,trim=scene.trim?.[0]===u.id;
   const parts=u.children||[['','',0,0]];
   const vessel=BattleKit.isVessel(u.icon),rider=u.icon==='rider';
   const direction=rider?riderDirection(battle,step,u.id,t):undefined;
   if(vessel)shipCount+=parts.length;
   for(let [sub,[,,i,j]] of parts.entries()){
     for(let row=0;row<u.rows;row++)for(let col=0;col<u.columns;col++){
       if(trim&&sub===scene.trim[1]&&col>=scene.trim[2])continue;
       let X=x+i+(row-(u.rows-1)*.5)*(rider?4.5:2.2),Z=z+j+(col-(u.columns-1)*.5)*(rider?3:1.99);
       if(scatter){
         const [a,b]=u.pos[step];
         if(sub===scene.scatter[1]){X-=x-a;Z-=z-b}
         else {X+=(x-a)*.66*(r()-.5);Z+=(x-a)*.7*(r()-.5)}
       }
       figures.push({x:X,z:Z,h:W.terrain(X,Z)+.27+(h-W.terrain(x,z)),seed:r(),side,icon:u.icon,id:u.id,scale:.73,sub,walking,direction,squadron:vessel&&parts.length>1})
     }
   }
   if(army.flag!=='none'&&!vessel&&u.icon!=='citizen')flags.push({x,z,h,style:army.flag,size:.83});
 }
 for(const [x,z] of scene.smoke||[])clouds.push({x,z,h:W.terrain(x,z)+2,big:true});
 const quiet=scene.lull&&t>scene.lull[0]&&t<scene.lull[1];
 for(let i=0;i<scene.visibleSymbols;i++){
   let [side,x,z,u,v]=battle.symbols[i];
   if(scene.follow){
     const [id,ox,oz]=scene.follow,p=points.get(id);
     if(p.side===side){x+=p.x-ox;z+=p.z-oz}
   }
   const firing=!quiet&&(scene.flashes==='all'||!!scene.flashes?.some(([j,a,b])=>j===i&&(a===0||t>a)&&(b===1||t<b)));
   guns.push({x,z,side,h:W.terrain(x,z)+.3,target:[u,v,W.terrain(u,v)+1.4],firing})
 }
 for(let [a,b,mode,reply=0] of scene.exchange||[]){
   const small=mode!=='cannon';
   for(const [source,other] of [[a,b],[b,a]]){
     const p=points.get(source),q=points.get(other);
     for(let i=0;i<(small?3:1);i++){
       const x=p.x+(q.x>p.x?1:-1)*(small?2.4:5),z=p.z+(small?2.1*(i-1):0);
       guns.push({side:p.side,x,z,h:W.terrain(x,z)+(small?1.9:.25),target:[q.x,q.z+(1-i)*1.7,q.h+1.5],small,firing:!quiet&&(source===a||t>=reply)})
     }
   }
 }
 return {figures,flags,clouds,guns,shipCount,blast:scene.blast?[...scene.blast,W.terrain(...scene.blast)+1]:null,weather:scene.mist??0}
}
