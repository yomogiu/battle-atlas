import { createBrowserCatalog } from './library/loader.js';
import { mountPlayer } from './viewer/player.js';

export function start(library, extensions) {
  mountPlayer(createBrowserCatalog(library, extensions), library.starter);
}
