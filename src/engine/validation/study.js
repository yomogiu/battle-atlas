import { migrateV1 } from '../legacy.js';
import { compileOrderOfBattle } from '../order-of-battle.js';
import { compileScenes } from '../scenes.js';
import { validateEvidence } from './evidence.js';
import { compilePlaces, validateMetadata } from './metadata.js';
import { terrainCheck } from './terrain.js';
import { check, limit, obj } from './values.js';

// Reports and migrations need the same validation and conversion as playback,
// but only the names of trusted presets, never their code or artwork.
export function validateStudy(input, presets = new Set()) {
  const data = typeof input === 'string' ? input : JSON.stringify(input);
  check(
    data?.length <= limit && new TextEncoder().encode(data).length <= limit,
    'Choose a JSON file under 512 KB.'
  );
  const parsed = obj(JSON.parse(data), 'Battle');
  const pack = parsed.version === 1 ? migrateV1(parsed) : parsed;
  const { overview, view, bounds } = validateMetadata(pack);
  const terrain = pack.terrain ?? {};
  terrainCheck(terrain, presets);
  const positions = compilePlaces(pack);
  const forces = compileOrderOfBattle(pack.orderOfBattle, positions.resolve);
  validateEvidence(pack.orderOfBattle, pack.sources);
  const { story, symbols } = compileScenes(pack, forces, positions);
  return {
    pack,
    overview,
    view,
    bounds,
    terrain,
    places: positions.places,
    sides: forces.sides,
    story,
    symbols,
  };
}
