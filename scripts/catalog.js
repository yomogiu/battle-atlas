// Only the published battles tree is scanned. Archives, review notes and
// supporting JSON elsewhere in the campaign cannot become playable by accident.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { check, limit, list, obj, slug, str } from '../src/engine/validation/values.js';

const require = createRequire(import.meta.url);
export const root = fileURLToPath(new URL('../', import.meta.url));
export const campaignsDir = path.join(root, 'campaigns');
export const starter = readJson(path.join(root, 'examples/starter.json'));

export function readJson(file) {
  try {
    if (fs.statSync(file).size > limit) throw Error('Choose a JSON file under 512 KB.');
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw Error(file + ' • ' + e.message);
  }
}

function directories(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

export function jsonFiles(dir) {
  const files = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.')) continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) files.push(...jsonFiles(file));
    else if (item.isFile() && item.name.endsWith('.json')) files.push(file);
  }
  return files.sort();
}

function campaignLocation(folder) {
  const dir = path.resolve(folder instanceof URL ? fileURLToPath(folder) : folder);
  if (fs.existsSync(path.join(dir, 'campaign.json')))
    return { dir: path.dirname(dir), ids: [path.basename(dir)] };
  return { dir, ids: directories(dir) };
}

export function readManifests(folder = campaignsDir) {
  const { dir, ids } = campaignLocation(folder);
  const names = new Set();
  const manifests = ids.map((id) => {
    const file = path.join(dir, id, 'campaign.json');
    const meta = obj(readJson(file), file, 'id name description sequence extensions opening');
    check(slug(meta.id) === id, file + ' id must match the folder');
    str(meta.name, file + ' name', 90);
    check(!names.has(meta.name), 'Duplicate campaign name ' + meta.name);
    names.add(meta.name);
    if ('description' in meta) str(meta.description, file + ' description');
    if ('opening' in meta) slug(meta.opening, file + ' opening');
    if ('extensions' in meta)
      list(meta.extensions, file + ' extensions', 1, 1000).forEach((key) => slug(key, file + ' extension'));
    if ('sequence' in meta)
      for (const [day, ids] of Object.entries(obj(meta.sequence, file + ' sequence'))) {
        list(ids, file + ' sequence ' + day, 2, 1000).forEach((k) => slug(k, file + ' sequence'));
        check(new Set(ids).size === ids.length, file + ' duplicate study in sequence ' + day);
      }
    return meta;
  });
  check(manifests.length > 0, 'No campaigns found in ' + dir);
  check(manifests.filter((m) => m.opening).length <= 1, 'Choose just one opening study.');
  return manifests;
}

// Only manifest entries in the trusted repository may name modules. Each
// slug resolves to a fixed, campaign-local entry point.
export function extensionFiles(manifests, dir = campaignsDir, only) {
  const files = new Map();
  for (const m of manifests)
    for (const id of m.extensions ?? []) {
      if (only !== undefined && id !== only) continue;
      check(!files.has(id), 'Duplicate extension ' + id);
      const file = path.join(dir, m.id, 'extensions', id, 'index.js');
      check(fs.existsSync(file), 'Missing extension ' + file);
      files.set(id, file);
    }
  return files;
}

function readPublished(file, folder, manifest) {
  const pack = readJson(file);
  const id = slug(pack?.id, file + ' ID');
  check(path.basename(file) === id + '.json', file + ' filename must match ' + id);
  check(pack.campaign === manifest.name, file + ' expected campaign ' + manifest.name);
  check(pack.version === 2, file + ' use the current format. Convert with node atlas.cjs migrate.');
  const year = path.relative(folder, file).split(path.sep)[0];
  check(
    /^\d{4}$/.test(year) && typeof pack.start === 'string' && pack.start.slice(0, 4) === year,
    file + ' must be filed under its start year.'
  );
  const preset = pack.terrain?.preset;
  if (manifest.extensions?.includes(id))
    check(preset === id, manifest.id + ' extension must match a local study and terrain preset for ' + id);
  if (preset) check(manifest.extensions?.includes(preset), id + ' uses an undeclared campaign preset.');
  return pack;
}

// Look up an ID using the published filename convention. Never turn an input
// string into a path or parse unrelated studies to answer a single query.
export function findStudy(id, folder = campaignsDir) {
  const { dir } = campaignLocation(folder);
  let match;
  for (const manifest of readManifests(folder)) {
    const battles = path.join(dir, manifest.id, 'battles');
    for (const file of jsonFiles(battles)) {
      if (path.basename(file) !== id + '.json') continue;
      check(!match, 'Duplicate battle ' + id + ' in ' + match?.file + ' and ' + file);
      match = { file, battles, manifest };
    }
  }
  if (match) return readPublished(match.file, match.battles, match.manifest);
}

export function loadExtensions(files) {
  const extensions = new Map();
  for (const [name, file] of files) {
    const preset = require(file).default;
    check(typeof preset?.build === 'function', name + ' needs a build function.');
    extensions.set(name, preset);
  }
  return extensions;
}

export function discover(folder = campaignsDir) {
  const { dir } = campaignLocation(folder);
  const manifests = readManifests(folder);
  const files = new Map(),
    packs = [];
  for (const m of manifests) {
    const folder = path.join(dir, m.id, 'battles');
    const ids = new Map();
    for (const file of jsonFiles(folder)) {
      const pack = readPublished(file, folder, m);
      const { id } = pack;
      check(!files.has(id), 'Duplicate battle ' + id + ' in ' + files.get(id) + ' and ' + file);
      ids.set(id, pack);
      files.set(id, file);
      packs.push(pack);
    }
    check(ids.size > 0, 'No studies in ' + folder);
    for (const [day, order] of Object.entries(m.sequence ?? {})) {
      for (const id of order)
        check(ids.get(id)?.start === day, m.id + ' sequence references ' + id + ' outside ' + day);
    }
    if (m.opening) check(ids.has(m.opening), m.id + ' has an unknown opening study.');
    for (const key of m.extensions ?? []) {
      check(
        ids.get(key)?.terrain?.preset === key,
        m.id + ' extension must match a local study and terrain preset for ' + key
      );
    }
  }
  for (const p of packs) {
    if (Array.isArray(p.related))
      for (const other of p.related) check(files.has(other), p.id + ' links to missing battle ' + other);
  }
  return { manifests, packs, files, modules: extensionFiles(manifests, dir) };
}

export function loadCatalog(dir = campaignsDir) {
  // Metadata queries do not need the engine's rendering dependencies.
  const { createAtlas } = require('../src/library/catalog.js');
  const collection = discover(dir);
  const extensions = loadExtensions(collection.modules);
  const catalog = createAtlas(collection, extensions);
  return { ...collection, ...catalog };
}
