// A fictional two-phase exercise. Load after catalog.js, before viewer.js.
// Copy this file under dist/battles before using it in the browser.
atlas.push({
  id: 'training-field', name: 'Training field', campaign: 'Example',
  date: 'Day one', place: 'Example valley',
  view: [0, 0, 2, .61, .66, 140, 100], bounds: [-80, 80, -80, 80],
  overview: ['Two example formations show how to add a new field.'],
  accuracy: 'This is a fictional demonstration, with no historical claims.',
  sources: [], places: [['Orchard', 0, -25, 7]],
  stages: [
    ['08:00', 'Arrival', 'The first formation arrives.'],
    ['10:00', 'Assembly', 'Both formations are now present.']
  ],
  sides: [
    {name:'Blue', units:[
      {id:'west', name:'Western division', kind:'Division', strength:'2 battalions',
       icon:'guard', note:'Select a battalion to inspect its location.',
       pos:[[-40,4],[-23,13]], locations:['West meadow','South meadow'],
       children:[['First','Battalion',0,-6],['Second','Battalion',0,6]]}
    ]},
    {name:'Red', units:[
      {id:'east',name:'Eastern company',kind:'Company',strength:'Unknown',
       icon:'swiss', note:'The company enters during the second phase.',
       pos:[null,[25,-1]], locations:[null,'East meadow']}
    ]}
  ],
  build(){
    const scene=new Landscape(123);
    scene.ground(-500,-500,1000,1000,0,grass,70,70);
    scene.ground(-500,-2,1000,4,.06,sand,70,1);
    for(let i=-3;i<=3;i++)scene.tree(i*6,-25,5);
    return scene;
  },
  actors(scene,step,battle){
    const figures=[], flags=[];
    battle.sides.forEach((side,i)=>side.units.forEach(unit=>{
      const pos=unit.pos[step];
      if(!pos)return;
      const [x,z]=pos;
      flags.push({x,z,h:scene.terrain(x,z),style:i?'eagle':'france',size:.85});
      const parts=unit.children||[['','',0,0]];
      parts.forEach(([, ,dx,dz],sub)=>{
        for(let k=0;k<4;k++){
          const X=x+dx,Z=z+dz+2*k-3;
          figures.push({x:X,z:Z,h:scene.terrain(X,Z),icon:unit.icon,
                        id:unit.id,seed:k/4,sub});
        }
      });
    }));
    return {figures,flags,clouds:[]};
  }
});
