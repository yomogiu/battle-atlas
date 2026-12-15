// Build from the modules and validated JSON. The same bundle runs when served,
// opened from disk, or embedded in the single-file edition.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { buildSync } from 'esbuild';
import { root, loadCatalog, starter } from './catalog.js';

const read = (file) => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);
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

function bundle({ manifests, packs, modules }) {
  const imports = [],
    pairs = [];
  for (const [id, file] of modules) {
    const specifier = './' + path.relative(root, file).split(path.sep).join('/');
    const name = 'preset' + imports.length;
    imports.push('import ' + name + ' from ' + JSON.stringify(specifier) + ';');
    pairs.push('[' + JSON.stringify(id) + ',' + name + ']');
  }
  const json = JSON.stringify({ manifests, packs, starter });
  const contents = [
    "import {start} from './src/main.js';",
    ...imports,
    'const library=JSON.parse(' + JSON.stringify(json) + ');',
    'start(library,new Map([' + pairs.join(',') + ']));',
  ].join('\n');
  return buildSync({
    stdin: { contents, resolveDir: root, sourcefile: 'library-entry.js' },
    bundle: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    write: false,
    supported: { 'inline-script': true },
  }).outputFiles[0].text;
}

export function buildSite(catalog = loadCatalog(), target = path.join(root, 'dist')) {
  const js = bundle(catalog),
    style = read('assets/style.css');
  const html = template()
    .replace(stylesheet, (tag) => tag.replace('style.css', 'style.css?v=' + hash(style)))
    .replace(script, (tag) => tag.replace('atlas.js', 'atlas.js?v=' + hash(js)));
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(fonts, path.join(target, 'fonts'), { recursive: true });
  fs.writeFileSync(path.join(target, 'atlas.js'), js);
  fs.writeFileSync(path.join(target, 'style.css'), style);
  fs.writeFileSync(path.join(target, 'index.html'), html);
}

export function buildOffline(filename, opening, catalog = loadCatalog()) {
  if (opening !== undefined && !catalog.files.has(opening))
    throw Error('Unknown opening study. Use an ID listed by node atlas.cjs list.');
  const js = bundle(catalog);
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
