// Both editions use the same player with different sources of study data.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { buildSync } from 'esbuild';
import { describe, reviewIndex, searchIndex } from '../src/library/metadata.js';
import { root, loadCatalog, starter } from './catalog.js';

const read = (file) => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const fonts = path.join(root, 'src/assets/fonts');
const stylesheet = /<link rel="stylesheet" href="style\.css"\s*\/?>/;
const script = /<script src="atlas\.js"><\/script>/;

function template() {
  const source = read('index.html');
  if (!stylesheet.test(source) || !script.test(source) || !source.includes('<body>')) {
    throw Error('Check the stylesheet, script and body tags in src/index.html.');
  }
  return source;
}

function bundle({ manifests, opening, modules }, data) {
  const imports = [],
    pairs = [];
  for (const [id, file] of modules) {
    const specifier = './' + path.relative(root, file).split(path.sep).join('/');
    const name = 'preset' + imports.length;
    imports.push('import ' + name + ' from ' + JSON.stringify(specifier) + ';');
    pairs.push('[' + JSON.stringify(id) + ',' + name + ']');
  }
  const json = JSON.stringify({ manifests, opening, starter, ...data });
  const contents = [
    "import {start} from './src/main.js';",
    ...imports,
    'const library=JSON.parse(' + JSON.stringify(json) + ');',
    'start(library,new Map([' + pairs.join(',') + ']));',
  ].join('\n');
  return buildSync({
    stdin: { contents, resolveDir: root, sourcefile: 'library-entry.js' },
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    write: false,
    supported: { 'inline-script': true },
  }).outputFiles[0].text;
}

function embeddedBundle(catalog) {
  return bundle(catalog, { entries: catalog.atlas.map(describe), packs: catalog.packs });
}

export function buildSite(catalog = loadCatalog(), target = path.join(root, 'dist')) {
  fs.mkdirSync(path.join(target, 'data/studies'), { recursive: true });
  const generated = new Set();
  function writeJSON(key, value) {
    const content = JSON.stringify(value);
    const file = 'data/' + key + '.' + hash(content) + '.json';
    generated.add(file);
    fs.writeFileSync(path.join(target, file), content);
    return file;
  }
  const entries = catalog.atlas.map((battle) => ({
    ...describe(battle),
    file: writeJSON('studies/' + battle.id, battle.pack),
  }));
  const js = bundle(catalog, {
    entries,
    searchFile: writeJSON('search', searchIndex(catalog.packs)),
    reviewFile: writeJSON('reviews', reviewIndex(catalog.packs)),
  });
  const style = read('assets/style.css');
  // Browsers restrict fetch() on disk. Choose the embedded edition only on
  // file: so an HTTP visit never downloads the full collection.
  const bootstrap = `<script>
      {
        const player = document.createElement('script');
        player.src = location.protocol === 'file:' ? 'local.js' : 'atlas.js?v=${hash(js)}';
        document.body.append(player);
      }
    </script>`;
  const html = template()
    .replace(stylesheet, (tag) => tag.replace('style.css', 'style.css?v=' + hash(style)))
    .replace(script, bootstrap);
  fs.cpSync(fonts, path.join(target, 'fonts'), { recursive: true });
  fs.writeFileSync(path.join(target, 'atlas.js'), js);
  fs.writeFileSync(path.join(target, 'local.js'), embeddedBundle(catalog));
  fs.writeFileSync(path.join(target, 'style.css'), style);
  fs.writeFileSync(path.join(target, 'index.html'), html);

  // Drop superseded hashes and studies from a previous campaign build.
  for (const dir of ['data', 'data/studies']) {
    for (const file of fs.readdirSync(path.join(target, dir), { withFileTypes: true })) {
      const name = dir + '/' + file.name;
      if (
        file.isFile() &&
        /^data\/(?:search|reviews|studies\/[a-z0-9-]+)\.[a-f0-9]{16}\.json$/.test(name) &&
        !generated.has(name)
      ) {
        fs.unlinkSync(path.join(target, name));
      }
    }
  }
}

export function buildOffline(filename, opening, catalog = loadCatalog()) {
  if (opening !== undefined && !catalog.files.has(opening))
    throw Error('Unknown opening study. Use an ID listed by node atlas.cjs list.');
  const js = embeddedBundle(catalog);
  const css = read('assets/style.css').replace(
    /url\(\s*['"]?(fonts\/[\w.-]+\.ttf)['"]?\s*\)/g,
    (_, file) =>
      'url(data:font/ttf;base64,' +
      fs.readFileSync(path.join(root, 'src/assets', file)).toString('base64') +
      ')'
  );
  const licenses = fs
    .readdirSync(fonts)
    .filter((f) => f.endsWith('.txt'))
    .sort()
    .map((f) => read('assets/fonts/' + f))
    .join('\n');
  const html = template()
    .replace('<body>', opening ? '<body data-start="' + opening + '">' : '<body>')
    .replace(stylesheet, () => '<style>' + css + '</style>\n<!--\n' + licenses + '\n-->')
    .replace(script, () => '<script>\n' + js + '\n</script>');
  fs.writeFileSync(filename, html);
}
