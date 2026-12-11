import * as T from './three.js';
import { world, limit } from './ocean.js';
import { shot, lastTime, home } from './shot.js';
import { route } from './land.js';
import { escort } from './escort.js';
import { orchestra } from './sound.js';

const by = (id) => document.getElementById(id);
const canvas = by('sea'),
  film = by('film'),
  stage = by('stage'),
  cover = by('cover');
const pause = by('pause'),
  rescue = by('rescue'),
  journey = by('journey');
const panel = by('panel'),
  letters = by('letter'),
  word = by('word'),
  copy = by('copy'),
  message = by('message');
const snd = orchestra(),
  music = by('music'),
  lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(pointer:coarse)');
const { sin, cos, abs, hypot, PI, exp } = Math;
const tau = 2 * PI,
  ease = (t) => {
    t = limit(t);
    return t * t * (3 - 2 * t);
  };
const mix = (a, b, p) => a + (b - a) * p;
const turn = (a, b, p) => a + Math.atan2(sin(b - a), cos(b - a)) * p;
const ratio = () => canvas.clientWidth / canvas.clientHeight;
const edges = by('edge').getContext('2d');
let mode = 'front',
  lens,
  ready = false;
let [x, y, z, yaw, pitch, roll] = home;
let clock = lastTime,
  last = 0,
  travel = '',
  foot = 0,
  flightAge = 0,
  walking = 0,
  autopitch = false;
let down = null,
  touch = [0, 0],
  hand = [0, 0],
  held = new Set(),
  wave = 0;
let studioWord = '',
  phase = 0,
  trip = null,
  sound = true,
  chosen = false,
  timer,
  fallen = false,
  released = false;
let routeTime = 0,
  releaseTimer,
  projected = false,
  epoch = 0,
  ambient = 0,
  waiting = false;
let island = false,
  imprint = false,
  early = false;
const scaleNotes = [50, 57, 62, 64, 66, 69, 74, 76];
let tune = [],
  offPath = false,
  autoPaused = false,
  arrived = false;
const seaLabel = canvas.getAttribute('aria-label');
const fragment = () =>
  '#sky=' + encodeURIComponent(studioWord) + (tune.length ? '&notes=' + tune.join('') : '');
let scale = 1,
  measuring = 0,
  nframes = 0,
  quality = 0;
const pointer = new T.Vector2(),
  ray = new T.Raycaster();
const $body = document.body;

function info(text, timeout = 4200) {
  clearTimeout(timer);
  message.textContent = text;
  message.style.opacity = text ? '1' : '0';
  if (timeout)
    timer = setTimeout(() => {
      message.style.opacity = '0';
      message.textContent = '';
    }, timeout);
}
function state(which) {
  mode = which;
  $body.dataset.mode = mode;
  journey.hidden = which !== 'world';
  stage.hidden = which !== 'film';
  cover.hidden = which !== 'front';
  canvas.tabIndex = which === 'world' ? 0 : -1;
  canvas.setAttribute('aria-hidden', String(which !== 'world'));
}
function audio(on, explicit = false) {
  sound = on;
  if (explicit) chosen = true;
  film.muted = !on;
  music.setAttribute('aria-pressed', String(on));
  by('soundState').textContent = on ? 'Sound on' : 'Sound off';
  snd.enable(sound && mode === 'world');
  if (mode === 'film' && on) {
    snd.enable(true);
    snd.enable(false);
  }
}
music.onclick = () => {
  audio(!sound, true);
  if (mode === 'world') info(sound ? 'Sound on.' : 'Sound off.', 1800);
};
function resize() {
  if (!lens) return;
  let w = canvas.clientWidth,
    h = canvas.clientHeight;
  let factor =
    scale * Math.min(2, devicePixelRatio || 1, (mobile.matches ? 1200 : 1930) / Math.max(w, h));
  lens.resize(Math.max(2, Math.round(w * factor)), Math.max(2, Math.round(h * factor)));
}
function setFov(p) {
  const camera = lens.camera;
  const narrow = ratio() < 0.8;
  let match = 69.3024;
  if (narrow) match = (2 * Math.atan((Math.tan((match * PI) / 360) * 0.8) / ratio()) * 180) / PI;
  camera.fov = mix(match, camera.userData.fov, p);
  camera.updateProjectionMatrix();
}
function stop() {
  travel = '';
  by('walk').textContent = island && z <= -26 ? 'Return' : 'Walk';
  by('flight').textContent = 'Fly';
  for (let e of [by('walk'), by('flight')]) e.setAttribute('aria-pressed', 'false');
}
function idle() {
  held.clear();
  down = null;
  touch = [0, 0];
  by('motion').hidden = true;
  hand = [0, 0];
}
function homeView() {
  idle();
  stop();
  trip = null;
  studioWord = '';
  copy.hidden = true;
  [x, y, z, yaw, pitch, roll] = home;
  by('studio').setAttribute('href', 'studio.html');
  arrived = false;
  by('skyLabel').textContent = '';
  canvas.setAttribute('aria-label', seaLabel);
  clock = lastTime;
  phase = 0;
  island = false;
  imprint = false;
  tune = [];
  offPath = false;
  foot = 0;
  by('walk').textContent = 'Walk';
  snd.say('');
  if (lens) {
    lens.notes.clear();
    lens.guide.clear();
  }
  if (!lens) return;
  for (let key of ['timeOfDay', 'growth', 'blossom', 'chord', 'burst', 'focus'])
    lens.u[key].value = 0;
  for (let w of lens.u.waves.value) w.w = 0;
  lens.u.accent.value.set(0.36, 0.86, 1);
  lens.u.tint.value.set(0.51, 0.62, 1);
  setFov(1);
}
function reset() {
  clearTimeout(releaseTimer);
  film.pause();
  stage.classList.remove('open');
  $body.classList.remove('hide-ui');
  released = false;
  state('front');
  homeView();
  early = false;
  info('');
  canvas.style.clipPath = '';
  by('play').focus({ preventScroll: true });
  audio(chosen ? sound : true);
  history.replaceState(null, '', location.pathname + location.search);
}
by('title').onclick = reset;
function explore(fromFilm = false, received = false) {
  if (!fromFilm) released = false;
  if (!ready) {
    if (mode === 'film') {
      reset();
      by('loading').textContent =
        'The interactive world needs WebGL 2. You can still replay the film.';
    }
    return;
  }
  clearTimeout(releaseTimer);
  film.pause();
  stage.classList.remove('open');
  canvas.style.clipPath = '';
  state('world');
  homeView();
  audio(received ? false : chosen ? sound : true);
  if (!received) history.replaceState(null, '', location.pathname + location.search);
  epoch = performance.now();
  canvas.focus({ preventScroll: true });
  info(
    mobile.matches
      ? 'Tap the sea to play. Drag to look. Walk through the ring.'
      : 'Touch the sea to play. Drag to look. Walk or use WASD.',
    5700,
  );
  if (!fromFilm && sound) snd.note(76, 0.117, 0.04);
  if (fromFilm && released) {
    if (!lowMotion.matches) info('You freed the point. Tap its wings to follow it.', 5300);
    [62, 69, 76].forEach((key, i) => snd.note(key, 0.115, 0.53 - i * 0.31, 0.04 + i * 0.31, 2.4));
  }
}
by('explore').onclick = () => explore();
function play() {
  history.replaceState(null, '', location.pathname + location.search);
  if (panel.open) panel.close();
  clearTimeout(releaseTimer);
  state('film');
  idle();
  homeView();
  stage.classList.remove('open');
  canvas.style.clipPath = '';
  rescue.hidden = true;
  by('giveHint').hidden = true;
  pause.hidden = false;
  fallen = released = projected = waiting = false;
  pause.textContent = 'Pause';
  film.currentTime = 0;
  audio(chosen ? sound : true);
  film.play().catch(() => {
    pause.textContent = 'Play';
  });
  pause.focus({ preventScroll: true });
}
by('play').onclick = by('replay').onclick = play;
by('skip').onclick = () => explore();
function free() {
  if (mode !== 'film' || !waiting) return;
  waiting = false;
  released = true;
  rescue.hidden = true;
  by('giveHint').hidden = true;
  pause.hidden = false;
  clearTimeout(releaseTimer);
  film.play().catch(() => {
    pause.textContent = 'Play';
  });
  pause.focus({ preventScroll: true });
}
rescue.onclick = free;
film.onclick = () => {
  if (waiting) free();
  else togglePause();
};
stage.onpointerup = (e) => {
  if (waiting && e.target === stage) free();
};
function togglePause() {
  if (waiting) {
    free();
    return;
  }
  if (film.paused) film.play().catch(() => {});
  else film.pause();
}
pause.onclick = togglePause;
film.onpause = () => {
  if (!film.ended) pause.textContent = 'Resume';
};
film.onplay = () => {
  pause.textContent = 'Pause';
};
film.onended = () => explore(true);
film.onerror = () => {
  if (mode === 'film') {
    reset();
    by('loading').textContent = 'The film could not load. Try again or enter the world directly.';
  }
};
function playFrame() {
  const t = film.currentTime;
  if (!fallen && t >= 10.911 && t < 11.62 && !film.paused && ready) {
    fallen = waiting = true;
    // Pause in place. A seek while paused can rewind MP4s on servers without byte ranges.
    film.pause();
    pause.hidden = true;
    rescue.hidden = false;
    by('giveHint').hidden = true;
    rescue.focus({ preventScroll: true });
    releaseTimer = setTimeout(() => {
      if (waiting) by('giveHint').hidden = false;
    }, 4800);
  }
  if (t < 15.045 || !ready) {
    if (film.readyState > 1) {
      edges.drawImage(film, 0, 0, 30, 38);
      edges.canvas.style.opacity = String(0.35 * (1 - ease((t - 14.28) / 0.73)));
    }
    return;
  }
  // The window occupied by the movie is exactly the centre crop of the live
  // camera. Unmask the sides before settling into the visitor's own field of view.
  const p = lowMotion.matches ? 1 : ease((t - 15.045) / 1.36);
  const side = 50 * Math.max(0, 1 - 0.8 / ratio()) * (1 - p),
    top = 50 * Math.max(0, 1 - ratio() / 0.8) * (1 - p);
  if (!projected) {
    projected = true;
    stage.classList.add('open');
  }
  canvas.style.clipPath = 'inset(' + top + '% ' + side + '%)';
  setFov(lowMotion.matches ? 1 : ease((t - 15.35) / 3.76));
  shot(lens, t);
  by('ending').textContent =
    t < 15.61
      ? ''
      : t < 17.29
        ? 'So I made room for you.'
        : t < 17.34
          ? ''
          : t < 18.83
            ? 'Come on in.'
            : '';
}

function finishGift() {
  if (trip && studioWord && !imprint) {
    const pending = trip;
    trip = null;
    [x, y, z, yaw, pitch, roll] = pending.to;
    pending.done();
  }
}
function walk() {
  finishGift();
  if (travel === 'walk') {
    stop();
    return;
  }
  if (travel === 'air') {
    land();
    return;
  }
  if (island && z <= -26) {
    info('Following your footsteps home.');
    travelTo(home, 4.71, () => {
      homeView();
      history.replaceState(null, '', location.pathname);
      info('Back on the shore.');
    });
    return;
  }
  if (!island && z <= -10.2) {
    travelTo([0, 1.79, -6, 0, 0.12, 0], 2.88, walk);
    return;
  }
  if (lowMotion.matches) {
    [x, y, z, yaw, pitch, roll] = [0, 1.79, -30.5, 0, 0.23, 0];
    island = true;
    lens.u.growth.value = 1.09;
    lens.u.timeOfDay.value = 1;
    lens.draw(clock, x, y, z, yaw, pitch, roll);
    stop();
    arrived = true;
    info('Tap the tree or choose “Write in the sky” to give it a word.', 8100);
    return;
  }
  stop();
  trip = null;
  travel = 'walk';
  autopitch = true;
  routeTime = 0;
  by('walk').textContent = 'Stop';
  by('walk').setAttribute('aria-pressed', 'true');
  info('The ring listens for footsteps.', 3000);
}
function fly() {
  finishGift();
  if (travel === 'air') {
    land();
    return;
  }
  stop();
  trip = null;
  travel = 'air';
  flightAge = 0;
  by('walk').textContent = 'Walk';
  by('flight').textContent = 'Land';
  by('flight').setAttribute('aria-pressed', 'true');
  copy.hidden = true;
  info('Flying with the pod. Drag to look around.');
  snd.note(38, 0.14, 0.37, 0, 4.8, 0.41, 1.12);
}
function land() {
  const target = studioWord ? [0, 1.79, -27, 0, 0.33, 0] : home;
  stop();
  travelTo(target, 3.05, () => {
    stop();
    if (studioWord) copy.hidden = false;
  });
}
function travelTo(to, length, done) {
  stop();
  idle();
  trip = {
    from: [x, y, z, yaw, pitch, roll],
    to,
    at: 0,
    length: lowMotion.matches ? 0.06 : length,
    done,
  };
}
by('walk').onclick = walk;
by('flight').onclick = fly;
function showPanel(edit) {
  panel.querySelector('details').open = false;
  idle();
  letters.hidden = !edit;
  by('how').hidden = edit;
  by('composition').textContent = tune.length
    ? 'Your last ' +
      tune.length +
      (tune.length === 1 ? ' note goes' : ' notes go') +
      ' with the word.'
    : 'Tap the water or play keys 1–8 first to send your own melody.';
  by('heading').textContent = edit ? 'One word.' : 'The tide road';
  panel.showModal();
  if (edit) word.focus();
}
by('write').onclick = () => showPanel(true);
by('help').onclick = () => showPanel(false);
panel.querySelector('.close').onclick = () => panel.close();
panel.addEventListener('click', (e) => {
  if (e.target === panel) {
    const { left, right, top, bottom } = panel.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
      panel.close();
  }
});
by('home').onclick = () => {
  panel.close();
  explore();
  history.replaceState(null, '', location.pathname);
};
function clean(text) {
  return Array.from(
    text
      .normalize()
      .trim()
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/gu, ''),
  )
    .slice(0, 16)
    .join('');
}
function readSky() {
  by('studio').setAttribute('href', 'studio.html' + fragment());
  const description =
    'A tree of light spells “' +
    studioWord +
    '” across the sky. ' +
    (tune.length
      ? 'The melody uses keys ' + tune.map((n) => n + 1).join(', ') + '.'
      : 'The letters make a melody.');
  by('skyLabel').textContent = description;
  canvas.setAttribute('aria-label', description + ' ' + seaLabel);
}
function gift(text, received = false) {
  const value = clean(text);
  if (!value) return;
  const seed = snd.say(
    value,
    tune.map((i) => scaleNotes[i]),
  );
  if (!lens.tree.setWord(value, seed)) return;
  const tint = new T.Color().setHSL((seed % 1009) / 1009, 0.93, 0.63, T.SRGBColorSpace);
  lens.u.tint.value.set(tint.r, tint.g, tint.b);
  tint.offsetHSL(0.26, 0.03, 0.036);
  lens.u.accent.value.set(tint.r, tint.g, tint.b);
  lens.u.blossom.value = 0;
  studioWord = value;
  arrived = true;
  readSky();
  if (!received) history.replaceState(null, '', location.pathname + fragment());
  copy.hidden = true;
  island = true;
  phase = 0;
  imprint = false;
  if (!received)
    info(tune.length ? 'Listen for the notes you played.' : 'Watch the branches.', 2950);
  travelTo([0, 1.79, -27, 0, 0.33, 0], received ? 2.3 : 3.9, () => {
    imprint = true;
    snd.say(
      value,
      tune.map((i) => scaleNotes[i]),
    );
    phase = 0;
    by('walk').textContent = 'Return';
  });
}
letters.onsubmit = (e) => {
  e.preventDefault();
  let s = clean(word.value);
  if (!s) {
    word.setCustomValidity('Type a visible word.');
    word.reportValidity();
    return;
  }
  panel.close();
  gift(s);
};
word.oninput = () => word.setCustomValidity('');
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    info('Copied. They’ll see your sky and hear its melody.');
  } catch {
    info('Copy the link in your address bar to share this sky.', 6400);
  }
};
function shoot() {
  if (!lens || mode !== 'world') return;
  lens.draw(clock, x, y, z, yaw, pitch, roll);
  canvas.toBlob((b) => {
    if (!b) return;
    let a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'Astra-sky.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    info('Your postcard is ready.');
  });
}
by('camera').onclick = shoot;

function ripple(x, z, weight = 1) {
  const pulse = lens.u.waves.value[wave++ % 5];
  pulse.set(x, z, clock, weight);
}
function playNote(i, view) {
  if (!lowMotion.matches) lens.notes.play(view, lens.camera.quaternion, i);
  const n = scaleNotes[i],
    s = i / 7;
  tune.push(i);
  tune = tune.slice(-8);
  snd.note(n, 0.163, s * 1.6 - 0.8);
  snd.note(n + 12, 0.042, 0.4 - s, 0.11);
  if (studioWord) {
    history.replaceState(null, '', location.pathname + fragment());
    snd.say(
      studioWord,
      tune.map((k) => scaleNotes[k]),
    );
    readSky();
  }
  if (tune.length === 3 && !studioWord)
    info('Your melody can travel. Choose “Write in the sky” to send it.');
}
function tap(s, t, musical = false) {
  pointer.set(s * 2 - 1, 1 - 2 * t);
  ray.setFromCamera(pointer, lens.camera);
  if (!musical && lens.guide.hit(ray.ray)) {
    if (island && z < -23) showPanel(true);
    else if (travel !== 'walk') walk();
    return;
  }
  if (!musical && island && lens.u.growth.value > 0.67 && lens.tree.hit(ray.ray)) {
    showPanel(true);
    return;
  }
  if (!musical && ray.intersectObjects(lens.whales.members, false).length) {
    fly();
    return;
  }
  const p = ray.ray.origin
    .clone()
    .addScaledVector(ray.ray.direction, limit(y / Math.max(0.015, -ray.ray.direction.y), 1, 25));
  ripple(p.x, p.z, 2.5);
  lens.u.chord.value = 1;
  const view = ray.ray.at(4.1, new T.Vector3());
  view.y = Math.max(0.25, view.y - 0.27);
  playNote(Math.round(limit(s) * 7), view);
}
canvas.onpointerdown = (e) => {
  if (mode !== 'world' || trip) return;
  if ($body.classList.contains('hide-ui')) {
    $body.classList.remove('hide-ui');
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  down = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    start: performance.now(),
    yaw,
    pitch,
    drag: false,
    stick:
      e.pointerType === 'touch' &&
      e.clientX < innerWidth * 0.39 &&
      e.clientY > innerHeight * 0.37 &&
      travel !== 'air',
  };
};
canvas.onpointermove = (e) => {
  if (mode === 'front') {
    hand = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5];
    return;
  }
  if (!down || down.id !== e.pointerId || trip) return;
  let dx = e.clientX - down.x,
    dy = e.clientY - down.y;
  if (hypot(dx, dy) > 6) {
    down.drag = true;
    autopitch = false;
  }
  if (!down.drag) return;
  if (down.stick) {
    stop();
    trip = null;
    const r = Math.max(44, hypot(dx, dy));
    touch = [dx / r, -dy / r];
    const m = by('motion');
    m.hidden = false;
    m.style.left = down.x + 'px';
    m.style.top = down.y + 'px';
    m.firstElementChild.style.transform =
      'translate(' + 44 * touch[0] + 'px,' + -44 * touch[1] + 'px)';
  } else {
    yaw = down.yaw - (dx * 2.69) / innerWidth;
    pitch = limit(down.pitch + (dy * 1.79) / innerHeight, -1.13, 1.32);
  }
};
canvas.onpointerup = (e) => {
  if (!down || down.id !== e.pointerId) return;
  if (!down.drag) tap(e.clientX / innerWidth, e.clientY / innerHeight);
  touch = [0, 0];
  down = null;
  by('motion').hidden = true;
};
canvas.onpointercancel = idle;
canvas.addEventListener(
  'wheel',
  (e) => {
    if (mode !== 'world' || travel === 'air' || panel.open || trip) return;
    stop();
    trip = null;
    z = limit(z - limit(e.deltaY * 0.011, -2.5, 2.5), -45, 16);
    ripple(x, z);
  },
  { passive: true },
);
window.addEventListener('blur', idle);
window.addEventListener('keydown', (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'film' && waiting && e.code === 'Space') {
    e.preventDefault();
    free();
    return;
  }
  if (mode === 'film' && e.key === 'Escape') {
    reset();
    return;
  }
  if (mode === 'film' && e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    togglePause();
    return;
  }
  if (mode !== 'world') return;
  const key = e.key.toLowerCase();
  if (
    trip &&
    studioWord &&
    !imprint &&
    ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)
  )
    return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
    e.preventDefault();
    if (travel === 'air') land();
    else {
      stop();
      trip = null;
      held.add(key);
    }
  }
  if (['j', 'k', 'i', 'l'].includes(key)) {
    e.preventDefault();
    yaw += 0.108 * ((key === 'l') - (key === 'j'));
    pitch = limit(pitch + 0.091 * ((key === 'i') - (key === 'k')), -1.13, 1.32);
    autopitch = false;
  }
  if (e.repeat) return;
  if (/^[1-8]$/.test(key)) tap((Number(key) - 0.5) / 8, 0.58, true);
  if (key === 'h') $body.classList.toggle('hide-ui');
  if (key === 'escape') {
    $body.classList.remove('hide-ui');
    if (travel === 'air') land();
    else {
      finishGift();
      stop();
      trip = null;
      idle();
    }
  }
  if (key === 'f') fly();
  if (key === 'm') music.click();
  if (key === '?' || key === '/') showPanel(false);
});
window.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
const pressed = (a, b) => +(held.has(a) || held.has(b));
function update(dt, still) {
  const { u, whales } = lens;
  const k = 1 - exp(-dt * 3.28);
  let advanced = 0;
  clock += dt * (still ? 0.093 : 1);
  lens.notes.tick(dt);
  if (trip) {
    const tr = trip;
    tr.at += dt;
    const p = ease(tr.at / tr.length),
      e = sin(PI * p);
    [x, y, z, yaw, pitch, roll] = tr.from.map((a, i) =>
      i === 3 ? turn(a, tr.to[i], p) : mix(a, tr.to[i], p),
    );
    if (!still) y += e * Math.min(1.63, 0.075 * Math.abs(tr.to[2] - tr.from[2]));
    if (p === 1) {
      trip = null;
      tr.done();
    }
  } else if (travel === 'air') {
    flightAge += dt;
    const whale = whales.path(0, clock);
    // Sail alongside the pod on its sheltered side. The cetaceans travel a
    // circle of radius 23, while this smaller orbit keeps the lens off the fins.
    const a = 0.066 * clock - 0.353;
    const side = ratio() < 0.84 ? -7.4 : 3.2 + 3.8 * sin(0.19 * clock);
    const tail = ratio() < 0.84 ? 14 : 7.4 * sin(clock * 0.138);
    const cam = new T.Vector3(
      -side * sin(a) + tail * cos(a),
      whale.y - 1.89 + 2.21 * sin(clock * 0.27),
      -10 - side * cos(a) - tail * sin(a),
    );
    if (still) {
      x = cam.x;
      y = cam.y;
      z = cam.z;
    }
    const v = whale.sub(new T.Vector3(x, y, z));
    x = mix(x, cam.x, k * 0.38);
    y = mix(y, cam.y, k * 0.48);
    z = mix(z, cam.z, k * 0.38);
    if (!down) {
      yaw = turn(yaw, Math.atan2(v.x, -v.z), still ? 1 : k * 0.53);
      pitch = mix(pitch, Math.atan2(v.y, hypot(v.x, v.z)), still ? 1 : k * 0.57);
      roll = mix(roll, (still ? 0 : 0.073) * sin(clock * 0.24), k * 0.7);
    }
  } else if (travel === 'walk') {
    routeTime += dt;
    const speed = 4.1 * ease(routeTime / 0.71);
    z = Math.max(-30.5, z - speed * dt);
    x = mix(x, route(z), k);
    advanced = speed * dt;
    const lookup = exp(-(((z + 7.3) / 6.14) ** 2));
    if (autopitch) {
      yaw = turn(yaw, (route(z - 4) - x) * 0.097, k);
      pitch = mix(pitch, 0.122 + lookup * 0.568 + 0.094 * ease((-z - 19) / 12), k);
    }
    if (z <= -30.5) {
      stop();
      arrived = true;
      info('A tree full of light. Give it a word.', 5000);
      if (!studioWord && !panel.open)
        info('Tap the tree or choose “Write in the sky” to give it a word.', 8100);
    }
  } else {
    let f = pressed('w', 'arrowup') - pressed('s', 'arrowdown') + touch[1];
    let r = pressed('d', 'arrowright') - pressed('a', 'arrowleft') + touch[0],
      l = hypot(r, f);
    if (l > 0.001) {
      const step = (dt * 4.8) / Math.max(1, l);
      x = limit(x + (f * sin(yaw) + r * cos(yaw)) * step, -9.7, 9.7);
      z = limit(z + (-f * cos(yaw) + r * sin(yaw)) * step, -46, 16.8);
      advanced = l * step;
    }
  }
  if (!trip && travel !== 'air') {
    if (!travel) {
      const label = island && z <= -26 ? 'Return' : 'Walk';
      if (by('walk').textContent !== label) by('walk').textContent = label;
    }
    if (advanced > 0) {
      foot += advanced;
      if (foot > 0.97) {
        foot -= 0.97;
        ripple(x, z, 0.78);
        snd.stepSound(0.23 * sin(wave * 4.1));
      }
    }
    walking = mix(walking, advanced > 0 ? 1 : 0, k);
    y = mix(y, 1.79 + (still ? 0 : 0.049 * sin(foot * tau) * walking), k);
    roll *= 1 - k;
    if (!island && abs(x - 0.13) > 2.3 && z < -10.66 && !offPath) {
      offPath = true;
      info('You took the scenic route. Play the water to wake the butterflies.', 5500);
      for (let j = 0; j < 6; j++) {
        const p = new T.Vector3(x + (j - 2.5) * 0.68, 0.59 + 0.17 * (j % 3), z - 4.2 - 0.21 * j);
        if (!still) lens.notes.play(p, lens.camera.quaternion, j);
        snd.note([62, 74, 69, 81, 64, 76][j], 0.06, (j - 3) * 0.29, 0.152 * j);
      }
    }
    if (z < -10.57 && z > -13.7 && abs(x - 0.13) < 2.3 && !island) {
      island = true;
      info('You woke the sky. Follow the stars to the tree.', 4900);
      for (let j = 0; j < 5; j++)
        snd.note([50, 57, 64, 69, 76][j], 0.098, (j - 2) * 0.32, 0.31 * j, 3.43);
      u.burst.value = 0.45;
    }
  }
  if (island) {
    if (!arrived && !trip && !travel && z <= -29 && u.growth.value > 0.71 && !studioWord) {
      arrived = true;
      info('Touch the tree or choose “Write in the sky” to give it a word.', 7600);
    }
    u.timeOfDay.value = limit(u.timeOfDay.value + dt * (still ? 2 : 0.238));
    u.growth.value = limit(u.growth.value + dt * (still ? 1.16 : 0.247), 0, 1.09);
    if (imprint) {
      phase += dt;
      u.blossom.value = ease(phase / (still ? 0.08 : 2.67));
      if (phase > (still ? 0.1 : 2.63) && copy.hidden && travel !== 'air' && !trip) {
        copy.hidden = false;
        info(sound ? 'The melody is yours.' : 'Turn on sound to hear the melody.', 3100);
      }
    }
  }
  u.chord.value *= exp(-3 * dt);
  u.burst.value *= exp(-2.74 * dt);
  lens.guide.tick(
    dt,
    z,
    released && travel !== 'air' && !trip && !studioWord && !still && z > -32.5,
    ratio(),
  );
  snd.clock(u.timeOfDay.value);
  lens.draw(clock, x, y, z, yaw, pitch, roll);
}
document.addEventListener('visibilitychange', () => {
  snd.visibility(!document.hidden);
  if (document.hidden) {
    autoPaused = mode === 'film' && !film.paused;
    if (autoPaused) film.pause();
  } else if (autoPaused && mode === 'film') {
    autoPaused = false;
    film.play().catch(() => {});
  }
});

function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = Math.min(0.081, (now - last) / 1000);
  last = now;
  if (panel.open) return;
  if (mode === 'film') {
    if (!film.paused || !projected) playFrame();
    return;
  }
  if (!ready) return;
  const still = lowMotion.matches;
  if (mode === 'front') {
    if (still && early) return;
    ambient += dt;
    const offset = still ? 0 : sin(0.16 * ambient) * 0.054;
    yaw = mix(yaw, 0.068 * hand[0], dt * 1.42);
    pitch = mix(pitch, home[4] - 0.047 * hand[1], dt * 1.42);
    lens.draw(lastTime + (still ? 0 : ambient * 0.61), x + offset, y, z, yaw, pitch);
    early = true;
  } else update(dt, still);
  if (dt > 0 && dt < 0.081) {
    measuring += dt;
    nframes++;
    if (measuring > 2.45) {
      if (nframes / measuring < 27 && scale > 0.55) {
        scale *= 0.79;
        resize();
      }
      measuring = nframes = 0;
    }
  }
}
async function boot() {
  try {
    lens = world(canvas);
    lens.guide = escort(lens.scene, lens.u);
    resize();
    ready = true;
    addEventListener('resize', () => {
      resize();
      early = false;
    });
    canvas.addEventListener('webglcontextlost', () => {
      ready = false;
      lens = null;
      reset();
      fallback();
    });
    const value = new URLSearchParams(location.hash.slice(1)).get('sky');
    if (value && clean(value)) {
      await document.fonts.ready;
      explore(false, true);
      const song = new URLSearchParams(location.hash.slice(1)).get('notes') || '';
      if (/^[0-7]{1,8}$/.test(song)) tune = Array.from(song, Number);
      gift(value, true);
      info('Someone made you a sky. Turn on sound to hear it.', 5400);
    }
  } catch (err) {
    ready = false;
    console.warn(err.message);
    fallback();
  }
  requestAnimationFrame(loop);
}
function fallback() {
  canvas.hidden = true;
  by('explore').hidden = true;
  by('skip').hidden = true;
  const shared = clean(new URLSearchParams(location.hash.slice(1)).get('sky') || '');
  by('loading').textContent =
    (shared ? 'Someone sent you “' + shared + '”. ' : '') +
    'This device can play the short. Exploring the world requires WebGL 2.';
  by('play').innerHTML = '<span class="triangle"></span>Play film';
}
boot();
