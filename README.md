# Battle Atlas

Battle Atlas is a historical map player and study editor that runs on the web or offline. It includes 240 studies of the American Revolution and two of the French Revolution. Each study has its own map, order of battle, timeline, source list and reconstruction notes.

## Run the atlas

Use Node.js 20.19+ or a current LTS release. Install the development tools once and build the site.

```sh
npm ci
npm run build
```

Serve the contents of `dist/` from any static host, including a GitHub Pages project directory. All asset paths are relative. A link ending in `#concord/2` opens Concord at scene 2, counting from zero. Building the site does not publish it.

The web player starts with the selected study and its terrain code. A direct link to a saved study reads that one draft. **Battles**, **Order of battle**, **Field guide** and **Workshop** load separately. Browsing or following study links loads the catalogue. The first text search loads the search index. **For review** loads the files needed for the current page.

The map stops redrawing when paused and idle. During playback, the player adjusts map resolution to keep motion smooth on slower devices. Recent views can reuse rendered terrain. On HTTPS and localhost, the browser can also keep the terrain from one public opening view across visits, up to 9 MiB. Opening a different published link replaces that view. Saved drafts stay out of this cache. The [startup measurements](docs/startup-performance.md) cover first visits, reloads and the cost of opening features for the first time.

To use the full collection offline, keep the built folder together and open `dist/index.html` from disk. External source links still require internet access.

For a single HTML file with the studies, fonts and artwork embedded, run the following command. The second argument chooses the opening study. Omit it to use the campaign default.

```sh
node offline.cjs Battle-Atlas.html lexington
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

All **242 studies** have a source review. Open **Order of battle evidence** for the comparison, or select a group and expand **Formation evidence** for its commanders, numbers and named entries. The numbers in brackets link each assessment to the study’s source list. Exports preserve those numbers.

| Browse the reviews | Studies | Same action in Nafziger | Related forces only | No matching return located |
| --- | ---: | ---: | ---: | ---: |
| [American Revolution](campaigns/american-revolution/research/OOB.md) | 240 | 51 | 120 | 69 |
| [French Revolution](campaigns/french-revolution/research/OOB.md) | 2 | 1 | 0 | 1 |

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

The list shows up to 20 results per page. Use the arrows or select a page directly. The menu remembers your page when you reopen it. Changing a search or filter returns you to the first page of matching studies. Each campaign heading counts all of its matches across pages.

**Order of battle** lets you search within a study. A named subdivision or ship with a position can be selected on the map. The **Roster** below a formation lists additional names and roles without separate coordinates. The roster may cover a longer period than the strength return. **Export order of battle** saves a JSON roster with the comparison dates, command notes and evidence. On a phone, tap the title or its plus button to open the panel.

**Battles → For review** shows pending questions alongside each study. Expand **Sources** to check which claims each link supports. **Export review notes** saves every filtered match across all pages as JSON. If a file fails to load, retry the export to finish the download. You can also browse the [review queue by year](campaigns/american-revolution/research/REVIEW.md). The [coverage notes](campaigns/american-revolution/research/HANDOFF.md) explain the evidence and remaining gaps.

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
| `node atlas.cjs check campaigns/french-revolution` | One campaign, including its extensions |
| `npm run check` | All published studies, scene cameras and eight playback samples per scene |
| `npm run verify` | Published studies plus the trusted [training example](examples/training-field.js) |
| `npm run audit:oob` | Published evidence, source numbers, Nafziger inventories and campaign reports |
| `npm run audit:revolution` | Historical source index, review queue, links, totals, land positions and vessel routes |
| `npm run test:browser` | Both editions at three screen sizes, deferred downloads, saved links, cache invalidation, pagination, exports, retries and idle rendering |
| `npm run benchmark -- --startup 11 70 4` | Cold visits, return visits and first clicks over 11 trials with gzip, 70 ms latency and a 4 Mbps download cap. Append `concord` to measure a direct link or `--mobile` to simulate a slower phone. |
| `npm run benchmark -- concord 9 70` | Median roster export, startup, first visit, return and roster panel times over nine trials with 70 ms added per browser request |
| `npm run benchmark -- --library 9` | First and repeated library, review, search and full export timings in both editions, plus initial review bytes and element count |

Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`. Playwright uses a temporary browser profile. The tests serve assets from a temporary build and keep the offline edition disconnected.

The library benchmark measures from an action through data loading and layout in a fresh page per trial. The byte count is the size of the requested review JSON after decompression. Add a delay in milliseconds after the trial count to simulate request latency. See the [library measurements and tradeoffs](docs/library-performance.md) for the 242-study comparison.

For a local comparison, run `npm run benchmark -- concord` on each revision using the same machine and browser. The [benchmark](scripts/benchmark.js) defaults to seven trials with no added delay. Choose any published ID other than the opening study. Each trial opens a fresh page, switches to the chosen study, returns to the opening map and switches back. Browser times end when the terrain reaches the canvas. Roster timing includes starting a new Node process.

For a checkout that predates the benchmark, copy `scripts/benchmark.js`, `scripts/benchmark-library.js` and `scripts/benchmark-startup.js` into its `scripts/` directory. Run `npm ci` there, then use the same benchmark command in both checkouts.

## Historical scope

Each American Revolution study cites Wikipedia and other accounts. These include park histories, museum and university publications, service histories, published correspondence and eyewitness records. Their coverage varies. Consult the review notes before using a company assignment or strength as an established fact. The campaign includes international operations involving Britain, France, Spain, the Dutch Republic and regional powers. Many had no direct American participation. The selection leaves out many local encounters and cruises.

The two French Revolution studies remain available. The [Bastille](campaigns/french-revolution/research/oob/1789.md) combines Palloy’s plan, Coeuret’s description, Blanc’s garrison figures and the Élysée chronology. [Valmy](campaigns/french-revolution/research/oob/1792.md) draws on Chuquet’s campaign history, four Nafziger tables and French commemorative accounts. Each field guide links to the sources. Distances are compressed and actions are illustrative.

All scene art and UI miniatures are drawn procedurally. DM Sans and Jersey 10 are bundled under their respective SIL Open Font Licenses in [src/assets/fonts](src/assets/fonts).
