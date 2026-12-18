import assert from 'node:assert/strict';
import { legacy } from '../fixtures.js';

export async function exerciseWorkshop(page, downloadJSON, offline) {
  const tab = (key) => page.click('#workTabs [data-page="' + key + '"]');
  const open = async () => {
    await page.click('#battles');
    if (await page.isEnabled('#clearLibrary')) await page.click('#clearLibrary');
    await page.click('#newStudy');
  };
  const read = async () => {
    await tab('file');
    return JSON.parse(await page.inputValue('#sourcePack'));
  };
  const pick = (value) => page.selectOption('[aria-label="Map figure"]', value);
  const unit = (p) => p.orderOfBattle.sides[0].units[0];
  const field = (label) => page.locator('#fields').getByLabel(label);
  await open();
  assert.equal(await page.locator('#workBase option[value="bastille"]').count(), 0);
  await page.selectOption('#workBase', 'fort-cumberland');
  await page.waitForSelector('#workshop[aria-busy="false"]');
  const copy = await read();
  assert(!('verification' in copy.orderOfBattle));
  const start = unit(copy);
  assert.equal(start.rows, 2);
  await tab('roster');
  await pick('boat');
  await pick('ship');
  await pick('boat');
  const boat = unit(await read());
  assert.equal(boat.icon, 'boat');
  assert.equal(boat.rows, undefined);
  assert.equal(boat.columns, undefined);
  await tab('roster');
  await page.selectOption('#editUnit', 'mau');
  await pick('ship');
  await page.selectOption('#editUnit', 'edd');
  await pick('');
  assert.deepEqual(unit(await read()), start);
  await tab('roster');
  await page.selectOption('#editUnit', 'mau');
  await pick('');
  await page.click('#previewPack');
  await page.waitForSelector('#workshop[open]', { state: 'detached' });
  await open();
  page.once('dialog', (d) => d.accept());
  const old = legacy();
  old.sides[0].units[0].strength = '~1,200';
  await page.setInputFiles('#filePack', {
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await page.waitForFunction(() =>
    document.querySelector('#result').textContent.includes('Opened River Crossing')
  );
  const imported = await read();
  assert.equal(imported.version, 2);
  assert.equal(unit(imported).people, 1200);
  assert.equal(unit(imported).estimate, true);
  assert.deepEqual(unit(imported).children[0].offset, [0, -4]);
  assert.equal(unit(imported).roster[0].name, 'Named detachment');
  await tab('roster');
  await field('Side commanders').fill('A. North\nB. West');
  await field('Command changes').first().fill('Command changed overnight.');
  await field('Unit commanders').fill('C. East');
  await field('East offset').first().fill('-3');
  await field('South offset').first().fill('4');
  await page.getByRole('button', { name: 'Add roster entry', exact: true }).click();
  await page.locator('input[data-entry="roster"]').last().fill('Reserve company');
  await field('Role or command').last().fill('Detached');
  await page.getByRole('button', { name: 'Add mapped entry', exact: true }).click();
  const mapped = page.locator('input[data-entry="children"]').last();
  await mapped.fill('Third');
  const mappedRow = mapped.locator('../..');
  await mappedRow.getByLabel('Role or command').fill('Battalion');
  await field('East offset').last().fill('5');
  await field('South offset').last().fill('6');
  const saved = await read();
  const u = unit(saved);
  assert.deepEqual(saved.orderOfBattle.sides[0].commanders, ['A. North', 'B. West']);
  assert.equal(saved.orderOfBattle.sides[0].commandNote, 'Command changed overnight.');
  assert.deepEqual(u.commanders, ['C. East']);
  assert.deepEqual(u.children[0].offset, [-3, 4]);
  assert.deepEqual(u.children.at(-1), { name: 'Third', role: 'Battalion', offset: [5, 6] });
  assert.deepEqual(u.roster.at(-1), { name: 'Reserve company', role: 'Detached' });
  assert.deepEqual(await downloadJSON('#exportPack'), saved);
  await page.click('#savePack');
  await page.waitForSelector('#workshop[open]', { state: 'detached' });
  await page.waitForURL((url) => url.hash === '#river-crossing/0');

  // Cache a miss, then edit the same ID. Both the text search and the
  // review export must see the replacement entry without a reload.
  await page.click('#battles');
  assert.match(await page.innerText('.menuRow[aria-current="true"]'), /River Crossing/);
  const title = 'Zeta Ferry Exercise';
  await page.fill('#filterBattles', title);
  await page.locator('#libraryList', { hasText: 'No matching battles' }).waitFor();
  await page.fill('#filterBattles', saved.id);
  await page.locator('.shelfRow:has([aria-current="true"]) .editLocal').click();
  await tab('overview');
  await field('Battle name').fill(title);
  await field('For review').fill('Verify the ford.');
  await page.click('#savePack');
  await page.waitForSelector('#workshop[open]', { state: 'detached' });
  await page.click('#battles');
  await page.fill('#filterBattles', title);
  await page.click('#reviewOnly');
  const notes = await downloadJSON('#exportReview');
  assert.deepEqual(notes, [
    { id: saved.id, name: title, date: saved.date, review: 'Verify the ford.', sources: saved.sources },
  ]);
  await page.keyboard.press('Escape');

  if (!offline) {
    const other = legacy();
    other.id = 'older-draft';
    await page.evaluate(
      (p) => localStorage.setItem('battle-atlas:pack:1:' + p.id, JSON.stringify(p)),
      other
    );
    await page.reload();
    await page.waitForSelector('#eventName:not(:empty)');
  }
  if (await page.isVisible('#panel.folded')) await page.click('#collapse');
  await page.click('#rosterTab');
  assert.deepEqual((await downloadJSON('#exportOrder')).orderOfBattle, saved.orderOfBattle);
  const leadership = await page.locator('.commandLine').first().textContent();
  assert.match(leadership, /A\. North/);
  assert.match(leadership, /Command changed/);
  await page.fill('#findUnit', 'Reserve company');
  await page.locator('#content .row:visible').first().click();
  assert.match(await page.innerText('.rosterNames .hit'), /Reserve company/);
  assert.match(await page.locator('.unitHead .commandLine').textContent(), /C\. East/);
  await page.click('#battles');
  const backup = await downloadJSON('#backup');
  assert.deepEqual(
    backup.find((p) => p.id === saved.id),
    { ...saved, name: title, review: 'Verify the ford.' }
  );
  if (!offline) assert.equal(backup.find((p) => p.id === 'older-draft').version, 2);
}
