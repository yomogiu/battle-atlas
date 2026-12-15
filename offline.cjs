// Retain the original two positional arguments for offline exports.
const { buildOffline } = require('./scripts/build.js');
const [filename = 'Battle Atlas.html', start] = process.argv.slice(2);
buildOffline(filename, start);
