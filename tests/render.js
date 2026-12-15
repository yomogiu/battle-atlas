import { loadCatalog, readJson } from '../scripts/catalog.js';
import { verifyRender } from '../scripts/verify-render.js';
import { createCompiler } from '../src/engine/index.js';
import training from '../examples/training-field.js';

const { atlas } = loadCatalog();
const example = readJson(new URL('../examples/training-field.json', import.meta.url));
const compile = createCompiler(new Map([[example.id, training]]));
verifyRender([...atlas, compile({ ...example, terrain: { preset: example.id } })]);
