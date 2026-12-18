import { fieldActors } from './actors/formations.js';
import { makeField } from './terrain/field.js';
import { validateStudy } from './validation/study.js';

// A compiler has its own set of trusted terrain presets. Imported JSON never
// supplies an executable hook, a file name or a module path.
function createCompiler(extensions = new Map()) {
  const presets = new Map(extensions);
  return function compile(input) {
    const { pack, overview, view, bounds, terrain, places, sides, story, symbols } = validateStudy(
      input,
      presets
    );
    const preset = presets.get(terrain.preset);
    function build() {
      const scene = preset ? preset.build() : makeField(terrain);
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
      sides,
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
