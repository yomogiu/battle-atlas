import { fieldActors } from './actors/formations.js';
import { migrateV1 } from './legacy.js';
import { compileOrderOfBattle } from './order-of-battle.js';
import { compileScenes } from './scenes.js';
import { makeField } from './terrain/field.js';
import { validateEvidence } from './validation/evidence.js';
import { compilePlaces, validateMetadata } from './validation/metadata.js';
import { terrainCheck } from './validation/terrain.js';
import { check, limit, obj } from './validation/values.js';

// A compiler has its own set of trusted terrain presets. Imported JSON never
// supplies an executable hook, a file name or a module path.
function createCompiler(extensions = new Map()) {
  const presets = new Map(extensions);
  return function compile(input) {
    const data = typeof input === 'string' ? input : JSON.stringify(input);
    check(
      data?.length <= limit && new TextEncoder().encode(data).length <= limit,
      'Choose a JSON file under 512 KB.'
    );
    const parsed = obj(JSON.parse(data), 'Battle');
    const pack = parsed.version === 1 ? migrateV1(parsed) : parsed;
    const { overview, view, bounds } = validateMetadata(pack);
    const terrain = pack.terrain ?? {};
    terrainCheck(terrain, presets, pack.scenes?.length);
    const preset = presets.get(terrain.preset);
    const positions = compilePlaces(pack);
    const { places } = positions;
    const forces = compileOrderOfBattle(pack.orderOfBattle, positions.resolve);
    validateEvidence(pack.orderOfBattle, pack.sources);
    const { story, symbols } = compileScenes(pack, forces, positions);
    function build(step = 0) {
      const scene = preset ? preset.build() : makeField(terrain, step);
      // Ground-level labels always follow the generated surface.
      for (const v of [...places, ...story.flatMap((s) => s.cues.filter((c) => c.length > 2))]) {
        const i = typeof v[0] === 'number' ? 3 : 1;
        if (v.length === i + 2) v.push(scene.terrain(v[i], v[i + 1]) + 1);
      }
      return scene;
    }
    const {
      id,
      name,
      campaign,
      date,
      place,
      accuracy,
      sources,
      orderOfBattle: { strengthAt, fleetAt },
    } = pack;
    const battle = {
      id,
      name,
      campaign,
      date,
      place,
      accuracy,
      sources,
      strengthAt,
      fleetAt,
      overview,
      pack: structuredClone(pack),
      sides: forces.sides,
      places,
      view,
      bounds,
      phoneSpan: pack.phoneSpan ?? 150,
      symbols,
      story,
      stages: story.map((s) => [s.time, s.title, s.cues[0][1]]),
      build,
      actors: fieldActors,
    };
    return battle;
  };
}
const compile = createCompiler();

export { compile, createCompiler };
