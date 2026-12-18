# Library performance

## Pagination reference run with 242 studies

This comparison isolates the pagination and review changes. It predates the [startup changes](startup-performance.md), which moved the library code and catalogue to the first use of Battles and changed the entry script size.

The baseline already loaded studies on demand. Its library built every matching row on each search or filter change. Opening **For review** created 7,081 elements inside the results list, including 2,623 links inside collapsed source lists. The first page now has 158 elements. It adds links when a reader expands **Sources**.

Each value below is the median of 11 paired trials in Chromium 156 on Linux with Node.js 24.22.3. Both builds opened the Bastille in a fresh 1360 × 840 page per trial. The run alternated build order and served files locally with no added delay. Each trial exercised the first text query and first visit to the review list. The full export started with the first review page open.

The [benchmark](../scripts/benchmark-library.js) times each action through data loading, DOM updates and layout. Browser painting and saving downloads to disk fall outside the measurement.

| Action | Web before | Web after | Offline before | Offline after |
| --- | ---: | ---: | ---: | ---: |
| Open Battles | 28.0 ms | 11.5 ms | 25.7 ms | 11.0 ms |
| Reopen Battles | 18.5 ms | 4.3 ms | 19.0 ms | 4.4 ms |
| Open For review | 112.5 ms | 16.5 ms | 103.4 ms | 12.4 ms |
| Return to For review after Clear | 86.3 ms | 7.2 ms | 70.5 ms | 6.3 ms |
| First search for `ship` | 48.7 ms | 36.7 ms | 136.8 ms | 42.1 ms |
| Narrow to `ship british` | 14.5 ms | 2.8 ms | 14.9 ms | 3.9 ms |
| Repeat `ship` | 14.9 ms | 2.5 ms | 15.9 ms | 3.0 ms |
| Export all 242 notes | 10.9 ms | 30.9 ms | 12.1 ms | 26.2 ms |
| Repeat the full export | 9.0 ms | 10.1 ms | 11.5 ms | 13.9 ms |

The first web review request dropped from 801,370 to 55,775 bytes of decoded JSON. The web entry script grew from 140,814 to 144,634 bytes. The standalone HTML file shrank from 6,084,891 to 3,262,974 bytes.

In a separate run of seven paired trials, each review file request incurred a simulated 70 ms delay. Opening the list fell from 190.6 to 91.3 ms. The first export took 105.1 ms, up from 9.9 ms. The entire sequence took about the same time, with a median of 200.5 ms before and 194.8 ms after. The network simulation added latency only and left bandwidth unrestricted.

## Tradeoffs

- **Browsing and export** share review files. Initially the browser needs one file. A cold full export must fetch the remaining six, so the export button alone can take longer. Grouping the later pages in pairs lets those six requests run together. Filtered results can span several files.
- **Search** still loads one 1,019,218-byte index on the first web text query. Substring matches span all studies, including commanders, ships and source notes. The year, theater and naval filters work without this download. The 16 most recent filter combinations reuse matching rows.
- **Roster navigation** keeps formations together. Yorktown has the largest roster by top-level unit count, with 38. Each distinct miniature now uses cached SVG paths. Screenshots of all 21 flag and portrait variants matched the earlier artwork at device scale factors of 1, 1.25 and 2.

## Repeat the measurements

Run the following commands with Chromium available. Set `CHROMIUM_PATH` if it is outside `/usr/bin/chromium`.

```sh
npm run benchmark -- --library 11
npm run benchmark -- --library 7 70
npm run benchmark -- yorktown 7 70
```

The second command adds 70 ms per browser request. The third measures a large roster, scene loading and repeat navigation. Compare like workloads on the same machine. Treat small timing differences cautiously. Local CPU load and request latency affect the results. The [browser tests](../tests/browser/library.js) separately verify page coverage, out-of-order responses, download reuse and complete exports after failures.
