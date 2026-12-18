// Both editions use the same player with different sources of study data.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { buildSync, transformSync } from 'esbuild';
import { describe, reviewIndex, reviewChunks, searchIndex } from '../src/library/metadata.js';
import { root, loadCatalog } from './catalog.js';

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

const relative = (file) => path.relative(root, file).split(path.sep).join('/');

function bundle({ manifests, opening, modules }, { archive, ...data } = {}) {
  const web = !archive;
  const pairs = [];
  for (const [id, file] of modules) {
    const specifier = JSON.stringify('./' + relative(file));
    pairs.push('[' + JSON.stringify(id) + ',()=>import(' + specifier + ')]');
  }
  const json = JSON.stringify({ manifests, opening, ...data });
  const contents = [
    "import {start} from './src/main.js';",
    'const presets=new Map([' + pairs.join(',') + ']);',
    web && 'export function mount(library){start(library,presets)}',
    archive && "import {embeddedReaders} from './src/library/embedded.js';",
    archive && 'const library=JSON.parse(' + JSON.stringify(json) + ');',
    archive && 'library.embedded=embeddedReaders(' + JSON.stringify(archive) + ');',
    archive && 'start(library,presets);',
  ]
    .filter(Boolean)
    .join('\n');
  return buildSync({
    absWorkingDir: root,
    stdin: { contents, resolveDir: root, sourcefile: 'library-entry.js' },
    bundle: true,
    minify: true,
    format: web ? 'esm' : 'iife',
    splitting: web,
    inject: web ? ['./scripts/player-shared.js'] : [],
    metafile: web,
    outdir: '.',
    entryNames: 'atlas',
    chunkNames: 'chunks/[name]-atlas-[hash]',
    target: 'es2022',
    charset: 'utf8',
    write: false,
    supported: { 'inline-script': true },
  });
}

// Only follow static edges. A deep link will preload its own extension and
// shared chunks without fetching any code for other campaigns or tools.
function initialModules({ outputs }, catalog) {
  function dependencies(entry) {
    const files = new Set();
    function visit(name) {
      if (files.has(name)) return;
      files.add(name);
      for (const item of outputs[name].imports) if (item.kind === 'import-statement') visit(item.path);
    }
    visit(entry);
    return [...files];
  }
  const entries = new Map(Object.entries(outputs).map(([file, info]) => [info.entryPoint, file]));
  const presets = new Map();
  for (const [id, file] of catalog.modules) {
    presets.set(id, dependencies(entries.get(relative(file))));
  }
  const extensions = Object.fromEntries(
    catalog.atlas
      .filter((b) => b.pack.terrain?.preset)
      .map((b) => [b.id, presets.get(b.pack.terrain.preset)])
  );
  return { shared: dependencies('atlas.js').slice(1), extensions };
}

function styles() {
  return transformSync(read('assets/style.css'), { loader: 'css', minify: true }).code;
}

function inlineBootstrap(config) {
  const contents =
    "import { webBootstrap } from './src/bootstrap.js'; webBootstrap(" + JSON.stringify(config) + ');';
  const { outputFiles } = buildSync({
    absWorkingDir: root,
    stdin: { contents, resolveDir: root },
    bundle: true,
    minify: true,
    target: 'es2022',
    supported: { 'inline-script': true },
    write: false,
  });
  return '<script>' + outputFiles[0].text + '</script>';
}

function reviewIndexes(catalog) {
  return reviewChunks(catalog.atlas.map((battle) => battle.pack)).map(reviewIndex);
}

export function buildArchive(
  catalog,
  search = searchIndex(catalog.packs),
  reviews = reviewIndexes(catalog)
) {
  const encode = (value) => gzipSync(JSON.stringify(value)).toString('base64');
  // Store each source list once. Placeholders preserve field order when the
  // reader restores a reviewed study. Unreviewed studies keep their sources.
  const studies = catalog.packs.map((pack) => {
    const body = pack.review ? { ...pack, review: null, sources: null } : pack;
    return [pack.id, encode(body)];
  });
  return {
    studies: Object.fromEntries(studies),
    reviews: reviews.map(encode),
    search: encode(search),
  };
}

function embeddedBundle(catalog, search, reviews) {
  const result = bundle(catalog, {
    entries: catalog.atlas.map(describe),
    archive: buildArchive(catalog, search, reviews),
  });
  const license = fs.readFileSync(new URL('LICENSE', import.meta.resolve('fflate/package.json')), 'utf8');
  return '/*! fflate\n' + license + '*/\n' + result.outputFiles[0].text;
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
  const studies = catalog.atlas.map((battle) =>
    path.basename(writeJSON('studies/' + battle.id, battle.pack), '.json')
  );
  const search = searchIndex(catalog.packs);
  const reviews = reviewIndexes(catalog);
  const { outputFiles, metafile } = bundle(catalog);
  fs.mkdirSync(path.join(target, 'chunks'), { recursive: true });
  for (const output of outputFiles) {
    const name = relative(output.path);
    generated.add(name);
    fs.writeFileSync(path.join(target, name), output.contents);
  }
  const js = outputFiles.find((output) => path.basename(output.path) === 'atlas.js').contents;
  const style = styles();
  const config = {
    entry: './atlas.js?v=' + hash(js),
    ...initialModules(metafile, catalog),
    studies,
    library: {
      opening: catalog.opening,
      manifests: catalog.manifests.map(({ sequence }) => ({ sequence })),
      catalogFile: writeJSON('catalog', catalog.atlas.map(describe)),
      searchFile: writeJSON('search', search),
      reviewFiles: reviews.map((index) => writeJSON('reviews', index)),
    },
  };
  const bootstrap = inlineBootstrap(config);
  const html = template()
    .replace(
      stylesheet,
      (tag) => bootstrap + '\n    ' + tag.replace('style.css', 'style.css?v=' + hash(style))
    )
    .replace(script, '');
  fs.cpSync(fonts, path.join(target, 'fonts'), {
    recursive: true,
    filter: (file) => file === fonts || /\.(woff2|txt)$/.test(file),
  });
  fs.writeFileSync(path.join(target, 'local.js'), embeddedBundle(catalog, search, reviews));
  fs.writeFileSync(path.join(target, 'style.css'), style);
  fs.writeFileSync(path.join(target, 'index.html'), html);

  // Drop superseded hashes and studies from a previous campaign build.
  for (const dir of ['data', 'data/studies', 'chunks']) {
    for (const file of fs.readdirSync(path.join(target, dir), { withFileTypes: true })) {
      const name = dir + '/' + file.name;
      if (
        file.isFile() &&
        (/^data\/(?:catalog|search|reviews|studies\/[a-z0-9-]+)\.[a-f0-9]{16}\.json$/.test(name) ||
          /^chunks\/(?:chunk|editor|[a-z0-9-]+-atlas)-[A-Z0-9]{8}\.js$/.test(name)) &&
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
  const css = styles().replace(
    /url\(\s*['"]?(fonts\/[\w.-]+\.woff2)['"]?\s*\)/g,
    (_, file) =>
      'url(data:font/woff2;base64,' +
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
