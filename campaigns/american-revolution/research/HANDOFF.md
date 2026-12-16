# American Revolution coverage and evidence

The atlas follows 240 studies across 15 theaters from Lexington Green on 19 April 1775 to the departures from New York Harbor in December 1783. The handoff at `01ae6ed8` contained Concord and 20 additional studies through Princeton. All 21 have been revised. The other 219 extend the chronology and fill earlier gaps on land and at sea.

Open the [campaign guide](../../../README.md#american-revolution) for suggested sequences. Open the [review queue](REVIEW.md) for each study’s disputed details, references and underlying JSON. In the atlas, choose **Battles → For review** to narrow the list by year, theater, ship or commander. Expand **Sources** for the scope of each reference. **Export** saves the filtered notes and citations as JSON.

## What the counts mean

A study can cover an encounter, a march, a siege, a voyage or a change of command. A siege and a particular day within it can have separate studies. The year is the date the study begins. The three studies on 19 April proceed from Lexington to Concord to the retreat along Battle Road.

| Start year | Studies | Scenes | Naval charts | Vessel comparisons |
| --- | ---: | ---: | ---: | ---: |
| 1775 | 25 | 142 | 4 | 2 |
| 1776 | 30 | 182 | 7 | 2 |
| 1777 | 34 | 191 | 4 | 1 |
| 1778 | 22 | 120 | 11 | 6 |
| 1779 | 23 | 129 | 9 | 4 |
| 1780 | 34 | 176 | 5 | 4 |
| 1781 | 42 | 242 | 15 | 11 |
| 1782 | 23 | 138 | 15 | 10 |
| 1783 | 7 | 48 | 6 | 2 |
| **Total** | **240** | **1,368** | **76** | **42** |

The American Revolution scenes run about 4 hours 31 minutes at normal speed. **With ships** returns 136 studies, including river crossings, amphibious operations and evacuations on land maps. **Naval charts** selects the water and island maps. **Vessel totals** selects cases where the two sides can be compared on a stated basis. For example, at [Valcour](../battles/1776/valcour-island.json) the British figure of 32 is a minimum. At [the Chesapeake](../battles/1781/battle-capes.json), 24 French and 19 British ships of the line represent the opposing fleets on 5 September. Barras’s approaching squadron has a separate role.

The scope includes the Canadian expedition, the Hudson and Philadelphia campaigns, the southern war, the frontier, the Spanish Gulf and Mississippi operations, and the Virginia campaign. The Atlantic, Caribbean, European and Indian Ocean studies trace the wider wars involving Britain, France, Spain, the Dutch Republic and regional powers. Many of these actions involved no American troops or ships. The final studies distinguish the arrival of peace terms, local transfers of authority and actual departures.

## Reading the order of battle

The 2,691 groups, 2,585 selectable subdivisions and 2,635 additional roster entries are counts of entries across studies. A commander, company or ship may recur. A marker may represent a whole formation, an advance party, a staff, a group of civilians or a single vessel.

* Each [order of battle](../../../docs/study-format.md#order-of-battle) records named leaders in `commanders` when the study supports an attribution. Read `commandNote` and the formation notes for changes of command, shared authority or conflicting accounts.
* Follow a **group** for its movement between scenes. A **subdivision** has a position relative to that group. Internal spacing and individual stations are illustrative.
* A **roster** records names and roles without assigning unsupported individual positions. A service roll may cover several days. Do not infer simultaneous attendance from the number of names.
* The **People** comparison gives both sides at a stated time in 65 studies. Nine others record only one side’s total. Estimates carry an ≈ sign. A detached force outside the comparison has a separate entry. Missing totals indicate insufficient comparable evidence.
* Troop and vessel figures use separate units. One vessel can appear under successive commands. Check the scene and count reference before comparing the roster to a headline total.
* Terrain, spacing, flags, tracks and timing are teaching aids. Geographic relationships have been simplified to keep groups visible. The maps cannot establish exact routes, times, national affiliations or numbers from the artwork alone.

## Where to start historical review

Start with the [orders of battle by year](OOB.md) and the [review guide](../../../docs/oob-review.md). All 240 studies have evidence for each listed group. Fifty-one have a Nafziger return for the action, 120 use a related return and 69 have no matching return in this search. The [inventory](nafziger.json) records which files could be read.

Each study cites Wikipedia and at least two other URLs. The 2,611 citations point to 1,237 distinct URLs. Several links can draw on the same account. Some cover only the surrounding campaign, and some names or assignments rely on a single detailed narrative. The review notes identify conflicts, estimates and gaps. Independent corroboration of every regiment, captain and individual is still incomplete.

| Study | Evidence to compare |
| --- | --- |
| [Concord](../battles/1775/concord.json) | The park estimates about 400 provincials facing 96 regulars at the bridge. Coburn estimates at least 490 provincials. The 120 men at Barrett’s farm were away from the bridge. Hayward’s 37 names plus the two Acton men killed give 39 roster entries, while the narrative suggests about 38 present. |
| [Ridgefield](../battles/1777/ridgefield.json) and [Fort Ann](../battles/1777/fort-ann.json) | The Ridgefield narrative supports Gold Selleck Silliman and Sir William Erskine despite two conflicting names in the infobox. At Fort Ann, compare the roles of Pierse Long and James Gray and the rank of John Hill. |
| [Oriskany](../battles/1777/oriskany.json) and [Fort Stanwix](../battles/1777/fort-stanwix.json) | The two park accounts differ on Sir John Johnson’s whereabouts. The study places Major Watts with the Royal Yorkers and distinguishes the Oneida party with Herkimer from the Mohawk and Seneca parties opposing him. |
| [Freeman’s Farm](../battles/1777/freemans-farm.json), [Bemis Heights](../battles/1777/bemis-heights.json) and [the surrender](../battles/1777/saratoga.json) | Compare changing rosters and Arnold’s authority on different dates. The park identifies the 53rd Foot’s two flank companies. Listing a whole regiment in their place would overstate the force. |
| [Setauket in December](../battles/1777/setauket-december.json) | Compare the three vessels Giffin names with Webb’s description of his own vessel and three others. Keep the December expedition distinct from the [August action](../battles/1777/setauket.json). |
| [The Hook](../battles/1781/the-hook.json) and [Yorktown](../battles/1781/yorktown.json) | The Gloucester accounts differ between 3 and 4 October. Check the army establishment, Knox’s 1 October muster and the detachments operating on both sides of the York River. |
| [Grand Turk](../battles/1783/grand-turk.json) | Compare the reported 167, 250 and roughly 350 men ashore and the competing accounts of Nelson’s and King’s roles. |
| [Arkansas Post](../battles/1783/arkansas-post-1783.json) | Clark’s declaration, Bearss’s reconstruction and Du Breuil’s letter count different groups. Check the names, affiliations and size of each party separately. |
| [New York evacuation](../battles/1783/new-york-evacuation.json) | Compare the two inspection registers for Black evacuees with the Bowler family’s entry aboard Nisbet. The 25 November handover of the city is one event in a longer sequence of departures. |

At Concord, compare the [Library of Congress scan](https://tile.loc.gov/storage-services/public/gdcmassbookdig/battleofapril19101cobu/battleofapril19101cobu.pdf#page=170), printed pp. 80–85, with the [text edition of Coburn](https://www.gutenberg.org/files/49742/49742-h/49742-h.htm#Page_11_11). These are two editions of the same work. The park’s [North Bridge account](https://www.nps.gov/mima/north-bridge-questions.htm) and [Muster Field account](https://www.nps.gov/places/the-muster-field.htm) were available. The separate NPS landscape inventory was unavailable. The field boundaries need checking and no roster assessment cites that inventory.

Coverage is selective. Smaller local encounters, independent cruises, convoy escorts and privateering are unevenly represented. Many Indigenous participants, militia members, sailors and people attached to the armies appear only in collective descriptions. Muster rolls, individual ships’ logs, community histories and records in the participants’ own languages are priorities for further work.

## Maintaining the collection

The version 2 JSON studies in [battles](../battles/) are authoritative. Edit their `review`, `accuracy` and `sources` fields when revising a claim. The [source index](sources.json) retains original aliases for the early authoring helper and adds generated links prefixed with `ref:`. Some old aliases are research leads. The study itself records which sources were used. The archived [draft helper](draft.py) writes only the original 20 drafts to an ignored directory. Keep those drafts separate from the current studies.

Run these commands from the project root after editing a study.

```sh
npm run audit:oob -- --write
npm run audit:revolution -- --write
npm test
npm run audit:oob
npm run audit:revolution
npm run build
npm run test:browser
node offline.cjs Battle-Atlas.html lexington
```

The audit checks dates, reciprocal study links, citation structure, overlapping totals, unit appearances, land positions and vessel routes. It also verifies that the queue and source index match the published studies. It does not certify historical claims or fetch live pages. The renderer checks scene geometry and replay. For browser review, test the opening, chronology, related links, playback controls, roster lookup, source notes and review export. Include a short landscape phone as well as desktop and portrait layouts. Check both the Valcour escape and a crowded land study such as Monmouth.
