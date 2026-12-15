# Battle Atlas

Open `dist/index.html` directly in a modern browser. The app works without a network connection. Only the historical source links need internet access. To serve it locally, run `python3 -m http.server 8000 --directory dist` and visit `http://localhost:8000/`. No build or package installation is required.

## American Revolution

The campaign contains **240 studies in 15 theaters** from the April 1775 alarm to the final departures from New York Harbor in December 1783. Open [Lexington Green](dist/index.html#lexington/0) to begin. The last scene of each study offers the next one by date. **Battle overview** links to related actions that may be months or oceans apart.

| Follow a question | Start here |
| --- | --- |
| Who reached the North Bridge, and who was away at Barrett’s farm? | [Lexington](dist/index.html#lexington/0) → [Concord](dist/index.html#concord/0) → [Battle Road](dist/index.html#battle-road/0) |
| How did the northern armies change over one campaign? | [Fort Ticonderoga](dist/index.html#fort-ticonderoga-1777/0) → [Freeman’s Farm](dist/index.html#freemans-farm/0) → [Bemis Heights](dist/index.html#bemis-heights/0) → [Saratoga surrender](dist/index.html#saratoga/0) |
| Where did the horse and infantry take different routes? | [Cowpens](dist/index.html#cowpens/0) → [Guilford Courthouse](dist/index.html#guilford-court-house/0) → [The Hook](dist/index.html#the-hook/0) |
| How did the fleets affect the siege of Yorktown? | [Cape Henry](dist/index.html#cape-henry/0) → [Chesapeake](dist/index.html#battle-capes/0) → [Yorktown](dist/index.html#yorktown/0) |
| Where did fighting continue after Yorktown? | [The Saintes](dist/index.html#saintes/0) → [Trincomalee](dist/index.html#trincomalee/0) → [Arkansas Post](dist/index.html#arkansas-post-1783/0) → [Cuddalore](dist/index.html#cuddalore/0) |

**Battles** searches titles, commanders, subordinate formations, vessel names, places and source notes. Try `Pulaski` for Pułaski or `HMS Falcon`. Filter by the year a study begins or by theater. **With ships** includes lake and river crossings, coastal operations and evacuations. **Naval charts** selects 76 open-water and island maps. **Vessel totals** selects the 42 studies with comparable ship counts.

**Order of battle** lets you search within a study. A named subdivision or ship with a position can be selected on the map. The **Roster** below a formation lists additional names and roles without separate coordinates. The roster may cover a longer period than the strength return. On a phone, tap the title or its plus button to open the panel.

**Battles → For review** shows pending questions alongside each study. Expand **Sources** to check which claims each link supports. Export the filtered notes as JSON or browse the [review queue by year](research/revolution/REVIEW.md). The [coverage notes](research/revolution/HANDOFF.md) explain the evidence and remaining gaps.

## Explore

Choose a battle from **Battles**. **Play battle** runs the full guided sequence. Select a timestamp while paused to play one scene, or drag anywhere on the timeline to freeze a specific instant. **Replay scene** repeats that chapter. **Continue** resumes the full story. **Restart battle** returns to the first scene. Valmy runs for 1 minute 53 seconds and the Bastille for 1 minute 29 seconds at normal speed.

Battle story labels the active groups. The arrows follow their movements, and a gold ring picks out the place in the current caption. **Order of battle** restores the full roster. **Read aloud** uses a local English voice where one is available. The speaker separately toggles sound effects. Captions remain on. Reduced-motion mode shows a sequence of poses with static smoke. You can change this in **Map layers**.

Select a map label, figure, or roster row to focus a formation. At Valmy, the Prussian advance guard has three individually selectable fusilier battalions. The view follows the selected group as phases change.

Drag to rotate and tilt. Shift-drag or use two fingers to pan. Scroll or pinch to zoom. The compass faces north. The reset button restores the opening view. Keyboard controls include Space, Left, Right, +, −, R, Home and Escape. Use **Map layers** for place names, motion, an overhead projection or Valmy relief lines. **Field guide** contains reconstruction limits and sources for the current battle. The address fragment records the battle and zero-based phase, such as `#valmy/2`.

## Create a study

Choose **Battles → Workshop**. The practice draft is a fictional river crossing. Use **Copy study prompt** in a new conversation and supply the name of the battle, war and date to get a draft matching this format. Check the returned historical sources and placements. The app sends no requests to an AI service.

* **Open JSON** accepts one file, a group of files or an exported collection. You can also paste JSON into the **JSON** tab and select **Check file or import collection**. The review step skips duplicate IDs in a collection. Importing a single existing battle starts a copy.
* **Battle** sets the name, unique ID, campaign, place, date, evidence and map features. **Place features** opens the shape editor. Move the pointer over the map for coordinates. **Forces** sets each unit’s initial position. Choose a unit below the map before clicking. **Scenes** sets destinations, captions, highlights and explanations. Select **Add scene** to append a chapter. In **JSON**, specify timed bends, subdivisions, late arrivals and custom effects.
* **Preview** opens the selected chapter in the 3D player. Return to **Workshop** to continue editing. **Save in browser** stores a study locally and opens its first chapter. To revise a saved item, select **Edit** next to it in Battles. Browser data belongs to this browser and origin. Clearing site data erases local studies. A draft or preview is temporary.
* **Export JSON** saves a portable file. **Battles → Export saved studies** makes a backup of all local studies. Use this to transfer a collection between devices or to an offline edition. Browser storage may be unavailable in some file viewers. The built-in catalogue is independent of browser storage.

## Add a set of studies to the built-in catalogue

Use a recent Node release (20 or newer). There are no dependencies. Start with one JSON file per battle, using the same campaign name for entries to group together. For an example run these commands from the project folder.

```sh
mkdir -p drafts
node atlas.cjs new new-study drafts/new-study.json
node atlas.cjs check drafts/new-study.json
```

Replace the exercise with historical content and check again. Keep unpublished studies in `drafts/` and personal backups in `exports/`. Git ignores both folders. Copy only studies you want to publish into `packs/`. The build includes every JSON file there in the tracked `dist/battles/packs.js` catalogue, even if Git ignores the original file.

```sh
node atlas.cjs check packs
node test-kit.cjs
node research/revolution/audit.cjs
node atlas.cjs build
node offline.cjs Battle-Atlas.html lexington
```

The check command accepts several files or directories. It compiles the orders of battle, tests the terrain render and samples eight moments per scene. A bad file reports its filename and fails the command. Run `node catalog.cjs` to refresh the tracked catalogue after editing packs. For the Revolution campaign, `node research/revolution/audit.cjs --write` checks sources, references and map routes and refreshes the review queue and link index. Omit `--write` to check that they are current.

Build checks the integrated player and writes the static app in `out/`. The offline command inlines fonts, scripts and data. Its optional second argument is the opening study ID. Omit it to keep the standard Bastille opening. A URL fragment such as `#valcour-island/1` takes precedence.

## Battle Atlas file format, version 1

Read `examples/starter.json` first. `packs/concord.json` shows how to design an original field, while `packs/valmy.json` preserves a highly customized landscape and more detailed timing. Each file is a plain JSON object of up to 512 KiB. Text fields are plain text. Use 2–32 scenes and exactly two sides. IDs use lowercase letters, numbers and hyphens, starting with a letter. Keep them unique within their scope. Use `version` equal to 1.

| Field | Meaning |
| --- | --- |
| id, name, campaign, date, place | Stable battle ID and display text. Dates and scene times are labels in historical order. |
| start, theater | Optional calendar date in YYYY-MM-DD form and a geographic or campaign label. These drive sorting and filtering. |
| related | Optional list of 1–12 distinct study IDs. The player displays links for IDs available in the current library. |
| review | Optional plain text describing disputed details or open questions. Appears in the review queue, roster, overview and field guide. |
| overview, accuracy, sources | Paragraph or list of paragraphs, reconstruction limits, and a list of [title, HTTPS URL, scope]. An empty list is for practice drafts. |
| places | Named points, e.g. {"Bridge":[0,0]}. With a third coordinate the label sits at that absolute height. |
| terrain | Optional object. The default is rolling field artwork on level ground. |
| sides | Two named objects containing units. Add a short label and flag style as needed. The first is blue, the second red. |
| scenes | Chronological list of changes. Unmentioned groups hold position. |
| view, bounds, phoneSpan | Optional camera target east, south and height, yaw and elevation in radians, then field width and height. Bounds are [west,east,north,south]. phoneSpan sets mobile width. |
| fitScenes | Set to true to frame the watched groups, movements and cue positions in story mode. An explicit scene camera or a manual view takes priority. |

### Map

Use [east,south] points, north up. The origin is the field centre. Start within roughly ±70 across and ±45 vertically. The units are illustrative. Preserve relative orientation and important geographic relationships. Elevation comes from a sum of smooth hills. Each feature type is a list of shapes.

| Shape | Values |
| --- | --- |
| hills | [east,south,east radius,south radius,height]. Negative height creates a hollow. |
| woods | [east,south,east radius,south radius,tree count] |
| roads, rivers | [width,[east,south],[east,south],…] |
| bridges | [east1,south1,east2,south2,width] |
| walls | [east1,south1,east2,south2] |
| farms | [east,south,building count] |
| sea, islands | Set sea to true for a water chart. Each island is [east,south,east radius,south radius]. Use rivers on land maps for rivers and narrow channels. |

Set an integer seed to fix field patterns and tree positions. Lay rivers along low ground, align bridges to roads and check paths through crossings. A preset of "valmy" uses the original bespoke mill, road, stream and hill model. The Bastille retains custom towers, crowd movement and working bridges, so it runs as a separate JavaScript scene. It can be studied in the player but cannot be edited in the JSON workshop.

### Order of battle

Give each unit an id and name. Optional fields include short, kind, strength, note, icon, at, location, columns, rows, lift, children and roster. Strength is a legacy text label. Use at for a named place or point, or omit it for a later arrival. The number of figures is independent of troop strength.

* Each entry in `children` is [name, type, east offset, south offset]. Supply up to 18. They keep their offsets within their parent. Use a separate main entry for a unit that moves independently. The format supports one child level.
* Each entry in `roster` is [name, role]. Supply up to 100. Use it for a list of officers, crews, returns or companies without reliable individual positions. These names are searchable and create no additional markers or headcounts.
* Figure styles include `guard`, `veteran`, `officer`, `prussian`, `swiss`, `citizen`, `rider`, `ship` and `boat`. A rider denotes a mounted party. A citizen carries no field flag. Ships and open boats take one figure per marker or child, so omit rows and columns or set both to 1. Side flags use blue, red, none, france, eagle, king, paris or guards. Colors and flags are visual keys.

For a vessel comparison, supply `vessels` as a positive integer on each side and `fleetAt` on the study. State which types of ships and which date the count covers. At [the Chesapeake](packs/battle-capes.json) the totals count ships in the opposing lines on 5 September. A vessel that changes hands can have two entries with different dates of appearance. Keep any people comparison separate from this count.

### Comparable headcounts

Use `people` for a positive integer headcount on a side or unit. Mark approximate figures with `"estimate": true`. Supply `strengthAt` on the battle to identify the time and scope of the side totals. For Concord this reads “North Bridge · 09:30”. Each side total includes its participating units. It remains a historical reference as the clock advances. The viewer never adds a parent's count to its children or estimates a headcount from a formation name.

A unit outside this comparison takes `"separate": true`. For example, the four companies returning from Barrett’s farm have `"people": 120, "estimate": true, "separate": true`. Their size is distinct from the three companies with about 96 people guarding the crossing. Keep descriptions such as “4 light companies” in `kind`. Omit `people` when unknown. If only a shared count survives, use a side total and leave individual unit counts blank. Enter an explicit source in `sources` and explain any calculated remainder in the unit note. The editor exposes these fields under Forces. Older numeric strength strings remain readable.

### Scenes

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
* watch maps unit IDs to short descriptions for the story panel. Otherwise the engine picks up to two units, prioritizing moving ones. An optional scene camera contains the 3D target, two angles and a zoom factor.
* mist sets haze from 0 to 0.5. smoke lists points. A blast is one point. exchange lists pairs of opposing unit IDs for illustrative effects. Append a visual style of "small" or "cannon" and optionally the fraction when the second side responds. For more detailed choreography, see the symbols, flashes, lull, scatter and trim fields in Valmy. All positions and durations are editorial. The app does not model combat outcomes.
* End with a clear consequence. Record why a force moved and what changed. Distinguish uncertain events, modern place names, visual exaggeration and approximate times in accuracy. The checker cannot establish historical truth.

## Library API

```js
const kit = require('./kit.cjs');
const battle = kit.compile(require('./packs/concord.json'));
const world = battle.build();
const halfway = battle.actors(world, 2, battle, 0.5);
console.log(battle.stages, halfway.figures.length);
```

The same compiler is available as BattleKit.compile in the browser source. It accepts a JSON string or object, validates it, fills positions and labels, and creates a player-compatible battle. Geometry is generated only when needed. The engine, artwork, actor sampler, field generator, effects and workshop live under `dist/js/`. Edit original JSON files and regenerate `dist/battles/packs.js`. The historical Paris example in `dist/battles/` and the small exercise in `examples/training-field.js` illustrate the optional trusted JavaScript interface for entirely new geometry or character behavior. Imported JSON has no executable hooks.

## Historical scope

Each American Revolution study cites Wikipedia and other accounts. These include park histories, museum and university publications, service histories, published correspondence and eyewitness records. Their coverage varies. Consult the review notes before using a company assignment or strength as an established fact. The campaign includes international operations involving Britain, France, Spain, the Dutch Republic and regional powers. Many had no direct American participation. The selection leaves out many local encounters and cruises.

The two French Revolution studies remain available. The Bastille combines Palloy’s plan, Coeuret’s description, Blanc’s garrison figures and the Élysée chronology. Valmy draws on Chuquet’s campaign history and French commemorative accounts. Each field guide links to the sources. Distances are compressed and actions are illustrative.

All scene art and UI miniatures are drawn procedurally. DM Sans and Jersey 10 are bundled under their respective SIL Open Font Licenses in `dist/fonts/`.
