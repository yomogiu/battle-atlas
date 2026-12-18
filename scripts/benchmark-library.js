// Runs in a fresh Chromium page. Measure through the completed data request,
// DOM update and synchronous layout, excluding Playwright's polling interval.
export async function measureLibrary(page) {
  await page.waitForSelector('#eventName:not(:empty)');
  return page.evaluate(async () => {
    const get = (id) => document.getElementById(id);
    const click = (id) => () => get(id).click();
    const search = (query) => () => {
      const field = get('filterBattles');
      field.value = query;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const sample = {};
    async function measure(key, action) {
      await new Promise(requestAnimationFrame);
      const start = performance.now();
      action();
      const pending = () =>
        get('libraryList')?.getAttribute('aria-busy') !== 'false' || get('exportReview')?.disabled;
      if (pending()) {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(Error('Timeout during ' + key)), 30000);
          const observer = new MutationObserver(() => {
            if (pending()) return;
            clearTimeout(timeout);
            observer.disconnect();
            resolve();
          });
          observer.observe(get('battleMenu'), {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['aria-busy', 'disabled'],
          });
        });
      }
      const list = get('libraryList');
      void list.scrollHeight;
      sample[key] = performance.now() - start;
      if (!list.querySelector('.menuRow') || get('exportReview')?.textContent.includes('Retry'))
        throw Error('Missing results during ' + key);
    }
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await measure('open', click('battles'));
    click('battles')();
    await measure('reopen', click('battles'));
    await measure('review', click('reviewOnly'));
    sample.reviewElements = get('libraryList').querySelectorAll('*').length;
    sample.reviewBytes = performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.includes('/data/reviews.'))
      .reduce((bytes, entry) => bytes + entry.decodedBodySize, 0);
    await measure('clear', click('clearLibrary'));
    await measure('repeatReview', click('reviewOnly'));
    click('clearLibrary')();
    await measure('search', search('ship'));
    await measure('narrow', search('ship british'));
    await measure('repeatSearch', search('ship'));
    click('clearLibrary')();
    await measure('returnToReviews', click('reviewOnly'));
    await measure('exportAll', click('exportReview'));
    await measure('repeatExport', click('exportReview'));
    return sample;
  });
}
