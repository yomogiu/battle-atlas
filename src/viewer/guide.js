import { $, attr } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

export function reviewNote(battle) {
  const note = battle.pack?.review;
  return note ? '<aside class="review"><strong>For review</strong> ' + attr(note) + '</aside>' : '';
}
export function showGuide(battle, notes = false) {
  const modal = $('#manual');
  const sources = battle.sources
    .map(
      ([title, link, scope], i) =>
        '<a href="' +
        attr(link) +
        '" target="_blank" rel="noopener noreferrer">' +
        '[' +
        (i + 1) +
        '] ' +
        attr(title) +
        icon('link', 16) +
        '</a><small>' +
        attr(scope) +
        '</small>'
    )
    .join('');
  $('#guideText').innerHTML = [
    '<h3>Find a study</h3>',
    '<p>Open <b>Battles</b> to look for a commander, regiment, ship or place. Choose a campaign to see its years and theaters. Use <b>With ships</b> to include river crossings and landings, <b>Naval charts</b> for open water and island maps, or <b>Vessel totals</b> to compare fleets.</p>',
    '<p>Choose <b>For review</b> to see disputed details and sources together. Export saves the notes for the results on screen. Open <b>Battle overview</b> to find related studies in the campaign.</p>',
    '<h3>Play the battle</h3>',
    '<p>Press Play to follow the whole battle. Choose a time or scene number to watch one scene, or drag the gold marker to move through it. Replay scene repeats that chapter. The return button starts the battle again.</p>',
    '<p>Blue and red arrows follow the groups named in Battle story. A gold ring marks the landmark or event in the caption. The speaker turns on sound effects. Read aloud uses a local English voice when one is available.</p>',
    '<h3>Exploring the map</h3>',
    '<dl><dt>Rotate and tilt</dt><dd>Drag the map</dd><dt>Pan</dt><dd>Shift + drag or two fingers</dd><dt>Zoom</dt><dd>Scroll, pinch or + / −</dd><dt>Face north</dt><dd>Select the compass</dd><dt>Reset view</dt><dd>Home</dd><dt>Play or pause</dt><dd>Space</dd><dt>Change event</dt><dd>Left / right arrow</dd></dl>',
    '<p>Select a formation on the map or in the roster to follow its position. Battle story labels the groups in the scene. Order of battle restores the full set of unit labels. Use Map layers for an overhead view or place names.</p>',
    '<h3>Reading the roster</h3>',
    '<p>The ≈ sign marks estimates. Side totals include their listed formations. Separate detachments fall outside the comparison. The reference time stays fixed as you play. A vessel total may count only ships of the line, even when the roster includes smaller escorts.</p>',
    '<p>Export the order of battle as JSON to keep the roster with its sources. Choose a formation or squadron to find its companies, captains and ships. Select a mapped entry to focus on it. A list headed Roster records people or groups whose individual positions remain uncertain. Some names come from service records that cover several days.</p>',
    battle.pack?.orderOfBattle.verification
      ? '<p>Open <b>Order of battle evidence</b> for the comparison of sources. Select a group and expand <b>Formation evidence</b> to check individual claims. Numbers in brackets refer to the sources below.</p>'
      : '',
    '<h3 id="notes">' +
      attr(battle.name) +
      (battle.pack?.theater ? ' · ' + attr(battle.pack.theater) : '') +
      '</h3>',
    '<p>' + attr(battle.accuracy) + '</p>',
    reviewNote(battle),
    '<p>Times and paths are approximate. Each marker represents a position. One figure can stand for many people, and a ship or boat may represent a group of vessels. Mounted figures identify parties on horseback. Flags and colors distinguish sides. Smoke and flashes illustrate the sequence of events.</p>',
    '<h3>Sources</h3>',
    sources || '<p>No references supplied. Treat this entry as a study draft.</p>',
  ].join('');
  modal.showModal();
  modal.scrollTop = notes ? $('#notes').offsetTop - 15 : 0;
}
