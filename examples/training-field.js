// A trusted geometry extension for the fictional exercise. Register a terrain
// preset with createCompiler and keep all forces and scenes in the JSON.
import { Landscape } from '../src/engine/terrain/landscape.js';
import { grass, sand } from '../src/engine/rendering/materials.js';

export default {
  build() {
    const scene = new Landscape(123);
    scene.ground(-500, -500, 1000, 1000, 0, grass, 70, 70);
    scene.ground(-500, -2, 1000, 4, 0.06, sand, 70, 1);
    for (let i = -3; i <= 3; i++) scene.tree(i * 6, -25, 5);
    return scene;
  },
};
