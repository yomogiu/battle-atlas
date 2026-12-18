// Keep the standalone command and atlas.cjs offline on the same export path.
require('./scripts/cli.js')
  .run(['offline', ...process.argv.slice(2)])
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
