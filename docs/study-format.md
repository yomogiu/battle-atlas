# Battle Atlas study format

Version 2 stores a playable study in one UTF-8 JSON file of up to 512 KiB. Start with [River Crossing](../examples/starter.json). [Concord](../campaigns/american-revolution/battles/1775/concord.json) shows an ordinary field and [Valmy](../campaigns/french-revolutionary-wars/battles/1792/valmy.json) uses a registered terrain preset.

Set `version` to `2`. Give each study a unique ID of up to 48 lowercase letters, digits and hyphens, starting with a letter. Unit IDs follow the same rule and must be unique across both sides of a study. Use plain text for labels and prose. Every study has two sides and 2–32 scenes.

| Field | Meaning |
| --- | --- |
| id, name, campaign, date, place | Stable battle ID and display text. Dates and scene times are labels in historical order. |
| start, theater | Calendar date in YYYY-MM-DD form and a geographic or campaign label. Published files require a start date. These drive sorting and filtering. |
| related | Optional list of 1–12 distinct study IDs. The player displays links for IDs available in the current library. |
| review | Optional plain text describing disputed details or open questions. Appears in the review queue, roster, overview and field guide. |
| overview, accuracy, sources | Paragraph or list of paragraphs, reconstruction limits, and a list of [title, HTTPS URL, scope]. An empty list is for practice drafts. |
| places | Named points, e.g. {"Bridge":[0,0]}. With a third coordinate the label sits at that absolute height. |
| terrain | Optional object. The default is rolling field artwork on level ground. |
| orderOfBattle | The two sides, units and scope of strength comparisons. |
| scenes | Chronological list of changes. Unmentioned groups hold position. |
| view, bounds, phoneSpan | Optional camera target east, south and height, yaw and elevation in radians, then field width and height. Bounds are [west,east,north,south]. phoneSpan sets mobile width. |
| fitScenes | Set to true to frame the watched groups, movements and cue positions in story mode. An explicit scene camera or a manual view takes priority. |

## Map

Use [east,south] points, north up. The origin is the field centre. Start within roughly ±70 across and ±45 vertically. The units are illustrative. Preserve relative orientation and important geographic relationships. Elevation comes from a sum of smooth hills. Each feature type is a list of shapes.

| Shape | Values |
| --- | --- |
| hills | [east,south,east radius,south radius,height]. Negative height creates a hollow. |
| relief | Optional square grid of heights from 0 to 35, with 2–61 rows. The first row runs west to east from [−150,−150] to [150,−150]. The last ends at [150,150]. Samples are evenly spaced. The field interpolates between them, adds any hills and slopes down to lake and sea edges. |
| surface | Optional ground cover. Use `upland` for mountain pasture and exposed rock, `alpine` for snow on the upper slopes or `snow` for winter snow down to the valley floor. Use `delta` for cultivated Nile floodplain or `arid` for sand and bare ridges. Both of these draw palms, flat roofs and silt banks. Omit for the usual fields. Cover has no effect on elevation, tree positions or movement. Specify `ice` separately for any frozen water. |
| woods | [east,south,east radius,south radius,tree count] |
| roads, rivers | [width,[east,south],[east,south],…] |
| causeways | Same path format as roads. Width is the flat top of an embankment with sloping sides. Each end descends to ground level. Break the path at each bridge and continue it on the opposite bank. |
| marshes | Outline wet meadows, reed beds or flooded pasture with polygons in the same format as coasts. Use up to 24 polygons and 320 points for marshes. They change the ground cover on land. Rivers and lakes still define the open water. |
| dunes | Outline sandy ground with up to 24 polygons and 320 points in the same format as marshes. Add hills or relief for the heights. Marshes can mark wet hollows within the dunes. Water and beach edges stay in place. |
| ice | [river number, first scene, last scene]. Use 0 for the sea and all lakes together. |
| bridges | [east1,south1,east2,south2,width,optional type] |
| walls | [east1,south1,east2,south2,optional breach scene] |
| hedges | [east1,south1,east2,south2] |
| vines | [east1,south1,east2,south2] for one row of vines on stakes |
| ditches | [east1,south1,east2,south2] |
| earthworks | [first scene, point, point, …] |
| farms | [east,south,building count] |
| mills | [east,south] places a timber windmill with fixed sails on dry ground |
| churches | [east,south] marks a church or chapel on dry ground with a nave and bell tower |
| sea, islands | Set sea to true for a water chart. Each island is [east,south,east radius,south radius]. Append `"sand"` as a fifth item for a bare sandbank in a lake or sea. This keeps the same shoreline and changes the exposed surface. Use rivers on land maps for rivers and narrow channels. |
| shoals | Trace submerged banks on a sea or lake with up to 24 polygons in the same format as coasts, 320 points in all. Shallow water is pale green. It remains water, so a route can cross the bank or end on it at a grounding. Use a sand island for a bank above water. |
| coasts | On a sea chart, trace land with a list of polygons. Each polygon has 3–120 [east,south] points in shoreline order. The last point connects back to the first. Omit a duplicate closing point. Use up to 24 polygons and 320 points in total. Islands and polygons can overlap. On these charts the relief tapers to sea level over the last six units of land. |
| lakes | Trace up to 24 bodies of water with the same polygon format as coasts. Coasts and lakes share the 320 point budget. Lakes cut into the land before islands are added. On inland fields the banks are grassy and relief tapers to water level within six units. Leave several units of dry ground between neighbouring ponds to show a causeway. |

Count rivers and scenes from one. For example, `"ice":[[2,3,5]]` turns the second river pale blue during scenes 3 through 5. Its banks stay in place. Add a separate interval for a second freeze or a separate river for a reach that froze at a different time. Use up to 40 intervals. Cite the evidence for the particular crossings shown.

Draw hedges, vine rows and field drains as straight segments. Break them at lanes and farm entrances. For a vineyard, place several parallel rows three or four units apart. The vines follow the slope and leave gaps over water. A ditch has a dark bed with low turf banks and can be crossed on foot. Use a river for a watercourse that needs an explicit crossing. Each feature accepts up to 40 segments totalling 2,000 map units.

A wall stays intact unless its fifth value gives the first scene with a breach. Split the line at the two edges of the gap. For example, `[[-18,4,-5,4],[-5,4,5,4,6],[5,4,18,4]]` leaves the outer sections standing and replaces the middle ten units with low rubble from scene 6 onward. Choose a whole scene number from 2 through the final scene. Plot the troops’ route through the breach in the usual way.

For an earthwork, give the first scene in which the line exists, followed by two or more points. A row such as `[3,[-25,10],[-18,5],[-11,9]]` appears in scene 3 and remains visible through the end. Add a separate row for each later extension. Use up to 40 rows of 2–39 points each, with at most 2,000 map units of line in total. The map draws the banks in brown and leaves gaps at watercourses.

Set an integer `seed` to fix field patterns and tree positions. Lay rivers along low ground, align bridges to roads and check paths through crossings. A bridge defaults to `"timber"`. Use `"stone"` for masonry, `"pontoon"` for a floating crossing or `"flooded"` for submerged boards such as those at [Menin](../campaigns/french-revolutionary-wars/battles/1794/menin-breakout.json). The flooded deck is drawn in blue-green at water level. Use `"ford"` for a shallow river crossing on foot or horseback. It shows ripples over the riverbed. Use `"swim"` for a passage through deep water, shown by small wakes alone. Use `"ferry"` for a crossing by boat. One open boat marks the route between the banks. When a pontoon bridge replaces the boats, change the type to `"pontoon"` in the scene when the deck opens. Keep the endpoints of these crossings close to the banks. Use `"covered"` for a roofed timber bridge and `"covered-beams"` when the roof remains over the exposed beams. Use `"beams"` for a stripped deck without a roof, `"broken"` for a gap between the two ends or `"absent"` for a site without a bridge.

To change the crossing during a study, give scene numbers and types in the sixth slot. For instance, `[0,-5,0,5,4,{"1":"timber","3":"broken","6":"pontoon"}]` shows a wooden bridge in scenes 1–2, a gap in scenes 3–5 and a floating bridge from scene 6. The first entry must cover scene 1. Set later changes at the beginning of the scenes in which they apply. Check the paths against the available crossings in every scene.

A registered map uses only a `preset` in its terrain object. See [campaign extensions](architecture.md#campaign-extensions).

## Order of battle

Every study uses one `orderOfBattle` object. The [JSON Schema](order-of-battle.schema.json) describes this object, including the one inside an exported report. The compiler additionally resolves places, checks totals, normalizes commander names for duplicate detection and checks unit IDs against scene references.

The following fictional excerpt illustrates an inclusive headcount and a separate detachment.

```json
{
  "strengthAt": "River crossing · 09:00",
  "sides": [
    {
      "name": "Blue army",
      "label": "Blue",
      "commanders": ["A. North"],
      "people": 1200,
      "estimate": true,
      "units": [
        {
          "id": "west",
          "name": "Western division",
          "kind": "Division",
          "at": [-47, -8],
          "children": [
            {"name": "First", "role": "Battalion", "offset": [0, -4]},
            {"name": "Second", "role": "Battalion", "offset": [0, 4]}
          ],
          "roster": [{"name": "Valley company", "role": "Attached to First"}],
          "note": "The return gives a shared total."
        },
        {
          "id": "relief",
          "name": "Relief party",
          "kind": "Detachment",
          "people": 70,
          "separate": true,
          "note": "Arrives after the return."
        }
      ]
    },
    {
      "name": "Red army",
      "people": 800,
      "units": [
        {"id": "east", "name": "Eastern brigade", "kind": "Brigade", "at": [16, 0]}
      ]
    }
  ]
}
```

### Forces and command

* `sides` contains two objects in blue, red order. Each has a `name`, an optional short `label` for comparisons, an optional `flag` and 1–50 `units`. The side name identifies the force.
* A unit is a group with its own movement. Give it an `id` and a `name`. Published units include `kind` for their organizational description and `note` for evidence and caveats. `short` controls the map caption. `at` accepts a named place or a point. A later arrival such as `relief` needs an `enter` or `paths` entry in a scene. `location` supplies an initial location label.
* Sides and units may include `commanders`, a list of up to 25 distinct names, and `commandNote`, a short explanation of succession, shared roles or uncertainty. The same person may appear on a side and one of its units. The array alone gives no rank or chronology. Omit unsupported names. A disputed assignment can have a note alone, as in [Oriskany](../campaigns/american-revolution/battles/1777/oriskany.json).
* Preserve source wording and spellings in descriptive fields. Use `sources`, `accuracy` and `review` to explain the limits of a reconstruction. Structured names are drawn from individual studies and may use different titles or spellings across sources.

### Mapped subdivisions and roster entries

* `children` holds up to 18 objects with `name`, `role` and `offset` measured east and south from the parent. The subdivision follows the parent. Use another unit for independent movement. Mapped entries support one level of nesting.
* `roster` holds up to 100 objects with `name` and `role`. This is where service rolls, named personnel and unplaced groups belong. The player makes these names searchable without adding map figures or people to a total.
* Omit empty optional lists. Keep related names together in a single entry. A person named in a return may have been absent from a particular scene.
* Figure styles include `guard`, `veteran`, `officer`, `prussian`, `swiss`, `citizen`, `rider`, `wagon`, `balloon`, `ship` and `boat`. A rider denotes a mounted party. Use a wagon for baggage or supply trains. It defaults to one figure, follows the road bearing like a rider and carries no field flag. Only people belong in headcounts. A citizen also carries no field flag. Ships, open boats and tethered balloons take one figure per marker or child, so omit rows and columns or set both to 1. Side flags use blue, red, none, france, eagle, king, paris or guards. Colors and flags are visual keys.

* For a `balloon`, keep the horizontal position fixed during an ascent. A path such as `[[0,4,8],[0.3,4,8,7],[0.7,4,8,7],[1,4,8]]` raises the basket seven map units, holds and lowers it. The tether stays attached to the ground. Path heights apply within one scene. Finish at ground level before a following scene set on the ground. Only the people in the company count towards recorded strength.

### Strength and fleet comparisons

Use `people` for a positive integer headcount on a side or unit. Mark approximate figures with `"estimate": true`. Supply `orderOfBattle.strengthAt` to identify the time and scope of the side totals. For Concord this reads “North Bridge · 09:30”. Each side total includes its participating units. It remains a historical reference as the clock advances. The viewer never adds a parent's count to its children or estimates a headcount from a formation name.

A unit outside this comparison takes `"separate": true`. For example, the four companies returning from Barrett’s farm have `"people": 120, "estimate": true, "separate": true`. Their size is distinct from the three companies with about 96 people guarding the crossing. Keep descriptions such as “4 light companies” in `kind`. Omit `people` when unknown. If only a shared count survives, use a side total and leave individual unit counts blank. Enter an explicit source in `sources` and explain any calculated remainder in the unit note. The editor exposes these fields under Forces. Use `strengthNote` for a qualification that cannot be expressed numerically.

For a vessel comparison, supply `vessels` as a positive integer on each side and `orderOfBattle.fleetAt`. State which types of ships and which date the count covers. At [the Chesapeake](../campaigns/american-revolution/battles/1781/battle-capes.json) the totals count ships in the opposing lines on 5 September. A vessel that changes hands can have two entries with different dates of appearance. Keep any people comparison separate from this count.

The sum of known, included units cannot exceed a supplied side total. Smaller sums are valid when some unit counts are unknown. Personnel and vessel totals remain independent. [Ranger and Drake](../campaigns/american-revolution/battles/1778/ranger-drake.json) demonstrates a ship changing hands without increasing the fleet count.

### Source assessments

Published reviews live in `orderOfBattle.verification`. It is optional for new drafts and legacy imports. The [review guide](oob-review.md) describes the historical tests and the distinction between a campaign list and a dated return.

| Key | Meaning |
| --- | --- |
| `checked`, `summary`, `sources` | Review date in YYYY-MM-DD form, the comparison and a list of one-based positions in the study’s `sources` array |
| `nafziger` | A `coverage` value of `direct`, `context` or `none`, with a `sources` list pointing to the actual returns. Use an empty list for `none` |
| `sides` | Two assessments in the same order as the sides |
| `units` | One assessment per unit, keyed by its stable unit ID |

Each assessment repeats the subject’s `name`. It evaluates `identity` and `participation` separately. Include corresponding `commanders`, `people`, `vessels`, `children` and `roster` assessments wherever those fields occur on the subject. A group can have a short explanatory `note`. Use the same list order, repeat commander names and copy each entry’s name and role. Numeric assessments repeat the integer as `value`. The compiler rejects a missing, extra or mismatched assessment.

Each claim has a `rating` and `sources`. For example, `{"value":96,"rating":"documented","sources":[3]}` associates a count of 96 with the third source. Recheck every number when editing or reordering the bibliography. A copied study or a draft changed through the Workshop forms loses its previous review. A raw JSON edit can retain it, so check the citations before publication.

## Scenes

```json
{
  "time": "10:00",
  "title": "The crossing",
  "why": "The road on the far bank is now open.",
  "move": {"west": "East bank"},
  "watch": {"west": "Cross the river"},
  "cues": [[0, "Watch the blue division cross.", "Bridge"], [0.6, "The division reaches the far bank.", "East bank"]]
}
```

* Supply time, title, why and either a single caption with optional focus or a list of cues. The first cue starts at 0. Subsequent starts are increasing fractions of scene duration. For a custom marker append a label and east, south and optional absolute height to a cue. The engine estimates seconds from caption length unless specified.
* Use move for a straight path from the previous endpoint. Use paths for a custom movement with points [fraction,east,south,optional height above ground]. An existing unit must start where it last stopped. A route can introduce an absent formation. Repeating a position at a later fraction creates a pause. Use enter for a newly present unit without a route and exit for an array of IDs leaving the scene. Assign just one change per unit. Use locations for custom descriptions of endpoints.
* Set `shipState` for individual ship markers in a scene. For example, `"shipState": {"frigate": "damaged", "flagship": "furled"}` shows a shortened rig and sails tied up on the yards. Other states are `dismasted`, `wreck` and `burning`. Repeat the setting in every applicable scene. Omission restores the usual sails. The symbol describes the ship’s condition, leaving its identity and movement intact. Give the actual damage in the text.
* List foot unit IDs in `squares` for each scene in which they form or maintain hollow squares. For example, `"squares": ["guard"]` puts the figures of guard around a perimeter, with a separate square for each mapped child. Use 8–32 figures in multiples of four per marker (rows times columns). Omit the ID to return to ranks. Changes occupy the first third of a scene. A unit cannot also use trim or scatter in the same scene.
* watch maps unit IDs to short descriptions for the story panel. Otherwise the engine picks up to two units, prioritizing moving ones. An optional scene camera contains the 3D target, two angles and a zoom factor.
* `mist` sets haze from 0 to 0.5. `night` shades the map from 0 (daylight, the default) to 1 (dark). Use intermediate values for dawn and dusk. Figures and labels stay legible at night. `smoke` lists points. A `blast` is one point.
* `exchange` lists pairs of opposing unit IDs for illustrative effects. Append a visual style of `"small"` or `"cannon"` and optionally the fraction when the second unit responds. Set the fraction to 1 for fire without a reply, including on the final frame. The special style `"friendly-fire"` depicts a cannon exchange between two distinct units on the same side, as in the night action at Second Algeciras. For more detailed choreography, see the symbols, flashes, lull, scatter and trim fields in Valmy. All positions and durations are editorial. The app does not model combat outcomes.
* End with a clear consequence. Record why a force moved and what changed. Distinguish uncertain events, modern place names, visual exaggeration and approximate times in accuracy. The checker cannot establish historical truth.

## Version 1 migration and export

The CLI, browser imports and saved library all use the [same migration reader](../src/engine/legacy.js). It converts a private copy, so opening an older save leaves the stored original intact. Saving it writes version 2. To convert a file, run `node atlas.cjs migrate old.json new.json`.

| Version 1 | Version 2 |
| --- | --- |
| Top-level `sides`, `strengthAt`, `fleetAt` | The same keys inside `orderOfBattle` |
| Child tuple `[name, role, east, south]` | `{name, role, offset: [east, south]}` |
| Roster tuple `[name, role]` | `{name, role}` |
| Numeric strength such as `~1,200` | Numeric `people` and a boolean `estimate` when no explicit count exists |
| `Unknown` or an unquantifiable label | Omitted count, with other descriptions preserved in `strengthNote` |

The migration keeps existing side labels. A human editor can separate a leader’s name into `commanders` after checking the evidence. It never derives headcounts from unit names, the number of entries or map symbols.

**Export order of battle** and `node atlas.cjs oob <id-or-file>` produce a roster report with study metadata and sources. They omit the map and scenes. For a playable file use **Workshop → Export JSON**.
