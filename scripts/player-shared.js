// esbuild injects this import-only entry into each web module. These
// dependencies are already on the first screen. Giving the split points
// the same shared graph keeps them in one cacheable file instead of a
// separate request per combination of features that uses a helper.
import '../src/engine/index.js';
import '../src/library/metadata.js';
import '../src/ui/dom.js';
import '../src/ui/icons.js';
import '../src/viewer/summary.js';
import '../src/workshop/storage.js';
