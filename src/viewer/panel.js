import { headcount, isVessel } from '../engine/index.js';
import { min } from '../engine/math.js';
import { $, $$, attr } from '../ui/dom.js';
import { evidencePanel } from './evidence.js';
import { reviewNote } from './guide.js';
import { flagIcon, icon, portrait } from '../ui/icons.js';
import {
  commandLine,
  compareForces,
  exportOrder,
  formationType,
  renderRoster,
  sideTitle,
  strengthLine,
} from './order-of-battle.js';
import { formatUnit, rosterMatches, searchText, unitTerms } from '../library/search.js';

export function showPanel(
  { atlas, byStart, battle, units, step, active, child, tab, rosterQuery },
  { switchTab, guide, pause, replayScene, bindUnit, setQuery, collapseSmall, chooseChild, jump }
) {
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
        relatedStudies() +
        '</div>';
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
      content.insertAdjacentHTML('beforeend', relatedStudies());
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
  let content = $('#content'),
    scroll = content.scrollTop;
  if (tab !== 'roster') {
    storyPanel(content);
    return;
  }

  let u = units.find((u) => u.id === active);
  if (!u) {
    content.innerHTML = renderRoster(battle, units, step);
    $('#exportOrder').onclick = () => exportOrder(battle);
    $('#countSources').onclick = () => guide(true);
    const find = $('#findUnit');
    if (find) {
      find.value = rosterQuery;
      find.oninput = () => {
        rosterQuery = find.value;
        setQuery(rosterQuery);
        const words = searchText(find.value.trim()).split(/\s+/).filter(Boolean);
        for (const row of $$('#content .row')) {
          const unit = units.find((v) => v.id === row.dataset.id);
          const text = unitTerms(unit, battle.sides[unit.side]);
          const entries = [...(unit.children || []), ...(unit.roster || [])];
          const matches = rosterMatches(
            entries,
            words.filter((word) => !text.includes(word))
          );
          row.hidden = !words.every((word) => text.includes(word)) && !matches.length;
          const hits = matches.length ? matches : rosterMatches(entries, words);
          row.querySelector('.matches').textContent =
            hits
              .slice(0, 2)
              .map((i) => entries[i].name + ' · ' + entries[i].role)
              .join(' / ') + (hits.length > 2 ? ' +' + (hits.length - 2) : '');
          row.dataset.child = hits.length === 1 && hits[0] < unit.children?.length ? hits[0] : -1;
        }
        for (const group of $$('#content .group, #content .detachment'))
          group.hidden = !group.querySelector('.row:not([hidden])');
        $('#noUnits').hidden = !!$('#content .row:not([hidden])');
      };
      if (rosterQuery) find.oninput();
    }
    $$('.row').forEach((e) => bindUnit(e));
    content.scrollTop = scroll;
    return;
  }
  let loc = u.locations[min(step, u.locations.length - 1)];
  let label = loc || 'Off map at this time';
  let kids = u.children || [];
  const names = u.roster || [];
  const terms = searchText(rosterQuery.trim()).split(/\s+/).filter(Boolean);
  const context = unitTerms(u, battle.sides[u.side]);
  const specific = terms.filter((w) => !context.includes(w));
  const hits = new Set(rosterMatches(names, specific.length ? specific : terms));
  const roster = names.length
    ? '<h3>Roster</h3><small>Individual positions are unverified.</small><ul class="rosterNames">' +
      names
        .map(
          ({ name, role }, i) =>
            '<li' +
            (hits.has(i) ? ' class="hit"' : '') +
            '>' +
            attr(name) +
            '<small>' +
            attr(role) +
            '</small></li>'
        )
        .join('') +
      '</ul>'
    : '';
  content.innerHTML =
    '<div class="detail"><button class="back">' +
    icon('back', 15) +
    'All forces</button>' +
    sideTitle(battle, u.side) +
    '<div class="unitHead">' +
    portrait(u.icon, u.side) +
    '<div><h2>' +
    attr(u.name) +
    '</h2><small>' +
    formationType(u) +
    '</small>' +
    commandLine(u) +
    '<b class="detailCount">' +
    strengthLine(battle, u) +
    '</b></div></div><div class="note">' +
    battle.stages[step][0] +
    ' · ' +
    attr(label) +
    '</div><p>' +
    attr(u.note) +
    '</p>' +
    evidencePanel(battle, u) +
    (!loc
      ? '<button id="arrival" class="textBtn">View at ' +
        battle.stages[u.pos.findIndex(Boolean)][0] +
        '</button>'
      : '<button id="locate" class="textBtn">' + icon('focus', 16) + 'Center on unit</button>') +
    (kids.length
      ? '<h3>' +
        (isVessel(u.icon) ? 'Vessels and groups' : 'Selected formations') +
        '</h3>' +
        kids
          .map(
            ({ name: n, role: d }, i) =>
              '<button class="child ' +
              (child === i ? 'chosen' : '') +
              '"><span>' +
              n +
              '<small>' +
              d +
              '</small></span>' +
              icon('focus', 16) +
              '</button>'
          )
          .join('')
      : '') +
    roster +
    '<button id="unitSources" class="textBtn">' +
    icon('book', 16) +
    'Sources and map notes</button></div>';
  $('#unitSources').onclick = () => guide(true);
  $('.back').onclick = () => switchTab('roster');
  if ($('#arrival'))
    $('#arrival').onclick = () => {
      jump(u.pos.findIndex(Boolean));
      collapseSmall();
    };
  if ($('#locate'))
    $('#locate').onclick = () => {
      chooseChild(-1);
    };
  $$('.child').forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (!loc) jump(u.pos.findIndex(Boolean), 0, false);
        chooseChild(i);
      })
  );
  content.scrollTop = scroll;
  if (!scroll && hits.size) content.querySelector('.rosterNames .hit')?.scrollIntoView({ block: 'center' });
}
