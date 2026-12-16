import assert from 'node:assert/strict';
import { withShips } from '../../src/library/catalog.js';

export async function exercisePlayer(page, catalog, opening, downloadJSON) {
  const click = (selector) => page.locator(selector).first().click();
  const openPanel = async () => {
    if (await page.isVisible('#panel.folded')) await click('#collapse');
  };
  const current = (id, part = 0) =>
    page.waitForFunction(
      ([hash, title, number]) =>
        location.hash === hash &&
        document.querySelector('#eventName').textContent === title &&
        document.querySelector('#stops [aria-current="step"]')?.dataset.step === number,
      ['#' + id + '/' + part, catalog.atlas.find((b) => b.id === id).stages[part][1], String(part + 1)]
    );
  const change = async (id, part = 0) => {
    await page.evaluate(
      ([id, part]) => {
        location.hash = id + '/' + part;
      },
      [id, part]
    );
    await current(id, part);
  };
  const results = () => page.waitForSelector('#libraryList[aria-busy="false"]', { state: 'attached' });
  const count = async (n) => {
    await results();
    assert.equal(await page.locator('.menuRow').count(), n);
  };
  const attr = (s, k) => page.locator(s).first().getAttribute(k);
  const filter = (s, t) => page.selectOption(s, t);
  const query = async (t) => {
    await page.fill('#filterBattles', t);
    await results();
  };
  const roster = async (t) => {
    await openPanel();
    await click('#rosterTab');
    await page.fill('#findUnit', t);
    await click('.row:not([hidden])');
  };

  await current(opening);
  const reviews = catalog.atlas.filter((b) => b.pack.review);
  const fleets = catalog.atlas.filter((b) => b.fleetAt);
  await click('#battles');
  await count(catalog.atlas.length);
  await filter('#libraryYear', '1775');
  await filter('#libraryCampaign', 'French Revolutionary Wars');
  const french = catalog.atlas.filter((b) => b.campaign === 'French Revolutionary Wars');
  await count(french.length);
  assert.equal(await page.inputValue('#libraryYear'), '');
  assert.equal(await page.locator('#libraryYear option:text("1775")').count(), 0);
  await filter('#libraryYear', '1792');
  await count(french.filter((b) => b.pack.start.startsWith('1792')).length);
  assert.equal(await page.locator('.menuRow:has-text("Valmy")').count(), 1);
  await filter('#libraryYear', '1793');
  await filter('#libraryTheater', 'Rhine and the Palatinate');
  await query('Hédouville');
  await click('.menuRow:has-text("Kaiserslautern")');
  await current('kaiserslautern');
  await openPanel();
  const caption = await page.locator('.eyebrow').boundingBox();
  if (caption) assert(caption.x + caption.width <= (await page.locator('#collapse').boundingBox()).x);
  await click('#overviewLink');
  await click('.related a[href="#froeschwiller/0"]');
  await current('froeschwiller');
  await roster('Carabiniers');
  assert.match(await page.innerText('.rosterNames .hit'), /2nd Carabiniers/);
  await click('#battles');
  await click('#clearLibrary');
  await filter('#libraryCampaign', 'French Revolution');
  await count(catalog.atlas.filter((b) => b.campaign === 'French Revolution').length);
  assert.equal(await page.locator('.menuRow:has-text("Bastille")').count(), 1);
  await click('#clearLibrary');
  await count(catalog.atlas.length);
  await query('Pulaski main');
  assert((await page.locator('.menuRow').allTextContents()).some((t) => t.includes('Little Egg Harbor')));
  await click('#clearLibrary');
  for (const [k, n] of [
    ['sea', catalog.atlas.filter((b) => b.pack.terrain?.sea).length],
    ['ships', catalog.atlas.filter(withShips).length],
    ['vessels', fleets.length],
  ]) {
    await filter('#libraryWater', k);
    await count(n);
  }
  await filter('#libraryYear', '1781');
  const year = fleets.filter((b) => b.pack.start.startsWith('1781'));
  await count(year.length);
  await filter('#libraryTheater', 'Caribbean');
  const caribbean = year.filter((b) => b.pack.theater === 'Caribbean');
  await count(caribbean.length);
  await click('#reviewOnly');
  const read = () => downloadJSON('#exportReview');
  const few = await read();
  assert.equal(few.length, caribbean.filter((b) => b.pack.review).length);
  await click('#clearLibrary');
  await click('#reviewOnly');
  await count(reviews.length);
  const rows = await read();
  // The library groups campaigns. Changes to unrelated campaigns must not
  // disturb the chronological order of the matching studies within each.
  for (const { name } of catalog.manifests) {
    const ids = reviews.filter((b) => b.campaign === name).map((b) => b.id);
    assert.deepEqual(
      rows.map((r) => r.id).filter((id) => ids.includes(id)),
      ids
    );
  }
  for (const row of rows) {
    const expected = reviews.find((b) => b.id === row.id);
    assert.equal(row.review, expected.pack.review);
    assert.deepEqual(row.sources, expected.sources);
  }
  await click('.queueNote details summary');
  assert.equal(await page.locator('.queueNote details[open] a').count(), rows[0].sources.length);
  assert.equal(await attr('.queueNote details[open] a', 'href'), rows[0].sources[0][1]);
  await click('#clearLibrary');
  await query('lexington');
  await click('.menuRow');
  await current('lexington');
  await click('#play');
  assert.equal(await attr('#play', 'aria-label'), 'Pause timeline');
  await page.waitForFunction(() => parseFloat(document.querySelector('#thumb').style.left) > 0);
  await click('#play');
  assert.equal(await attr('#play', 'aria-label'), 'Play timeline');

  await click('#speed');
  assert.equal(await page.textContent('#speed'), '1.5×');
  await click('#next');
  await current('lexington', 1);
  await click('#play');
  await click('#prev');
  await current('lexington', 0);
  await click('#play');
  await page.locator('#stops button').nth(1).press('Enter');
  await current('lexington', 1);
  await click('#play');
  await click('#restart');
  await current('lexington');
  await openPanel();
  await click('#overviewLink');
  await click('.related a[href="#concord/0"]');
  await current('concord');
  await page.goBack();
  await current('lexington');
  await page.goForward();
  await current('concord');
  await openPanel();
  await click('#rosterTab');
  const report = await downloadJSON('#exportOrder');
  const source = catalog.atlas.find((b) => b.id === 'concord').pack;
  assert.equal(report.id, source.id);
  assert.equal(report.version, 2);
  assert.deepEqual(report.orderOfBattle, source.orderOfBattle);
  assert.deepEqual(report.sources, source.sources);
  assert(!('scenes' in report));
  const evidence = report.orderOfBattle.verification;
  assert.equal(evidence.nafziger.coverage, 'direct');
  await click('.evidence > summary');
  const panel = page.locator('.evidence[open]');
  assert((await panel.innerText()).includes(evidence.summary));
  const number = evidence.nafziger.sources[0];
  const link = panel.locator('.evidenceLinks a').filter({ hasText: '[' + number + ']' });
  assert.equal(await link.getAttribute('href'), source.sources[number - 1][1]);
  assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
  await click('.evidence > summary');
  assert.match(await page.locator('.commandLine').first().innerText(), /Barrett/);
  await page.fill('#findUnit', 'Macksfield');
  await click('.row:not([hidden])');
  assert.match(await page.innerText('.rosterNames .hit'), /William Macksfield/);
  await click('.detail .evidence > summary');
  await page.locator('details.evidence summary').filter({ hasText: 'Roster entries' }).click();
  assert.match(await page.locator('.detail .evidence').innerText(), /William Macksfield/);
  await click('#unitSources');
  await page.waitForSelector('#manual[open] #notes');
  assert.equal(await page.locator('#manual a').count(), source.sources.length);
  await click('#dismiss');
  await click('.detail .back');
  assert.equal(await page.inputValue('#findUnit'), 'Macksfield');
  for (const [id, expected] of [
    ['valcour-island', ['15', '32']],
    ['battle-capes', ['24', '19']],
  ]) {
    await change(id);
    await openPanel();
    assert.deepEqual(await page.locator('#compare b').allTextContents(), expected);
    assert.match(await page.textContent('#compare'), /Vessels/);
    await click('#compare');
    await page.waitForSelector('#findUnit');
  }
  await change('saintes');
  await roster('Barfleur');
  assert.match(await page.innerText('.child.chosen'), /Barfleur/);
  await page.locator('.child').nth(1).click();
  await openPanel();
  assert(
    await page
      .locator('.child')
      .nth(1)
      .evaluate((e) => e.classList.contains('chosen'))
  );
  await change('lexington', 2);
  await openPanel();
  assert.equal(await attr('#nextStudy', 'href'), '#concord/0');
  await click('#nextStudy');
  await current('concord');
  await change('new-york-evacuation', 9);
  await openPanel();
  assert.equal(await page.locator('#nextStudy').count(), 0);
  const track = await page.locator('#track').boundingBox();
  await page.mouse.move(track.x + 10, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width + 2, track.y + track.height / 2, { steps: 3 });
  await page.mouse.up();
  await page.waitForSelector('#play[aria-label="Replay battle"]');
  await click('#play');
  await current('new-york-evacuation', 0);
  await click('#play');
}
