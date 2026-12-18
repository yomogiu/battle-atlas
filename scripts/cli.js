import fs from 'node:fs';
import path from 'node:path';
import { compile, createCompiler, slug } from '../src/engine/index.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';
import {
  campaignsDir,
  extensionFiles,
  jsonFiles,
  loadCatalog,
  loadExtensions,
  readJson,
  readManifests,
  starter,
} from './catalog.js';
import { verifyRender } from './verify-render.js';

const usage = [
  'node atlas.cjs new <id> [filename]',
  'node atlas.cjs migrate <legacy.json> <new.json>',
  'node atlas.cjs oob <battle-id or filename>',
  'node atlas.cjs check [campaigns | files or directories]',
  'node atlas.cjs list',
  'node atlas.cjs build',
  'node atlas.cjs offline [filename] [opening-id] [campaign-id]',
].join('\n');

function writeNew(file, pack) {
  fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n', { flag: 'wx' });
  console.log('Created ' + file + '. Check it with node atlas.cjs check ' + file);
}

function inputs(file) {
  if (!fs.statSync(file).isDirectory()) return [file];
  const battles = path.join(file, 'battles');
  return jsonFiles(fs.existsSync(path.join(file, 'campaign.json')) ? battles : file);
}

// A draft can be migrated or tested while another study is unfinished.
// Load custom terrain only when requested, from the repository manifests.
function readStudy(file, checkPublished = false) {
  const pack = readJson(file);
  const preset = pack?.terrain?.preset;
  if (!preset) return compile(pack);
  const manifests = readManifests();
  const extensions = loadExtensions(extensionFiles(manifests));
  const battle = createCompiler(extensions)(pack);
  const owner = manifests.find((m) => m.extensions?.includes(preset));
  if (checkPublished && owner && battle.id === preset) {
    const folder = path.join(campaignsDir, owner.id, 'battles');
    if (path.resolve(file).startsWith(folder + path.sep)) extensions.get(preset).prepare?.(battle);
  }
  return battle;
}

export async function run([cmd, ...args]) {
  if (cmd === 'new') {
    const id = slug(args[0]);
    if (
      readManifests().some((m) =>
        jsonFiles(path.join(campaignsDir, m.id, 'battles')).some(
          (file) => path.basename(file) === id + '.json'
        )
      )
    )
      throw Error('That ID already belongs to a published study.');
    writeNew(args[1] || id + '.json', {
      ...starter,
      id,
      name: id
        .split('-')
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join(' '),
    });
  } else if (cmd === 'migrate') {
    if (args.length !== 2) throw Error(usage);
    writeNew(args[1], readStudy(args[0]).pack);
  } else if (cmd === 'oob') {
    if (args.length !== 1) throw Error(usage);
    const file = args[0];
    const study = file.endsWith('.json') ? readStudy(file) : loadCatalog().atlas.find((b) => b.id === file);
    if (!study) throw Error('Unknown study ' + file + '. Run node atlas.cjs list for published IDs.');
    console.log(JSON.stringify(orderOfBattleReport(study.pack), null, 2));
  } else if (cmd === 'check') {
    if (
      !args.length ||
      (args.length === 1 &&
        (path.resolve(args[0]) === path.resolve(campaignsDir) ||
          (args[0] === 'packs' && !fs.existsSync('packs'))))
    ) {
      verifyRender(loadCatalog().atlas);
      return;
    }
    if (
      args.length === 1 &&
      path.dirname(path.resolve(args[0])) === path.resolve(campaignsDir) &&
      fs.existsSync(path.join(args[0], 'campaign.json'))
    ) {
      verifyRender(loadCatalog(args[0]).atlas);
      return;
    }
    const selected = args.flatMap(inputs);
    if (!selected.length) throw Error('No JSON files found.');
    const ids = new Set();
    for (const file of selected)
      try {
        const battle = readStudy(file, true);
        if (ids.has(battle.id)) throw Error('Duplicate ID ' + battle.id);
        ids.add(battle.id);
        verifyRender([battle]);
      } catch (e) {
        console.error(file + ' • ' + e.message);
        process.exitCode = 1;
      }
  } else if (cmd === 'build') {
    const catalog = loadCatalog();
    const { buildSite } = await import('./build.js');
    verifyRender(catalog.atlas);
    buildSite(catalog);
    console.log('Ready in dist/. Open dist/index.html in your browser.');
  } else if (cmd === 'offline') {
    const { buildOffline } = await import('./build.js');
    const [filename = 'Battle Atlas.html', opening, campaign] = args;
    let catalog;
    if (campaign !== undefined) {
      const dir = path.join(campaignsDir, slug(campaign, 'Campaign'));
      if (!fs.existsSync(path.join(dir, 'campaign.json'))) throw Error('Unknown campaign ' + campaign);
      catalog = loadCatalog(dir);
    }
    buildOffline(filename, opening, catalog);
  } else if (cmd === 'list') {
    for (const b of loadCatalog().atlas) console.log(b.id + '   ' + b.name + ' · ' + b.campaign);
  } else {
    console.log(usage);
    if (cmd) process.exitCode = 1;
  }
}
