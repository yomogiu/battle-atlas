import { describe, searchTerms } from '../library/metadata.js';
import { $, $$, attr, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { searchText } from '../library/search.js';

export function createLibrary({
  atlas,
  byStart,
  getBattle,
  workshop,
  closeMenus,
  openStudy,
  loadSearch,
  loadReviews,
  chime,
}) {
  const empty = { query: '', campaign: '', theater: '', year: '', water: '', review: false };
  const libraryFilter = { ...empty };
  let revision = 0;
  function renderLibrary() {
    const menu = $('#battleMenu'),
      state = libraryFilter;
    const rows = atlas
      .map((entry, i) => {
        const b = entry.pack ? describe(entry) : entry;
        return { b, i, title: searchText(b.name + ' ' + b.id) };
      })
      .sort((a, b) => byStart(a.b, b.b));
    const options = (values, key) => {
      const choices = [...new Set(values.filter(Boolean))].sort();
      if (!choices.includes(state[key])) state[key] = '';
      return choices
        .map((v) => '<option' + (v === state[key] ? ' selected' : '') + '>' + attr(v) + '</option>')
        .join('');
    };
    menu.innerHTML =
      '<div class="shelfTop"><h2>Battles</h2><button id="newStudy">' +
      icon('plus', 17) +
      'Workshop</button></div>' +
      '<div class="shelfFilter"><input type="search" id="filterBattles" aria-label="Search battles" value="' +
      attr(state.query) +
      '" placeholder="Battle, commander, regiment or ship">' +
      '<div class="shelfSelect"><select id="libraryCampaign" aria-label="Campaign"><option value="">All campaigns</option>' +
      options(
        rows.map(({ b }) => b.campaign),
        'campaign'
      ) +
      '</select></div>' +
      '<div class="shelfSelect"><select id="libraryYear" aria-label="Start year"></select>' +
      '<select id="libraryTheater" aria-label="Theater"></select></div>' +
      '<div class="shelfToggles"><select id="libraryWater" aria-label="Naval studies">' +
      '<option value="">All studies</option><option value="sea">Naval charts</option><option value="ships">With ships</option>' +
      '<option value="vessels">Vessel totals</option></select><button id="reviewOnly" aria-pressed="' +
      state.review +
      '">For review</button>' +
      '<button id="clearLibrary">Clear</button></div></div><div id="libraryList"></div>' +
      (atlas.some((b) => b.local)
        ? '<button id="backup" class="textBtn">Export saved studies</button>'
        : '');
    // Campaigns can span different years and theaters. Keep a selection
    // only while it is available in the chosen campaign.
    function campaignOptions() {
      const scope = rows.filter(({ b }) => !state.campaign || b.campaign === state.campaign);
      $('#libraryYear').innerHTML =
        '<option value="">All years</option>' + options(scope.map(({ b }) => b.start?.slice(0, 4)), 'year');
      $('#libraryTheater').innerHTML =
        '<option value="">All theaters</option>' + options(scope.map(({ b }) => b.theater), 'theater');
    }
    campaignOptions();
    if ($('#backup'))
      $('#backup').onclick = () =>
        download(
          'My-Battle-Atlas.json',
          JSON.stringify(
            atlas.filter((b) => b.local).map((b) => b.pack),
            null,
            2
          ),
          'application/json'
        );
    function review({ review, sources }) {
      return (
        '<div class="queueNote">' +
        attr(review) +
        '<details><summary>Sources (' +
        sources.length +
        ')</summary>' +
        sources
          .map(
            ([title, url, scope]) =>
              '<a href="' +
              attr(/^https:\/\//i.test(url) ? url : '') +
              '" target="_blank" rel="noopener noreferrer">' +
              attr(title) +
              '</a><small>' +
              attr(scope) +
              '</small>'
          )
          .join('') +
        '</details></div>'
      );
    }
    async function filter() {
      const request = ++revision;
      const words = searchText(state.query).split(/\s+/).filter(Boolean);
      const list = $('#libraryList');
      $('#clearLibrary').disabled = !Object.values(state).some(Boolean);
      let search, reviews;
      if (words.length || state.review) {
        list.setAttribute('aria-busy', 'true');
        list.textContent = 'Loading…';
        try {
          [search, reviews] = await Promise.all([
            words.length ? loadSearch() : null,
            state.review ? loadReviews() : null,
          ]);
        } catch {
          if (request !== revision) return;
          list.setAttribute('aria-busy', 'false');
          list.innerHTML =
            '<p>Could not load the catalogue data.</p><button class="textBtn">Retry</button>';
          list.querySelector('button').onclick = filter;
          return;
        }
        if (request !== revision) return;
      }
      list.setAttribute('aria-busy', 'false');
      const details = (b, i) => atlas[i].pack ?? reviews[b.id];
      const groups = new Map();
      // Prefer a match in the title over a passing reference in another study.
      // Retain the campaign chronology within each set of results.
      const inTitle = (row) => words.every((word) => row.title.includes(word));
      const ordered = words[0] ? [...rows.filter(inTitle), ...rows.filter((row) => !inTitle(row))] : rows;
      for (const row of ordered) {
        const { b, i } = row;
        if (state.campaign && state.campaign !== b.campaign) continue;
        if (state.year && !b.start?.startsWith(state.year)) continue;
        if (state.theater && state.theater !== b.theater) continue;
        if (state.water === 'sea' && !b.sea) continue;
        if (state.water === 'ships' && !b.ships) continue;
        if ((state.water === 'vessels' && !b.fleet) || (state.review && !b.review)) continue;
        if (words.length) {
          row.terms ??= atlas[i].pack ? searchTerms(atlas[i].pack) : search[b.id];
          if (!words.every((word) => row.terms.includes(word))) continue;
        }
        if (!groups.has(b.campaign)) groups.set(b.campaign, []);
        groups.get(b.campaign).push([b, i]);
      }
      const filtered = [...groups.values()].flat();
      list.innerHTML =
        (state.review && filtered.length
          ? '<button id="exportReview" class="textBtn">Export ' +
            filtered.length +
            ' review note' +
            (filtered.length === 1 ? '' : 's') +
            '</button>'
          : '') +
        ([...groups]
          .map(
            ([campaign, entries]) =>
              '<h3>' +
              attr(campaign) +
              ' · ' +
              entries.length +
              '</h3>' +
              entries
                .map(
                  ([b, i]) =>
                    '<div class="shelfRow"><button class="menuRow" data-i="' +
                    i +
                    '"' +
                    (getBattle()?.id === b.id ? ' aria-current="true"' : '') +
                    '><span>' +
                    attr(b.name) +
                    (b.ships ? ' <em class="seaTag">' + (b.sea ? 'Naval' : 'Ships') + '</em>' : '') +
                    '<small>' +
                    attr(b.date) +
                    ' · ' +
                    attr(b.place) +
                    (atlas[i].local ? ' · Local' : atlas[i] === workshop.preview ? ' · Preview' : '') +
                    '</small></span>' +
                    (getBattle()?.id === b.id ? icon('check', 18) : '') +
                    '</button>' +
                    (atlas[i].local ? '<button class="editLocal" data-i="' + i + '">Edit</button>' : '') +
                    '</div>' +
                    (state.review ? review(details(b, i)) : '')
                )
                .join('')
          )
          .join('') || '<p>No matching battles.</p>');
      if ($('#exportReview'))
        $('#exportReview').onclick = () => {
          const notes = filtered.map(([b, i]) => ({
            id: b.id,
            name: b.name,
            date: b.date,
            review: details(b, i).review,
            sources: details(b, i).sources,
          }));
          download('Battle-Atlas-review.json', JSON.stringify(notes, null, 2), 'application/json');
        };
      for (const e of $$('.menuRow'))
        e.onclick = () => {
          closeMenus();
          openStudy(atlas[e.dataset.i]);
          chime();
        };
      for (const e of $$('.editLocal')) e.onclick = () => workshop.open(atlas[e.dataset.i]);
      $('#libraryList').scrollTop = 0;
    }
    $('#filterBattles').oninput = (e) => {
      state.query = e.target.value;
      filter();
    };
    $('#libraryCampaign').onchange = (e) => {
      state.campaign = e.target.value;
      campaignOptions();
      filter();
    };
    $('#libraryYear').onchange = (e) => {
      state.year = e.target.value;
      filter();
    };
    $('#libraryTheater').onchange = (e) => {
      state.theater = e.target.value;
      filter();
    };
    $('#libraryWater').value = state.water;
    $('#libraryWater').onchange = (e) => {
      state.water = e.target.value;
      filter();
    };
    $('#reviewOnly').onclick = (e) => {
      state.review = !state.review;
      e.currentTarget.setAttribute('aria-pressed', state.review);
      filter();
    };
    $('#clearLibrary').onclick = () => {
      Object.assign(state, empty);
      renderLibrary();
      $('#filterBattles').focus();
    };
    $('#newStudy').onclick = () => workshop.open();
    filter();
  }

  return renderLibrary;
}
