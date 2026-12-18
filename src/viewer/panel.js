import { headcount } from '../engine/index.js';
import { $, $$, attr } from '../ui/dom.js';
import { lazyView } from '../ui/lazy-view.js';
import { flagIcon, icon } from '../ui/icons.js';
import { compareForces, reviewNote } from './summary.js';
import { formatUnit } from '../library/search.js';

const showRoster = lazyView('the order of battle', async () => (await import('./roster.js')).showRoster);
export const prepareRoster = showRoster.prepare;

function showLinks(content, { atlas, byStart, battle }, includeNext) {
  function relatedStudies() {
    const related = (battle.pack?.related || [])
      .map((id) => atlas.find((b) => b.id === id))
      .filter(Boolean);
    if (!related.length) return '';
    return (
      '<nav class="related" aria-label="Related studies"><h3>Related studies</h3>' +
      related
        .map(
          (b) =>
            '<a href="#' +
            b.id +
            '/0"><span>' +
            attr(b.name) +
            '<small>' +
            attr(b.date) +
            '</small></span>' +
            icon('right', 16) +
            '</a>'
        )
        .join('') +
      '</nav>'
    );
  }

  if (includeNext) {
    const sequence = atlas
      .filter((b) => b.campaign === battle.campaign && (b.pack ?? b).start)
      .sort(byStart);
    const next = sequence[sequence.findIndex((b) => b.id === battle.id) + 1];
    if (next) {
      const link = document.createElement('a');
      link.className = 'textBtn';
      link.id = 'nextStudy';
      link.textContent = 'Next by date · ' + next.name;
      link.href = '#' + next.id + '/0';
      content.append(link);
    }
  }
  content.insertAdjacentHTML('beforeend', relatedStudies());
}

export function showPanel(state, actions) {
  const { battle, units, step, tab, loadCollection } = state;
  const { switchTab, guide, pause, replayScene, bindUnit } = actions;
  function appendLinks(parent, includeNext = false) {
    const slot = document.createElement('div');
    parent.append(slot);
    const render = lazyView('study links', async () => {
      await loadCollection();
      return () => showLinks(slot, state, includeNext);
    });
    render(slot);
  }
  function storyPanel(content) {
    const s = battle.story[step];
    if (!s || tab === 'overview') {
      content.innerHTML =
        '<div class="copy">' +
        (s ? '<button id="backStory" class="back">' + icon('back', 15) + 'Battle story</button>' : '') +
        battle.overview.map((p) => '<p>' + p + '</p>').join('') +
        reviewNote(battle) +
        '<button class="textBtn">' +
        icon('book', 17) +
        'Sources and map notes</button>' +
        '</div>';
      if (battle.pack?.related?.length) appendLinks(content.firstElementChild);
      if (s) $('#backStory').onclick = () => switchTab('story');
      content.querySelector('.textBtn').onclick = () => guide(true);
      return;
    }
    const rows = s.keys
      .map(([id, hint]) => {
        const u = units.find((v) => v.id === id);
        let title = formatUnit(u);
        let side = u.label || battle.sides[u.side].label || battle.sides[u.side].name;
        return (
          '<button data-id="' +
          id +
          '" class="watch" style="--side:var(--' +
          (u.side ? 'red' : 'blue') +
          ')">' +
          flagIcon(u.side) +
          '<span><b>' +
          title +
          ' <em>· ' +
          side +
          '</em></b><small>' +
          hint +
          (u.separate && headcount(u) ? ' · ' + headcount(u) : '') +
          '</small></span>' +
          icon('right', 15) +
          '</button>'
        );
      })
      .join('');
    content.innerHTML =
      '<section class="lesson"><div class="chapter">Scene ' +
      (step + 1) +
      ' of ' +
      battle.stages.length +
      '<button id="sceneReplay">' +
      icon('reset', 15) +
      'Replay scene</button></div>' +
      compareForces(battle) +
      '<p>' +
      s.why +
      '</p><div class="follow">' +
      rows +
      '</div><button id="overviewLink">' +
      icon('book', 16) +
      'Battle overview</button></section>';
    if ($('#compare'))
      $('#compare').onclick = () => {
        pause();
        switchTab('roster');
      };
    if (step === battle.stages.length - 1 && battle.pack?.start) {
      appendLinks(content, true);
    }
    $('#sceneReplay').onclick = replayScene;
    $('#overviewLink').onclick = () => {
      pause();
      switchTab('overview');
    };
    for (let row of $$('.watch')) bindUnit(row);
    content.scrollTop = 0;
  }

  $('#rosterTab').classList.toggle('active', tab === 'roster');
  $('#storyTab').classList.toggle('active', tab !== 'roster');
  for (let btn of $$('#tabs button')) btn.setAttribute('aria-pressed', btn.classList.contains('active'));
  const content = $('#content');
  if (tab !== 'roster') {
    storyPanel(content);
    return;
  }
  showRoster(content, state, actions, content.scrollTop);
}
