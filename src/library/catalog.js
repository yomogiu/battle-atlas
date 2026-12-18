import { createCompiler, isVessel } from '../engine/index.js';
import { chronology } from './chronology.js';

function withShips(battle) {
  return (
    !!(battle.pack ?? battle).terrain?.sea ||
    (battle.orderOfBattle ?? battle).sides.some((s) => s.units.some((u) => isVessel(u.icon)))
  );
}

// Only repository studies receive trusted choreography. Workshop copies
// use the ordinary data compiler, even when they reuse a terrain preset.
export function compilePublished(pack, compile, extensions) {
  const battle = compile(pack);
  extensions.get(battle.id)?.prepare?.(battle);
  return battle;
}

function createAtlas({ manifests, packs, files }, extensions = new Map()) {
  const compile = createCompiler(extensions);
  const byStart = chronology(manifests);
  const atlas = packs
    .map((pack) => {
      try {
        return compilePublished(pack, compile, extensions);
      } catch (error) {
        throw new Error((files?.get(pack.id) ?? pack.id) + ' • ' + error.message, { cause: error });
      }
    })
    .sort(byStart);
  const opening = manifests.find((m) => m.opening)?.opening ?? atlas[0]?.id;
  return { atlas, compile, byStart, opening };
}
export { chronology, createAtlas, withShips };
