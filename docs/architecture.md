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
    extensions/bastille/
    tests/
  french-revolutionary-wars/
    campaign.json
    battles/1792/valmy.json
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
  index.html
  main.js
scripts/
tests/
examples/
docs/
```

* [Engine](../src/engine/index.js) exposes the shared compiler and renderer. It works without a DOM, file access, a campaign catalog or a particular study. A compile call validates a private copy, resolves the order of battle, builds per-scene positions and returns a playable object. `battle.pack` retains portable source data. `battle.sides` contains the compiled units, including positions and locations. A call to `battle.build()` creates a fresh world.
* [Library](../src/library/catalog.js) applies trusted campaign extensions to built-in studies, sorts by date and chooses the opening study. The same functions run in the browser and Node. A [roster report](../src/library/order-of-battle.js) uses only normalized study data.
* [Viewer](../src/viewer/player.js) owns playback state, input and rendering. It delegates labels, story panels, the order of battle, search, audio and map gestures to separate modules. The [Workshop](../src/workshop/editor.js) works on a draft and sends it through the same compiler before saving or previewing it. Both use shared [UI helpers](../src/ui).
* [Node tooling](../scripts) reads and checks the repository, runs render verification and bundles the app. The browser never scans directories or loads modules named by an imported study.
* [Tests](../tests) cover general behavior and integration. Campaign-specific expectations stay with the [American Revolution](../campaigns/american-revolution/tests), [French Revolution](../campaigns/french-revolution/tests) and [French Revolutionary Wars](../campaigns/french-revolutionary-wars/tests) studies.

## Loading and rendering

The [build](../scripts/build.js) validates the full catalogue before writing the site. The browser receives an entry for each study with its title, date, place, campaign, filtering flags and a relative URL. The [metadata module](../src/library/metadata.js) also generates two optional indexes. Search includes commanders, roster entries, scene captions and other study text. Review includes the notes and source lists used for export.

| File in `dist/` | When the browser requests it |
| --- | --- |
| `atlas.js` | Opening the web player, including a link to a specific scene |
| `data/studies/<id>.<hash>.json` | Opening a built-in study or copying it into the Workshop |
| `data/search.<hash>.json` | First full-text search |
| `data/reviews.<hash>.json` | First use of **For review** |
| `local.js` | Opening `index.html` directly from disk |

The [browser loader](../src/library/loader.js) shares in-flight requests and retains the six most recently used compiled studies. The JSON filenames include a hash of their contents, so a changed file gets a new URL and unaffected studies can stay in the HTTP cache. A retry bypasses the cached response. A later selection takes precedence if requests finish out of order. Workshop drafts and browser saves stay local.

The disk and single-file editions carry all published study data. They compile a study on selection and build the optional indexes in memory when needed. The single-file edition embeds both fonts and their license texts. All editions honor the same study IDs and scene numbers.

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

The default export supplies `build()` to create the terrain and optionally `prepare(battle)` for built-in choreography or labels. Keep generated geometry, per-visit state and random generators local to the preset. The [Valmy module](../campaigns/french-revolutionary-wars/extensions/valmy/index.js) builds relief around the mill. The [Bastille module](../campaigns/french-revolution/extensions/bastille/index.js) also supplies custom crowd movement, garrison heights and bridge timing. Its narrative, sources, forces and scene references are in [bastille.json](../campaigns/french-revolution/battles/1789/bastille.json).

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
