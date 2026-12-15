// The order of entries is also the phase order. A null position means off this map.
// Units have stable IDs. A parent unit may carry multiple separately located children.
const atlas = [
{
 id:'bastille', name:'Storming of the Bastille',date:'14 July 1789',place:'Paris, France',campaign:'French Revolution',
 strengthAt:'Bastille · 14 July',build:paris,phoneSpan:130,view:[-11,6,4,.89,.59,153,102],bounds:[-86,93,-80,99],
 overview:[
  'On 14 July, Parisians came to the royal prison looking for gunpowder. Talks with Governor Bernard-René de Launay broke down. By evening the Bastille had fallen and all seven prisoners were free.',
  'The entrance was on the south end. From Rue Saint-Antoine, visitors turned down a long passage, crossed an outer drawbridge, then turned again toward the fortress bridge.',
  'The crowd had no formal divisional structure. The roster separates local participants from the French Guards who joined them. It shows the two main garrison contingents, excluding staff.'
 ],
 accuracy:'The eight towers, two inner courts, eastern bastion, ditch and approach follow Palloy’s plan. The generally dry ditch has a drainage channel. Street blocks, trees, decorations and the width of passages are interpretive. Crowd sizes and exact posts remain uncertain.',
 sources:[
 ['Palloy · Plan de la Bastille, 1790','https://archives.senat.fr/pdf/Pixerecourt/FR_SENAT_RFPMP01.A_039.pdf','Fortress plan and surrounding grounds'],
 ['Auguste Coeuret · La Bastille, 1889','https://www.gutenberg.org/cache/epub/23484/pg23484-images.html#DESCRIPTION_DE_LA_BASTILLE_EN_1789','Architecture, positions and sequence of entry'],
 ['Élysée · Bastille Day, 14 July','https://www.elysee.fr/en/french-presidency/bastille-day-14-july','Chronology, negotiations and surrender'],
 ['Louis Blanc · Histoire de la Révolution française, vol. II','https://www.mediterranee-antique.fr/Fichiers_PdF/ABC/Blanc/Revolution_1789_02.pdf#page=200','Garrison strength, p. 200']
 ],
 places:[['Rue Saint-Antoine',-6,-65,1],['Bastion garden',57,-3,2],['Governor’s court',1,73,1],['Cour du Passage',-49,13,1],['Great court',0,12,5],['Arsenal',-75,71,12]],
 story:bastilleStory, stages:bastilleStory.map(s=>[s.time,s.title,s.cues[0][1]]),
 sides:[{name:'Revolutionaries',label:'Paris',units:[
 {id:'crowd',label:'Civilians',lift:5,focus:step=>step===5?[.89,1.27]:null,name:'Parisian crowd',kind:'Civilians',icon:'citizen',strength:'Unknown',note:'Residents, artisans and members of the new Paris militia gathered in changing numbers. No reliable head count survives for any one moment.',pos:[[-52,27,0],[-30,70,0],[0,65,0],[-42,70,0],[-29,70,0],[0,21,1]],locations:['Cour du Passage','Near the outer drawbridge','Governor’s court','Back along the passage','Outer court and passage','Inside the Bastille']},
 {id:'guards',lift:5,focus:()=>[.33,.94],name:'French Guards',kind:'Detachment',icon:'guard',strength:'Disputed',note:'Men from the Gardes françaises, a royal regiment, sided with the crowd. Accounts differ on their numbers. Pierre-Augustin Hulin helped bring the guards to the Bastille.',pos:[null,null,null,null,[0,65,0],[0,44,0]],locations:[null,null,null,null,'Governor’s court','Fortress bridge']}
 ]},{name:'Royal garrison',label:'Royal',people:114,units:[
 {id:'veterans',focus:step=>step===5?[.89,1.28]:null,lift:8,name:'Invalides',kind:'Veteran infantry',icon:'veteran',people:82,note:'Veterans of the royal army made up most of the garrison under de Launay. Coeuret places them on the upper platforms. The particular towers shown are illustrative.',pos:[[-14,-12,22],[-14,-12,22],[-14,-12,22],[-14,-12,22],[-14,-12,22],[-7,0,1]],locations:['Tower platforms','Tower platforms','Tower platforms','Tower platforms','Tower platforms','Disarmed in the great court']},
 {id:'swiss',lift:4,focus:step=>step===5?[.67,1.28]:[.33,.94],name:'Swiss infantry',kind:'Salis-Samade',icon:'swiss',people:32,note:'Lieutenant Louis de Flüe led these Swiss regulars in French service. They occupied the lower parts of the fortress. The marker indicates the gate sector.',pos:[[0,36,5],[0,36,5],[0,36,5],[0,36,5],[0,36,5],[8,16,1]],locations:['Lower fortress','Lower fortress','Lower fortress','Lower fortress','Lower fortress','Disarmed in the great court']}
 ]}],actors:parisActors
}
];
