import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';
import { extensionFiles, readManifests, root } from '../scripts/catalog.js';

function imports(entry, { initialOnly = false } = {}) {
  const { metafile } = buildSync({
    absWorkingDir: root,
    entryPoints: [entry],
    platform: 'neutral',
    format: 'esm',
    bundle: true,
    metafile: true,
    write: false,
    treeShaking: false,
  });
  if (!initialOnly) return Object.keys(metafile.inputs).map((file) => file.split(path.sep).join('/'));
  const initial = new Set();
  function visit(file) {
    if (initial.has(file)) return;
    initial.add(file);
    for (const edge of metafile.inputs[file].imports)
      if (!edge.external && edge.kind !== 'dynamic-import') visit(edge.path);
  }
  visit(entry);
  return [...initial];
}

test('the complete engine graph is independent of the DOM, tooling and campaigns', () => {
  const files = imports('src/engine/index.js');
  assert(files.length > 1);
  for (const file of files) {
    assert(file.startsWith('src/engine/'), 'Unexpected engine dependency ' + file);
    assert.doesNotMatch(
      readFileSync(path.join(root, file), 'utf8'),
      /\b(?:window|document|localStorage)\s*[.\[]/,
      file
    );
  }
});

test('portable study validation does not load artwork, actors or the renderer', () => {
  for (const file of imports('src/engine/validation/study.js'))
    assert.doesNotMatch(file, /^src\/engine\/(actors|terrain|rendering)\//);
});

test('the player is campaign independent and only the Workshop imports the starter', () => {
  for (const file of imports('src/main.js'))
    assert(file.startsWith('src/') || file === 'examples/starter.json', file);
  assert(imports('src/workshop/editor.js').includes('examples/starter.json'));
  for (const file of imports('src/workshop/editor.js')) assert(!file.startsWith('src/viewer/'), file);
});

test('optional views and their helpers stay out of the initial player graph', () => {
  const files = imports('src/main.js', { initialOnly: true });
  assert(files.includes('src/viewer/player.js'));
  for (const file of files) {
    assert.doesNotMatch(file, /^src\/workshop\/(editor|plan|placement|order-form|brief)\.js$/);
    assert.doesNotMatch(file, /^src\/viewer\/(guide|library|roster|order-of-battle)\.js$/);
    assert.doesNotMatch(file, /^src\/library\/(browse|embedded|order-of-battle)\.js$/);
    assert.notEqual(file, 'examples/starter.json');
  }
});

test('each trusted extension imports only its own code and the shared engine', () => {
  for (const [id, entry] of extensionFiles(readManifests())) {
    const own = path.relative(root, path.dirname(entry)).split(path.sep).join('/') + '/';
    for (const file of imports(entry)) {
      assert(file.startsWith('src/engine/') || file.startsWith(own), id + ' imports ' + file);
    }
  }
});

test('repository guides and review queues link to existing files', () => {
  const files = ['README.md'];
  for (const dir of ['docs', 'campaigns']) {
    const nested = readdirSync(path.join(root, dir), { recursive: true });
    for (const file of nested) if (file.endsWith('.md')) files.push(path.join(dir, file));
  }
  for (const file of files) {
    const source = path.join(root, file);
    const body = readFileSync(source, 'utf8');
    for (const [, target] of body.matchAll(/\]\(([^\s)]+)\)/g)) {
      if (/^<?(https?:|#)/.test(target)) continue;
      const local = decodeURIComponent(target.split('#')[0]);
      assert(existsSync(path.resolve(path.dirname(source), local)), file + ' → ' + local);
    }
  }
});
