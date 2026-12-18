import { createBrowserCatalog } from './library/loader.js';
import { mountPlayer } from './viewer/player.js';

export function start(library, presets) {
  mountPlayer(createBrowserCatalog({ ...library, presets }), library.frame);
}
