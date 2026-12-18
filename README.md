# Battle Atlas

Battle Atlas is a historical map player and study editor that runs on the web or offline. It covers the American Revolution, the French Revolution and the [French Revolutionary Wars](campaigns/french-revolutionary-wars/README.md). Each study has its own map, order of battle, timeline, source list and reconstruction notes.

## Run the atlas

Use Node.js 20.19+ or a current LTS release. Install the development tools once and build the site.

```sh
npm ci
npm run build
```

Serve the contents of `dist/` from any static host, including a GitHub Pages project directory. All asset paths are relative. A link ending in `#concord/2` opens Concord at scene 2, counting from zero. Building the site does not publish it.

The web player loads a small catalogue and the selected study. Campaign, year, theater and naval filters work from that catalogue. The first text search or review request loads its own index. Returning to a study can reuse the browser cache. The map stops redrawing when paused and idle. During playback, the player adjusts the map resolution to keep motion smooth on slower devices.

To use the full collection offline, keep the built folder together and open `dist/index.html` from disk. External source links still require internet access.

For a single HTML file with the studies, fonts and artwork embedded, run the following command. The second argument chooses the opening study. Omit it to use the campaign default.

```sh
node offline.cjs Battle-Atlas.html lexington
```

To include only one campaign, add its folder name after the opening study. This builds the French Revolutionary Wars edition with Valmy selected.

```sh
node offline.cjs Battle-Atlas-French-Revolutionary-Wars.html valmy french-revolutionary-wars
```

## Find your way around the repository

| To work on | Start in |
| --- | --- |
| A historical study | [campaigns](campaigns) → campaign → `battles/<start-year>/<id>.json` |
| A custom map or scene | The owning campaign’s `extensions/<id>/` folder |
| Shared terrain, actors, movement and validation | [src/engine](src/engine) |
| Library order, viewer or authoring tools | [src/library](src/library), [src/viewer](src/viewer), [src/workshop](src/workshop) |
| Catalog discovery, builds and verification | [scripts](scripts) and [tests](tests) |
| Historical review | The campaign’s `research/` and `tests/` folders |

The [architecture guide](docs/architecture.md) explains how to add campaigns and keep custom behavior local. The [study format](docs/study-format.md) documents version 2 and the [order of battle](docs/study-format.md#order-of-battle). Edit the source folders. Each build regenerates the ignored `dist/` directory.

## Check a roster

The atlas includes source reviews for individual claims. Open **Order of battle evidence** for the comparison, or select a group and expand **Formation evidence** for its commanders, numbers and named entries. The numbers in brackets link each assessment to the study’s source list. Exports preserve those numbers.

| Browse the reviews | Studies | Same action in Nafziger | Related forces only | No matching return located |
| --- | ---: | ---: | ---: | ---: |
| [American Revolution](campaigns/american-revolution/research/OOB.md) | 240 | 51 | 120 | 69 |
| [French Revolution](campaigns/french-revolution/research/OOB.md) | 1 | 0 | 0 | 1 |
| [French Revolutionary Wars](campaigns/french-revolutionary-wars/research/OOB.md) | 725 | 140 | 512 | 73 |

The [review guide](docs/oob-review.md) explains the evidence ratings, unresolved disagreements, archive links and checksums. Even a return for the same action can cover just one side or an earlier phase.

## American Revolution

The campaign contains **240 studies in 15 theaters** from the April 1775 alarm to the final departures from New York Harbor in December 1783. Choose **Lexington Green** in the library to begin. The links below open the source studies. The last scene of each study offers the next one by date. **Battle overview** links to related actions that may be months or oceans apart.

| Follow a question | Start here |
| --- | --- |
| Who reached the North Bridge, and who was away at Barrett’s farm? | [Lexington](campaigns/american-revolution/battles/1775/lexington.json) → [Concord](campaigns/american-revolution/battles/1775/concord.json) → [Battle Road](campaigns/american-revolution/battles/1775/battle-road.json) |
| How did the northern armies change over one campaign? | [Fort Ticonderoga](campaigns/american-revolution/battles/1777/fort-ticonderoga-1777.json) → [Freeman’s Farm](campaigns/american-revolution/battles/1777/freemans-farm.json) → [Bemis Heights](campaigns/american-revolution/battles/1777/bemis-heights.json) → [Saratoga surrender](campaigns/american-revolution/battles/1777/saratoga.json) |
| Where did the horse and infantry take different routes? | [Cowpens](campaigns/american-revolution/battles/1781/cowpens.json) → [Guilford Courthouse](campaigns/american-revolution/battles/1781/guilford-court-house.json) → [The Hook](campaigns/american-revolution/battles/1781/the-hook.json) |
| How did the fleets affect the siege of Yorktown? | [Cape Henry](campaigns/american-revolution/battles/1781/cape-henry.json) → [Chesapeake](campaigns/american-revolution/battles/1781/battle-capes.json) → [Yorktown](campaigns/american-revolution/battles/1781/yorktown.json) |
| Where did fighting continue after Yorktown? | [The Saintes](campaigns/american-revolution/battles/1782/saintes.json) → [Trincomalee](campaigns/american-revolution/battles/1782/trincomalee.json) → [Arkansas Post](campaigns/american-revolution/battles/1783/arkansas-post-1783.json) → [Cuddalore](campaigns/american-revolution/battles/1783/cuddalore.json) |

**Battles** searches titles, commanders, subordinate formations, vessel names, places and source notes. Try `Pulaski` for Pułaski or `HMS Falcon`. Filter by the year a study begins or by theater. **With ships** includes lake and river crossings, coastal operations and evacuations. **Naval charts** selects 76 open-water and island maps. **Vessel totals** selects the 42 studies with comparable ship counts.

**Order of battle** lets you search within a study. A named subdivision or ship with a position can be selected on the map. The **Roster** below a formation lists additional names and roles without separate coordinates. The roster may cover a longer period than the strength return. **Export order of battle** saves a JSON roster with the comparison dates, command notes and evidence. On a phone, tap the title or its plus button to open the panel.

**Battles → For review** shows pending questions alongside each study. Expand **Sources** to check which claims each link supports. Export the filtered notes as JSON or browse the [review queue by year](campaigns/american-revolution/research/REVIEW.md). The [coverage notes](campaigns/american-revolution/research/HANDOFF.md) explain the evidence and remaining gaps.

## Explore

Choose a battle from **Battles**. **Play battle** runs the full guided sequence. Select a timestamp while paused to play one scene, or drag anywhere on the timeline to freeze a specific instant. **Replay scene** repeats that chapter. **Continue** resumes the full story. **Restart battle** returns to the first scene. Valmy runs for 1 minute 53 seconds and the Bastille for 1 minute 29 seconds at normal speed.

Battle story labels the active groups. The arrows follow their movements, and a gold ring picks out the place in the current caption. **Order of battle** restores the full roster. **Read aloud** uses a local English voice where one is available. The speaker separately toggles sound effects. Captions remain on. Reduced-motion mode shows a sequence of poses with static smoke. You can change this in **Map layers**.

Select a map label, figure, or roster row to focus a formation. At Valmy, the Prussian advance guard has three individually selectable fusilier battalions. The view follows the selected group as phases change.

Drag to rotate and tilt. Shift-drag or use two fingers to pan. Scroll or pinch to zoom. The compass faces north. The reset button restores the opening view. Keyboard controls include Space, Left, Right, +, −, R, Home and Escape. Use **Map layers** for place names, motion, an overhead projection or Valmy relief lines. **Field guide** contains reconstruction limits and sources for the current battle. The address fragment records the battle and zero-based phase, such as `#valmy/2`.

## Create a study

Choose **Battles → Workshop**. The practice draft is a fictional river crossing. Use **Copy study prompt** in a new conversation and supply the name of the battle, war and date to get a draft matching this format. Check the returned historical sources and placements. The app sends no requests to an AI service.

* **Open JSON** accepts one file, a group of files or an exported collection. You can also paste JSON into the **JSON** tab and select **Check file or import collection**. The review step skips duplicate IDs in a collection. Importing a single existing battle starts a copy.
* **Battle** sets the name, unique ID, campaign, place, date, evidence and map features. **Place features** opens the shape editor. Move the pointer over the map for coordinates. **Forces** edits side and unit commanders, strength comparisons, starting positions, mapped subdivisions and roster entries. Choose a unit below the map before clicking. **Scenes** sets destinations, captions, highlights and explanations. Select **Add scene** to append a chapter. In **JSON**, specify timed bends, late arrivals and custom effects.
* **Preview** opens the selected chapter in the 3D player. Return to **Workshop** to continue editing. **Save in browser** stores a study locally and opens its first chapter. To revise a saved item, select **Edit** next to it in Battles. Browser data belongs to this browser and origin. Clearing site data erases local studies. A draft or preview is temporary.
* **Export JSON** saves a portable file. **Battles → Export saved studies** makes a backup of all local studies. Use this to transfer a collection between devices or to an offline edition. Browser storage may be unavailable in some file viewers. The built-in catalogue is independent of browser storage.

## Add or migrate a study

```sh
mkdir -p drafts
node atlas.cjs new new-study drafts/new-study.json
node atlas.cjs check drafts/new-study.json
node atlas.cjs list
node atlas.cjs oob concord
```

Start from the [fictional example](examples/starter.json) or a Workshop export. Replace the exercise, add evidence and a `start` date, set `campaign` to the name in the campaign manifest and save under its start year. The file name must match the study ID. Discovery is recursive within `battles/`. A normal study needs no code changes. Keep unpublished work in `drafts/` and personal exports in `exports/`.

The Workshop and compiler read version 1 studies and older browser saves. Use `node atlas.cjs migrate old.json drafts/updated.json` to write a separate version 2 file. The command refuses to overwrite an existing file. The `oob` command accepts a published ID or a JSON file and prints a roster report. Use **Workshop → Export JSON** to keep a complete playable study.

## Verify changes

| Command | Coverage |
| --- | --- |
| `npm test` | Engine, campaigns, CLI, Workshop, saved data, lazy loading, caching and render quality |
| `npm run test:engine` | Engine and a fictional study in isolation |
| `npm run test:campaigns` | Published studies and campaign-specific tests |
| `node atlas.cjs check campaigns/french-revolutionary-wars` | One campaign, including its extensions |
| `npm run check` | All published studies, scene cameras and eight playback samples per scene |
| `npm run verify` | Published studies plus the trusted [training example](examples/training-field.js) |
| `npm run audit:oob` | Published evidence, source numbers, Nafziger inventories and campaign reports |
| `npm run audit:revolution` | Historical source index, review queue, links, totals, land positions and vessel routes |
| `npm run test:browser` | Both editions at three screen sizes, project paths, failed downloads, navigation and idle rendering |

Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`. Playwright uses a temporary browser profile. The tests serve assets from a temporary build and keep the offline edition disconnected.

## Historical scope

Each American Revolution study cites Wikipedia and other accounts. These include park histories, museum and university publications, service histories, published correspondence and eyewitness records. Their coverage varies. Consult the review notes before using a company assignment or strength as an established fact. The campaign includes international operations involving Britain, France, Spain, the Dutch Republic and regional powers. Many had no direct American participation. The selection leaves out many local encounters and cruises.

The French Revolution opens in Paris at the [Bastille](campaigns/french-revolution/research/oob/1789.md) in 1789. That study combines Palloy’s plan, Coeuret’s description, Blanc’s garrison figures and the Élysée chronology.

Select **Battles → French Revolutionary Wars** to follow the wars of 1792–1802. The [campaign guide](campaigns/french-revolutionary-wars/README.md) connects the theaters and explains the evidence behind the maps. [Valmy](campaigns/french-revolutionary-wars/research/oob/1792.md#valmy) retains its original link, `#valmy/0`. Open **Battle overview** to follow related studies or **Field guide** to check the sources and reconstruction limits.

All scene art and UI miniatures are drawn procedurally. DM Sans and Jersey 10 are bundled under their respective SIL Open Font Licenses in [src/assets/fonts](src/assets/fonts).
