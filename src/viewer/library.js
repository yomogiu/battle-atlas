import { createBrowseIndex, resultPage } from '../library/browse.js';
import { libraryPageSize } from '../library/metadata.js';
import { $, attr, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { searchText } from '../library/search.js';

function sourceLinks(sources) {
  return sources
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
    .join('');
}

function reviewNote(id, { review, sources }) {
  return (
    '<div class="queueNote">' +
    attr(review) +
    '<details data-id="' +
    attr(id) +
    '"><summary>Sources (' +
    sources.length +
    ')</summary></details></div>'
  );
}

function exportLabel(count) {
  return 'Export ' + count + ' review note' + (count === 1 ? '' : 's');
}

function battleRow({ b, entry, i }, current, preview) {
  return (
    '<div class="shelfRow"><button class="menuRow" data-i="' +
    i +
    '"' +
    (current ? ' aria-current="true"' : '') +
    '><span>' +
    attr(b.name) +
    (b.ships ? ' <em class="seaTag">' + (b.sea ? 'Naval' : 'Ships') + '</em>' : '') +
    '<small>' +
    attr(b.date) +
    ' · ' +
    attr(b.place) +
    (entry.local ? ' · Local' : entry === preview ? ' · Preview' : '') +
    '</small></span>' +
    (current ? icon('check', 18) : '') +
    '</button>' +
    (entry.local ? '<button class="editLocal" data-i="' + i + '">Edit</button>' : '') +
    '</div>'
  );
}

function showPagination({ page, pages, start, end, total }) {
  $('#libraryPager').hidden = false;
  $('#libraryRange').textContent =
    pages > 1 ? start + 1 + '–' + end + ' of ' + total : total + (total === 1 ? ' result' : ' results');
  $('#libraryPages').hidden = pages <= 1;
  if (pages <= 1) return;
  const select = $('#libraryPage');
  if (select.length !== pages)
    select.replaceChildren(
      ...Array.from({ length: pages }, (_, i) => new Option('Page ' + (i + 1) + ' of ' + pages, i + 1))
    );
  select.value = page;
  const previous = $('#libraryPrev'),
    next = $('#libraryNext');
  const focused = document.activeElement;
  previous.disabled = page === 1;
  next.disabled = page === pages;
  if ((previous.disabled && focused === previous) || (next.disabled && focused === next))
    select.focus({ preventScroll: true });
}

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
  const empty = { query: '', theater: '', year: '', water: '', review: false };
  const state = { ...empty };
  let revision = 0,
    page = 1,
    index,
    search;
  function renderLibrary() {
    const menu = $('#battleMenu');
    const changed = !index?.current();
    if (changed) index = createBrowseIndex(atlas, byStart);
    const { rows } = index;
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
      '" placeholder="Battle, commander or ship">' +
      '<div class="shelfSelect"><select id="libraryYear" aria-label="Start year"><option value="">All years</option>' +
      options(
        rows.map(({ b }) => b.start?.slice(0, 4)),
        'year'
      ) +
      '</select>' +
      '<select id="libraryTheater" aria-label="Theater"><option value="">All theaters</option>' +
      options(
        rows.map(({ b }) => b.theater),
        'theater'
      ) +
      '</select></div>' +
      '<div class="shelfToggles"><select id="libraryWater" aria-label="Naval studies">' +
      '<option value="">All studies</option><option value="sea">Naval charts</option><option value="ships">With ships</option>' +
      '<option value="vessels">Vessel totals</option></select><button id="reviewOnly" aria-pressed="' +
      state.review +
      '">For review</button>' +
      '<button id="clearLibrary">Clear</button></div></div>' +
      '<nav id="libraryPager" aria-label="Battle results" hidden>' +
      '<span id="libraryRange" role="status" aria-atomic="true"></span><div id="libraryPages">' +
      '<button id="libraryPrev" aria-label="Previous page" aria-controls="libraryList">' +
      icon('back', 18) +
      '</button>' +
      '<select id="libraryPage" aria-label="Battle results page" aria-controls="libraryList"></select>' +
      '<button id="libraryNext" aria-label="Next page" aria-controls="libraryList">' +
      icon('right', 18) +
      '</button>' +
      '</div></nav><div id="libraryList" role="region" aria-label="Battles" tabindex="0"></div>' +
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
    const list = $('#libraryList');
    let reviews;
    // Keep one handler across page turns. Source links can outnumber battles
    // by an order of magnitude, so create them only on the first expansion.
    list.addEventListener(
      'toggle',
      ({ target }) => {
        if (target.matches('details[open]') && target.childElementCount === 1)
          target.insertAdjacentHTML('beforeend', sourceLinks(reviews[target.dataset.id].sources));
      },
      true
    );
    list.onclick = (event) => {
      const button = event.target.closest('button[data-i]');
      if (!button) return;
      const entry = atlas[button.dataset.i];
      if (button.classList.contains('editLocal')) return openWorkshop(button, entry);
      closeMenus();
      openStudy(entry);
      chime();
    };
    async function exportNotes(button, rows) {
      button.disabled = true;
      button.textContent = 'Preparing review notes…';
      try {
        const notes = await loadReviews(rows.map((row) => row.entry));
        // Export the selection the user requested even if they turn the page.
        const data = rows.map(({ b: { id, name, date } }) => ({ id, name, date, ...notes[id] }));
        download('Battle-Atlas-review.json', JSON.stringify(data, null, 2), 'application/json');
        button.textContent = exportLabel(rows.length);
      } catch {
        button.textContent = 'Could not load all notes. Retry export';
      } finally {
        button.disabled = false;
      }
    }
    function showResults(result, slice) {
      const current = getBattle()?.id;
      let html = '',
        campaign;
      if (state.review && slice.total)
        html = '<button id="exportReview" class="textBtn">' + exportLabel(slice.total) + '</button>';
      for (const row of slice.rows) {
        const { b } = row;
        if (campaign !== b.campaign) {
          campaign = b.campaign;
          html += '<h3>' + attr(campaign) + ' · ' + result.counts.get(campaign) + '</h3>';
        }
        html += battleRow(row, current === b.id, workshop.preview);
        if (state.review) html += reviewNote(b.id, reviews[b.id]);
      }
      list.innerHTML = html || '<p>No matching battles.</p>';
      const button = $('#exportReview');
      if (button) button.onclick = () => exportNotes(button, result.rows);
      list.scrollTop = 0;
      // Short landscape screens scroll the entire menu, including the filters.
      if (menu.scrollTop)
        menu.scrollTop = Math.min(menu.scrollTop, list.offsetTop - $('#libraryPager').offsetHeight);
    }
    async function filter(requested = 1, locateLocal = false) {
      const request = ++revision;
      page = requested;
      $('#clearLibrary').disabled = !Object.values(state).some(Boolean);
      list.setAttribute('aria-busy', 'true');
      let result, slice;
      try {
        if (!search && searchText(state.query).trim()) {
          $('#libraryPager').hidden = true;
          list.textContent = 'Loading…';
          search = await loadSearch();
          if (request !== revision) return;
        }
        result = index.select(state, search);
        if (locateLocal) {
          const position = result.rows.findIndex(({ b }) => b.id === getBattle()?.id);
          if (position >= 0) page = Math.floor(position / libraryPageSize) + 1;
        }
        slice = resultPage(result.rows, page);
        page = slice.page;
        showPagination(slice);
        if (state.review && slice.total) {
          list.textContent = 'Loading…';
          const notes = await loadReviews(slice.rows.map((row) => row.entry));
          if (request !== revision) return;
          reviews = notes;
        } else reviews = null;
      } catch {
        if (request !== revision) return;
        list.setAttribute('aria-busy', 'false');
        list.innerHTML = '<p>Could not load the catalogue data.</p><button class="textBtn">Retry</button>';
        list.querySelector('button').onclick = () => filter(page);
        return;
      }
      showResults(result, slice);
      list.setAttribute('aria-busy', 'false');
    }
    $('#libraryPrev').onclick = () => filter(page - 1);
    $('#libraryNext').onclick = () => filter(page + 1);
    $('#libraryPage').onchange = (e) => filter(Number(e.target.value));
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
      Object.assign(state, empty);
      page = 1;
      menu.scrollTop = 0;
      renderLibrary();
      $('#filterBattles').focus();
    };
    let editRequest = 0;
    async function openWorkshop(button, entry) {
      const request = ++editRequest;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      let editor;
      try {
        editor = await workshop.load();
      } catch {
        button.textContent = entry ? 'Retry edit' : 'Retry Workshop';
        button.title = 'Could not load the Workshop. Try again.';
        return;
      } finally {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
      // A late module download must not interrupt a newer selection.
      if (request === editRequest && !menu.hidden && button.isConnected) editor.open(entry);
    }
    $('#newStudy').onclick = (event) => openWorkshop(event.currentTarget);
    const active = getBattle();
    filter(page, changed && (active?.local || active === workshop.preview));
  }

  return renderLibrary;
}
