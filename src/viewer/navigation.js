import { $, $$ } from '../ui/dom.js';
import { lazyView, onIntent } from '../ui/lazy-view.js';
import { prepareWorkshop } from '../workshop/launcher.js';

// Resolve deep links, lazy library actions and local previews through the
// same selection guard so a stale response cannot replace a newer map.
export function createNavigation(
  { atlas, byStart, compile, opening, loadStudy, loadSearch, loadReviews, loadCatalog },
  { getBattle, setBattle, closeMenus, popup, pause, updateLocation, chime }
) {
  const main = $('main');
  let selection = 0;
  function loading(busy) {
    main.inert = busy || !getBattle();
    for (const button of $$('header button:not(#battles)')) button.disabled = main.inert;
    $('#studyStatus').hidden = !busy;
    $('#cancelStudy').hidden = !getBattle();
    $('#retryStudy').hidden = true;
  }
  function cancelSelection() {
    if (!getBattle()) return;
    selection++;
    loading(false);
    updateLocation();
  }
  $('#cancelStudy').onclick = cancelSelection;
  async function openStudy(entry, n) {
    if (n === undefined && entry.id === getBattle()?.id) {
      cancelSelection();
      return;
    }
    const request = ++selection;
    pause();
    loading(true);
    const name = entry.name || 'study';
    $('#studyStatus span').textContent = 'Loading ' + name + '…';
    let study;
    try {
      study = await loadStudy(entry);
    } catch {
      if (request !== selection) return;
      $('#studyStatus span').textContent = 'Could not load ' + name + '.';
      $('#retryStudy').hidden = false;
      $('#retryStudy').onclick = () => openStudy(entry, n);
      return;
    }
    if (request !== selection) return;
    setBattle(study, n);
    loading(false);
    if (!$('#battleMenu').hidden) renderLibrary();
  }

  const workshop = prepareWorkshop({
    atlas,
    compile,
    loadStudy,
    openStudy,
    closeMenus,
    onOpen() {
      cancelSelection();
      pause();
    },
  });
  async function loadCollection() {
    await loadCatalog();
    workshop.restoreAll();
  }
  const showLibrary = lazyView('the battle library', async () => {
    const [{ createLibrary }] = await Promise.all([import('./library.js'), loadCatalog()]);
    const render = createLibrary({
      atlas,
      byStart,
      getBattle,
      workshop,
      closeMenus,
      openStudy,
      loadSearch,
      loadReviews,
      chime,
    });
    return () => {
      workshop.restoreAll();
      render();
    };
  });
  const renderLibrary = () => showLibrary($('#battleMenu'));
  onIntent($('#battles'), showLibrary.prepare);
  $('#battles').onclick = () => {
    popup('battles');
    if (!$('#battleMenu').hidden) renderLibrary();
  };

  function openLocation() {
    const [key, initial] = location.hash.slice(1).split('/');
    const id = key || document.body.dataset.start || opening;
    const entry = atlas.find((b) => b.id === id) ?? workshop.findSaved(id);
    if (!entry && getBattle()) return cancelSelection();
    closeMenus();
    openStudy(entry || atlas.find((b) => b.id === opening) || atlas[0], Number.parseInt(initial, 10) || 0);
  }
  return { loadCollection, openLocation };
}
