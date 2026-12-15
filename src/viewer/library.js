import { withShips } from '../library/catalog.js';
import { $, $$, attr, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { searchText, unitTerms } from './search.js';

export function createLibrary({ atlas, byStart, getBattle, workshop, closeMenus, setBattle, chime }) {
  const libraryFilter = { query: '', theater: '', year: '', water: '', review: false };
  function renderLibrary() {
    const battle = getBattle();
    const menu = $('#battleMenu'),
      state = libraryFilter;
    const rows = atlas
      .map((b, i) => {
        const roster = b.sides.flatMap((s) => [
          s.name,
          s.label,
          s.commandNote,
          ...(s.commanders ?? []),
          ...s.units.flatMap((u) => [
            unitTerms(u),
            ...[...(u.children ?? []), ...(u.roster ?? [])].flatMap((c) => [c.name, c.role]),
          ]),
        ]);
        const terms = [
          b.name,
          b.place,
          b.date,
          b.campaign,
          b.id,
          b.pack?.theater,
          ...roster,
          ...b.overview,
          ...b.places.map((p) => p[0]),
          ...b.stages.flat(),
          ...b.sources.flatMap(([name, , scope]) => [name, scope]),
          ...(b.story?.flatMap((s) => [s.why, ...s.cues.flatMap((c) => c.slice(1, 3))]) || []),
          withShips(b) ? 'ship' : '',
          b.pack?.terrain?.sea ? 'naval sea' : '',
          b.fleetAt ? 'fleet ' + b.fleetAt : '',
          b.pack?.review ? 'review ' + b.pack.review : '',
        ];
        return { b, i, title: searchText(b.name + ' ' + b.id), terms: searchText(terms.join(' ')) };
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
      '<div class="shelfSelect"><select id="libraryYear" aria-label="Start year"><option value="">All years</option>' +
      options(
        rows.map(({ b }) => b.pack?.start?.slice(0, 4)),
        'year'
      ) +
      '</select>' +
      '<select id="libraryTheater" aria-label="Theater"><option value="">All theaters</option>' +
      options(
        rows.map(({ b }) => b.pack?.theater),
        'theater'
      ) +
      '</select></div>' +
      '<div class="shelfToggles"><select id="libraryWater" aria-label="Naval studies">' +
      '<option value="">All studies</option><option value="sea">Naval charts</option><option value="ships">With ships</option>' +
      '<option value="vessels">Vessel totals</option></select><button id="reviewOnly" aria-pressed="' +
      state.review +
      '">For review</button>' +
      '<button id="clearLibrary">Clear</button></div></div><div id="libraryList"></div>' +
      (atlas.some((b) => b.local)
        ? '<button id="backup" class="textBtn">Export saved studies</button>'
        : '');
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
    function review({ pack, sources }) {
      if (!state.review) return '';
      return (
        '<div class="queueNote">' +
        attr(pack.review) +
        '<details><summary>Sources (' +
        sources.length +
        ')</summary>' +
        sources
          .map(
            ([title, url, scope]) =>
              '<a href="' +
              attr(url) +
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
    function filter() {
      const words = searchText(state.query.trim()).split(/\s+/);
      const groups = new Map();
      // Prefer a match in the title over a passing reference in another study.
      // Retain the campaign chronology within each set of results.
      const inTitle = (row) => words.every((word) => row.title.includes(word));
      const ordered = words[0] ? [...rows.filter(inTitle), ...rows.filter((row) => !inTitle(row))] : rows;
      for (const { b, i, terms } of ordered) {
        if (state.year && !b.pack?.start?.startsWith(state.year)) continue;
        if (state.theater && state.theater !== b.pack?.theater) continue;
        if (state.water === 'sea' && !b.pack?.terrain?.sea) continue;
        if (state.water === 'ships' && !withShips(b)) continue;
        if ((state.water === 'vessels' && !b.fleetAt) || (state.review && !b.pack?.review)) continue;
        if (!words.every((word) => terms.includes(word))) continue;
        if (!groups.has(b.campaign)) groups.set(b.campaign, []);
        groups.get(b.campaign).push([b, i]);
      }
      const filtered = [...groups.values()].flat();
      $('#clearLibrary').disabled = !Object.values(state).some(Boolean);
      $('#libraryList').innerHTML =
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
                    (battle === b ? ' aria-current="true"' : '') +
                    '><span>' +
                    attr(b.name) +
                    (withShips(b)
                      ? ' <em class="seaTag">' + (b.pack?.terrain?.sea ? 'Naval' : 'Ships') + '</em>'
                      : '') +
                    '<small>' +
                    attr(b.date) +
                    ' · ' +
                    attr(b.place) +
                    (b.local ? ' · Local' : b === workshop.preview ? ' · Preview' : '') +
                    '</small></span>' +
                    (battle === b ? icon('check', 18) : '') +
                    '</button>' +
                    (b.local ? '<button class="editLocal" data-i="' + i + '">Edit</button>' : '') +
                    '</div>' +
                    review(b)
                )
                .join('')
          )
          .join('') || '<p>No matching battles.</p>');
      if ($('#exportReview'))
        $('#exportReview').onclick = () => {
          const notes = filtered.map(([b]) => ({
            id: b.id,
            name: b.name,
            date: b.date,
            review: b.pack.review,
            sources: b.sources,
          }));
          download('Battle-Atlas-review.json', JSON.stringify(notes, null, 2), 'application/json');
        };
      for (const e of $$('.menuRow'))
        e.onclick = () => {
          closeMenus();
          if (battle !== atlas[e.dataset.i]) setBattle(atlas[e.dataset.i]);
          chime();
        };
      for (const e of $$('.editLocal')) e.onclick = () => workshop.open(atlas[e.dataset.i]);
      $('#libraryList').scrollTop = 0;
    }
    $('#filterBattles').oninput = (e) => {
      state.query = e.target.value;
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
      Object.assign(state, { query: '', theater: '', year: '', water: '', review: false });
      renderLibrary();
      $('#filterBattles').focus();
    };
    $('#newStudy').onclick = () => workshop.open();
    filter();
  }

  return renderLibrary;
}
