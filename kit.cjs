// Compatibility entry point for Node consumers. The engine itself is pure
// ESM and accepts any explicit set of trusted campaign presets.
const engine = require('./src/engine/index.js');
const { legacyHeadcount } = require('./src/engine/legacy.js');
const { loadExtensions, extensionFiles, readManifests } = require('./scripts/catalog.js');
module.exports = {
  ...engine,
  headcount(entry) {
    return engine.headcount(entry) ?? engine.headcount(legacyHeadcount(entry.strength) ?? {});
  },
  compile: engine.createCompiler(loadExtensions(extensionFiles(readManifests()))),
};
