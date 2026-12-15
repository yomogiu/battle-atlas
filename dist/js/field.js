// Terrain motifs in atlas coordinates. Each field is generated once per visit.
// Explicit landforms take precedence over procedural field and tree decoration.
let fieldPalette;
function makeField(spec){
 fieldPalette ??= ['#a4b951','#a3b05c','#c5bc70','#8fa555','#a6bb6b','#cfa65f','#c9b664','#a9b962','#cba564','#8aa651'].map(c=>noise(c,31,1775));
 const W=new Landscape(spec.seed??1775),r=W.r;
 const hills=spec.hills||[],rivers=spec.rivers||[],roads=spec.roads||[],bridges=spec.bridges||[];
 const H=W.terrain=(x,z)=>{
   let y=.1;
   for(const [a,b,rx,rz,h] of hills)y+=h*Math.exp(-(((x-a)/rx)**2+((z-b)/rz)**2));
   return y
 };
 W.hasRelief=hills.length>0;
 // A fine central mesh and coarse apron keep off-axis views covered.
 const tile=(a,b,c,d,m,dy=0)=>{
   const p=[a,b,c,d].map(([x,z])=>[x,z,H(x,z)+dy]);
   const uv=p.flatMap(([x,z])=>[x/15,z/15]);
   W.face(p.slice(0,3),m,uv.slice(0,6));
   W.face([p[0],p[2],p[3]],m,[...uv.slice(0,2),...uv.slice(4)])
 };
 W.ground(-1400,-1400,2800,2800,-45,spec.sea?water:grass,150,150);
 const plots=new Map();
 function plot(x,z){
   if(spec.sea){
     let distance=Infinity;
     for(const [a,b,w,d] of spec.islands||[])distance=min(distance,(Math.hypot((x-a)/w,(z-b)/d)-1)*min(w,d));
     return distance>0?water:distance> -3?sand:grass
   }
   const k=floor(x/20)+':'+floor(z/16);
   if(!plots.has(k))plots.set(k,r()<.31?grass:W.pick(fieldPalette));
   return plots.get(k)
 }
 const stops=[];
 for(let i=-460;i<460;i+=i< -120||i>=120?10:2.5)stops.push(i);
 for(let i=1;i<stops.length;i++)for(let j=1;j<stops.length;j++){
   const x=stops[i-1],z=stops[j-1],u=stops[i],v=stops[j];
   tile([x,z],[u,z],[u,v],[x,v],spec.sea?plot((x+u)/2,(z+v)/2):plot(x,z));
 }
 // Joined strips share the bisector at bends. Split their width on slopes.
 function strip([width,...points],mat,lift){
   const normals=points.slice(1).map(([x,z],i)=>{
     const dx=x-points[i][0],dz=z-points[i][1],d=Math.hypot(dx,dz);
     return [-dz/d,dx/d]
   });
   const spans=points.map(([x,z],i)=>{
     const a=normals[i-1]||normals[0],b=normals[i]||a;
     const k=width*.5/max(.55,1+a[0]*b[0]+a[1]*b[1]);
     return [x,z,k*(a[0]+b[0]),k*(a[1]+b[1])]
   });
   for(let i=1;i<spans.length;i++){
     const a=spans[i-1],b=spans[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
     const m=Math.ceil(width/2.5);
     const P=(t,k)=>[0,1].map(j=>mix(a[j],b[j],t/n)+(2*k/m-1)*mix(a[j+2],b[j+2],t/n));
     for(let t=0;t<n;t++)for(let k=0;k<m;k++)tile(P(t,k),P(t+1,k),P(t+1,k+1),P(t,k+1),mat,lift)
   }
 }
 for(let road of roads)strip(road,sand,.19);
 for(let river of rivers){strip([river[0]+2.5,...river.slice(1)],shadeGrass,.26);strip(river,water,.36)}
 // Timber plank bridges, regularly spaced posts and dark cap rails.
 for(let [x,z,u,v,w] of bridges){
   const dx=u-x,dz=v-z,d=Math.hypot(dx,dz),n=Math.ceil(d/.95),h=max(H(x,z),H(u,v))+.69;
   const P=(t,k)=>[x+t*dx+k*dz/d,z+t*dz-k*dx/d];
   W.rod(x,z,u,v,w,.04,h,'#704532');
   for(let j=0;j<n;j++)W.rod(...P((j+.5)/n,-w/2),...P((j+.5)/n,w/2),d/n*.92,h,h+.1,'#a27751',j%3?'#c59761':'#deb580');
   for(let sign of [-1,1]){
     const a=sign*(w/2-.2);
     W.rod(...P(0,a),...P(1,a),.3,h+1,h+1.3,'#845337','#e3b979');
     for(let i=0;i<=6;i++){const [xx,zz]=P(i/6,a);W.block(xx-.21,zz-.21,.42,.42,-.4,h+1.52,'#754331','#daa66b')}
   }
 }
 for(const [x,z,u,v] of spec.walls||[]){
   const n=Math.ceil(Math.hypot(x-u,z-v)/1.8);
   for(let i=0;i<n;i++){
     let a=mix(x,u,i/n),b=mix(z,v,i/n),h=H(a,b);
     W.rod(a,b,mix(x,u,(i+1)/n),mix(z,v,(i+1)/n),.83,h-.6,h+1.22+r()*.33,limestone,cap)
   }
 }
 // Decorative trees and buildings must not occupy a channel or a ship track.
 function dry(x,z,margin){
   if(spec.sea&&!spec.islands?.some(([a,b,w,d])=>
     (1-Math.hypot((x-a)/w,(z-b)/d))*min(w,d)>margin))return false;
   for(const channel of rivers){
     for(let i=2;i<channel.length;i++){
       const [a,b]=channel[i-1],[u,v]=channel[i],dx=u-a,dz=v-b;
       const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
       if(Math.hypot(x-a-t*dx,z-b-t*dz)<channel[0]/2+margin)return false
     }
   }
   return true
 }
 for(const [x,z,w,d,n] of spec.woods||[]){
   for(let i=0;i<n;i++){
     const a=TAU*r(),b=sqrt(r()),u=x+w*cos(a)*b,v=z+d*sin(a)*b,size=2.9+r()*4.8;
     if(dry(u,v,1))W.tree(u,v,size)
   }
 }
 for(const [x,z,count=1] of spec.farms||[]){
   for(let j=0;j<count;j++){
     const a=x+(j%3)*10,b=z+floor(j/3)*9,h=H(a,b);
     if(!dry(a,b,4.4))continue;
     W.block(a-3.5,b-2.6,7,5.2,h-4,h+.05,'#887266');
     house(W,a-3.5,b-2.6,7,5.2,j?1:2,h,j%2===1?6:2,false);
     if(dry(a+4.6,b-2.9,1))W.tree(a+4.6,b-2.9,4+r()*2)
   }
 }
 return W
}
