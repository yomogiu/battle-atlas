# How Battle Atlas fits together

A campaign owns its studies, evidence, regression tests and any custom scene code. An ordinary study is a single editable JSON file. It travels between the source tree, Workshop and saved library with its order of battle and references intact.

## Source layout

```text
campaigns/
  american-revolution/
    campaign.json
    battles/1775/concord.json
    research/
    tests/
  french-revolution/
    campaign.json
    battles/1789/bastille.json
    battles/1792/valmy.json
    extensions/bastille/
    extensions/valmy/
    tests/
src/
  engine/
    index.js
    compile.js
    legacy.js
    order-of-battle.js
    scenes.js
    actors/
    movement/
    rendering/
    terrain/
    validation/
  library/
  viewer/
  workshop/
  ui/
  assets/
  bootstrap.js
  index.html
  main.js
scripts/
tests/
examples/
docs/
```

* [Engine](../src/engine/index.js) exposes the shared compiler and renderer. It works without a DOM, file access, a campaign catalog or a particular study. [Study validation](../src/engine/validation/study.js) checks a private copy, resolves the order of battle and builds per-scene positions. The compiler adds the terrain builder and actor sampler. `battle.pack` retains portable source data. `battle.sides` contains the compiled units, including positions and locations. A call to `battle.build()` creates a fresh world.
* [Library](../src/library/catalog.js) applies trusted campaign extensions to built-in studies, sorts by date and chooses the opening study. The same functions run in the browser and Node. A [roster report](../src/library/order-of-battle.js) uses only normalized study data.
* [Viewer](../src/viewer/player.js) owns playback state, input and rendering. It delegates labels, story panels, the order of battle, search, audio and map gestures to separate modules. The [Workshop](../src/workshop/editor.js) works on a draft and sends it through the same compiler before saving or previewing it. Both use shared [UI helpers](../src/ui).
* [Node tooling](../scripts) reads and checks the repository, runs render verification and bundles the app. The browser never scans directories or loads modules named by an imported study.
* [Tests](../tests) cover general behavior and integration. Campaign-specific expectations stay with the [American](../campaigns/american-revolution/tests) and [French](../campaigns/french-revolution/tests) studies.

## Loading and rendering

The [build](../scripts/build.js) validates the collection and gives each study an immutable JSON URL. The [page bootstrap](../src/bootstrap.js) uses a compact list of study IDs and file revisions to resolve the fragment in the document head. It preloads the matching study, the player and its static dependencies, any required campaign code and both WOFF2 fonts. A saved link has no published URL. The [navigation controller](../src/viewer/navigation.js) looks up just its storage key.

| File in `dist/` | When the browser requests it |
| --- | --- |
| `atlas.js` and the shared `chunk` | Opening the web player |
| `data/studies/<id>.<hash>.json` | Opening a published study or copying it into the Workshop |
| `chunks/<preset>-atlas-<hash>.js` | Displaying a map or draft that uses that registered preset |
| `data/catalog.<hash>.json` | Browsing Battles or showing related and chronological study links |
| `chunks/library-atlas-<hash>.js` | Browsing Battles |
| `chunks/guide-atlas-<hash>.js` | Opening the field guide or source notes |
| `chunks/roster-atlas-<hash>.js` | Showing the order of battle, a formation or its evidence |
| `chunks/editor-atlas-<hash>.js` | Opening Workshop or Edit, including the dialog, planning map, editor styles and starter study |
| `data/search.<hash>.json` | First full-text search |
| `data/reviews.<hash>.json` | A review page or export needs a note in that file |
| `local.js` | Opening `index.html` directly from disk |

The [shared imports](../scripts/player-shared.js) group dependencies already used on the first screen into one cacheable module. [Deferred views](../src/ui/lazy-view.js) share a pending import, show a retry on failure and check that the requesting view still exists before rendering. A 65 ms mouse hover or keyboard focus can start the Battles, guide or roster download. A browser reporting data-saver mode skips this step. Draft enumeration waits for a feature that needs the collection.

The [browser loader](../src/library/loader.js) shares requests and retains the six most recently used compiled studies. The catalogue response must match the original route order and IDs before the loader adds names, dates, locations and filtering flags to those same entries. A study can open while this request is pending or unavailable. The [metadata module](../src/library/metadata.js) also generates the full-text index and partitions review notes and source lists.

The build registers preset IDs and import functions. Validation can recognize a preset before its first download. The selected terrain code must be ready before the player or planning map calls `build()`. The loader runs trusted choreography only on published studies. Imported JSON cannot register a module.

A retry bypasses a failed JSON response in the HTTP cache. The newest selection wins if downloads finish out of order. Workshop drafts and browser saves stay local. See [startup measurements](startup-performance.md) for the effect on initial loads and the first use of each feature.

On a host with configurable cache headers, files under `data/` and `chunks/` can use long-lived immutable caching. Revalidate `index.html` so returning readers discover new releases. The page versions its script and stylesheet URLs. Revalidate those assets too if the host ignores query parameters in its cache key. Retain old chunks during a rolling deployment so a tab from the previous release can still open deferred features.

### Browsing and review

The [browse index](../src/library/browse.js) orders the catalogue once, applies metadata filters, ranks title matches and groups results by campaign before taking a page. The [menu](../src/viewer/library.js) renders at most 20 studies and builds source links on the first expansion of each note. The page selector and campaign counts reflect the complete result. Full-text search supports substring matches across commanders, roster entries, scene captions and other study text, so the first query loads one index covering every published study.

The 16 most recent filter combinations retain references to matching rows. The Workshop replaces entries on save or preview. An addition, removal, reorder or replacement invalidates the browse index, including when a draft keeps the same ID. Only published data uses the shared search and review files.

Review files follow the published chronology. The first file has up to 20 studies. Each later file holds up to 40, so two consecutive pages can share a download. The loader maps published IDs to files independently of the visible page. A filter can span several files. Review requests share six download slots and a cache of the 16 most recently used files. Each file is checked before use.

A full export can take more round trips on a cold connection. It reuses completed and pending downloads and writes the requested selection in display order after every required file succeeds. The current 242 studies fit into seven files. After the first unfiltered page opens, all six remaining files can download in parallel.

The disk and single-file editions embed the editor and compress the study bodies, review files and search index separately with gzip. A search reads the index once. A full review export decodes the review files without opening any maps. On selection the [embedded reader](../src/library/embedded.js) and loader restore the study's review and sources from the same cache before validation and compilation. Unreviewed studies keep their own source lists.

The MIT-licensed `fflate` decoder is bundled only in the disk and single-file players. The single-file edition embeds both fonts and their license texts. All editions honor the same study IDs and scene numbers.

Both web fonts are checked in alongside their TrueType sources. To regenerate them after a font change, run these commands in `src/assets/fonts/` with FontTools 4.61.1 and Brotli 1.2.1. Normal builds use the existing WOFF2 files.

```sh
python3 -m fontTools.ttLib.woff2 compress dm.ttf -o dm.woff2
python3 -m fontTools.ttLib.woff2 compress jersey.ttf -o jersey.woff2
```

### Drawing and verification

The [miniature artwork](../src/ui/icons.js) groups pixels of the same color into SVG paths, preserving translucent highlights in separate layers. The player reuses the markup for each flag and portrait variant. A roster keeps each side and its detachments together for search, selection and comparison.

The [field grid](../src/engine/terrain/grid.js) shares vertices between adjacent tiles. The [rasterizer](../src/engine/rendering/raster.js) projects two columns at a time. Each wide opaque triangle contributes only its covered span to each row of the shadow map. A level field that covers the entire light view can fill its ground depth one row at a time. Hills, clipped fields and masked textures retain the general path. The [lighting pass](../src/engine/rendering/renderer.js) uses five guard rows at each end of the depth buffer so its neighbor reads stay in bounds.

The [map cache](../src/viewer/map-cache.js) holds the latest terrain pixels and depth per compiled study, with limits of six studies and 24 MiB of buffers. A hit requires the same projection, dimensions, scene, geometry state, weather and contour setting. A revised draft gets a new compiled object even when its ID stays the same. Each visit builds a fresh world. A cache hit skips rasterization and defers the shadow pass until a view changes. Only permanent faces cast shadows, so a moving bridge cannot affect the cached lighting. Figures, routes and labels are drawn separately.

On secure web origins, the [opening frame cache](../src/viewer/opening-frame.js) can save the public scene that opened the page, including a deep link. An idle write replaces a single pixel and depth pair in IndexedDB per app directory, up to 9 MiB. A small local storage marker records the player version, study revision and scene number after a successful write. In-app navigation leaves that slot alone. The cache excludes drafts, overlays and offline files.

Reads overlap module downloads. The stored frame must already be available at render time and match the player, study, scene, full view key and buffer dimensions. The renderer draws a fresh frame on blocked storage, missing or stale data, a late response or a changed view.

In Node, `atlas.cjs oob <id>` searches published filenames and validates only the matching study. Reports and migrations need the registered preset names and never execute campaign modules. `atlas.cjs list` uses discovery and [chronological ordering](../src/library/chronology.js) without compiling playable studies. Use `npm run check` or `npm run build` for full validation, including cross-study references and rendering.

For large collections, [render verification](../scripts/verify-catalog.js) distributes ordinary studies across up to four Node workers. Each worker receives portable data and runs the same scene checks. The main thread checks trusted presets with their custom behavior, reports results in catalogue order and waits for all checks to pass before writing the site. Small collections and individual drafts run on the main thread.

The player requests frames for playback and for changes to a paused map. The [quality controller](../src/viewer/quality.js) uses available device hints for the initial resolution and measures drawing time during playback. It reduces the canvas resolution after sustained slow frames and waits for sustained headroom before increasing it again. Pausing restores the resting resolution. The camera, label layout and timeline still use the same coordinates and elapsed time.

## Add a campaign

1. Create `campaigns/<campaign-id>/campaign.json`. Match `id` to the directory name. The display `name` must be unique across campaigns.
2. Put each [version 2 study](study-format.md) in `battles/<year>/<study-id>.json` under that directory. Use the manifest’s display name for `campaign` and an ISO calendar date for `start`. Optional nested folders after the year are supported. All study IDs must be unique across campaigns because URLs and saved files use them.
3. Keep citations with each study. Store supporting files in a sibling `research/` directory and put focused regression tests in `tests/*.test.js`. Discovery visits only published JSON in the battles tree. Hidden directories are skipped.
4. Run `node atlas.cjs check campaigns/<campaign-id>`, then `npm test` and `npm run build`. For a single draft use `node atlas.cjs check drafts/my-study.json`. The complete build checks links and IDs across the library.

A minimal manifest needs only its ID and name.

```json
{
  "id": "practice",
  "name": "Practice"
}
```

The optional `description` explains coverage. Use `sequence` to give an array of study IDs for a date with more than one event, as in the [April 19 sequence](../campaigns/american-revolution/campaign.json). Other ties use study ID. One manifest may set `opening` to a local ID. The offline command can override that default.

To include a campaign in `npm run audit:oob`, add a `research/nafziger.json` inventory and a source assessment to every study. Use `{}` for the inventory if the campaign has no applicable records. The [review guide](oob-review.md#maintaining-the-review) explains how to check citations and generate the campaign and year reports.

## Campaign extensions

Place trusted code in `extensions/<study-id>/index.js`. Add that ID to the owning manifest’s `extensions` list and use `"terrain": {"preset": "<study-id>"}` in the corresponding study. Only declared presets are loaded. An imported JSON file cannot supply an executable path.

The default export supplies `build()` to create the terrain and optionally `prepare(battle)` for built-in choreography or labels. Keep generated geometry, per-visit state and random generators local to the preset. The [Valmy module](../campaigns/french-revolution/extensions/valmy/index.js) builds relief around the mill. The [Bastille module](../campaigns/french-revolution/extensions/bastille/index.js) also supplies custom crowd movement, garrison heights and bridge timing. Its narrative, sources, forces and scene references are in [bastille.json](../campaigns/french-revolution/battles/1789/bastille.json).

The built-in Bastille has custom choreography and is excluded from the Workshop template menu. A JSON copy using its terrain gets the ordinary formation sampler. Only the registered catalog entry receives the special behavior.

## Use the engine directly

Run this example from the repository root as a Node ES module.

```js
import { readFileSync } from 'node:fs';
import { compile } from './src/engine/index.js';

const file = 'campaigns/american-revolution/battles/1775/concord.json';
const battle = compile(readFileSync(file, 'utf8'));
const world = battle.build();
const halfway = battle.actors(world, 2, battle, 0.5);
console.log(battle.stages, halfway.figures.length);
```

Use `createCompiler(new Map([[id, preset]]))` to provide terrain presets explicitly. The [training field](../examples/training-field.js) shows an example paired with [ordinary JSON](../examples/training-field.json). For built-in behavior, `loadCatalog()` in [scripts/catalog.js](../scripts/catalog.js) returns the compiled `atlas`, its `opening`, source `files` and the registered `compile` function. Pass a campaign directory to work with just that campaign.

## Upgrading an existing checkout

| Earlier location or command | Current equivalent |
| --- | --- |
| `packs/<id>.json` | `campaigns/<campaign-id>/battles/<year>/<id>.json` |
| `research/revolution/` | [campaigns/american-revolution/research](../campaigns/american-revolution/research) |
| Shared globals and concatenated scripts in `dist/js/` | ES modules in [src](../src) |
| `node catalog.cjs` | `node atlas.cjs list` to inspect the catalog. Builds discover studies automatically. |
| `node test-kit.cjs` and `node verify.cjs` | `npm test` and `npm run verify` |
| `node build.cjs` and `out/` | `npm ci` followed by `npm run build` writes `dist/` |

The root `atlas.cjs`, `kit.cjs` and `offline.cjs` entry points remain available. Rebuild before publishing the contents of `dist/`. The generated files can run at the root of a static host or under a project path.
