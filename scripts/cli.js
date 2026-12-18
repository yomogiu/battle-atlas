import fs from 'node:fs';
import path from 'node:path';
import { validateStudy } from '../src/engine/validation/study.js';
import { slug } from '../src/engine/validation/values.js';
import { chronology } from '../src/library/chronology.js';
import { orderOfBattleReport } from '../src/library/order-of-battle.js';
import {
  campaignsDir,
  discover,
  extensionFiles,
  findStudy,
  jsonFiles,
  loadCatalog,
  loadExtensions,
  readJson,
  readManifests,
  starter,
} from './catalog.js';

const usage = [
  'node atlas.cjs new <id> [filename]',
  'node atlas.cjs migrate <legacy.json> <new.json>',
  'node atlas.cjs oob <battle-id or filename>',
  'node atlas.cjs check [campaigns | files or directories]',
  'node atlas.cjs list',
  'node atlas.cjs build',
  'node atlas.cjs offline [filename] [opening-id]',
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

function portableStudy(pack) {
  const preset = pack?.terrain?.preset;
  const files = preset ? extensionFiles(readManifests(), campaignsDir, preset) : undefined;
  return validateStudy(pack, files).pack;
}

// Only a render check needs to execute the requested terrain preset.
async function readPlayable(file) {
  const { compile, createCompiler } = await import('../src/engine/compile.js');
  const pack = readJson(file);
  const preset = pack?.terrain?.preset;
  if (!preset) return compile(pack);
  const manifests = readManifests();
  const extensions = loadExtensions(extensionFiles(manifests, campaignsDir, preset));
  const battle = createCompiler(extensions)(pack);
  const owner = manifests.find((m) => m.extensions?.includes(preset));
  if (owner && battle.id === preset) {
    const folder = path.join(campaignsDir, owner.id, 'battles');
    if (path.resolve(file).startsWith(folder + path.sep)) extensions.get(preset).prepare?.(battle);
  }
  return battle;
}

export async function run([cmd, ...args]) {
  if (cmd === 'new') {
    const id = slug(args[0]);
    if (findStudy(id)) throw Error('That ID already belongs to a published study.');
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
    writeNew(args[1], portableStudy(readJson(args[0])));
  } else if (cmd === 'oob') {
    if (args.length !== 1) throw Error(usage);
    const file = args[0];
    const pack = file.endsWith('.json') ? readJson(file) : findStudy(file);
    if (!pack) throw Error('Unknown study ' + file + '. Run node atlas.cjs list for published IDs.');
    console.log(JSON.stringify(orderOfBattleReport(portableStudy(pack)), null, 2));
  } else if (cmd === 'check') {
    const { verifyCatalog } = await import('./verify-catalog.js');
    if (
      !args.length ||
      (args.length === 1 &&
        (path.resolve(args[0]) === path.resolve(campaignsDir) ||
          (args[0] === 'packs' && !fs.existsSync('packs'))))
    ) {
      return verifyCatalog(loadCatalog().atlas);
    }
    if (
      args.length === 1 &&
      path.dirname(path.resolve(args[0])) === path.resolve(campaignsDir) &&
      fs.existsSync(path.join(args[0], 'campaign.json'))
    ) {
      return verifyCatalog(loadCatalog(args[0]).atlas);
    }
    const selected = args.flatMap(inputs);
    if (!selected.length) throw Error('No JSON files found.');
    const { verifyRender } = await import('./verify-render.js');
    const ids = new Set();
    for (const file of selected)
      try {
        const battle = await readPlayable(file);
        if (ids.has(battle.id)) throw Error('Duplicate ID ' + battle.id);
        ids.add(battle.id);
        verifyRender([battle]);
      } catch (e) {
        console.error(file + ' • ' + e.message);
        process.exitCode = 1;
      }
  } else if (cmd === 'build') {
    const catalog = loadCatalog();
    const { verifyCatalog } = await import('./verify-catalog.js');
    const { buildSite } = await import('./build.js');
    await verifyCatalog(catalog.atlas);
    buildSite(catalog);
    console.log('Ready in dist/. Open dist/index.html in your browser.');
  } else if (cmd === 'offline') {
    const { buildOffline } = await import('./build.js');
    buildOffline(args[0] ?? 'Battle Atlas.html', args[1]);
  } else if (cmd === 'list') {
    const { packs, manifests } = discover();
    for (const b of packs.sort(chronology(manifests)))
      console.log(b.id + '   ' + b.name + ' · ' + b.campaign);
  } else {
    console.log(usage);
    if (cmd) process.exitCode = 1;
  }
}
