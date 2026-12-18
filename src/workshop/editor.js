import { placeFormation } from './placement.js';
import { loadSaved, saveDraft, saveBatch } from './storage.js';
import { singleFigure } from '../engine/index.js';
import { min } from '../engine/math.js';
import { $, $$, attr, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { studyBrief } from './brief.js';
import { orderForm } from './order-form.js';
import { createPlan } from './plan.js';

export function createWorkshop({ atlas, compile, starterPack, loadStudy, setBattle, closeMenus, onOpen }) {
  // Browser-only workshop. A pending preview and a saved study are distinct.
  const bundled = new Set(atlas.map((b) => b.id));
  // Keep draft layout edits out of single-figure symbols. Key by ID
  // because the JSON tab and placement tool both replace the unit objects.
  const landLayouts = new Map();
  let working,
    previewEntry = null,
    editingId = null,
    unitId = '',
    page = 'story',
    chapter = 0,
    raw = null,
    changed = false;
  const plan = createPlan();
  let templateRequest = 0;
  function loadingTemplate(busy) {
    $('#workshop').setAttribute('aria-busy', busy);
    $('.workBody').inert = busy;
    for (const button of $$('.workFoot button, .workTools button')) button.disabled = busy;
  }
  function initWorkshop() {
    try {
      atlas.push(...loadSaved(localStorage, compile, bundled));
    } catch {
      /* Some file viewers disable browser storage. Import and export still work. */
    }
    $('#closeWork').onclick = () => $('#workshop').close();
    $('#workshop').onclose = () => {
      templateRequest++;
      if ($('.workBody').inert) message('');
      loadingTemplate(false);
      dismissBatch();
      if (page === 'file') raw = $('#sourcePack')?.value ?? raw;
    };
    $('#workBase').onchange = async (e) => {
      const value = e.target.value;
      if (!value) return;
      e.target.value = '';
      if (changed && !window.confirm('Replace your current draft? Export it first to keep your edits.'))
        return;
      const request = ++templateRequest;
      loadingTemplate(true);
      message('Loading template…');
      try {
        if (value === 'starter') return loadDraft(starterPack);
        const b = await loadStudy(atlas.find((a) => a.id === value));
        if (request === templateRequest) loadDraft(b.pack, b.local ? b.id : null);
      } catch {
        if (request === templateRequest)
          message('Could not load that template. Select it again to retry.', true);
      } finally {
        if (request === templateRequest) loadingTemplate(false);
      }
    };
    $('#importPack').onclick = () => $('#filePack').click();
    $('#filePack').onchange = async (e) => {
      const files = Array.from(e.target.files || []),
        f = files[0];
      if (!f) return;
      e.target.value = '';
      try {
        if (files.reduce((a, v) => a + v.size, 0) > 5 * 1024 * 1024)
          throw Error('Choose a smaller batch of files, up to 5 MB.');
        const batch = [];
        for (let file of files) {
          try {
            const data = JSON.parse(await file.text());
            for (const item of Array.isArray(data) ? data : [data]) batch.push(compile(item));
          } catch (err) {
            throw Error(file.name + ' · ' + err.message);
          }
        }
        if (!batch.length) throw Error('No battles found.');
        if (batch.length > 1) return reviewBatch(batch);
        const b = batch[0];
        if (changed && !window.confirm('Replace the unsaved draft with ' + b.name + '?')) return;
        loadDraft(b.pack);
        message('Opened ' + b.name + '. Preview or save a copy.');
      } catch (err) {
        message(err.message, true);
      }
    };
    $('#exportPack').onclick = () =>
      safely(() => {
        syncRaw();
        const { pack } = compile(working);
        download(pack.id + '.json', JSON.stringify(pack, null, 2), 'application/json');
        message('Exported a portable battle file.');
      });
    $('#getPrompt').onclick = async () => {
      const text = studyBrief(starterPack);
      try {
        await navigator.clipboard.writeText(text);
        message('Prompt copied. Paste it into a chat and name your next battle.');
      } catch {
        download('Battle-Atlas-prompt.txt', text, 'text/plain');
        message('Saved a study prompt with an example file.');
      }
    };
    $('#savePack').onclick = () => commitDraft(true);
    $('#previewPack').onclick = () => commitDraft(false);
    for (const t of $$('#workTabs button'))
      t.onclick = () =>
        safely(() => {
          if (t.dataset.page === page) return;
          syncRaw();
          page = t.dataset.page;
          drawForm();
        });
    $('#editUnit').onchange = (e) => {
      unitId = e.target.value;
      drawForm();
    };
    for (const id of ['east', 'south'])
      $('#' + id).onchange = () => placeUnit([Number($('#east').value), Number($('#south').value)]);
    const map = $('#plan');
    const xy = (e) => {
      const rect = map.getBoundingClientRect();
      return plan.camera
        .unproject(
          ((e.clientX - rect.left) * map.width) / rect.width,
          ((e.clientY - rect.top) * map.height) / rect.height
        )
        .map(Math.round);
    };
    map.onpointermove = (e) => {
      if (plan.camera) $('#coords').textContent = xy(e).join(', ');
    };
    map.onpointerleave = () => {
      $('#coords').textContent = 'North is up';
    };
    map.onclick = (e) => {
      if (plan.camera && page !== 'file' && page !== 'features') placeUnit(xy(e));
    };
  }
  function dismissBatch() {
    $('#batchReview').hidden = true;
    $('#workshop').classList.remove('reviewing');
    $('#saveBatch').onclick = null;
  }
  function reviewBatch(batch) {
    const used = new Set(atlas.map((b) => b.id)),
      pending = [];
    const list = $('#batchList');
    list.replaceChildren();
    for (let b of batch) {
      let exists = used.has(b.id);
      used.add(b.id);
      if (!exists) pending.push(b);
      const line = document.createElement('p');
      line.textContent =
        (exists ? 'Skip duplicate · ' : '') +
        b.name +
        ' · ' +
        b.campaign +
        ' · ' +
        b.story.length +
        ' scenes';
      list.append(line);
    }
    $('#batchReview').hidden = false;
    $('#workshop').classList.add('reviewing');
    $('#workshop').scrollTop = 0;
    $('#batchStatus').textContent = '';
    $('#cancelBatch').onclick = dismissBatch;
    const save = $('#saveBatch');
    save.disabled = !pending.length;
    save.textContent = 'Save ' + pending.length + ' new studies';
    save.onclick = () => {
      try {
        saveBatch(localStorage, pending);
      } catch {
        $('#batchStatus').textContent =
          'Unable to save this batch. Check storage and duplicate IDs. No changes made.';
        return;
      }
      for (let b of pending) atlas.push({ ...b, local: true });
      if (page === 'file') {
        raw = null;
        page = 'story';
        changed = false;
      }
      dismissBatch();
      $('#workshop').close();
      setBattle(atlas.find((b) => b.id === pending[0].id));
      message('Collection added to Battles.');
    };
  }
  function openWorkshop(entry) {
    closeMenus();
    onOpen();
    $('#workBase').innerHTML =
      '<option value="">New or existing battle…</option><option value="starter">New from River Crossing</option>' +
      atlas
        .filter((b) => b.editable !== false && b !== previewEntry)
        .map(
          (b) =>
            '<option value="' + b.id + '">' + (b.local ? 'Edit ' : 'Copy ') + attr(b.name) + '</option>'
        )
        .join('');
    if (entry && entry.id !== editingId && changed && !window.confirm('Replace the unsaved draft?')) return;
    if (entry && entry.id !== editingId) loadDraft(entry.pack, entry.id);
    else if (!working) loadDraft(starterPack);
    else drawForm();
    $('#workshop').showModal();
    $('#workshop').scrollTop = 0;
  }
  function message(s, error = false) {
    const el = $('#result');
    el.textContent = s;
    el.classList.toggle('error', error);
  }
  function safely(fn) {
    try {
      fn();
    } catch (e) {
      message(e.message, true);
    }
  }
  function unique(id) {
    let base = id.slice(0, 39),
      next = base,
      i = 1;
    while (atlas.some((b) => b.id === next)) next = base + '-' + ++i;
    return next;
  }
  function loadDraft(input, existing = null) {
    landLayouts.clear();
    working = JSON.parse(JSON.stringify(input));
    editingId = existing;
    if (!editingId && atlas.some((b) => b.id === working.id)) {
      delete working.orderOfBattle.verification;
      working.id = unique(working.id + '-copy');
      working.name = working.name.slice(0, 82) + ' (copy)';
    }
    page = 'story';
    chapter = 0;
    raw = null;
    changed = false;
    unitId = working.orderOfBattle.sides[0].units[0].id;
    message(
      existing
        ? 'Editing a local copy. Save to update it.'
        : 'Draft only. Export a file to use it on other devices.'
    );
    drawForm();
  }
  function syncRaw() {
    const invalid = $('#fields :invalid');
    if (invalid) {
      invalid.reportValidity();
      throw Error('Check the highlighted field.');
    }
    if (page !== 'file') return;
    const b = compile($('#sourcePack').value);
    working = b.pack;
    raw = null;
    chapter = min(chapter, working.scenes.length - 1);
    if (!allUnits().some((u) => u.id === unitId)) unitId = allUnits()[0].id;
    message('Valid file · ' + working.scenes.length + ' scenes · ' + allUnits().length + ' formations');
  }
  function commitDraft(save) {
    safely(() => {
      syncRaw();
      const b = compile(working);
      if (bundled.has(b.id))
        throw Error('Choose a new battle ID in Battle. Built-in studies are protected.');
      const existing = atlas.find((e) => e.id === b.id && e.local);
      if (existing && editingId !== existing.id)
        throw Error('This ID is already saved. Use a different ID in Battle.');
      if (save) {
        try {
          saveDraft(localStorage, b);
        } catch {
          throw Error('Browser storage is unavailable or full. Export JSON to keep your battle.');
        }
        b.local = true;
        editingId = b.id;
        changed = false;
      } else if (existing) {
        b.id = unique(b.id + '-preview');
        b.name += ' (preview)';
      }
      if (previewEntry) {
        atlas.splice(atlas.indexOf(previewEntry), 1);
        previewEntry = null;
      }
      if (!save) previewEntry = b;
      if (save && existing) atlas[atlas.indexOf(existing)] = b;
      else atlas.push(b);
      $('#workshop').close();
      setBattle(b, save ? 0 : chapter);
      message(
        save
          ? 'Saved in this browser. Export a backup for other devices.'
          : 'Preview only. Save here to keep this battle.'
      );
    });
  }
  const allUnits = () => working.orderOfBattle.sides.flatMap((side) => side.units);
  const chosen = () => allUnits().find((u) => u.id === unitId);
  const workScene = () => working.scenes[chapter];
  function markEdit() {
    changed = true;
    // A derived draft cannot inherit the published study's assessments.
    // The JSON editor accepts an explicitly supplied, validated replacement.
    if (page !== 'file' && working.orderOfBattle.verification) {
      delete working.orderOfBattle.verification;
      message('Draft changed. Review the sources again before adding evidence ratings.');
      return;
    }
    message('Unsaved changes · Preview to check the playthrough.');
  }
  function changeFigure(u, value) {
    const single = singleFigure(value);
    if (single && !singleFigure(u.icon)) {
      const layout = {};
      for (const key of ['columns', 'rows'])
        if (key in u) {
          layout[key] = u[key];
          delete u[key];
        }
      landLayouts.set(u.id, layout);
    } else if (!single && singleFigure(u.icon) && landLayouts.has(u.id)) {
      Object.assign(u, landLayouts.get(u.id));
      landLayouts.delete(u.id);
    }
    if (value) u.icon = value;
    else delete u.icon;
    markEdit();
  }
  function placeUnit(pos) {
    safely(() => {
      syncRaw();
      working = placeFormation(compile, working, { chapter, unitId, initial: page === 'roster', pos });
      markEdit();
      drawForm();
    });
  }
  function drawMap() {
    safely(() => plan.draw({ working, b: compile(working), page, chapter, unitId }));
  }
  function drawForm() {
    const form = $('#fields');
    form.replaceChildren();
    for (let e of $$('#workTabs button')) e.setAttribute('aria-pressed', e.dataset.page === page);
    for (let id of ['east', 'south', 'editUnit'])
      $('#' + id).disabled = ['file', 'features'].includes(page);
    $('#editUnit').innerHTML = working.orderOfBattle.sides
      .map(
        (side, i) =>
          '<optgroup label="' +
          attr(side.name) +
          '">' +
          side.units
            .map(
              (u) =>
                '<option value="' +
                u.id +
                '">' +
                (i ? 'Red' : 'Blue') +
                ' · ' +
                attr(u.short || u.name) +
                '</option>'
            )
            .join('') +
          '</optgroup>'
      )
      .join('');
    $('#editUnit').value = unitId;
    const append = (tag, content = '', root = form) => {
      const el = document.createElement(tag);
      el.textContent = content;
      root.append(el);
      return el;
    };
    const row = () => {
      const e = append('div');
      e.className = 'workRow';
      return e;
    };
    function field(o, k, label, rows = 0, root = form) {
      const wrap = append('label', label, root),
        e = append(rows ? 'textarea' : 'input', '', wrap);
      if (rows) e.rows = rows;
      e.value = o[k] ?? '';
      e.oninput = () => {
        if (
          !e.value &&
          [
            'short',
            'strengthNote',
            'commandNote',
            'note',
            'label',
            'kind',
            'start',
            'theater',
            'review',
            'fleetAt',
          ].includes(k)
        )
          delete o[k];
        else o[k] = e.value;
        markEdit();
      };
      return e;
    }
    function button(text, fn, root = form) {
      const el = append('button', text, root);
      el.onclick = () => safely(fn);
      return el;
    }
    function select(title, opts, value, fn, root = form) {
      const wrap = append('label', title, root);
      const choice = append('span', '', wrap);
      choice.className = 'choose';
      const el = append('select', '', choice);
      el.setAttribute('aria-label', title);
      opts.forEach(([key, name]) => {
        let opt = append('option', name, el);
        opt.value = key;
      });
      el.value = value;
      el.onchange = () => fn(el.value);
      append('i', '', choice).innerHTML = icon('down', 16);
      return el;
    }
    if (page === 'file') {
      const box = append('textarea');
      box.id = 'sourcePack';
      box.setAttribute('aria-label', 'Battle JSON');
      box.spellcheck = false;
      box.value = raw ?? JSON.stringify(working, null, 2);
      box.oninput = () => {
        raw = box.value;
        markEdit();
      };
      button('Check file or import collection', () => {
        const value = JSON.parse(box.value);
        if (Array.isArray(value)) {
          if (!value.length) throw Error('No studies found.');
          if (box.value.length > 5242880) throw Error('Use a batch under 5 MB.');
          return reviewBatch(value.map(compile));
        }
        syncRaw();
        drawForm();
      });
      append('p', 'Paste one battle or an array of battles here.');
    } else if (page === 'overview') {
      field(working, 'name', 'Battle name');
      field(working, 'id', 'Unique ID');
      field(working, 'campaign', 'War or campaign');
      let pair = row();
      field(working, 'date', 'Date', 0, pair);
      field(working, 'place', 'Place', 0, pair);
      const dates = row();
      field(working, 'start', 'Sort date', 0, dates).type = 'date';
      field(working, 'theater', 'Theater', 0, dates);
      select(
        'Story framing',
        [
          ['fixed', 'Map view'],
          ['fit', 'Fit movements to screen'],
        ],
        working.fitScenes ? 'fit' : 'fixed',
        (value) => {
          working.fitScenes = value === 'fit';
          markEdit();
        }
      );
      field(working, 'review', 'For review', 3);
      const related = field(
        { ids: working.related?.join(', ') },
        'ids',
        'Related study IDs, separated by commas'
      );
      related.oninput = () => {
        const ids = related.value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (ids.length) working.related = ids;
        else delete working.related;
        markEdit();
      };
      if (Array.isArray(working.overview))
        working.overview.forEach((v, i) => field(working.overview, i, 'Overview ' + (i + 1), 3));
      else field(working, 'overview', 'Overview', 3);
      field(working, 'accuracy', 'Reconstruction limits', 3);
      if (!working.terrain?.preset) {
        select(
          'Ground cover',
          [
            ['', 'Fields and pastures'],
            ['upland', 'Mountain pasture and rock'],
            ['alpine', 'Rock and high snow'],
            ['snow', 'Snow to the valley floor'],
          ],
          working.terrain?.surface ?? '',
          (surface) => {
            const spec = (working.terrain ??= {});
            if (surface) spec.surface = surface;
            else delete spec.surface;
            markEdit();
          }
        );
        const add = row();
        select(
          'Add map feature',
          [
            ['', 'Choose feature'],
            ['hills', 'Hill'],
            ['woods', 'Grove'],
            ['farms', 'Farmstead'],
            ['mills', 'Windmill'],
            ['churches', 'Church or chapel'],
            ['roads', 'Road'],
            ['causeways', 'Raised causeway'],
            ['marshes', 'Marsh or wet meadow'],
            ['dunes', 'Sand dunes'],
            ['rivers', 'River'],
            ['lakes', 'Lake or pond'],
            ...(working.terrain?.sea || working.terrain?.rivers?.length || working.terrain?.lakes?.length
              ? [['ice', 'Ice cover']]
              : []),
            ['bridges', 'Bridge'],
            ['walls', 'Stone wall'],
            ['hedges', 'Hedgerow'],
            ['vines', 'Vine row'],
            ['ditches', 'Drainage ditch'],
            ['earthworks', 'Earthwork'],
            ['places', 'Named place'],
          ],
          '',
          (kind) => {
            if (!kind) return;
            const spec = (working.terrain ??= {});
            if (kind === 'places') {
              const places = (working.places ??= {});
              let id = 'Place ' + (Object.keys(places).length + 1);
              while (id in places) id += 'a';
              places[id] = [0, 0];
            } else
              (spec[kind] ??= []).push(
                {
                  hills: [0, 0, 15, 18, 7],
                  woods: [0, 0, 12, 9, 43],
                  farms: [0, 0, 1],
                  mills: [0, 0],
                  churches: [0, 0],
                  roads: [4, [-80, 3], [80, 3]],
                  causeways: [4, [-50, 7], [-15, 7], [9, 1], [42, 3]],
                  marshes: [[-34, 1], [-14, -18], [27, -10], [34, 13], [5, 20], [-21, 23]],
                  dunes: [[-35, -25], [-18, -22], [-12, 5], [-16, 23], [-30, 27], [-27, 1]],
                  rivers: [8, [0, -80], [0, 80]],
                  ice: [spec.rivers?.length ? 1 : 0, 1, working.scenes.length],
                  lakes: [[-16, 0], [-8, -8], [11, -7], [16, 4], [0, 10], [-12, 7]],
                  bridges: [-6, 3, 6, 3, 5],
                  walls: [-20, 0, 0, 0],
                  hedges: [-20, 6, 0, 6],
                  vines: [-20, 10, 0, 10],
                  ditches: [-20, 9, 0, 9],
                  earthworks: [1, [-20, 14], [-10, 10], [0, 14]],
                }[kind]
              );
            markEdit();
            page = 'features';
            drawForm();
            form.scrollTop = form.scrollHeight;
          },
          add
        );
        button(
          'Place features',
          () => {
            page = 'features';
            drawForm();
          },
          add
        );
      }
      for (let [i, src] of working.sources.entries()) {
        field(src, 0, 'Source ' + (i + 1));
        field(src, 1, 'HTTPS link');
        field(src, 2, 'What it supports');
        button('Remove source', () => {
          working.sources.splice(i, 1);
          markEdit();
          drawForm();
        });
      }
      button('Add source', () => {
        working.sources.push(['', '', '']);
        markEdit();
        drawForm();
        form.scrollTop = form.scrollHeight;
      });
    } else if (page === 'features') {
      append('p', 'Use the map coordinates to edit each feature. Click Apply to redraw.');
      const info = {
        hills: 'East, south, two radii, height',
        woods: 'East, south, two radii, trees',
        farms: 'East, south, buildings',
        mills: 'East, south coordinates for the windmill base',
        churches: 'East, south coordinates for the church or chapel',
        roads: 'Width, then points',
        causeways: 'Width across the top, then points. End at each bridge approach.',
        marshes: 'Outline wet ground with at least three points. The last connects to the first.',
        dunes: 'Outline the sand with at least three points. Add hills to shape the ridges.',
        rivers: 'Width, then points',
        ice: 'River number, first scene, last scene. Count from one. Use zero for the sea and all lakes.',
        lakes: 'Trace the shore with at least three points. The last connects to the first.',
        bridges: 'Two endpoints, width and optional type. Choose "timber", "stone", "pontoon", "flooded", "ford", "swim", "ferry", "beams", "covered", "covered-beams", "broken" or "absent". To change by scene use {"1":"broken","4":"timber"}.',
        walls: 'Two endpoints and an optional scene number when the wall is breached',
        hedges: 'Two endpoints, with a separate segment after each gap',
        vines: 'Two endpoints for one row of vines. Leave gaps for roads.',
        ditches: 'Two endpoints, with a separate segment after each gap',
        earthworks: 'First visible scene number, then at least two points',
        places: 'East, south, optional label height',
      };
      button('Apply and return', () => {
        compile(working);
        page = 'overview';
        drawForm();
      });
      for (let [kind, desc] of Object.entries(info)) {
        const group = kind === 'places' ? working.places : working.terrain?.[kind];
        if (!group || !Object.keys(group).length) continue;
        append('b', kind);
        append('p', desc);
        for (let [k, v] of Object.entries(group)) {
          if (kind === 'places') {
            const e = field({ k }, 'k', 'Name');
            e.oninput = null;
            e.onchange = () =>
              safely(() => {
                const name = e.value.trim();
                if (!name || name in group || /[<]/.test(name)) throw Error('Choose a new place name.');
                group[name] = group[k];
                delete group[k];
                for (const u of allUnits()) if (u.at === k) u.at = name;
                for (const s of working.scenes) {
                  if (s.focus === k) s.focus = name;
                  for (const cue of s.cues || []) if (cue[2] === k) cue[2] = name;
                  for (const moves of [s.move, s.enter])
                    for (const key in moves || {}) if (moves[key] === k) moves[key] = name;
                }
                markEdit();
                drawForm();
              });
          }
          const pair = row(),
            e = field({ v: JSON.stringify(v) }, 'v', 'Shape', 0, pair);
          e.oninput = () => {
            try {
              group[k] = JSON.parse(e.value);
              e.setCustomValidity('');
              markEdit();
            } catch {
              e.setCustomValidity('Check the array.');
              message('Enter a valid JSON array.', true);
            }
          };
          button(
            'Remove',
            () => {
              if (kind === 'places') delete group[k];
              else group.splice(k, 1);
              const spec = working.terrain;
              if (spec?.ice && kind === 'rivers') {
                const number = Number(k) + 1;
                spec.ice = spec.ice.filter(([n]) => n !== number);
                for (const row of spec.ice) if (row[0] > number) row[0]--;
              }
              if (spec?.ice && kind === 'lakes' && !spec.sea && !group.length)
                spec.ice = spec.ice.filter(([n]) => n !== 0);
              markEdit();
              drawForm();
            },
            pair
          );
        }
      }
    } else if (page === 'roster') {
      orderForm({
        u: chosen(),
        order: working.orderOfBattle,
        field,
        select,
        append,
        row,
        button,
        markEdit,
        drawForm,
        form,
        changeFigure,
        addUnit: (s) => {
          let id = 'unit-' + (allUnits().length + 1);
          while (allUnits().some((u) => u.id === id)) id += 'a';
          s.units.push({
            id,
            name: 'New formation',
            kind: 'Formation',
            at: [working.orderOfBattle.sides.indexOf(s) ? 26 : -26, 20],
          });
          unitId = id;
          markEdit();
          drawForm();
        },
      });
    } else {
      const s = workScene(),
        pick = row();
      select(
        'Scene',
        working.scenes.map((q, i) => [i, i + 1 + ' · ' + q.title]),
        chapter,
        (v) => {
          chapter = +v;
          drawForm();
        },
        pick
      );
      const plus = button(
        'Add scene',
        () => {
          working.scenes.push({
            time: 'Later',
            title: 'Next event',
            why: 'Explain why this moment mattered.',
            caption: 'Describe what changes on the map.',
          });
          chapter = working.scenes.length - 1;
          markEdit();
          drawForm();
        },
        pick
      );
      plus.disabled = working.scenes.length >= 32;
      const line = row();
      field(s, 'time', 'Time', 0, line);
      const seconds = field(s, 'seconds', 'Seconds', 0, line);
      seconds.type = 'number';
      seconds.min = 3;
      seconds.max = 180;
      seconds.placeholder = 'Auto';
      seconds.oninput = () => {
        if (seconds.value) s.seconds = Number(seconds.value);
        else delete s.seconds;
        markEdit();
      };
      field(s, 'title', 'Scene title');
      if (s.cues) s.cues.forEach((cue, i) => field(cue, 1, 'Caption ' + (i + 1), 3));
      else {
        field(s, 'caption', 'Caption', 3);
        select(
          'Highlight',
          [['', 'None'], ...Object.keys(working.places || {}).map((k) => [k, k])],
          s.focus ?? '',
          (v) => {
            if (v) s.focus = v;
            else delete s.focus;
            markEdit();
          }
        );
      }
      field(s, 'why', 'Why it matters', 3);
      if (s.watch) for (let k in s.watch) field(s.watch, k, 'Action · ' + k);
      if (chapter === working.scenes.length - 1 && chapter > 1)
        button('Remove last scene', () => {
          for (const bridge of working.terrain?.bridges ?? []) {
            if (bridge[5] && typeof bridge[5] === 'object') delete bridge[5][working.scenes.length];
          }
          const spec = working.terrain;
          for (const wall of spec?.walls ?? [])
            if (wall[4] === working.scenes.length) wall.pop();
          if (spec?.earthworks)
            spec.earthworks = spec.earthworks.filter(([first]) => first !== working.scenes.length);
          if (spec?.ice) {
            spec.ice = spec.ice.filter(([, first]) => first < working.scenes.length);
            for (const row of spec.ice) row[2] = Math.min(row[2], working.scenes.length - 1);
          }
          working.scenes.pop();
          chapter--;
          markEdit();
          drawForm();
        });
    }
    form.scrollTop = 0;
    drawMap();
  }

  initWorkshop();
  return {
    open: openWorkshop,
    get preview() {
      return previewEntry;
    },
  };
}
