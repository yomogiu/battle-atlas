import { parisActors } from './actors.js';
import { paris } from './landscape.js';

// Special geometry and timing apply only to the built-in study. Other JSON
// studies using this terrain still use the standard formation sampler.
function prepare(battle) {
  battle.actors = parisActors;
  battle.hintsBelow = ['Governor’s court'];
  battle.editable = false;
  battle.story[2].geometryAt = 0.15;
  battle.story[5].geometryAt = 0.14;
  // The built-in scene changes guard positions when the bridge opens.
  // Its two end markers do not describe continuous paths through the walls.
  for (const key of ['veterans', 'swiss']) delete battle.story[5].paths[key];
  const focus = {
    crowd: (step) => (step === 5 ? [0.89, 1.27] : null),
    guards: () => [0.33, 0.94],
    veterans: (step) => (step === 5 ? [0.89, 1.28] : null),
    swiss: (step) => (step === 5 ? [0.67, 1.28] : [0.33, 0.94]),
  };
  const heights = {
    crowd: [0, 0, 0, 0, 0, 1],
    guards: [0, 0, 0, 0, 0, 0],
    veterans: [22, 22, 22, 22, 22, 1],
    swiss: [5, 5, 5, 5, 5, 1],
  };
  for (const unit of battle.sides.flatMap((side) => side.units)) {
    unit.focus = focus[unit.id];
    unit.pos = unit.pos.map((point, step) => point && [...point, heights[unit.id][step]]);
  }
  battle.labelPosition = (u, step, t) => (step === 5 && t < 0.39 && u.side === 1 ? u.pos[step - 1] : null);
}
export default { build: paris, prepare };
