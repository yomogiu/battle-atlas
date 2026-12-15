# Archived 20-study checkpoint. The revised studies in ../battles/ supersede these drafts.
# This helper only writes to the ignored drafts/ directory and is separate from the build.
from pathlib import Path
import json,datetime,math
d=Path(__file__).resolve().parent
urls=json.loads((d/'sources.json').read_text())
def ref(k):return urls[k]
titles={'_nassau':'Journal of the American Revolution · Gunpowder and the Bahamas','_machias':'Journal of the American Revolution · The Village of Machias','_assunpink':'Mount Vernon · Second Trenton','_groton':'Friends of Fort Griswold · The battle','_sav':'New Georgia Encyclopedia · Revolutionary War in Georgia','mahan':'A. T. Mahan · Major Operations of the Navies','sea':'A. T. Mahan · The Influence of Sea Power upon History'}
def field(h=[],w=[],r=[],v=[],f=[],t=[],b=[],sea=None):
 return {**{k:x for k,x in zip('hills woods roads rivers farms walls bridges'.split(),[h,w,r,v,f,t,b]) if x},**({'sea':True,'islands':sea} if sea!=None else {})}
def road(*p):return [3,*zip(*[iter(p)]*2)]
def river(*p,width=9):return [width,*zip(*[iter(p)]*2)]
def fort(x,z,w=10,h=7):return [[x-w,z-h,x+w,z-h],[x+w,z-h,x+w,z+h],[x+w,z+h,x-w,z+h],[x-w,z+h,x-w,z-h]]
def pt(s):return list(map(int,s.split(',')))
def count(s):
 return dict(people=int(s),estimate=True) if s else {}
def make(key,info,overview,review,proof,forces,scenes,terrain,extra=[],scope='',id=None,check=None):
 date,place,name=info.split('|')
 iso=date.split(' ')[0];start=datetime.date.fromisoformat(iso)
 date=date.split(' ',1)[1] if ' ' in date else start.strftime('%-d %B %Y')
 id=id or key.strip('_')
 sides=[];loc={};units={}
 for line in forces.strip().splitlines():
  if line.startswith('#'):
   a,b,*c=line[1:].split('|');sides.append(dict(name=a,label=b,units=[],**count(c[0] if c else '')));continue
  who,unit,kind,note,*kids=line.split('|')
  tag,at,*n=who.split()
  ship=tag.startswith('*');tag=tag.strip('*')
  u=dict(id=tag,name=unit,short=unit.split(' · ')[0],kind=kind,note=note,**count(n[0] if n else ''))
  if at!='-':loc[tag]=u['at']=pt(at)
  if ship:u['icon']='ship'
  else:u.update(rows=2 if kids else 3,columns=2 if kids else 4)
  if kids:
   u['children']=[]
   for j,k in enumerate(kids):
    a,_,b=k.partition('~')
    east=round((j%4-(min(4,len(kids)-(j//4)*4)-1)/2)*(9 if ship else 5),1)
    south=round((j//4-(math.ceil(len(kids)/4)-1)/2)*(10 if ship else 5),1)
    u['children'].append(dict(name=a,role=b or kind,offset=[east,south]))
  sides[-1]['units'].append(u);units[tag]=u
 stages=[];places={}
 for line in scenes.strip().splitlines():
  time,title,focus,caption,why,moves,watch=line.split('|')
  placekey,coord=focus.rsplit(' ',1);places[placekey]=pt(coord)
  s=dict(time=time,title=title,focus=placekey,caption=caption,why=why,watch={})
  for i in moves.split():
   if i.startswith('-'):
    s.setdefault('exit',[]).append(i[1:]);del loc[i[1:]];continue
   u,*coords=i.split(':');p=list(map(pt,coords))
   if len(p)>1:
    if u in loc:p.insert(0,loc[u])
    s.setdefault('paths',{})[u]=[[round(j*.93/(len(p)-1),2),*v] for j,v in enumerate(p)]
   else:s.setdefault('move' if u in loc else 'enter',{})[u]=p[0]
   loc[u]=p[-1]
  for i in watch.split(';'):
   u,hint=i.split(' ',1);s['watch'][u]=hint
  stages.append(s)
 for u in units.values():
  if 'at'in u:u['location']=nearest(u['at'],places)
 loc={u['id']:u['at'] for u in units.values() if 'at'in u}
 for s in stages:
  ends={**s.get('move',{}),**s.get('enter',{}),**{k:v[-1][1:] for k,v in s.get('paths',{}).items()}}
  if ends:s['locations']={k:nearest(p,places) for k,p in ends.items()}
 check=check or key
 sources=[[titles.get(check,'American Battlefield Trust · '+name),ref(check),proof],['Wikipedia · '+ref('w'+key).split('/')[-1].replace('_',' ').replace('%27',chr(39)),ref('w'+key),'Compare the command list, sequence and strength estimates with the historical account. See the review note for limits.']]
 for k,label,detail in extra:sources.append([label,ref(k),detail])
 p=dict(version=2,id=id,name=name,campaign='American Revolution',start=iso,date=date,place=place,overview=overview.split('|'),review=review,accuracy=('The chart compresses sea room. Ships stand for the vessels or divisions named in the roster. Tracks show relative movement, without exact bearings or wind.' if terrain.get('sea') else 'Selected formations and detachments are grouped by role. The field compresses distances. Roads, relief and positions are schematic.')+' '+proof,sources=sources,view=[0,0,2,0,0.91,165,110],phoneSpan=156,terrain=dict(seed=int(iso.replace('-','')),**terrain),places=places,orderOfBattle=dict(sides=sides),scenes=stages)
 if scope:p['orderOfBattle']['strengthAt']=scope
 out=d/'drafts'
 out.mkdir(exist_ok=True)
 (out/(id+'.json')).write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
def nearest(p,places):
 key=min(places,key=lambda k:math.dist(p,places[k]))
 x,z=[a-b for a,b in zip(p,places[key])]
 if math.hypot(x,z)<6:return key
 return ['East','Southeast','South','Southwest','West','Northwest','North','Northeast'][round(math.atan2(z,x)*4/math.pi)%8]+' of '+key
make('lexington-and-concord','1775-04-19|Lexington, MA|Lexington Green',
'Before daylight, riders brought news of regulars marching out of Boston. Captain John Parker recalled the town militia to the common. Lieutenant Colonel Francis Smith’s expedition was bound for Concord.',
'The first shot remains unattributed. The Trust describes more than 70 militiamen and Wikipedia lists 77. The six light companies belong to the advance guard, not necessarily the line on the common.',
'The Trust confirms Parker and Pitcairn, the dispersal and eight deaths. The six-company detail follows the expedition narrative on Wikipedia.',
"""#Lexington militia|Militia
parker -14,-12 77|Parker · Lexington training band|Massachusetts town company|Captain John Parker was a veteran of the French and Indian War. His company mustered on the common and dispersed after he ordered it to break ranks.
#British expedition|British
pit 48,24|Pitcairn · Light infantry|Advance guard|Major John Pitcairn went ahead with six light companies. Lieutenant Jesse Adair led men toward the common. The marker combines the companies that arrived first.
smith 65,38|Smith · Main column|Composite grenadier and light companies|Lieutenant Colonel Francis Smith commanded the expedition of roughly 700 in all. He restored order and resumed the march. The total includes the advance guard.""",
"""Dawn|The militia musters|Common -12,-8|Parker draws up his neighbors beside the road. Pitcairn reaches the village before Smith’s main body.|The road divides near the meetinghouse. The expedition can continue northwest to Concord while the militia stands off the road.|pit:21,11 smith:53,30|parker Assemble near the road;pit Reach the village
About 5 am|A line breaks up|Meetinghouse 10,6|Parker orders his company to disperse. A shot rings out. Regulars fire as men turn away.|Surviving accounts disagree about the first shot. Eight Lexington men die and others are wounded.|pit:3,1 parker:-28,-22 smith:28,18|parker Disperse;pit Enter the common
Morning|The column reforms|Concord road -51,-5|Smith brings the regulars back into order. They march west toward Concord. Parker’s survivors regroup later in the day.|The expedition still has miles to go. Word of Lexington spreads ahead of it.|pit:-51,-5 smith:7,9:-28,2 parker:-44,-32|smith Resume the march;parker Gather survivors""",
field(r=[road(85,50,10,9,-25,3,-85,-11),road(10,9,-12,-40,-30,-78)],f=[[15,-9],[34,6],[-33,18],[-46,-16]],t=[[-38,-20,-10,-29]],w=[[57,-33,26,17,65]]),id='lexington')
make('lexington-and-concord','1775-04-19|Concord to Charlestown, MA|Battle Road',
'The bridge fight ended before noon. The return to Boston took most of the day as fresh town companies reached the road from every direction.',
'Counts near 4,000 for the provincials are cumulative across the day. No single officer controlled every roadside company. The relief brigade appears only beyond the first stretch of the retreat.',
'The Trust traces the retreat through Lexington and the relief. The brigade list and local sequence follow the longer Wikipedia narrative.',
"""#Massachusetts alarm companies|Provincials
heath 17,-32|Heath · Eastern militia|Militia gathering along the road|Brigadier General William Heath helped coordinate the pursuit. Joseph Warren joined him. Neither directed the whole action.
parker -12,19|Parker · Lexington survivors|Lexington militia|John Parker rallied men from the morning action near Lexington. The marker shows the later encounter traditionally called Parker’s Revenge.
meriam -44,-26|Minute companies|Concord and neighboring towns|Companies from Reading, Chelmsford, Billerica and elsewhere converged near Meriam’s Corner. The names identify contingents, not a common chain of command.
#British expedition and relief|British
smith -63,-19 700|Smith · Expedition|Original expedition strength|Lieutenant Colonel Francis Smith and Major John Pitcairn both suffered wounds. The number describes the force sent from Boston, before losses.|Light infantry~Flank and advance companies|Grenadiers~Composite companies
percy - 1000|Percy · Relief brigade|Boston relief column|Brigadier General Hugh Earl Percy took charge of the combined withdrawal after reaching Lexington. Estimates include supporting personnel.|4th Foot|23rd Foot|47th Foot|1st Marines""",
"""Noon|The column leaves Concord|Meriam’s Corner -42,-9|A crossing forces the flankers closer to the column. Provincial companies reach the road as the rear guard passes.|Smith’s men have marched all night. Fresh provincial units now join the action faster than he can leave them behind.|smith:-42,-9 meriam:-38,-17|smith Leave Concord;meriam Reach the crossing
Afternoon|Back toward Lexington|Lexington -5,1|Parker’s men reappear west of Lexington. Smith’s exhausted column reaches Percy’s brigade just beyond the town.|Percy has marched out from Boston. His arrival gives the expedition time to reform.|smith:-22,-3:-5,1 parker:-14,6 percy:41,16:6,6 meriam:-20,-12|percy Bring relief west;smith Reach the brigade
Late day|A different road home|Menotomy 28,11|Percy takes command. The combined column moves through Menotomy amid close fighting around homes. Civilians are among the dead.|Heath and Warren try to maintain contact while local companies join and leave. This is a running fight.|smith:24,9 percy:34,13 heath:26,1 meriam:12,-3 -parker|heath Coordinate the pursuit;percy Lead the withdrawal
Dusk|Shelter at the Neck|Charlestown 62,23|Percy turns toward Charlestown. The regulars reach the protection of British forces there. Militia begin to surround Boston.|The expedition is over. The next problem for both armies is who will control the land approaches to Boston.|smith:52,19 percy:62,23 heath:41,8 meriam:28,2|percy Reach Charlestown;heath End the chase""",
field(r=[road(-90,-32,-42,-9,-5,1,28,11,62,23)],f=[[-52,-2,2],[-8,-11,2],[25,23,3],[50,35,2]],w=[[-25,18,12,16,55],[7,-31,19,13,60]],v=[river(85,-70,76,15,80,32,43,53,15,80,width=13)]),id='battle-road')
make('fort-ticonderoga-1775','1775-05-10|Lake Champlain, NY|Capture of Fort Ticonderoga',
'Massachusetts commissioned Benedict Arnold to seize the post. Ethan Allen’s Green Mountain Boys were already on their way. Neither man wanted to yield command.',
'No agreement establishing precedence survives. The 83 is the conventional first crossing figure. Accounts vary on whether it includes the two leaders. Families living at the post are excluded.',
'The Trust reports 83 crossing and about 50 in the garrison. Wikipedia breaks the latter down as two officers and 46 men.',
"""#Green Mountain Boys and volunteers|Volunteers|83
allen 32,20|Allen and Arnold · First crossing|Green Mountain Boys and associates|Ethan Allen was the volunteers’ elected leader. Colonel Benedict Arnold held a Massachusetts commission. James Easton helped assemble the expedition. Men still waiting across the lake are excluded.
#British garrison|British|48
gate -21,12|South gate sentry|26th Foot detachment|The sentry retreated into the post. He is included in the garrison total.
post -24,-6|Delaplace · Fort guard|26th Regiment of Foot|Captain William Delaplace commanded the post. Lieutenant Jocelyn Feltham confronted the intruders near the officers’ quarters. Many enlisted men had limited duties.""",
"""Night|One load across the lake|Lake Champlain 6,18|Small boats shuttle men west from Hand’s Cove. Daylight approaches before the entire party can cross.|Allen and Arnold decide to enter with those already ashore.|allen:-7,21|allen Cross from the east;gate Watch the entrance
Dawn|Through the south gate|South gate -21,12|The sentry falls back. Allen and Arnold enter together. Men spread through the parade before the garrison can assemble.|The reduced garrison is scattered in quarters inside a much larger fort.|gate:-12,1 allen:-21,16:-21,6|gate Retreat inside;allen Enter the fort
Morning|The garrison yields|Officers’ quarters -28,-9|The officers surrender the post. Other volunteers cross later. Crown Point falls soon afterward.|Control of this part of the lake passes to the insurgents. That winter Henry Knox moves stores from the lake to the Boston lines.|allen:-29,-1|allen Receive the surrender;post Give up the post""",
field(v=[river(13,-100,7,18,1,100,width=24)],t=fort(-24,-2,15,14),f=[[-32,-10],[-34,5]],r=[road(-20,12,-15,22,-40,57)]),scope='First crossing and fort garrison')
make('_machias','1775-06-11 11–12 June 1775|Machias Bay, Maine|Machias',
'Two merchant sloops brought provisions to a community short of food. Their proposed return cargo of lumber for British Boston split the town. Residents seized the traders and chased their escort.',
'The Machias committee described about 40 and 20 pursuers. Wikipedia gives 55 in total. Vessel names and rigs differ in later retellings, particularly for Foster’s craft.',
'The Journal reproduces the committee’s June 14 account. It supports two local commands and Moore’s fatal wound. Vessel names follow Wikipedia.',
"""#Machias volunteers|Machias
*unity -39,-28 40|Unity · Jeremiah O’Brien|Seized merchant sloop|O’Brien commanded the larger pursuing party aboard one of Ichabod Jones’s vessels. The committee’s figures are estimates.
*foster -53,-19 20|Foster · Second vessel|Local volunteers|Benjamin Foster’s smaller party joined the chase. Often called Falmouth Packet, this vessel is described as a schooner in the local report.
#Royal Navy escort|British
*moore -24,-8|Margaretta · James Moore|Armed schooner|Midshipman James Moore escorted the two traders. The spelling Margueritta also occurs. He died after being wounded during the capture.""",
"""11 June|The escort leaves town|Machias River -25,-9|An attempt to detain the officers ashore fails. Moore moves his schooner downriver while residents take the merchant vessels.|The dispute over trade has turned into a confrontation with the Royal Navy.|moore:-9,1 unity:-30,-22|moore Leave the town;unity Take a trading sloop
12 June|Two parties follow|Machias Bay 12,11|Moore heads out toward open water. O’Brien and Foster follow in separate vessels.|The two local crews did not form a Continental Navy squadron. Congress had yet to establish that navy.|moore:29,18 unity:13,8 foster:-19,-4:1,15|unity Close with the schooner;foster Follow into the bay
Later|The escort is taken|Outer bay 41,24|O’Brien’s party comes alongside. Moore is mortally wounded and the schooner surrenders.|The capture gives the community a vessel, but the shortage of supplies remains. The committee appeals to Massachusetts for help.|moore:46,24 unity:35,23 foster:22,32|unity Board the escort;moore Surrender the vessel""",
field(sea=[[-75,34,55,40],[26,-55,54,43],[80,-24,34,24],[-18,43,10,5]]))
make('bunker-hill','1775-06-17|Charlestown, MA|Bunker Hill',
'Most of the fighting took place on Breed’s Hill. William Prescott’s overnight party built a redoubt there, southeast of the higher Bunker Hill. The Mystic River bounded the open flank.',
'Prescott’s local command is clear. Israel Putnam’s authority across the peninsula is disputed. Joseph Warren fought as a volunteer. No individual is credited here with killing Major Pitcairn.',
'The Trust anchors the redoubt, Stark’s line and the repeated assaults. Wikipedia supplies the two British wings and the New Hampshire contingents.',
"""#New England provincials|Provincials
pres -24,-9|Prescott · Redoubt|Massachusetts and Connecticut detachments|Colonel William Prescott directed the work on Breed’s Hill. The initial party numbered about 1,000 before subsequent reinforcements. Joseph Warren died in the retreat.|Prescott’s regiment~Massachusetts|Frye’s regiment~Massachusetts|Bridge’s regiment~Massachusetts
know 0,-8|Knowlton · Rail fence|Connecticut detachment|Captain Thomas Knowlton extended the position toward the Mystic. The fence line became a rallying point for arrivals from New Hampshire.
stark -|Stark · Mystic shore|New Hampshire regiments|Colonels John Stark and James Reed brought reinforcements. Stark covered the shore beyond the fence.|Stark’s regiment|Reed’s regiment
put -39,-16|Putnam · Bunker Hill|Provincial support parties|Israel Putnam moved between positions trying to bring men forward. His marker represents that effort rather than a distinct reserve regiment.
#British landing force|British
howe 55,6|Howe · Right wing|Flank companies|Major General William Howe directed the landing and led the movement toward the Mystic. The light companies reached the narrow shore.|Light infantry~Shore column|Grenadiers~Fence front
pig 42,23|Pigot · Left wing|Line infantry|Brigadier General Robert Pigot advanced toward Charlestown and the redoubt. The 38th and 43rd Foot were among his troops.|38th Foot|43rd Foot
marine -|Marines · Reinforcements|Marine battalions and support|Major John Pitcairn accompanied the Marines and was mortally wounded. Henry Clinton crossed from Boston during the fighting to help rally the assault.""",
"""Overnight|Two different hills|Breed’s Hill -6,8|Prescott’s party passes Bunker Hill and works through the night on Breed’s Hill. Putnam tries to bring more men forward.|The redoubt faces Boston. Open ground still separates it from the Mystic River to the north.|pres:-6,8 know:0,-11|pres Occupy Breed’s Hill;put Rally support
Midday|The landing|Moulton’s Point 51,10|Howe lands east of the works. Stark and Reed come down from the northwest to reinforce Knowlton’s fence line.|The New Hampshire men extend the provincial left to the riverbank.|howe:39,-13 pig:31,19 stark:-50,-26:0,-26|stark Cover the shore;howe Assemble the right
Afternoon|Two fronts|Rail fence 1,-13|Howe moves against the fence and shore. Pigot climbs toward the redoubt. Both attacks fail and a renewed advance also stalls.|The fence line and redoubt hold separately. The fires in Charlestown and the attacks on the hill overlap in time.|howe:12,-20:32,-14:12,-16:28,-9 pig:8,13:26,18:9,11:24,13|howe Recoil from the fence;pig Fall back down the slope
Late day|The redoubt falls|Charlestown -10,31|Reinforced British troops concentrate on the redoubt. Prescott’s men give way and the fence defenders cover the withdrawal.|The British gain the ground at the cost of more than a thousand casualties. The siege of Boston continues.|marine:48,17:10,14 pig:-4,8 howe:12,-5 pres:-27,-8 know:-13,-15|pig Enter the works;pres Leave Breed’s Hill
Evening|Back across the Neck|Bunker Hill -38,-14|The provincials pass Bunker Hill and retire toward the mainland. The British stop on the peninsula.|The cost of this advance weighs on British decisions for the rest of the siege.|stark:-43,-25 know:-46,-17 pres:-61,-17 put:-61,-28 howe:0,-12|stark Withdraw along the Mystic;pres Reach the Neck""",
field(h=[[-6,8,23,18,8],[-39,-14,22,17,10]],v=[river(-100,-40,0,-39,69,-33,90,0,75,49,-3,52,-60,31,-99,10,width=17)],t=fort(-6,8,9,6)+[[1,2,1,-26]],f=[[-23,25,3],[-8,35,2]],r=[road(-74,-20,-38,-14,-15,8,-14,30)]))
make('great-bridge','1775-12-09|Great Bridge, VA|Great Bridge',
'Virginia’s royal governor Lord Dunmore held Norfolk. Colonel William Woodford’s Virginians blocked the road south across the Elizabeth River.',
'The Trust includes light infantry with the grenadiers. Wikipedia singles out about 60 grenadiers. A planned diversion by men of Dunmore’s Ethiopian Regiment did not take place. Their wider service should not be counted as a crossing here.',
'Both sources place Woodford opposite Leslie and Fordyce. The Trust spells the captain’s name Fordice in its narrative.',
"""#Virginia forces|Virginia
wood -11,30|Woodford · Virginia line|2nd Virginia Regiment and militia|Colonel William Woodford brought the camp into action as the forward guard held. The 2nd was then a Virginia provincial regiment.
guard 0,13 60|Advance guard|Militia at the works|A small body of militia met the first advance. The figure follows the narrative estimate for the men ready at the parapet.
culp -23,25|Culpeper Minutemen|Virginia volunteers|Woodford moved Culpeper men out to the left of his line as the regulars fell back.
#Dunmore’s forces|Crown
les 0,-28|Leslie · Fort Murray|Regulars and Loyalist reserve|Captain Samuel Leslie brought reinforcements from Norfolk and ordered the crossing. The governor’s force included formerly enslaved Black men seeking freedom through British service.
ford 0,-13|Fordyce · 14th Foot|Grenadiers and light infantry|Captain Charles Fordyce led the advance. The Trust also names Lieutenant John Batut. Naval personnel supported the crossing.""",
"""Before dawn|The bridge reopens|Fort Murray 0,-26|Leslie arrives from Norfolk. His men replace planks on the bridge. Woodford’s camp lies to the south.|The marsh confines movement to a long narrow causeway.|ford:0,-6|les Control the north bank;ford Reach the bridge
Morning|Alarm at the works|Causeway 0,6|The pickets fall back. Fordyce leads the regulars toward the small guard as Woodford assembles the camp.|Fordyce is killed close to the Virginia position. The leading company loses cohesion.|ford:0,8 wood:-8,19|ford Cross the causeway;guard Hold the works
Later|The road opens|Virginia works 0,14|The survivors retire north. Woodford sends the Culpeper men to his left. Leslie withdraws into the fort and abandons it that night.|Dunmore can no longer keep the Virginia forces away from Norfolk by holding the bridge.|ford:0,-16 culp:-17,7 wood:2,12 les:0,-40|culp Move to the left;les Fall back toward Norfolk""",
field(r=[road(0,-90,0,90)],v=[river(-100,2,0,0,100,-4)],t=fort(0,-26)+[[-10,11,10,11]],b=[[0,-7,0,7,5]],w=[[-42,-12,22,24,85],[40,27,24,29,85]]))
make('quebec','1775-12-31|Québec City, Canada|Assault on Québec',
'Richard Montgomery came downriver from Montréal. Benedict Arnold reached Québec by a difficult route through Maine. The two forces attempted to meet in the Lower Town during a snowstorm.',
'The published order includes units from the wider campaign. Only selected local detachments are shown. The 1,200 and 1,800 estimates cover opposing forces, not the number at either barricade.',
'The Trust confirms the split assault, Montgomery’s death and Arnold’s wound. The barrier commands and Palace Gate sortie follow Wikipedia.',
"""#Continental expedition|Continental|1200
mont -36,33|Montgomery · Southern column|New York troops|Brigadier General Richard Montgomery led the column under the cliff. Lieutenant Colonel Donald Campbell took over the survivors after Montgomery fell.
arn 0,-35|Arnold and Morgan · Northern column|New England infantry and rifle companies|Colonel Benedict Arnold was wounded before reaching the planned junction. Captain Daniel Morgan assumed the lead.|Morgan’s company~Virginia|Smith’s company~Pennsylvania|Hendricks’s company~Pennsylvania
liv -53,4|Livingston · Diversion|Canadian volunteers|Colonel James Livingston’s Canadians demonstrated against the upper defenses. Another diversion involved Jacob Brown.
#Québec garrison|Garrison|1800
car -15,-6|Carleton · Upper Town|Headquarters and garrison|Governor Guy Carleton directed a mixed defense. Lieutenant Colonel Allan Maclean commanded the Royal Highland Emigrants.
south -9,24|Près-de-Ville guard|Canadien militia and sailors|A small guard held the narrow southern entrance beneath the cliff. Its resistance ended Montgomery’s advance.
bar 26,-6|Lower Town barricades|Canadien militia and regulars|Henry Caldwell reinforced the defenders. The second barrier included militia under Voyer and men of the 7th Foot.|Canadien militia~Lower Town|7th Foot~Royal Fusiliers detachment
laws -|Laws · Sortie|Highland troops and sailors|Captain George Laws left the Palace Gate and blocked Morgan’s way back.""",
"""Before dawn|Separate approaches|Upper Town -19,1|Livingston draws attention to the walls. Montgomery follows the river from the southwest while Arnold approaches from the north.|The two columns expect to join in the Lower Town. Neither can see what happens on the far side of the city.|liv:-36,4 mont:-18,28 arn:15,-24|mont Follow the cliff;arn Approach from the north
Snowstorm|The southern column stops|Près-de-Ville -9,24|Montgomery falls with several of his leading men. The survivors start back. Arnold is wounded on the other approach.|Command changes on both sides of the planned junction. Only the northern column continues.|mont:-11,28:-30,34 arn:24,-16|mont Retire under Campbell;arn Pass command to Morgan
Dawn|Morgan presses on|Sault-au-Matelot 26,-6|Morgan’s men pass the first barricade and stop before a second. Caldwell and reinforcements reach the defenders.|Narrow streets delay the column. No one comes from the south to join it.|arn:27,3 bar:28,13 -mont|arn Enter the Lower Town;bar Hold the second barrier
Morning|The retreat closes|Palace Gate 0,-19|Laws comes out through the Palace Gate and retakes the first barrier. Morgan and hundreds of others surrender.|The remaining Americans continue a blockade until British reinforcements arrive in the spring.|laws:0,-19:17,-23:25,-10 liv:-58,11|laws Return to the first barrier;arn Surrender in the Lower Town""",
field(h=[[-10,-2,25,19,11]],v=[river(-85,62,0,45,46,25,51,-16,26,-70,width=22)],r=[road(-56,40,-8,26,27,16,27,-13,0,-32)],t=[[-33,16,-33,-16],[-33,-16,3,-19],[20,-10,33,-10],[22,10,34,10],[-10,18,-7,30]],f=[[2,5,2],[7,-9],[15,16]]),scope='Québec · opposing forces')
make('moores-creek-bridge','1776-02-27|Near Wilmington, NC|Moores Creek Bridge',
'Loyalists marched from Cross Creek to join British forces on the coast. Colonel James Moore blocked their first route. Other provincial commands converged on a crossing near Wilmington.',
'The Trust puts Donald MacDonald in charge of the attack. Wikipedia describes him as ill and assigns field direction to Donald MacLeod. The latter interpretation is shown. Estimates of Loyalists reaching the creek vary by several hundred.',
'Both accounts identify Caswell, Campbell and the crossing. Lillington and Ashe are separated in the Wikipedia discussion of returns.',
"""#North Carolina provincials|Provincials
cas -17,-8|Caswell · Militia|New Bern District militia|Colonel Richard Caswell moved his force from the west side during the night. James Moore directed the wider pursuit and was absent from this opening fight.
lil 20,12|Lillington · Advance detachment|Wilmington District|Alexander Lillington arrived before Caswell. John Ashe’s rangers are sometimes folded into the same strength return.|Lillington’s men~Minute companies|Ashe’s men~Rangers
#North Carolina Loyalists|Loyalists
mac -57,7|MacLeod · Main body|Highland emigrants and other Loyalists|Brigadier Donald MacDonald was the senior officer. Lieutenant Colonel Donald MacLeod appears as the acting leader in accounts that stress MacDonald’s illness.
camp -41,0|Campbell · Leading party|Highland volunteers|Captain John Campbell led men across the partially dismantled bridge. Both he and MacLeod were killed.""",
"""Night|An empty camp|West camp -16,0|Caswell pulls across the creek to join Lillington. The Loyalists follow the road to an abandoned camp.|The apparent absence of the defenders makes it difficult to judge who is still nearby.|cas:-8,0:8,0:17,-7 camp:-20,0 mac:-34,5|cas Cross to the east bank;camp Find the camp empty
Daybreak|A broken crossing|Moores Creek 0,0|Campbell’s men cross on what remains of the bridge. The main body approaches behind them.|The two provincial commands now face the same crossing. Both leading Loyalist officers fall in the fighting.|camp:8,0 mac:-6,0|camp Cross the creek;cas Hold the east bank
Morning|The march dissolves|East works 14,0|The survivors scatter west. Caswell’s men cross back in pursuit and take prisoners, including MacDonald soon afterward.|The expected junction with the British expedition fails. North Carolina’s provincial congress moves closer to independence.|-camp mac:-52,8 cas:8,0:-8,0:-29,1|mac Scatter westward;cas Begin the pursuit""",
field(r=[road(-85,4,-20,0,20,0,85,20)],v=[river(4,-100,0,0,-4,100)],b=[[-7,0,7,0,2]],t=[[13,-16,13,12]],w=[[-33,-29,22,14,90],[38,28,19,15,64]]))
make('_nassau','1776-03-03 3–4 March 1776|New Providence, Bahamas|Raid on Nassau',
'Commodore Esek Hopkins took the Continental fleet to the Bahamas in search of military stores. Captain Samuel Nicholas led a landing east of Nassau.',
'The Journal gives about 230 Marines and 50 sailors. Wikipedia gives 200 Marines and 50 sailors. Fly and Hornet separated on passage and are excluded from the landing group.',
'The Journal identifies the ships and quotes John Paul Jones on the landing. Both accounts distinguish Fort Montagu from Nassau itself.',
"""#Continental Navy and Marines|Continental
*hop -18,-34|Hopkins · Main squadron|Continental Navy|Commodore Esek Hopkins sailed in Alfred. John Paul Jones was then a subordinate officer aboard her. These are the other vessels present besides the covering pair.|Alfred~Flagship|Columbus~Ship|Andrew Doria~Brig|Cabot~Brig
*cover 40,-29|Landing escort|Continental Navy|Two local sloops carried the landing force with local pilots. The two named Continental vessels covered their passage.|Providence~Sloop|Wasp~Schooner
nic -|Nicholas · Landing party|Continental Marines and sailors|Captain Samuel Nicholas led both components ashore. Estimates differ on the number of Marines.|Marine companies~Continental Marines|Sailor detachment~About 50 sailors
#Bahamas colonial government|Crown
gov -21,13|Browne · Fort Nassau|Colonial administration and militia|Governor Montfort Browne directed the response in town. The marker includes those responsible for removing the stores.
mont 27,14|Fort Montagu guard|Local garrison|The eastern fort was evacuated before Nicholas occupied it.
*escape -|Outbound vessels|Government stores|The vessels carrying most of the powder left by the western passage for St. Augustine.""",
"""3 March|An eastern landing|Eastern anchorage 38,-5|Hopkins sends Providence and Wasp with the landing party. Nicholas comes ashore east of the town.|The fleet covers the eastern approach while the western passage remains open.|cover:38,-5 nic:49,10|cover Escort the landing;nic Come ashore
Afternoon|Fort Montagu|Fort Montagu 27,14|The guard withdraws. Nicholas takes the empty fort and pauses. Browne still controls the town.|The two forts are separate posts. Holding one does not give Nicholas control of Nassau’s storehouses.|mont:-8,15 nic:27,14|mont Leave the post;nic Occupy the fort
Overnight|The western passage|West channel -48,-9|Browne sends most of the powder out by water. The ships clear the harbor while the landing force stays east of town.|The fleet will find much less of the cargo it came to collect.|escape:-21,-2:-48,-9:-65,-25|escape Sail toward Florida;gov Arrange the departure
4 March|Nassau yields|Fort Nassau -21,13|Nicholas enters Nassau without further resistance. The Americans remove the remaining stores over the next two weeks.|The new fleet returns with supplies and prisoners, including Browne, after its first major expedition.|nic:-14,19 -escape|nic Enter Nassau;gov Yield the town""",
field(sea=[[0,66,108,61],[-9,-12,26,4]],t=fort(-21,16,7,5)+fort(27,16,6,4),f=[[-9,24,3]]))
make('boston','1776-03-04 4–17 March 1776|Boston, MA|Dorchester Heights',
'After eleven months of siege, Washington’s army occupied the heights south of Boston. Henry Knox had brought heavy stores from the Lake Champlain region during winter.',
'The scene covers the end of the siege. The 2,500 figure follows the Dorchester account for the working column and escort together. July 1775 returns would misstate the forces available in March.',
'The Trust dates the overnight occupation and the evacuation. The Park Service confirms the March 4 move. The separate Dorchester article identifies Thomas and Goddard.',
"""#Continental Army|Continental
wash -46,-22|Washington · Cambridge|Continental headquarters|General George Washington coordinated the siege from Cambridge. Israel Putnam prepared a separate crossing in case Howe moved against Dorchester.
thom -32,31 2500|Thomas · Dorchester column|Working parties and escort|Brigadier General John Thomas led the night movement. John Goddard organized transport. Henry Knox’s artillerymen supported the operation.
ward -39,17|Ward · Roxbury|Continental right wing|Major General Artemas Ward oversaw the southern siege lines. Thomas’s party came from this sector and should not be added to a separate wing total.
#British army and transports|British
howe 1,-6|Howe · Boston garrison|British army|General William Howe had succeeded Thomas Gage. He considered an assault before weather and the strengthening position changed his plans.
perc 8,-17|Percy · Proposed landing|Selected British battalions|Lord Percy was assigned to lead a projected counterattack. No landing on Dorchester Heights took place.
*fleet 36,-16|Evacuation transports|Royal Navy and merchant shipping|Ships took out troops and Loyalist civilians. The final destination of the main body was Halifax.""",
"""4 March|The night march|Roxbury -31,24|While the old siege lines draw attention, Thomas moves from Roxbury to Dorchester under cover of darkness.|Prefabricated works and transport allow the column to establish a position before daylight.|thom:-12,36:11,29|thom Move onto the heights;ward Hold the siege line
5 March|A changed harbor|Dorchester Heights 11,29|Howe sees the new works above Boston Harbor. Percy prepares to cross, but severe weather interrupts the plan.|Howe faces an increasingly costly prospect as the Americans strengthen the heights.|perc:12,0|perc Assemble without landing;thom Consolidate the position
17 March|Evacuation Day|Boston Harbor 36,-7|The garrison and many Loyalist residents embark. Continental troops enter Boston as the transports clear the town.|The siege ends. The main British army will return by sea to the New York area.|-perc -howe fleet:61,-20 ward:-19,9:0,-4|fleet Depart toward the outer harbor;ward Enter Boston""",
field(h=[[11,29,15,11,10],[-48,-23,20,17,5]],v=[river(29,-95,28,0,42,6,91,-13,width=29),river(-70,-7,-14,-26,29,-22,width=12)],r=[road(-51,32,-28,22,2,-5),road(-40,29,-10,36,11,29)],f=[[-9,-14,2],[-4,3,2]]),extra=[('dor','National Park Service · Dorchester Heights','The occupation and its commemoration.'),('w_dor','Wikipedia · Fortification of Dorchester Heights','Working party, transport and projected British response.')])
make('sullivans-island-south-carolina','1776-06-28|Charleston, SC|Sullivan’s Island',
'British ships approached the harbor from the south while Henry Clinton’s army waited across Breach Inlet. Major General Charles Lee supervised the wider American defense.',
'The fort garrison and the entire island command are different totals. Wikipedia lists 413 in the 2nd South Carolina but 435 at the fort. The Trust puts about 800 at the inlet. Do not add broader departmental returns.',
'The Trust identifies the ships that grounded, Thomson’s defense and Clinton’s failed crossing. Regimental labels follow the Wikipedia order.',
"""#South Carolina and reinforcements|Defenders
moul -33,0|Moultrie · Fort Sullivan|2nd South Carolina|Colonel William Moultrie commanded the unfinished fort. Major Francis Marion served under him. Sergeant William Jasper recovered the fallen colors.
thom 22,-17 800|Thomson · Inlet guard|Rangers and attached troops|Colonel William Thomson guarded the northeastern end. The figure covers several contingents, not the Rangers alone.|3rd South Carolina~Rangers|North Carolina detachment~Continental troops
#British joint expedition|British
*park -14,37|Parker · Main division|Royal Navy|Commodore Sir Peter Parker directed the squadron from Bristol. He was wounded. These four ships formed the main line.|Bristol~Flagship|Experiment~Ship of the line|Active~Frigate|Solebay~Frigate
*flank 15,32|Detached frigates|Royal Navy|All three grounded. Two freed themselves. Actaeon remained stranded and was abandoned.|Sphinx|Syren|Actaeon
clint 56,-35|Clinton · Landing force|British army|Major General Henry Clinton and Lord Cornwallis were on Long Island, now Isle of Palms. Their troops never joined Parker at the fort.
*thunder 47,36|Thunder · Support|Royal Navy|Thunder took a separate station in support of Parker’s line.""",
"""Morning|Two separate approaches|Breach Inlet 36,-23|Clinton approaches the inlet from Long Island. The channel is much deeper than expected. Thomson’s men hold the opposite shore.|The channel separates the British army from the fort throughout the action.|clint:43,-29 park:-23,23|clint Stop at the inlet;thom Hold the island end
Midday|Parker engages|Fort Sullivan -33,0|Parker’s ships face the unfinished fort. Moultrie’s garrison remains in place. The detached frigates move west.|The land and sea operations have diverged. Moultrie can concentrate on the harbor.|flank:8,40:-45,38 thunder:15,27|park Remain offshore;flank Move toward the shoal
Afternoon|Three frigates aground|Middle Ground -54,22|Sphinx, Syren and Actaeon run aground on a shoal. Clinton abandons the crossing. Two frigates later float free.|The three ships never reach their intended station together.|flank:-54,22 clint:62,-33|flank Ground in the harbor;clint Give up the crossing
Night|The squadron retires|Outer harbor 3,40|Parker withdraws his battered ships. Actaeon is left behind and destroyed the following morning.|Charleston remains in American hands until a different British expedition captures it in 1780.|park:0,41 thunder:41,40 -flank|park Leave the fort;thunder Follow the withdrawal""",
field(sea=[[-30,-6,18,16],[-8,-13,25,13],[15,-18,16,10],[63,-36,24,15],[-62,-49,56,19]],t=fort(-33,0,8,6)))
make('brooklyn','1776-08-27 27–30 August 1776|Brooklyn, NY|Long Island',
'Israel Putnam held the Brooklyn lines for George Washington. Beyond them separate American commands guarded the roads across the wooded ridge. William Howe sent his largest column around their eastern end.',
'Figures for troops on Long Island include men who never left the Brooklyn lines. The Maryland stand involved detachments. The traditional name Maryland 400 is not a verified roll of those at the house.',
'The Trust anchors Jamaica Pass, the Maryland stand and the evacuation. The separate order supplies unit and brigade identities.',
"""#Continental Army|Continental
put -39,-23|Putnam · Brooklyn lines|Fortified camp|Major General Israel Putnam commanded on Long Island. Washington came from Manhattan. Thomas Mifflin helped cover the subsequent evacuation.
stir -36,12|Stirling · American right|Road to the Narrows|William Alexander, Lord Stirling, opposed Grant. Colonel John Haslet’s Delaware troops and the Marylanders formed an important part of his command.|Delaware Regiment~John Haslet|Atlee’s battalion~Pennsylvania
gist -28,9|Gist · Marylanders|Smallwood’s Maryland Regiment|Major Mordecai Gist led Marylanders under Stirling. Colonel William Smallwood was away. A portion stayed behind at the stone house.
sull 0,2|Sullivan · Center|Flatbush road detachments|Major General John Sullivan directed the forward center. A small patrol watched the far eastern pass.|Hand’s riflemen~Pennsylvania|Other forward detachments~Central passes
glo -|Glover · Boat crews|14th Continental and other boatmen|Colonel John Glover’s Marblehead men helped carry troops across the East River. They appear here only for the evacuation.
#British and Hessian army|Crown
grant -40,39|Grant · Western column|British brigades|Major General James Grant kept Stirling engaged near the coast.|4th Brigade~Grant’s column|6th Brigade~Grant’s column
heis 1,33|Heister · Center|Hesse-Cassel division|Lieutenant General Leopold von Heister advanced from Flatbush. Carl von Donop commanded the Hessian advance troops.
clin 23,35|Clinton · Turning column|British right|Lieutenant General Henry Clinton led the night march with Cornwallis and William Howe. Guides helped the column find the eastern pass.|Light infantry~Advance guard|Grenadiers~Composite battalions|Highlanders~42nd Foot""",
"""Night march|Around the ridge|Jamaica Pass 56,-4|Clinton leads a long march east and north. Grant makes contact with Stirling near the coast before daylight.|The American posts cover the main roads. The eastern patrol is too small to give effective warning.|clin:56,20:56,-4 grant:-39,22|clin Reach Jamaica Pass;grant Engage Stirling
Morning|Behind Sullivan|Flatbush Pass 0,1|Clinton turns west behind the ridge. Heister advances from the south. Sullivan’s men find British troops on the road back.|The center disintegrates. Sullivan is captured while some men escape toward the camp.|clin:43,-18:7,-13 heis:0,9 sull:-8,-8|clin Turn west;heis Cross the ridge
Midday|The stone house|Gowanus  -28,0|Stirling turns toward the creek. Gist and a group of Marylanders contest the stone house as others struggle through the marsh.|The stand buys time for part of the right wing to escape. Stirling becomes a prisoner.|-sull gist:-23,0 stir:-32,1 grant:-34,12 clin:-13,-6|gist Cover the crossing;stir Fall back toward the creek
29–30 Aug|Across the East River|Ferry -52,-29|After two days behind the works, Washington withdraws the army by boat under cover of darkness and morning fog.|Howe gains Brooklyn. Washington preserves the army to contest Manhattan.|-stir -gist put:-52,-29:-69,-40 glo:-50,-21:-63,-33 heis:-17,-14|glo Ferry men to Manhattan;put Evacuate the lines""".replace('Gowanus  ','Gowanus '),
field(h=[[1,3,52,9,7]],w=[[-14,6,10,7,32],[25,5,18,7,48]],v=[river(-100,5,-58,-33,-19,-71,width=15),river(-65,36,-43,13,-35,-5,width=6)],r=[road(-37,48,-33,1,-41,-25),road(0,53,0,1,-16,-18,-40,-21),road(21,38,57,22,56,-7,39,-17,-25,-14)],f=[[-24,3]],t=[[-49,-12,-32,-12],[-32,-12,-19,-26]]),extra=[('w_brook','Wikipedia · Long Island order of battle','Command assignments and composition of the marching columns.')])
make('_harlem','1776-09-16|Manhattan, NY|Harlem Heights',
'The day after the British landing at Kip’s Bay, Washington’s army held northern Manhattan. A reconnaissance south of the heights brought the armies back into contact.',
'The Trust identifies the field and both fallen American officers. Estimates and the British reinforcement sequence rely mainly on Wikipedia. Leitch died of his wounds later.',
'The Trust locates the buckwheat field near today’s Columbia and Barnard campuses. The movement through the Hollow Way follows Wikipedia.',
"""#Continental Army|Continental
know -16,18|Knowlton · Rangers|New England volunteers|Lieutenant Colonel Thomas Knowlton led the reconnaissance and returned to the fight with Leitch. He was mortally wounded.
leit 11,-24|Leitch · Virginians|Virginia detachment|Major Andrew Leitch accompanied Knowlton around the British flank and was wounded in the movement.
wash -9,-32|Washington · Volunteers|Diversion and reinforcements|Washington sent volunteers into the low ground and reinforced them as the action grew. The marker follows those men rather than Washington himself.
#British field force|British
light -18,35|Leslie · Light infantry|British light companies|Brigadier General Alexander Leslie directed the light troops. The pursuit carried them toward the American position.
high -|Highlanders and support|42nd Foot and reinforcements|Highlanders and other British troops joined the light companies. Hessian jägers also came up.""",
"""Morning|A pursuit north|Hollow Way -10,-5|Knowlton’s patrol encounters British light infantry and withdraws north. The pursuers come close to the heights.|Washington sees an opportunity to bring part of the British advance into a larger encounter.|know:-12,-16 light:-14,3|know Return to the heights;light Follow the patrol
Later|Two officers fall|Flank road 15,8|Volunteers descend into the valley. Knowlton and Leitch circle east but meet the British side before reaching the rear. Both are hit.|The fight spreads as reinforcements arrive. The two officers’ men continue without them.|wash:-10,-7 know:9,-11:9,6 leit:21,-7:17,11 high:-21,39:-19,23|leit Swing around the flank;wash Enter the valley
Afternoon|The buckwheat field|Buckwheat field -11,23|The British fall back through a buckwheat field. Washington recalls his men before the pursuit can carry them too far south.|The limited success restores some confidence to soldiers who have just lost New York City.|light:-10,31 high:-19,40 wash:-13,17:-9,1 know:3,17 leit:10,20|light Retire south;wash Break off the pursuit""",
field(h=[[0,-29,48,14,9],[-8,23,28,14,5]],r=[road(-23,65,-9,13,-10,-40)],v=[river(-44,80,-49,0,-62,-75,width=22)],w=[[22,0,9,12,22]]))
make('valcour-island','1776-10-11 11–13 October 1776|Lake Champlain, NY|Valcour Island',
'Benedict Arnold gathered his small inland fleet between Valcour Island and the western shore. Captain Thomas Pringle sailed south with Governor Guy Carleton aboard Maria.',
'Lists differ on whether Liberty, away on other duties, counts toward Arnold’s fleet. The chart excludes her. Grouped craft follow a common marker only through the initial escape. Their individual fates varied.',
'The Trust identifies the fleets. Mahan describes the wind, delayed British ships and escape. Individual masters and losses follow the Wikipedia vessel table.',
"""#Continental lake fleet|Continental
*arn -21,-6|Congress · Arnold|Galley and command vessel|Brigadier General Benedict Arnold directed the defense from Congress. He later took her ashore and burned her to prevent capture.
*wash -11,7|Washington · Waterbury|Row galley|Brigadier General David Waterbury flew his flag here. Captain John Thatcher commanded the vessel. Captured on October 13.
*wing -29,-25|Other galleys and schooner|Lake squadron|Edward Wigglesworth flew his flag in Trumbull. These ships did not all meet the same fate.|Trumbull~Seth Warner|Lee~Captain Daviss|Revenge~Isaac Seamon
*sav 13,31|Royal Savage · Hawley|Schooner|David Hawley’s schooner grounded near the southern end of the island and burned on October 11.
*phil -32,8|Philadelphia · Rue|Gondola|Benjamin Rue’s boat sank on the evening of the 11th. Its hull was raised in 1935.
*boats -39,-7|Gondolas · Western group|Flat-bottomed lake craft|Administrative grouping for the chart. Spitfire sank during the escape. Some of the others were destroyed on October 13.|Boston~Sumner|Connecticut~Joshua Grant|Jersey~Grimes|Spitfire~Philip Ulmer
*boatsb -19,-37|Gondolas · Northern group|Flat-bottomed lake craft|New York escaped. New Haven burned and Providence sank. Their exact line positions are uncertain.|New Haven~Samuel Mansfield|New York~Captain Lee|Providence~Isaiah Simonds
#British lake fleet|British
*maria 49,-18|Maria · Pringle|Command schooner|Captain Thomas Pringle commanded the fleet. Governor Guy Carleton was aboard. The schooner stayed outside the principal action.
*car 39,3|Carleton · Dacres|Schooner|James Dacres brought the schooner into the confined water. The vessel suffered heavily. Distinguish her from the governor.
*inf 52,-2|Inflexible · Schank|Ship sloop|John Schank brought Inflexible into the action late in the day.
*gun 33,20|Gunboat flotilla|Small rowing craft|The Wikipedia table lists 28 boats. Their shallow draft and oars allowed them to engage before the larger sailing vessels.
*support 52,-35|Other British vessels|Lake squadron|Thunderer failed to enter the main action. The second vessel is also called Royal Convert.|Thunderer~George Scott|Loyal Convert~Edward Longcroft""",
"""11 Oct|Past the island|Valcour Island 11,-7|The British pass east of the island. Arnold’s ships lie to its west. Royal Savage heads back toward the line but grounds off the southern tip.|Getting back north against the wind proves difficult for the larger British vessels.|sav:7,21 car:28,32:0,34 gun:8,30:-15,23 maria:43,19 inf:46,24|sav Ground near the tip;gun Enter the channel
Afternoon|A confined encounter|Valcour Bay -21,8|Carleton and the gunboats come closest. Inflexible joins late. Royal Savage burns and Philadelphia sinks by evening.|The rest of Pringle’s squadron cannot all come into action in the narrow channel.|car:-2,14 inf:17,38:-5,32 -sav|car Close on the line;inf Arrive late
Night|Through the gap|West shore -47,27|Arnold slips south in darkness close to the western shore. The British discover his departure in the morning.|A damaged squadron has escaped for the moment. Pringle resumes the chase south toward Crown Point.|-phil arn:-39,13:-43,35 wash:-34,19:-33,39 wing:-39,0:-46,22 boats:-45,10 boatsb:-24,-8 car:1,27|arn Lead the escape;wash Pass the British line
13 Oct|A scattered fleet|Southward chase -31,39|The British overtake Washington. Farther south Arnold runs Congress and several smaller vessels ashore and escapes overland.|The flotilla is largely lost. Carleton reaches Crown Point but does not press on to Ticonderoga before winter. The final pursuit extends beyond this chart.|-boats -boatsb -wing -support -maria arn:-40,46 inf:-19,37 car:-15,26|wash Fall into British hands;arn Continue south""",
field(sea=[[-93,0,40,105],[11,-9,15,29],[83,18,16,89]]),extra=[('mahan',titles['mahan'],'Chapter I, especially pages 19–23. Wind and sequence on Lake Champlain.')])
make('pells-point','1776-10-18|Pelham, NY|Pell’s Point',
'William Howe landed troops on the mainland to get around Washington’s position on Manhattan. Colonel John Glover saw the landing and sent word to Charles Lee.',
'The 4,000 figure describes the leading British force ashore. It should not be used for Howe’s entire expedition. The number of men engaged at each wall is unknown.',
'The Trust traces the successive regiments and river withdrawal. Wikipedia names Read, Shepard and Baldwin.',
"""#Glover’s brigade|Continental|750
guard 19,19 40|Advance party|Brigade detachment|Glover sent about 40 men down the road to meet the leading troops. They are part of the brigade estimate.
read 10,5|Read · 13th Continental|Massachusetts|Colonel Joseph Read’s regiment occupied the first wall.
shep -7,-7|Shepard · 3rd Continental|Massachusetts|Colonel William Shepard was wounded during the prolonged second stand.
bald -24,-14|Baldwin · 26th Continental|Massachusetts|Colonel Loammi Baldwin’s regiment stood farther back on the road.
glov -38,-18|Glover · 14th Continental|Marblehead regiment|Glover kept his own regiment, about 150 men, back to cover the retreat.
#Howe’s landing force|Crown|4000
clint 44,36|Clinton · Advance troops|Light infantry and German jägers|Lieutenant General Henry Clinton directed the leading landing force. The marker covers the first troops inland.|British light infantry|Hessian jägers
main 61,40|Following troops|British and Hessian supports|Reinforcements from the landing rejoined the advance. The 4,000 figure includes the leading troops.""",
"""Morning|Inland from the Sound|Landing 45,34|Glover’s small advance party makes contact and returns along the road. Read waits farther inland.|Howe’s leading troops have to move away from their landing place before they can reach the American line of march.|clint:25,20 main:42,30 guard:4,2|clint March inland;guard Report back
Midday|From wall to wall|First wall 10,6|Read’s 13th stops the first advance. It falls back as more troops come up. Shepard’s 3rd takes over the fight farther up the road.|The brigade gives ground in stages. The British lose time reforming after each encounter.|read:-17,-10 clint:14,10:0,0 main:20,14 guard:-27,-19|read Retire past Shepard;shep Take up the fight
Later|The brigade gets away|Hutchinson River -49,-23|Baldwin’s men give way in turn. Glover’s Marbleheaders cover the withdrawal across the river.|The landing succeeds but the delay helps the Continental Army move toward White Plains.|-guard read:-65,-32 shep:-59,-27 bald:-55,-20 glov:-42,-22 clint:-28,-13 main:-12,-4|glov Cover the river crossing;bald Withdraw behind the 14th""",
field(v=[river(-62,75,-49,-23,-35,-70),river(-10,100,62,50,103,-4,width=24)],r=[road(51,35,10,6,-27,-16,-68,-31)],t=[[5,9,14,2],[-12,-2,-4,-12],[-30,-9,-19,-20]],w=[[3,-30,26,13,55]]),scope='Brigade and leading landing force')
make('white-plains','1776-10-28|White Plains, NY|White Plains',
'Washington’s main line lay near White Plains. West of the Bronx River, Chatterton Hill formed a detached position. Howe concentrated the action there.',
'Published totals mix the armies near White Plains with those on Chatterton Hill. McDougall’s listed regiments identify his brigade. Their effective strengths and order along the crest need review.',
'The Trust identifies the Delaware Regiment and Rall on the hill. The brigade breakdown and supporting columns follow Wikipedia.',
"""#Continental Army|Continental
spen 19,21|Spencer · Forward troops|Connecticut troops|Major General Joseph Spencer directed the advance resistance south of the main line.
mac 17,-24|McDougall · Brigade|Continental infantry|Brigadier General Alexander McDougall crossed to support the hill. These are brigade affiliations.|1st New York|2nd New York|3rd New York~Rudolphus Ritzema|19th Continental~Charles Webb|Maryland Regiment~William Smallwood
has -17,-12|Haslet · Delaware|Delaware Regiment|Colonel John Haslet’s men fought with the reinforcements on the hill. Militia already occupied parts of the position.
wash 43,-29|Washington · Main line|Continental and militia positions|General George Washington retained the main army east of the river and later retired north.
#British and German troops|Crown
rall -6,36|Rall · Hessian right-flank attack|Hessian brigade|Colonel Johann Rall moved against the American right on the western part of the hill.
don 17,34|Donop · Center|Hessian grenadiers and light troops|Colonel Carl von Donop’s men advanced toward the center of the position.
les 39,31|Leslie · British column|British infantry|Major General Alexander Leslie’s column supported the attack near the river.|5th Foot|28th Foot|35th Foot|49th Foot""",
"""Morning|A separate hill|Bronx River 1,-16|Spencer falls back. Washington sends McDougall across the river to reinforce Chatterton Hill.|A river now divides the reinforced hill from the main Continental position.|spen:29,-16 mac:1,-16:-25,-9 les:14,14 don:4,20|mac Cross to the hill;spen Return to the main line
Afternoon|A widening front|Chatterton Hill -24,-5|Rall moves around the American right. Donop’s troops climb toward the center while Leslie approaches closer to the river.|Haslet’s Delaware troops hold for a time, but the position starts to give way on the west.|rall:-39,3 don:-25,5 les:-7,4|rall Reach the western flank;has Defend the hill
Later|Back over the river|Main position 30,-25|McDougall and Haslet withdraw across the Bronx. The British occupy the hill but do not immediately storm the main line.|Washington moves farther north in the following days. Howe turns back toward the remaining American posts on the Hudson.|mac:-10,-19:12,-23 has:-4,-12:18,-13 rall:-30,-9 don:-19,-6|mac Withdraw east;don Occupy the hill""",
field(h=[[-24,-5,21,22,9],[34,-30,30,11,6]],v=[river(5,-80,0,-15,3,18,-15,80)],r=[road(-45,12,-19,-12,26,-20,43,-25)],b=[[-7,-14,8,-17,5]],f=[[41,-13,2]],w=[[-54,-27,14,22,36]]))
make('fort-washington','1776-11-16|Upper Manhattan, NY|Fort Washington',
'The last major Continental post on Manhattan stood opposite Fort Lee. Colonel Robert Magaw held the fort and a much longer perimeter of outer defenses.',
'The Trust describes three main approaches. Accounts counting the separate Highland landing give four. Unit headcounts refer to selected sectors only. The totals are rounded.',
'Both sources give about 8,000 against 3,000. The Trust confirms Percy, Mathew and Cornwallis. Rawlings and the separate landing follow Wikipedia.',
"""#Magaw’s garrison|Continental|3000
mag -12,0|Magaw · Fort Washington|5th Pennsylvania and other defenders|Colonel Robert Magaw commanded the post. Washington and Nathanael Greene returned to the New Jersey shore during the fighting.
raw -14,-25 250|Rawlings · Northern heights|Maryland and Virginia Rifle Regiment|Lieutenant Colonel Moses Rawlings commanded the northern riflemen. The figure applies to the men resisting Knyphausen.
cad -5,26|Cadwalader · Southern lines|Pennsylvania troops|Colonel Lambert Cadwalader directed the southern defense. Captain Alexander Graydon was among the forward company officers.
east 17,0|Eastern detachments|Militia and Continental troops|The Harlem River side included separate positions. The marker combines parties forced back from the landings.
#Howe’s army|Crown|8000
kny -11,-43|Knyphausen · Northern force|Hessian division|Lieutenant General Wilhelm von Knyphausen approached from the north. Colonel Johann Rall led a separate part of this attack.|Rall’s brigade|Main Hessian column
per -3,44 3000|Percy · Southern force|British and Hessian infantry|Lord Percy advanced in two columns. The estimate includes his German contingent.
mat 49,-17|Mathew · Eastern landing|Guards and supports|Edward Mathew led the Guards across the Harlem River. Lord Cornwallis followed with reinforcements.
stir 47,22|Stirling · Additional landing|42nd Foot|Lieutenant Colonel Thomas Stirling led the Highlanders. He was a British officer, distinct from the American Lord Stirling.""",
"""Morning|On the northern heights|Northern ridge -14,-25|Rawlings checks the first Hessian advances. Percy approaches the southern works and waits for movement across the Harlem.|Magaw’s command is distributed over a perimeter far beyond the fort itself.|kny:-13,-32 per:-3,35|kny Approach from the north;raw Hold the wooded ridge
Midday|The eastern landings|Harlem River 32,2|Mathew and Cornwallis cross from the east. Stirling lands farther south. Percy resumes his advance.|Cadwalader’s route back to the fort is now threatened. Magaw orders him to retire.|mat:16,-13 stir:16,16 per:-3,23 cad:-8,10 east:3,-2|mat Reach Manhattan;cad Leave the southern lines
Afternoon|The perimeter collapses|Fort Washington -12,0|Rawlings’s survivors also fall back. The Hessians reach the ground between the fort and the Hudson. Magaw surrenders.|Thousands enter captivity. The remaining American force across the Hudson must soon evacuate Fort Lee.|raw:-14,-8 kny:-23,-7 per:-6,16 mat:6,-10 east:-3,1|raw Withdraw to the fort;mag Surrender the garrison""",
field(h=[[-12,-9,17,40,8]],v=[river(-39,-90,-36,0,-36,90,width=20),river(18,-85,32,2,34,90,width=15)],r=[road(-14,-60,-9,0,-3,55)],t=fort(-12,0)+[[-21,21,11,21],[-23,31,10,31]],w=[[-17,-28,13,9,37]]),scope='Fort and outer works · 16 November')
make('trenton','1776-12-26|Trenton, NJ|Trenton',
'After crossing the Delaware upstream, Washington divided his force between two roads. Ice prevented the supporting crossings by James Ewing and John Cadwalader. Neither appears in the town.',
'The figures describe Washington’s crossing force and Rall’s approximate garrison. Regimental effective strengths and the distribution of detached pickets are uncertain. The map begins after the crossing.',
'The Trust gives the crossing strength and garrison. Wikipedia identifies the three Hessian regiments and their separate attempts to withdraw.',
"""#Washington’s crossing force|Continental|2400
gre -27,-39|Greene · Upper road|Continental division|Major General Nathanael Greene took the inland road with General George Washington. The leading troops reached the Pennington Road outpost.|Stephen’s brigade~Virginia|Mercer’s brigade~Continental infantry|Stirling’s brigade~Continental infantry|Fermoy’s brigade~Continental infantry
sul -56,-14|Sullivan · River road|Continental division|Major General John Sullivan advanced along the lower road. John Glover’s men had helped ferry the army across.|Glover’s brigade|St. Clair’s brigade|Sargent’s brigade
knox -38,-34|Knox · Artillery parties|Continental artillery|Colonel Henry Knox supervised the crossing and the artillery. The marker represents the contingent on the heights above the town.
#Hessian brigade|Hessians|1500
pick -14,-21|Wiederhold · Outpost|Hessian pickets|Lieutenant Andreas Wiederhold commanded an outpost on the northern approach. His party is already included in the brigade.
rall 5,1|Rall · King Street|Rall Regiment|Colonel Johann Rall commanded both the brigade and his own regiment. He was mortally wounded trying to restore the situation.
loss 16,4|Lossberg Regiment|Hessian infantry|The regiment formed near King Street and operated with Rall’s men east of town.
kny 23,14|Knyphausen Regiment|Hessian infantry|This regiment assembled near Queen Street. Its name does not mean General Knyphausen was present. The bridge was lost before its withdrawal.""",
"""Before 8 am|Two roads into town|Pennington Road -14,-21|Greene comes down from the northwest. Sullivan follows the river road. Both divisions are late after a difficult crossing.|The Hessian outposts are still outside town when the two columns appear.|gre:-21,-27 sul:-33,-3 knox:-28,-30|gre Follow the upper road;sul Follow the river
Morning|Alarm in Trenton|King Street 5,1|Wiederhold falls back. Greene reaches the high end of town as Rall and Lossberg assemble below. Sullivan enters from the west.|The Hessians have little time to form their scattered companies. The southern crossing becomes critical.|pick:-5,-9 gre:0,-16 knox:-12,-14 sul:-11,8 rall:10,9 loss:21,6|pick Warn the brigade;gre Reach the head of town
Later|The bridge changes hands|Assunpink bridge 18,24|Sullivan’s men reach the bridge. Rall and Lossberg push into an orchard east of the streets and try to regain the town.|The Knyphausen Regiment moves separately and finds the escape route blocked.|sul:16,23 rall:36,-3:22,-4 loss:42,6:32,1 kny:24,19 -pick|sul Secure the crossing;rall Attempt to return
Late morning|A divided surrender|Orchard 38,-4|Rall is mortally wounded. The two regiments near him surrender. The isolated Knyphausen men also give up.|Washington takes the prisoners back across the Delaware. He soon returns to face Cornwallis on the Assunpink.|gre:12,-11 rall:33,-9 loss:40,0 kny:33,16|gre Receive prisoners;kny Surrender separately""",
field(r=[road(-41,-60,0,-16,18,24,24,58),road(-77,-20,-11,8,18,24),road(12,-18,26,16)],v=[river(-91,-40,-44,7,-11,42,21,79,width=22),river(-14,40,18,24,77,20,width=6)],b=[[16,19,20,29,5]],f=[[0,2],[11,14],[20,-10],[29,9]],w=[[43,-6,9,12,17]],h=[[-4,-21,29,16,4]]),scope='Main crossing force and Trenton garrison')
make('_assunpink','1777-01-02|Trenton, NJ|Second Trenton',
'Washington crossed back into New Jersey and waited south of Assunpink Creek. Cornwallis advanced from Princeton, leaving Charles Mawhood there with a smaller force.',
'Mount Vernon describes three attacks at about five. Their separation and timing are schematic. The army estimates and forward commands come from Wikipedia. The two forces did not all fight at the bridge.',
'Mount Vernon confirms the creek position, Cornwallis’s attacks and approximate hour. Wikipedia describes Hand’s delaying action and the night march.',
"""#Continental Army and militia|Continental|6000
hand 38,-39|Hand · Forward detachment|Pennsylvania riflemen and supports|Colonel Edward Hand took over the forward resistance after Matthias de Fermoy returned to Trenton.
wash -7,16|Washington · Creek line|Continental infantry and militia|Washington concentrated the main body south of town. Many men had agreed to extend their expiring enlistments.
rear 19,23|Camp guards|Temporary rear party|A small party kept up camp activity when the army moved. This marker stays with the camp and is included in the American strength.
#Cornwallis’s field force|Crown|5000
light 51,-42|Light troops|Advance screen|British light infantry and Hessian jägers preceded Cornwallis on the Princeton road.|Light companies|Hessian jägers
corn 65,-43|Cornwallis · Main column|British and Hessian infantry|Lieutenant General Charles Cornwallis marched southwest. The force left with Mawhood is excluded.""",
"""Afternoon|A slow approach|Princeton road 24,-26|Hand gives ground in stages as Cornwallis advances on Trenton. The column loses much of the afternoon on the road.|Washington needs time to bring the last detachments back across the creek.|hand:20,-24:0,-7 light:14,-17 corn:29,-25|hand Delay the column;corn Approach Trenton
About 5 pm|Across before dusk|Assunpink bridge 0,3|Hand’s men pass over the bridge. The British assaults fail to establish a crossing before darkness.|The armies stop on opposite sides of the creek. Cornwallis expects to renew the action in daylight.|hand:0,4:7,14 light:0,-3:0,2:0,-5 corn:5,-14|hand Cross to safety;light Recoil from the bridge
Night|An army leaves camp|Back road 48,27|Washington leaves fires burning and heads east before turning north toward Princeton. The main British force remains at Trenton.|Mawhood’s isolated command now lies ahead of Washington. The armies will meet near Stony Brook.|wash:17,32:48,27:62,12 hand:33,31:54,21|wash Begin the night march;rear Maintain the appearance of camp""",
field(v=[river(-60,25,0,3,87,-1,width=6),river(-62,-80,-50,25,-23,79,width=19)],b=[[0,-3,0,9,6]],r=[road(70,-60,0,-8,0,15,17,32,48,27,65,8)],f=[[-23,-13,2],[12,-8]],h=[[2,20,27,9,4]]),scope='Armies near Trenton')
make('princeton','1777-01-03|Princeton, NJ|Princeton',
'Cornwallis expected Washington to be south of Trenton. Instead the Continental Army approached Princeton from the southeast just as Charles Mawhood began his own march toward Trenton.',
'The assignment given to Hugh Mercer and the exact point where he separated from the main column are disputed. A 1,200-man British estimate here differs from 1,400 often given for troops left at Princeton.',
'The Trust establishes the meeting, Mercer’s fall and Washington’s rally. Wikipedia describes the divided movements of the 17th, 40th and 55th.',
"""#Washington’s army|Continental|4500
merc -6,33 350|Mercer · Detached brigade|Continental infantry|Brigadier General Hugh Mercer led a mixed detachment toward the western road. He was mortally wounded and died on January 12.
cad 18,38|Cadwalader · Associators|Philadelphia militia|Brigadier General John Cadwalader’s militia arrived as Mercer’s brigade broke. They rallied with Washington’s help.
sul 31,27|Sullivan · Head of column|Continental division|Major General John Sullivan continued toward Princeton. His column included Arthur St. Clair’s brigade.
wash 40,41|Washington · Reinforcements|Following brigades|Washington rode forward to restore the line. Colonel Daniel Hitchcock’s New England brigade helped turn the fight.
#Princeton detachment|British|1200
maw -35,19|Mawhood · 17th Foot|Marching detachment|Lieutenant Colonel Charles Mawhood turned back after spotting Americans. Much of the 17th eventually escaped toward Trenton.
fifty -19,0|55th Foot|Marching detachment|Parts of the regiment turned toward Princeton, where they met Sullivan’s column.
fort 27,-27|40th Foot|Town garrison|The 40th was left in Princeton. Some defenders eventually took refuge in Nassau Hall.""",
"""Morning|Columns meet|Stony Brook -31,11|Mawhood spots the Americans and turns back. Mercer heads toward the western road. Sullivan continues north.|Neither commander expected a meeting on the fields southwest of Princeton.|maw:-31,7:-19,8 merc:-14,19 sul:20,6 fifty:5,-11|maw Reverse the march;merc Approach the orchard
Soon after|Mercer falls|Clarke orchard -12,10|The 17th drives back Mercer’s men. Mercer is mortally wounded. Cadwalader’s arriving militia also waver.|Washington comes forward with reinforcements while Sullivan continues a separate fight on the town road.|merc:-9,25 cad:1,20 maw:-11,15 wash:11,24 sul:13,-6|cad Try to restore the line;wash Bring up support
Later|The line rallies|Princeton road 10,-10|Washington leads the rallied line forward. Mawhood’s men escape toward Trenton. Sullivan pushes the British back into town.|The British detachments can no longer reunite on the field.|wash:-5,8 cad:-16,12 maw:-31,12:-47,30 fifty:18,-18 sul:15,-13|wash Rally the advance;maw Break away southwest
Midday|The college surrenders|Nassau Hall 29,-28|Some British soldiers surrender at Nassau Hall. Washington moves on before Cornwallis can return in strength.|The campaign that began with the Delaware crossing ends with the Americans heading for winter quarters at Morristown.|-maw -merc sul:23,-24 wash:8,-21:1,-40 -fifty|sul Enter Princeton;wash Continue north""",
field(v=[river(-79,-14,-31,11,-9,49,37,78,width=6)],b=[[-35,16,-26,6,5]],r=[road(-70,54,-31,11,28,-29),road(42,55,17,3,28,-29)],f=[[30,-28,2],[-17,2]],w=[[-10,12,10,8,13],[50,9,17,17,45]]),scope='Forces near Princeton')
