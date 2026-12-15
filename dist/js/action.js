// Project all overlays through the map camera. These graphics are illustrative
// symbols. Timing is relative to the scene so pausing and dragging are exact.
function projectRoute(cam,W,path){
 const pts=[];
 for(let i=1;i<path.length;i++){
  let a=path[i-1],b=path[i],n=max(2,Math.ceil(Math.hypot(a[1]-b[1],a[2]-b[2])/3));
  for(let j=0;j<n+(i===path.length-1);j++){
   const q=j/n,x=mix(a[1],b[1],q),z=mix(a[2],b[2],q);
   const [X,Y]=cam.point(x,z,W.terrain(x,z)+mix(a[3]||0,b[3]||0,q)+.66);
   pts.push([X,Y]);
  }
 }
 return pts
}
function routeArrow(ctx,pts,side,clock){
 if(pts.length<2)return;
 let col=side?'#d32e26':'#1d60d8',end=pts.at(-1),start=pts.at(-2),first=pts[0];
 let a=Math.atan2(end[1]-start[1],end[0]-start[0]),c=cos(a),s=sin(a);
 let k=clamp(Math.hypot(first[0]-end[0],first[1]-end[1])/55,.62,1);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 function line(width,color){
   ctx.beginPath();pts.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));
   ctx.strokeStyle=color;ctx.lineWidth=width*k;ctx.stroke()
 }
 line(8,'#23192ecc');line(6,'#fff0be');line(4.3,col);
 ctx.setLineDash([2,10]);ctx.lineDashOffset=-clock*13;line(1.7,'#fffbdf');ctx.setLineDash([]);
 ctx.translate(...end);ctx.rotate(a);ctx.scale(k,k);
 ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(-9,-7);ctx.lineTo(-6,0);ctx.lineTo(-9,7);ctx.closePath();
 ctx.strokeStyle='#392a2e';ctx.lineWidth=4;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff6cc';ctx.stroke();
 ctx.fillStyle=col;ctx.fill();ctx.restore()
}
function drawRoutes(ctx,cam,W,battle,step,phase,clock,active){
 const lesson=battle.story?.[step];if(!lesson)return;
 const busy=!active&&battle.pack?.fitScenes&&Object.keys(lesson.paths).length>5;
 for(let [i,side] of battle.sides.entries())for(let u of side.units){
  const path=lesson.paths[u.id];if(!path||active&&active!==u.id)continue;
  // For the two return movements, change the arrow at the turning point.
  let reversed=path.length===4&&path[1][1]===path[2][1]&&path[1][2]===path[2][2];
  const run=reversed?(phase<path[2][0]?path.slice(0,2):path.slice(2)):path;
  if(phase<path[0][0]-.16)continue;
  ctx.globalAlpha=phase>path.at(-1)[0]?.35:.98;
  if(busy&&!lesson.keys.some(([id])=>id===u.id))ctx.globalAlpha*=.48;
  routeArrow(ctx,projectRoute(cam,W,run),i,clock);
 }
 ctx.globalAlpha=1
}
const gunColors={d:'#211d2c',m:'#41405a',s:'#8b91a1',g:'#ffcf6f',b:'#aa5f28',t:'#75402b',y:'#f1ac3f'};
const gunPixels=[
 '                   dddd',
 '                dddgggd',
 '            ddddsssgyyd',
 '        ddddssmmmmmbbbd',
 '       dgsmmmmmddddddd',
 '       dgmmdddddddd',
 '    dddddddtyyyybd',
 '   dyyyyybdgdddddgdd',
 ' ddbttttddgdttbttdgd',
 'dyyyyybddydbgygybdyd',
 'dttttdddydttdgdtbdyd',
 ' dddd  ddydbgygybdyd',
 '        ddgdttbttdgd',
 '          dgdddddgdd',
 '           dyyyyyd',
 '            ddddd'
];
// Clear silhouettes remain legible at field scale, including on a small screen.
function cannon(ctx,u,v,k,flip,side){
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 ctx.save();ctx.translate(round(u),round(v));ctx.scale(flip?-k:k,k);
 rect(-11,-2,24,3,'#30203077');rect(-9,1,19,1,'#30203044');
 rect(-8,-11,6,4,'#211d2c');rect(-7,-10,4,2,side?'#ed493c':'#2f76ff');
 for(let i=0;i<gunPixels.length;i++){
  const row=gunPixels[i];
  for(let x=0;x<row.length;x++){
   let v=row[x];if(!gunColors[v])continue;
   let j=x+1;while(row[j]===v)j++;
   rect(x-11,i-15,j-x,1,gunColors[v]);x=j-1
  }
 }
 ctx.restore()
}
function particles(ctx,x,y,age,size,seed,kind){
 if(age<0||age>=1)return;
 let r=randomSource(5317+seed*259);
 let cross=(a,b,l,c)=>{
   ctx.fillStyle=c;let s=max(1,round(l));
   ctx.fillRect(round(a-s),round(b-s*.51),2*s,s);
   ctx.fillRect(round(a-.52*s),round(b-s),s,s*2)
 };
 let heavy=kind==='blast',dust=kind==='dirt';
 let amplitude=heavy?2.25:dust?.88:1;
 if(age<.22){
   let t=age/.22,d=size*amplitude*(1-t*.75);
   ctx.globalAlpha=1-t*t;
   cross(x,y,d*1.55,'#882c1d');cross(x,y,d*1.28,'#ff6c22');cross(x,y,d*.94,'#ffc631');cross(x,y,d*.5,'#fff6bd');
   for(let i=0;i<7;i++){
    let s=i*TAU/7+.37,b=(1+t)*size*amplitude*(1+r()*.63);
    cross(x+cos(s)*b,y+sin(s)*b,1.2,'#ffdc61')
   }
 }
 r=randomSource(9234+17*seed);
 for(let i=0;i<(heavy?36:17);i++){
  let a=age-r()*.12,u=r()-.5,v=r()-.5,k=r(),ink=r();
  if(a<=0||a>.92)continue;
  let b=size*amplitude,drift=(u*4*a-a*a*2.8)*b,up=(v*2.7-4.2-k)*b*a;
  let color=dust?(ink>.48?'#e4bf83':'#8f6646'):heavy?(ink>.5?'#393444':'#8a7667'):(ink>.46?'#fffbed':'#b7a599');
  ctx.globalAlpha=min(1,a*9)*(.96-a*.91);
  cross(x+drift,y+up,(.27+k*.55+a*.49)*b,color)
 }
 ctx.globalAlpha=1
}
function drawBattle(ctx,cam,base,actors,clock,motion=true,showFire=true){
 const S=cam.scale;
 for(let [j,g] of (actors.guns||[]).entries()){
  const [u,v,d]=cam.point(g.x,g.z,g.h);
  if(u< -50||u>base.w+50||v< -50||v>base.h+50)continue;
  const index=clamp(round(v),0,base.h-1)*base.w+clamp(round(u),0,base.w-1);
  if(base.depth[index]-d>5&&!g.small)continue;
  const [tx,ty]=cam.point(...g.target);
  const flip=g.facing?cam.c*g.facing[0]+cam.s*g.facing[1]<0:tx<u;
  const k=clamp(S*.365,1.08,2.5),x=u+(g.small?0:(flip?-11:11)*k),y=v-(g.small?0:12*k);
  if(!g.small)cannon(ctx,u,v,k,flip,g.side);
  if(!g.firing||!showFire)continue;
  const cycle=3.15,delay=j*1.18+.13,tm=motion?(clock+delay)%cycle:(j%2?.93:.72);
  const t=tm/(g.small?.46:1.12),power=g.small?4.1:7.25*k;
  // A warm dotted trail distinguishes a cannon exchange from a marching route.
  if(motion&&t<1.17){
    for(let m=13;m>=0;m--){
      const q=t-m*.023;if(q<0||q>1)continue;
      let X=round(mix(x,tx,q)),Y=round(mix(y,ty,q)-sin(q*PI)*(g.small?4:14*k));
      ctx.globalAlpha=(14-m)*.071;
      let a=m<2?3:m<7?2:1;
      ctx.fillStyle='#aa3810';ctx.fillRect(X-a,Y-a,2*a+1,2*a+1);
      ctx.fillStyle=m?'#ffb638':'#fffed9';ctx.fillRect(X-a+1,Y-a+1,a*2-1,a*2-1)
    }
    ctx.globalAlpha=1
  }
  particles(ctx,x,y,tm/3.13,power,j,'smoke');
  particles(ctx,tx,ty,(tm-(g.small?.46:1.12))/1.81,power*.98,j+20,'dirt')
 }
 if(actors.blast&&showFire){
   const [x,y]=cam.point(...actors.blast);
   let a=(clock-2.55)/8.5;
   particles(ctx,x,y,motion?a:a>=0&&a<=1?.52:2,clamp(2.4*S,6,18),42,'blast');
 }
}
