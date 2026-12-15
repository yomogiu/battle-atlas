import { createAtlas } from './library/catalog.js';
import { mountPlayer } from './viewer/player.js';

export function start({ manifests, packs, starter }, extensions) {
  mountPlayer(createAtlas({ manifests, packs }, extensions), starter);
}
