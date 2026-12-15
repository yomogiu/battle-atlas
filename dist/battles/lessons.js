// Scene times follow the accounts cited in each field guide. Within a scene,
// normalized time, routes and captions are editorial, not measured tracks.
// Routes contain [fraction of scene, east, south, optional elevation].
const bastilleStory=[
 {
  time:'10:00',title:'Parisians gather for gunpowder',seconds:15,
  why:'Hunger and fear of royal troops have put Paris on edge. A crowd has taken arms from the Invalides. Now people want the prison’s gunpowder.',
  keys:[['crowd','Fill the entrance passage'],['veterans','Watch from the towers']],
  cues:[
   [0,'Follow the blue arrow down the narrow passage beside the ditch. The entrance to the Bastille is around the corner.','Entrance passage',-51,17,1],
   [.5,'Look up at the towers. Governor de Launay has a small garrison of veterans and Swiss infantry behind the walls.','Garrison',-14,11,23]
  ],paths:{crowd:[[0,-51,-22],[.38,-51,8],[.77,-52,27]]}
 },
 {
  time:'11:30',title:'The governor hears the delegates',seconds:14,
  why:'Delegates from Paris ask Governor de Launay to hand over the powder. He receives them, but the people outside have no way to follow the talks.',
  keys:[['crowd','Wait outside the first bridge'],['swiss','Remain inside the fortress']],
  cues:[
   [0,'More Parisians arrive. The front of the crowd turns toward the outer drawbridge while delegates negotiate inside.','Outer bridge',-21,70,2],
   [.50,'Talks end without an agreement. The crowd is still separated from the prison by two crossings.','Inner gate',0,36,6]
  ],paths:{crowd:[[0,-52,27],[.46,-51,61],[.59,-47,69],[.85,-30,70]]}
 },
 {
  time:'13:00',title:'The first bridge falls',seconds:14,camera:[-12,23,3,.89,.80,1.02],
  why:'The governor lives in a court outside the prison. The crowd now occupies that court, but the garrison still controls the fortress.',
  keys:[['crowd','Cross the outer bridge'],['swiss','Hold the inner gate']],
  cues:[
   [0,'The outer drawbridge comes down. The crowd surges across it into the governor’s court.','Outer bridge',-21,70,1],
   [.49,'Look toward the towers. A second bridge leads over the ditch to the prison. The inner gate is still shut.','Inner gate',0,37,5]
  ],paths:{crowd:[[.16,-30,70],[.67,-7,70],[.93,0,65]]},gateAt:.15
 },
 {
  time:'13:30',title:'The crowd comes under fire',seconds:14,camera:[-12,23,3,.89,.80,1.02],
  why:'Accounts differ about the first shots. As firing spreads, people in the court believe they have been led into a trap. Further delegations fail to stop the fighting.',
  keys:[['swiss','Gunfire from the fortress'],['crowd','Scatter back along the passage']],
  cues:[
   [0,'Gunfire erupts near the inner gate. People in the exposed court turn and run back toward the first bridge.','Governor’s court',-8,69,1],
   [.48,'Some of the crowd withdraws into the passage. Others stay, and fighting continues around the entrances.','Passage',-43,69,1]
  ],paths:{crowd:[[.04,0,65],[.18,-10,70],[.52,-31,70],[.85,-42,70]]}
 },
 {
  time:'15:30',title:'The French Guards join the crowd',seconds:16,camera:[-12,23,3,.89,.80,1.02],
  why:'Some soldiers from a royal regiment side with the Parisians. Their arrival with cannons puts new pressure on the governor to surrender.',
  keys:[['guards','Enter with the cannons'],['crowd','Regroup at the first bridge']],
  cues:[
   [0,'Watch the French Guards march through the passage. They turn the corner with cannons from the Invalides.','Turn into court',-42,70,1],
   [.53,'The guards reach the court and cannon fire joins the exchange. The prison gate remains closed as the defenders debate surrender.','Governor’s court',-3,68,1]
  ],paths:{guards:[[0,-51,14],[.27,-51,61],[.35,-45,70],[.60,-6,70],[.68,0,65]],crowd:[[0,-42,70],[.65,-29,70]]}
 },
 {
  time:'17:00',title:'The garrison surrenders',seconds:16,camera:[-10,18,4,.81,1.19,.83],
  why:'The Bastille held only seven prisoners. Its fall became a symbol of the Revolution because ordinary Parisians had forced a royal fortress to surrender.',
  keys:[['guards','Cross the inner bridge'],['crowd','Enter the great court']],
  cues:[
   [0,'De Launay agrees to surrender and the firing stops. The last bridge opens, connecting the court to the prison.','Inner bridge',0,41,2],
   [.46,'Parisians enter the Bastille and free seven prisoners. Later that day, a crowd kills de Launay on the way to the Hôtel de Ville.','Great court',0,12,2]
  ],paths:{guards:[[.13,0,65],[.66,0,44]],crowd:[[.03,-29,70],[.31,-6,70],[.41,0,64],[.9,0,21,1]]},gateAt:.14
 }
];
