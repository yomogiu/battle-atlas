# Startup performance

At 4 Mbps and 70 ms latency, the default map was usable in **727 ms**, down from **1,008 ms** just before this startup work and **1,361 ms** in the original revision. The startup changes cut response bytes by **57%** and time to a fully drawn, font-ready map by **28%**. The same page reached that point in **209 ms** on a second visit. These results do not establish a 5× improvement across the app.

## First and return visits

Each table reports medians. All builds contain the same 242 studies. **Original** is Git revision `e7fdc54`. **Previous** includes the earlier rendering work, [pagination and review caching](library-performance.md). **Current** includes the startup changes. The test rotated the order of the builds between trials.

| Workload | Original | Previous | Current | Trials per build |
| --- | ---: | ---: | ---: | ---: |
| Bastille at 4 Mbps and 70 ms | 1,361 ms | 1,008 ms | 727 ms | 11 |
| Repeat visit on that connection | 486 ms | 438 ms | 209 ms | 11 |
| Bastille on unthrottled loopback | 622 ms | 536 ms | 490 ms | 11 |
| Repeat visit on loopback | 426 ms | 438 ms | 138 ms | 11 |
| Single-file HTML on loopback | 916 ms | 709 ms | 595 ms | 9 |

At 4 Mbps the current build reached the map sooner than the previous one in all 11 first-visit trials. The middle 50% of times ranged from 713 to 772 ms, compared with 1,001 to 1,017 ms previously.

The standalone file shrank from 6,076,400 bytes originally to 3,262,974 bytes in the previous build and 2,981,715 bytes now. The single-file timing is more variable than the size reduction. One earlier nine-trial comparison showed only a 2 ms difference.

The standalone edition already contains compressed study bodies. HTTP gzip reduced the original single file to 1.61 MB and the current one to 2.14 MB. For a website, serve the split build in `dist/`. Reserve the single file for offline use.

### Other entry points and devices

| Workload | Previous | Current | Trials per build |
| --- | ---: | ---: | ---: |
| Bastille at 1.6 Mbps and 150 ms | 2,378 ms | 1,248 ms | 7 |
| Direct Concord link at 4 Mbps and 70 ms | 1,009 ms | 787 ms | 11 |
| Second visit to that link | 402 ms | 222 ms | 11 |
| Simulated phone at 4 Mbps and 70 ms | 1,934 ms | 1,651 ms | 9 |
| Second visit on the simulated phone | 1,511 ms | 643 ms | 9 |
| Bastille with 100 saved drafts on loopback | 644 ms | 421 ms | 9 |

On HTTPS and localhost, a second visit can reuse one published scene's terrain and depth buffers, up to 9 MiB per app directory. Opening a different public link replaces the stored view. In-app navigation and drafts leave it alone. The player checks the build, study, scene, viewport, camera and rendering settings. If storage is blocked, late or stale, it draws the map normally without waiting.

A 5× improvement over the previous 4 Mbps first visit would require about 202 ms. Even without network limits, the current cold visit takes 490 ms. Further progress depends on map creation, shadow computation and per-pixel lighting, which still run on the main thread. Reducing download size alone is unlikely to reach that target.

## What downloaded before the default map

| Resource | Original | Previous | Current |
| --- | ---: | ---: | ---: |
| HTML including inline startup code | 8,089 B | 8,899 B | 16,167 B |
| JavaScript files including campaign code | 204,717 B | 191,107 B | 92,884 B |
| Stylesheet | 46,270 B | 48,234 B | 33,285 B |
| Fonts | 316,028 B | 316,028 B | 108,812 B |
| Selected study | 11,300 B | 11,300 B | 11,300 B |
| Total decoded response bodies | 586,404 B | 575,568 B | 262,448 B |
| Total encoded response bodies | 405,385 B | 401,028 B | 172,759 B |
| Requests | 6 | 7 | 8 |

The page includes compact study IDs and revisions so the browser can start the selected study, player, shared code, fonts and any required campaign module together. The additional request since the previous build is the selected campaign module. A plain field such as Concord starts with 82,082 bytes of JavaScript.

Opening the first scene of a published study reads no saved draft bodies. A saved link reads its one storage key. Features that need the collection, including chronological links at the end of a story, can then request it.

An early build required seven shared JavaScript files to open a map. The [shared imports](../scripts/player-shared.js) now group these dependencies into one download. The first screen needs the compiler, terrain renderer, visible controls and input handlers. The library, roster with its evidence tools, field guide and editor each have a separate module.

The two WOFF2 files preserve the character maps and advance widths of the [original fonts](../src/assets/fonts). Splitting uncommon characters into two more files saved another 12.7 KB initially. It also changed the rendering of mixed accented names and moved the median at 4 Mbps from 747 ms to 753 ms over nine pairs. The build keeps the full fonts and their licenses.

## First-use cost

These desktop timings measure a direct click through layout after the second navigation, using the 11 trials at 4 Mbps and 70 ms. The first Battles open downloads its module and 64,272 bytes of catalogue JSON in parallel.

| Action | Original | Previous | Current |
| --- | ---: | ---: | ---: |
| Open Battles | 30 ms | 12 ms | 124 ms |
| Reopen Battles | 21 ms | 4 ms | 5 ms |
| Open the roster | 20 ms | 13 ms | 95 ms |
| Reopen the roster | 12 ms | 5 ms | 4 ms |
| Open the field guide | 16 ms | 9 ms | 89 ms |
| Open Workshop | 320 ms | 253 ms | 285 ms |

Hovering for 65 ms or using keyboard focus can start the library, guide or roster download early. In a separate seven-trial comparison, giving the pointer 240 ms over Battles before clicking reduced the median after the click from 129 ms to 17 ms. That lead time is outside the click measurement. Touch and data-saver users can incur the full first-use cost. Failed downloads have retry controls.

Validating and compiling saved drafts now happens on the first collection view. With 100 drafts, the median time to open Battles on loopback rose from 14 ms to 135 ms. Reopening took 5 ms. Workshop brings in its starter JSON, plan, form and styles on first use. An imported terrain preset loads when its map is needed.

## How to reproduce

Use the same machine and Chromium executable for each version. Set `CHROMIUM_PATH` if needed. To benchmark the original revision, copy `scripts/benchmark.js`, `scripts/benchmark-startup.js` and `scripts/benchmark-library.js` from this build into the older checkout before running `npm ci`.

```sh
npm run benchmark -- --startup 11
npm run benchmark -- --startup 11 70 4
npm run benchmark -- --startup 11 70 4 concord
npm run benchmark -- --startup 7 150 1.6
npm run benchmark -- --startup 9 70 4 --mobile
npm run benchmark -- --startup 9 --drafts 100 --template concord
npm run benchmark -- --startup 9 --offline
npm run test:browser
```

The arguments after `--startup` are trial count, latency in milliseconds, download rate in Mbps and an optional published ID. Zero disables the corresponding network limit. The [benchmark](../scripts/benchmark-startup.js) serves a temporary build on loopback with gzip for text, fresh HTML and cacheable assets. Each trial starts in a fresh browser context. The second navigation reuses that context after 250 ms of dwell time outside both samples. The draft case seeds the origin with 100 uniquely named copies of Concord before navigation. The standalone comparison serves just the embedded HTML over loopback.

The reference runs used Chromium 156 and Node.js 24.22.3 on Linux. Desktop trials used a 1360 × 840 viewport at native CPU speed. The `--mobile` option selects a 390 × 844 touch viewport with a 4× CPU slowdown and skips the desktop click sequence. These are emulated conditions. Actual device and hosting results will vary.

`terrain` measures navigation through the first canvas terrain write. `ready` includes the next animation frame after the fonts are ready and checks the active player and scene title. At 4 Mbps the first desktop terrain write moved from 791 ms to 696 ms since the previous build. The larger change in `ready` includes the shorter wait for typography. Encoded sizes exclude response headers.

For rendering parity, the previous and current renderers drew each of the 242 studies from two angles at 370 × 238, including a contour view. All 484 pixel comparisons matched. Intermediate shadow depths differed by at most 2.1 × 10⁻¹¹. Eight browser canvas comparisons at 1360 × 840 also matched, including figures and return visits. A separate screenshot check matched all 14 views across desktop and both phone layouts after correcting label placement when the roster arrives late.

See [loading and rendering](architecture.md#loading-and-rendering) for module boundaries and invalidation rules. The [startup tests](../tests/browser/startup.js) check requests, retries, data saver and draft reads. The [opening frame tests](../tests/browser/opening-frame.js) check rendered terrain, deep links, replacement, zoom, resizing, version changes and denied storage.
