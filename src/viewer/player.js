import { bindMapGestures, bindScrubber } from './gestures.js';
import {
  camera,
  drawActors,
  drawBattle,
  drawRoutes,
  headcount,
  isVessel,
  positionAt,
  renderMap,
  shadowMap,
} from '../engine/index.js';
import { PI, clamp, floor, max, min, round } from '../engine/math.js';
import { createAudio } from './audio.js';
import { $, $$, attr } from '../ui/dom.js';
import { createQuality } from './quality.js';
import { fitScene } from './framing.js';
import { showGuide } from './guide.js';
import { compass, flagIcon, icon } from '../ui/icons.js';
import { placeLabels } from './labels.js';
import { createLibrary } from './library.js';
import { strengthLine } from './order-of-battle.js';
import { showPanel } from './panel.js';
import { formatUnit } from '../library/search.js';
import { createWorkshop } from '../workshop/editor.js';

// All mutable playback state belongs to this player. The library and editor
// can select studies through callbacks without importing the viewer.
export function mountPlayer(
  { atlas, byStart, compile, opening, loadStudy, loadSearch, loadReviews },
  starterPack
) {
  const canvas = $('#scene'),
    ctx = canvas.getContext('2d', { alpha: false }),
    main = $('main');
  const quality = createQuality(navigator);
  const small = () => matchMedia('(max-width:820px),(max-height:575px)').matches;
  // On short phones in landscape the timeline sits beside the map.
  const mapBottom = () =>
    $('#timeline').offsetParent === main ? $('#timeline').offsetTop : main.clientHeight;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const prefs = {
    routes: true,
    artillery: true,
    hints: true,
    units: true,
    places: false,
    figures: true,
    effects: !reduced.matches,
    overhead: false,
    contours: false,
  };
  let battle,
    world,
    staticLength,
    units,
    step = 0,
    tab = 'roster',
    active = null,
    child = -1,
    hover = null;
  let rosterQuery = '';
  let customView = false,
    actors,
    cam,
    base,
    frame,
    view,
    zoom = 1,
    px = 1,
    dirty = true,
    last = 0,
    moving = false;
  let playing = false,
    elapsed = 0,
    speed = 1,
    tick = 0;
  let collapsed = small();
  const unitCoord = (u) => {
    return battle.labelPosition?.(u, step, fraction()) ?? positionAt(world, battle, step, u, fraction());
  };
  const childCoord = (u, i) => {
    let p = unitCoord(u);
    if (!p || i < 0) return p;
    let [x, z] = p;
    const [dx, dz] = u.children[i].offset;
    x += dx;
    z += dz;
    return [x, z, world.terrain(x, z)];
  };
  const getActive = () => units.find((u) => u.id === active);
  const setStatus = (node, title) => {
    node.title = title;
    node.setAttribute('aria-label', title);
  };
  for (let e of $$('[data-icon]')) e.innerHTML = icon(e.dataset.icon);
  $('#brandFlag').innerHTML = flagIcon();
  $('#compass span').innerHTML = compass;

  const { chime, stageSound, narrate, cancelSpeech } = createAudio({
    state: () => ({ actors, prefs, speed, playing, marked }),
    play,
    setStatus,
  });
  function guide(notes = false) {
    pause();
    closeMenus();
    showGuide(battle, notes);
  }
  function renderPanel() {
    const collapseSmall = () => {
      if (small()) fold(true);
    };
    showPanel(
      { atlas, byStart, battle, units, step, active, child, tab, rosterQuery },
      {
        switchTab,
        guide,
        pause,
        replayScene,
        bindUnit,
        jump,
        collapseSmall,
        setQuery: (query) => {
          rosterQuery = query;
        },
        chooseChild: (index) => {
          child = index;
          focusUnit();
          buildLabels();
          renderPanel();
          collapseSmall();
        },
      }
    );
  }
  // A late response must never replace a newer selection or Workshop preview.
  let selection = 0;
  function loading(busy) {
    main.inert = busy || !battle;
    for (const button of $$('header button:not(#battles)')) button.disabled = main.inert;
    $('#studyStatus').hidden = !busy;
    $('#cancelStudy').hidden = !battle;
    $('#retryStudy').hidden = true;
  }
  function cancelSelection() {
    if (!battle) return;
    selection++;
    loading(false);
    updateLocation();
  }
  $('#cancelStudy').onclick = cancelSelection;
  async function openStudy(entry, n) {
    if (n === undefined && entry.id === battle?.id) {
      cancelSelection();
      return;
    }
    const request = ++selection;
    pause();
    loading(true);
    $('#studyStatus span').textContent = 'Loading ' + entry.name + '…';
    let study;
    try {
      study = await loadStudy(entry);
    } catch {
      if (request !== selection) return;
      $('#studyStatus span').textContent = 'Could not load ' + entry.name + '.';
      $('#retryStudy').hidden = false;
      $('#retryStudy').onclick = () => openStudy(entry, n);
      return;
    }
    if (request === selection) setBattle(study, n);
  }
  function setBattle(b, n = 0) {
    selection++;
    pause();
    battle = b;
    loading(false);
    if (!$('#battleMenu').hidden) renderLibrary();
    step = clamp(n, 0, b.stages.length - 1);
    active = null;
    child = -1;
    hover = null;
    tab = 'story';
    collapsed = small();
    rosterQuery = '';
    units = b.sides.flatMap((side) => side.units);
    world = b.build(step);
    prefs.contours = false;
    staticLength = world.faces.length;
    shadowMap(world);
    document.title = b.name + ' · Battle Atlas';
    const [title, ...subtitle] = b.name.split(' · ');
    const deck = subtitle.length ? '<small> ' + attr(subtitle.join(' · ')) + '</small>' : '';
    const stacked = b.date.length + b.place.length > 25;
    $('#mast').innerHTML =
      '<div class="eyebrow">' +
      attr(b.campaign) +
      '</div>' +
      '<h1 class="' +
      (title.length > 23 ? 'long' : '') +
      '">' +
      attr(title) +
      deck +
      '</h1>' +
      '<div class="meta' +
      (stacked ? ' stacked' : '') +
      '">' +
      icon('calendar', 16) +
      attr(b.date) +
      '<span></span>' +
      icon('pin', 16) +
      attr(b.place) +
      '</div><button id="collapse"></button>';
    $('#collapse').onclick = () => fold(!collapsed);
    $('#mast h1').onclick = () => {
      if (collapsed) fold(false);
    };
    $('#stops').classList.toggle('many', b.stages.length > 8);
    $('#stops').classList.toggle('dense', b.stages.length > 14);
    $('#stops').innerHTML = b.stages
      .map(
        ([time, name], i) =>
          '<button data-step="' +
          (i + 1) +
          '" style="--count:' +
          b.stages.length +
          ';left:' +
          (i * 100) / b.stages.length +
          '%" title="' +
          attr(time + ' · ' + name) +
          '" aria-label="' +
          attr(time + ' ' + name) +
          '"><i></i><span>' +
          time +
          '</span></button>'
      )
      .join('');
    $$('#stops button').forEach(
      (e, i) =>
        (e.onclick = (ev) => {
          if (ev.detail === 0) jump(i);
        })
    );
    fold(collapsed);
    home();
    setStep(step, false);
  }
  function fold(state) {
    collapsed = state;
    $('#panel').classList.toggle('folded', state);
    let t = $('#collapse');
    t.innerHTML = icon(state ? 'plus' : 'minus', 18);
    t.setAttribute('aria-expanded', !state);
    setStatus(t, state ? 'Open battle panel' : 'Collapse panel');
    invalidate();
  }
  function lesson() {
    return battle.story?.[step];
  }
  function duration() {
    return (lesson()?.seconds || 9) * 1000;
  }
  function fraction() {
    return clamp(elapsed / duration(), 0, 1);
  }
  let beat = -1,
    once = false,
    painted = -1,
    geometryState = null,
    marked = null,
    labelsDue = true;
  function setStep(n, sound = true, at = 0) {
    step = clamp(n, 0, battle.stages.length - 1);
    if (world.setTerrainScene?.(step)) {
      staticLength = world.faces.length;
      shadowMap(world);
    }
    elapsed = at * duration();
    tick = performance.now();
    beat = -1;
    painted = -1;
    geometryState = null;
    const [time, title] = battle.stages[step];
    $('#time').textContent = time;
    $('#eventName').textContent = title;
    $('#prev').disabled = step === 0;
    $('#next').disabled = step === battle.stages.length - 1;
    $$('#stops button').forEach((e, i) => {
      e.classList.toggle('current', i === step);
      e.classList.toggle('done', i < step);
      if (step === i) e.setAttribute('aria-current', 'step');
      else e.removeAttribute('aria-current');
    });
    sampleScene(true);
    if (active) {
      if (unitCoord(getActive())) focusUnit();
      else home();
    } else if (!customView) frameStory();
    renderPanel();
    buildLabels();
    progress();
    invalidate();
    transport();
    if (sound) chime(300 + step * 35);
    updateLocation();
  }
  function updateLocation() {
    try {
      history.replaceState(null, '', '#' + battle.id + '/' + step);
    } catch {}
  }
  function sampleScene(force = false) {
    const story = lesson(),
      t = fraction(),
      sample = prefs.effects ? t : floor(t * 4) / 4;
    const open = t >= (story?.geometryAt ?? 0);
    if (force || sample !== painted || geometryState !== open) {
      const geo = force || geometryState !== open;
      if (geo) {
        world.faces.length = staticLength;
        invalidate();
      }
      if (geo || story)
        actors = battle.actors(
          world,
          step,
          battle,
          prefs.effects ? t : story?.geometryAt && sample === 0 && open ? 0.25 : sample,
          geo
        );
      geometryState = open;
      painted = sample;
      labelsDue = true;
    }
    const cues = story?.cues || [[0, battle.stages[step][2]]];
    let next = 0;
    while (next + 1 < cues.length && t >= cues[next + 1][0]) next++;
    if (beat !== next) {
      beat = next;
      marked = cues[beat];
      const bar = $('#timeline'),
        oldHeight = bar.offsetHeight;
      $('#eventText').textContent = marked[1];
      $('#event').scrollTop = 0;
      if (oldHeight !== bar.offsetHeight) invalidate();
      $('#beat').textContent = story ? step + 1 + ' / ' + battle.stages.length : '';
      $('#spot b').textContent = marked[2] || '';
      if (playing) narrate();
      labelsDue = true;
    }
  }
  function progress() {
    let value = (step + fraction()) / battle.stages.length;
    $('#rail').style.setProperty('--progress', value * 100 + '%');
    $('#thumb').style.left = value * 100 + '%';
  }
  function transport() {
    const end = step === battle.stages.length - 1 && fraction() >= 1;
    let label = playing ? 'Pause' : end ? 'Replay' : elapsed > 0 || step > 0 ? 'Continue' : 'Play battle';
    $('#play').innerHTML = icon(playing ? 'pause' : 'play', 18) + '<span>' + label + '</span>';
    setStatus($('#play'), playing ? 'Pause timeline' : end ? 'Replay battle' : 'Play timeline');
    $('#restart').disabled = !playing && step === 0 && elapsed === 0;
  }
  function play(single = false) {
    if (playing && !single) {
      pause();
      return;
    }
    if (fraction() >= 1) setStep(step === battle.stages.length - 1 ? 0 : step + 1, false);
    if (small() && !collapsed) fold(true);
    playing = true;
    if (quality.reduced) invalidate();
    else requestFrame();
    once = single;
    tick = performance.now();
    transport();
    narrate();
    chime(470);
  }
  function pause() {
    if (playing && quality.reduced) invalidate();
    playing = false;
    once = false;
    cancelSpeech();
    if (battle) transport();
  }
  function jump(n, at = 0, animate = true) {
    const keepPlaying = playing && !once;
    pause();
    setStep(n, true, at);
    if (animate) play(!keepPlaying);
  }
  function replayScene() {
    pause();
    setStep(step, false);
    play(true);
  }
  function goStart() {
    pause();
    if (active || tab !== 'story') switchTab('story');
    home();
    setStep(0, false);
    play();
  }
  function switchTab(next) {
    tab = next;
    if (active) home();
    else if (!customView) frameStory();
    active = null;
    hover = null;
    child = -1;
    $('#content').scrollTop = 0;
    renderPanel();
    buildLabels();
  }
  function bindUnit(e) {
    e.onmouseenter = () => {
      hover = e.dataset.id;
      highlight();
    };
    e.onmouseleave = () => {
      hover = null;
      highlight();
    };
    e.onclick = () => pick(e.dataset.id, Number(e.dataset.child ?? -1));
  }
  function pick(id, sub = -1) {
    document.body.classList.remove('expanded');
    screenState();
    pause();
    chime();
    active = id;
    hover = null;
    child = sub;
    tab = 'roster';
    $('#content').scrollTop = 0;
    focusUnit();
    renderPanel();
    buildLabels();
    fold(false);
  }
  function highlight() {
    requestFrame();
    for (let e of $$('.unitTag')) {
      e.classList.toggle('lit', (hover || active) === e.dataset.id);
      e.classList.toggle('dimmed', !!active && active !== e.dataset.id);
    }
  }
  function buildLabels() {
    let list = $('#labels');
    list.replaceChildren();
    if (prefs.units) {
      for (let u of [...units].sort((a, b) => Number(b.id === active) - Number(a.id === active))) {
        const s = lesson();
        if (s && tab === 'story' && !s.keys.some((k) => k[0] === u.id)) continue;
        let chosen = u.id === active,
          pos = childCoord(u, chosen ? child : -1);
        if (!pos) continue;
        let tag = document.createElement('button');
        tag.className = 'unitTag';
        tag.dataset.id = u.id;
        tag.style.setProperty('--side', 'var(--' + (u.side ? 'red' : 'blue') + ')');
        tag.innerHTML = flagIcon(u.side) + (chosen && child >= 0 ? u.children[child].name : formatUnit(u));
        if (
          tab === 'roster' &&
          headcount(u) &&
          !(chosen && child >= 0) &&
          (!battle.strengthAt || u.separate || battle.strengthAt.includes(battle.stages[step][0]))
        )
          tag.innerHTML += '<span class="mapCount">' + headcount(u) + '</span>';
        tag.coords = pos;
        tag.lift = u.lift || 0;
        tag.style.visibility = 'hidden';
        tag.title = u.name + ' · ' + strengthLine(battle, u);
        list.append(tag);
        bindUnit(tag);
      }
    }
    if (prefs.places)
      for (let [name, ...pos] of battle.places) {
        let e = document.createElement('div');
        e.className = 'place';
        e.textContent = name;
        e.coords = pos;
        e.style.visibility = 'hidden';
        list.append(e);
      }
    highlight();
    invalidate();
  }
  function frameStory() {
    const shot = tab === 'story' && !prefs.overhead ? lesson()?.camera : null;
    view = (shot || battle.view).slice(0, 5);
    zoom = shot?.[5] || 1;
    invalidate();
  }
  function home() {
    customView = false;
    prefs.overhead = false;
    frameStory();
    layerButtons();
    invalidate();
  }
  function focusUnit() {
    let u = getActive();
    if (!u) return;
    let p = childCoord(u, child);
    if (!p) return;
    [view[0], view[1], view[2]] = p;
    view[3] = battle.view[3];
    view[4] = 0.89;
    zoom = child < 0 ? 1.68 : 2.5;
    let angles = u.focus?.(step);
    if (angles) [view[3], view[4]] = angles;
    invalidate();
  }
  function scaleBy(k, x, y) {
    customView = true;
    let old = zoom;
    zoom = clamp(zoom * k, 0.58, 3.5);
    if (cam && x != null) {
      let [a, b] = cam.unproject(x / px, y / px);
      view[0] += (a - view[0]) * (1 - old / zoom);
      view[1] += (b - view[1]) * (1 - old / zoom);
    }
    invalidate();
  }
  function renderScene() {
    const W = main.clientWidth,
      H = main.clientHeight,
      T = mapBottom();
    main.style.setProperty('--actual-bar', H - T + 'px');
    const offset =
      collapsed || small() || document.body.classList.contains('expanded')
        ? 0
        : $('#panel').offsetLeft + $('#panel').offsetWidth;
    let top = small() ? 58 : 0,
      right = small() ? 20 : 46;
    let usable = W - offset - right,
      available = T - top;
    const scale = small()
      ? min(usable / (battle.phoneSpan || 135), available / (prefs.overhead ? 158 : 103))
      : min(usable / battle.view[5], available / (prefs.overhead ? 161 : battle.view[6]));
    if (scale > 0) {
      const shot = fitScene({
        battle,
        step,
        tab,
        customView,
        prefs,
        units,
        world,
        usable,
        available,
        scale,
      });
      if (shot) ({ view, zoom } = shot);
    }
    let s = zoom * scale;
    const [a, b, c, d] = battle.bounds;
    view[0] = clamp(view[0], a, b);
    view[1] = clamp(view[1], c, d);
    let tilt = prefs.overhead ? 1.545 : view[4];
    const size = quality.pixelSize(W, H, playing, moving);
    let w = round(W / size),
      h = round(H / size);
    px = W / w;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    cam = camera(
      w,
      h,
      s / px,
      view[3],
      tilt,
      view[0],
      view[1],
      view[2],
      (offset + usable * 0.5) / px,
      (top + available * 0.51) / px
    );
    base = renderMap(world, cam, actors.weather, prefs.contours, actors.night);
    frame = new ImageData(new Uint8ClampedArray(base.pixels.buffer), w, h);
    $('#compass span').style.transform = 'rotate(' + (-view[3] * 180) / PI + 'deg)';
    $('#zoomIn').disabled = zoom >= 3.5;
    $('#zoomOut').disabled = zoom <= 0.58;
    dirty = false;
    labelsDue = true;
  }
  // Paused maps do no work until a gesture, layout change or selection.
  let scheduled = false;
  function requestFrame() {
    if (scheduled || !battle || document.hidden) return;
    scheduled = true;
    requestAnimationFrame(loop);
  }
  function invalidate() {
    dirty = true;
    requestFrame();
  }
  function loop(now) {
    scheduled = false;
    if (document.hidden || !battle) return;
    if (playing) {
      const before = elapsed / 1000;
      elapsed = min(duration(), elapsed + clamp(now - tick, 0, 240) * speed);
      tick = now;
      stageSound(before, elapsed / 1000);
      if (elapsed >= duration()) {
        if (once || step === battle.stages.length - 1) {
          sampleScene();
          pause();
          transport();
          last = -Infinity;
        } else setStep(step + 1);
      }
      progress();
    }
    if (dirty || !playing || now - last > 30 || labelsDue) {
      const start = performance.now();
      const clock = elapsed / 1000;
      sampleScene();
      const measure = playing && !moving && !dirty;
      if (dirty) renderScene();
      if (labelsDue) {
        placeLabels({
          world,
          actors,
          battle,
          tab,
          prefs,
          marked,
          cam,
          active,
          child,
          units,
          childCoord,
          main,
          px,
          mapBottom,
        });
        labelsDue = false;
      }
      last = now;
      ctx.putImageData(frame, 0, 0);
      if (prefs.routes)
        drawRoutes(ctx, cam, world, battle, step, fraction(), prefs.effects ? clock : 0, active);
      actors.figures.sort(
        (a, b) => ((a.z - b.z) * cam.c - (a.x - b.x) * cam.s) * cam.a + (a.h - b.h) * cam.b
      );
      drawActors(
        ctx,
        base,
        cam,
        actors,
        prefs.effects ? clock : 0,
        active,
        hover,
        prefs.figures,
        prefs.effects,
        child
      );
      if (prefs.artillery) drawBattle(ctx, cam, base, actors, clock, prefs.effects);
      if (measure && quality.sample(performance.now() - start)) invalidate();
    }
    if (playing) requestFrame();
  }

  function closeMenus() {
    for (let id of ['layers', 'battles']) {
      let b = $('#' + id);
      b.setAttribute('aria-expanded', false);
      $('#' + b.getAttribute('aria-controls')).hidden = true;
    }
  }
  function popup(id) {
    const e = $('#' + id),
      m = $('#' + e.getAttribute('aria-controls')),
      open = m.hidden;
    closeMenus();
    if (!open) return;
    e.setAttribute('aria-expanded', true);
    m.hidden = false;
    m.style.left =
      clamp(e.getBoundingClientRect().left, 10, document.documentElement.clientWidth - m.offsetWidth - 10) +
      'px';
  }
  function layerButtons() {
    let options = {
      routes: 'Movement arrows',
      artillery: 'Battle effects',
      hints: 'Story highlights',
      units: 'Unit labels',
      places: 'Place names',
      figures: 'People, ships and flags',
      effects: 'Smooth motion',
      overhead: 'Overhead view',
    };
    if (world.hasRelief) options.contours = 'Relief lines';
    $('#layerMenu').innerHTML =
      '<h2>Map layers</h2>' +
      Object.entries(options)
        .map(
          ([k, v]) =>
            '<button class="choice" role="checkbox" aria-checked="' +
            prefs[k] +
            '" data-k="' +
            k +
            '">' +
            v +
            '<i>' +
            (prefs[k] ? icon('check', 15) : '') +
            '</i></button>'
        )
        .join('');
    $$('.choice').forEach(
      (e) =>
        (e.onclick = () => {
          let k = e.dataset.k;
          prefs[k] = !prefs[k];
          if (k === 'overhead' && !active && !customView) frameStory();
          painted = -1;
          layerButtons();
          buildLabels();
          $('.choice[data-k="' + k + '"]').focus();
        })
    );
  }
  $('#guide').onclick = () => guide();
  $('#dismiss').onclick = () => $('#manual').close();
  $('#manual').onclick = (e) => {
    const d = $('#manual'),
      r = d.getBoundingClientRect();
    if (
      e.target === d &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      d.close();
  };
  $('#layers').onclick = () => popup('layers');
  $('#battles').onclick = () => {
    if ($('#battleMenu').hidden) renderLibrary();
    popup('battles');
  };
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.popup,#battles,#layers')) closeMenus();
  });
  $('#fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      document.body.classList.toggle('expanded');
      screenState();
    }
  };
  function screenState() {
    let full = !!document.fullscreenElement || document.body.classList.contains('expanded');
    $('#fullscreen').innerHTML = icon(full ? 'shrink' : 'expand');
    setStatus($('#fullscreen'), full ? 'Exit full screen' : 'Full screen');
    invalidate();
  }
  document.addEventListener('fullscreenchange', screenState);
  $('#prev').onclick = () => jump(step - 1);
  $('#next').onclick = () => jump(step + 1);
  $('#restart').onclick = goStart;
  $('#play').onclick = () => play();
  $('#speed').onclick = () => {
    speed = { 1: 1.5, 1.5: 2, 2: 0.5 }[speed] || 1;
    $('#speed').textContent = speed + '×';
    chime(440);
  };
  $('#rosterTab').onclick = () => switchTab('roster');
  $('#storyTab').onclick = () => switchTab('story');
  $('#compass').onclick = () => {
    customView = true;
    view[3] = 0;
    invalidate();
  };
  $('#zoomIn').onclick = () => scaleBy(1.22);
  $('#zoomOut').onclick = () => scaleBy(1 / 1.22);
  $('#rotate').onclick = () => {
    customView = true;
    view[3] += PI / 4;
    invalidate();
  };
  $('#home').onclick = home;
  let settle;
  bindScrubber($('#track'), {
    length: () => battle.stages.length,
    continuous: () => playing && !once,
    pause,
    seekTo(i, at) {
      if (i !== step) setStep(i, false, at);
      else {
        elapsed = at * duration();
        sampleScene();
        progress();
        transport();
        requestFrame();
      }
    },
    jump(i, continuous) {
      setStep(i);
      play(!continuous);
    },
  });
  function interaction() {
    customView = true;
    moving = true;
    invalidate();
    clearTimeout(settle);
    settle = setTimeout(() => {
      moving = false;
      invalidate();
    }, 135);
  }
  function pan(dx, dy) {
    let a = dx / (cam.scale * px),
      b = dy / (cam.b * cam.scale * px);
    view[0] -= a * cam.c - b * cam.s;
    view[1] -= a * cam.s + b * cam.c;
    invalidate();
  }
  bindMapGestures(canvas, {
    pan,
    scaleBy,
    interaction,
    rotate(dx, dy) {
      view[3] -= dx * 0.0065;
      if (!prefs.overhead) view[4] = clamp(view[4] + dy * 0.004, 0.28, 1.37);
    },
    tap(x, y) {
      if (actors && prefs.figures) {
        let X = x / px,
          Y = y / px;
        let f,
          nearest = Infinity;
        for (const q of actors.figures) {
          if (!q.visible) continue;
          const d = Math.hypot(q.screen[0] - X, q.screen[1] - Y);
          if (d < nearest && d < max(6, cam.scale * (isVessel(q.icon) ? 3.6 : 1.6))) {
            nearest = d;
            f = q;
          }
        }
        if (f) pick(f.id, f.squadron ? f.sub : -1);
      }
    },
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && $('.popup:not([hidden])')) {
      closeMenus();
      $('#battles').focus();
      return;
    }
    if (
      main.inert ||
      $('dialog[open]') ||
      e.target.matches('input,textarea,select') ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey
    )
      return;
    if (e.code === 'Escape') {
      if ($('.popup:not([hidden])')) closeMenus();
      else if (active) switchTab('roster');
      else if (small()) fold(true);
      document.body.classList.remove('expanded');
      screenState();
      return;
    }
    if (e.code === 'Space' && (playing || !e.target.closest('button') || e.target.closest('#stops')))
      play();
    else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      jump(clamp(step + (e.code === 'ArrowRight' ? 1 : -1), 0, battle.stages.length - 1));
    } else if (e.key === '+' || e.key === '=') scaleBy(1.2);
    else if (e.key === '-') scaleBy(1 / 1.2);
    else if (e.code === 'KeyR') $('#rotate').click();
    else if (e.code === 'Home') home();
    else return;
    e.preventDefault();
  });
  let previousSmall = small();
  addEventListener('resize', () => {
    if (small() !== previousSmall) {
      previousSmall = small();
      if (battle) fold(previousSmall);
    }
    invalidate();
    closeMenus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else invalidate();
  });
  document.fonts.ready.then(() => {
    invalidate();
  });

  const workshop = createWorkshop({
    atlas,
    compile,
    starterPack,
    loadStudy,
    setBattle,
    closeMenus,
    onOpen() {
      cancelSelection();
      pause();
    },
  });
  const renderLibrary = createLibrary({
    atlas,
    byStart,
    getBattle: () => battle,
    workshop,
    closeMenus,
    openStudy,
    loadSearch,
    loadReviews,
    chime,
  });
  function openLocation() {
    const [key, initial] = location.hash.slice(1).split('/');
    const entry = atlas.find((b) => b.id === (key || document.body.dataset.start || opening));
    if (!entry && battle) return cancelSelection();
    closeMenus();
    openStudy(entry || atlas.find((b) => b.id === opening) || atlas[0], Number.parseInt(initial, 10) || 0);
  }
  addEventListener('hashchange', openLocation);
  openLocation();
}
