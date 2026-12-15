// Small, repeatable pixel tiles, drawn with a limited palette.
const artRand=randomSource(1743);
function bricks(base,w=96,h=96,m=8,n=4,gap=17,baseShade=0) {
  return texture(w,h,R=>{
    for(let y=0;y<h;y+=n){
      let off=y/n%2?m/2:0;
      for(let x=-off;x<w;x+=m){
        let c=tint(base,(artRand()-.5)*23-(y/h)**5*baseShade);
        R(x,y,m,n,tint(c,-gap)); R(x+1,y,m-1,n-1,c);
        if(artRand()<.43)R(x+1,y,m*.7,1,tint(c,12));
        if(artRand()<.36)R(x+m-3,y+1,2,1,tint(c,-9));
      }
    }
  })
}
function noise(base,spread,n=1000,dir=1) {
  return texture(128,128,R=>{
    R(0,0,128,128,base);
    for(let j=0;j<n;j++){
      let x=floor(artRand()*128),y=floor(artRand()*128),a=floor(artRand()*3)+1;
      let c=tint(base,(artRand()-.5)*spread);
      R(x,y,dir*a,a,c);if(j%3===0)R(x-1,y-1,1,1,tint(c,15));
    }
  })
}
const limestone=bricks('#d5c3a1',96,96,8,4,22,44),cap=bricks('#e8d9b7',64,16,8,4,20);
const cobble=bricks('#d8be92',96,96,6,4,14),sand=noise('#dec492',34,1400),stoneFloor=bricks('#b7a181',96,96,8,5,26);
const grass=noise('#97ad56',42,2350),shadeGrass=noise('#6d914f',44,1600),water=noise('#529c9c',58,750,3);
const slate=['#51617c','#64728a','#485976','#657183','#566580','#797680','#99594a','#b86042'].map(c=>bricks(c,72,72,6,3,18,13));
const leafArt=Array.from({length:12},(_,n)=>texture(52,52,(R,data)=>{
  let colors=[['#233f36','#315537','#4e742f','#78962c','#a4b83d','#c4ce5b'],['#263b39','#315b41','#467840','#679434','#96b444','#bcd962'],['#303e36','#50602d','#738129','#92a42b','#bcc437','#e1d962']][n%3];
  let p=[];
  for(let i=0;i<49;i++){
    let theta=artRand()*TAU,d=sqrt(artRand()),x=25+cos(theta)*15*d,y=26+sin(theta)*16*d;
    p.push([x,y,4+artRand()*5,d]);
  }
  p.sort((a,b)=>b[1]-a[1]);
  for(let [x,y,r,d] of p){
    for(let j=-r;j<r;j+=1.5)for(let i=-r;i<r;i+=1.5){
      if(i*i+j*j>r*r*(.73+artRand()*.49))continue;
      let c=2.7-d-(x-24)/17-(y-21)/10-j/r*1.15-i/r*.55+artRand()*1.4;
      R(round(x+i),round(y+j),2,2,colors[clamp(floor(c),0,5)])
    }
  }
}));
function facade(base,style){
  return texture(24,32,R=>{
    R(0,0,24,32,base);for(let i=0;i<20;i++)R(floor(artRand()*23),floor(artRand()*31),2,1,tint(base,-16));
    R(0,0,24,2,tint(base,-47));R(0,31,24,1,tint(base,16));
    if(style===2){R(1,5,4,18,'#5c776b');R(19,5,4,18,'#5c776b')}
    R(6,4,12,21,tint(base,24));R(7,5,10,18,'#534437');R(8,7,8,16,'#303144');
    R(9,8,6,7,style===1?'#edb468':'#656676');R(11,7,2,16,tint(base,-37));R(7,14,10,2,tint(base,-37));
    R(5,25,14,2,tint(base,-57));R(5,23,14,2,tint(base,22));
    if(style===1){R(4,20,16,1,'#403733');for(let i=4;i<=19;i+=3)R(i,20,1,4,'#403733')}
  })
}
const plaster=['#f0d4a3','#dab587','#e4c897','#efcf9f','#dca67f','#f2dcb3','#d7b98f','#e2c9ac','#edd7ac'].map((c,i)=>facade(c,i%3));
const door=texture(24,32,R=>{
  R(0,0,24,32,'#ceb088');R(3,4,18,28,'#423136');R(5,6,14,26,'#644335');
  for(let j=6;j<19;j+=4)R(j,7,1,26,'#463034');R(7,11,10,2,'#362a30');R(13,20,2,2,'#dfb455')
})
const towerSlot=texture(12,24,R=>{
  R(0,0,12,24,'#8e7a63');R(1,1,10,21,'#302935');R(2,3,8,14,'#241d2a');
  R(4,2,1,19,'#655358');R(8,2,1,19,'#74605a');R(0,10,12,2,'#655358');R(0,22,12,2,'#f2d9af')
});
const standard=texture(18,32,R=>{
  R(0,0,18,32,'#b08439');R(1,1,16,30,'#293c7c');R(2,1,3,30,'#3a569c');R(13,1,2,30,'#202e63');
  let g='#ffdb69'; R(8,5,2,15,g);R(7,8,4,6,g);R(4,12,2,4,g);R(12,12,2,4,g);R(5,11,2,2,g);R(11,11,2,2,g);R(6,13,6,2,g);R(5,16,8,2,g);R(6,19,6,1,g);R(8,20,2,2,g);R(1,28,16,1,g);
});
function house(W,x,z,w,d,floors=3,base=0,roofStyle=-1,low=false){
  const r=W.r,top=base+floors*3.25+.65;
  const walls=W.pick(plaster),roof=roofStyle<0?W.pick(slate):slate[roofStyle];
  const wood='#675044',eave='#e3c596';
  W.wall(x,z,x+w,z,base,top,walls,round(w/3),floors);
  W.wall(x+w,z,x+w,z+d,base,top,walls,round(d/3),floors);
  W.wall(x+w,z+d,x,z+d,base,top,walls,round(w/3),floors);
  W.wall(x,z+d,x,z,base,top,walls,round(d/3),floors);
  let mid=x+w*.5,zz=z+d*.5;
  W.wall(mid-1.1,z-.08,mid+1.1,z-.08,base,base+3.8,door);
  W.wall(mid+1.1,z+d+.08,mid-1.1,z+d+.08,base,base+3.8,door);
  W.wall(x-.08,zz+1,x-.08,zz-1,base,base+3.8,door);
  W.wall(x+w+.08,zz-1,x+w+.08,zz+1,base,base+3.8,door);
  W.block(x-.24,z-.24,w+.48,d+.48,top-.4,top,eave);
  W.block(x-.36,z-.36,w+.72,d+.72,top,top+.37,wood);
  let y=top+.38,high=y+min(w,d)*(low?.25:.42);
  let a=min(w,d)*.36,b=min(w,d)*.36;
  if(w>d)a*=.72;else b*=.72;
  let p=[[x-.38,z-.38,y],[x+w+.38,z-.38,y],[x+w+.38,z+d+.38,y],[x-.38,z+d+.38,y]];
  let q=[[x+a,z+b,high],[x+w-a,z+b,high],[x+w-a,z+d-b,high],[x+a,z+d-b,high]];
  for(let i=0;i<4;i++){
    let j=(i+1)%4,t=i%2?d:w,k=i%2?b:a;
    W.face([q[i],q[j],p[j],p[i]],roof,[k/8,0,(t-k)/8,0,t/8,.93,0,.93]);
  }
  W.ground(x+a,z+b,w-2*a,d-2*b,high,roof);
  if(!low){
    let cx=x+w*(r()>.5?.28:.72),cz=z+d*(.34+r()*.35),ch=high+.75+r()*1.4;
    W.block(cx-.65,cz-.45,1.3,.9,high-2.7,ch,'#ae7053');W.block(cx-.77,cz-.56,1.54,1.12,ch-.36,ch,'#e1b086','#554037');
    if(r()<.21)W.chimney(cx,cz,ch);
    if(w*d>92){
      for(let n=0;n<2;n++){
        let X=x+w*(.30+.4*n),Z=z+.46;
        W.block(X-.83,Z,1.66,1.8,y,y+1.8,'#e6c59c');
        W.wall(X-.41,Z-.05,X+.41,Z-.05,y+.11,y+1.6,towerSlot);
        W.block(X-1,Z-.2,2,2,y+1.8,y+2.13,'#4e4540',roof)
      }
    }
  }
}
