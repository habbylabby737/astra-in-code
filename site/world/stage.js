import * as T from './three.js';
import { world, limit } from './ocean.js';
import { shot, lastTime, home } from './shot.js';
import { route } from './land.js';
import { lines } from './cues.js';
import { keys as lampX, TX, TZ, Z } from './station.js';
import { orchestra } from './sound.js';

const by = (id) => document.getElementById(id);
const canvas = by('sea'),
  film = by('film'),
  stage = by('stage'),
  cover = by('cover');
const pause = by('pause'),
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

const ratio = () => canvas.clientWidth / Math.max(canvas.clientHeight, 1);
const $body = document.body,
  seek = by('seek'),
  tip = by('tip'),
  keysPlayed = by('instrument'),
  walk = by('walk'),
  flight = by('flight'),
  ascend = by('ascend'),
  pod = by('pod'),
  back = by('return');
const tintGoal = new T.Vector3(),
  accentGoal = new T.Vector3(),
  ray = new T.Raycaster(),
  pointer = new T.Vector2();
const seaLabel = canvas.getAttribute('aria-label');
const scaleNotes = [50, 57, 52, 66, 45, 54, 59, 62];
const fragment = () =>
  (studioWord ? '#sky=' + encodeURIComponent(studioWord) : '') +
  (tune.length ? (studioWord ? '&' : '#') + 'notes=' + tune.join('') : '') +
  (timing.length > 1 && timing.slice(1).some((d) => d !== 667)
    ? '&beat=' + timing.slice(1).join('.')
    : '');
function keepPhrase() {
  const phrase = fragment();
  const extra =
    !studioWord && duet && duet.phrase === tune.join('') ? '&reply=' + duet.i + '.' + duet.gap : '';
  by('studio').setAttribute('href', 'studio.html' + phrase + extra);
  if (studioWord) {
    readSky();
    history.replaceState(null, '', location.pathname + phrase);
    snd.say(
      studioWord,
      tune.map((i) => scaleNotes[i]),
      timing,
    );
  }
}
const held = new Set();
let mode = 'front',
  lens,
  scale = 1,
  clock = lastTime,
  last = 0,
  down = null,
  timer,
  stillFrame = false;
let [x, y, z, yaw, pitch, roll] = home;
let sound = !film.muted,
  autoPaused = false,
  autoHide,
  ambient = 0,
  quality = 0,
  nframes = 0;
let trip = null,
  travel = '',
  dest = null,
  freeLook = false,
  island = false,
  imprint = false,
  studioWord = '',
  tune = [],
  timing = [],
  duet = null,
  wave = 0,
  phase = 0,
  foot = 0;
let atDesk = true,
  birth = 0,
  now = 0,
  melody = [],
  answer = [],
  responded = 0,
  unfinished = null,
  waterKeyAt = -9,
  played = 0,
  report = '',
  reportedAt = 0;
let offered = null,
  returning = null,
  nightfall = null,
  gathering = null;
let first = true,
  stride = 0,
  companion = 0,
  flightOffset = 0,
  flightSide = 0;
// From the gallery a melody crosses the bay a second time, now at
// the original scale of the signal. Every visitor can play the water.
let gallery = false,
  startWatch = 0,
  outgoing = [],
  responding = false,
  steerX = 0,
  steerY = 0,
  steeringId = null;
const signal = by('signal'),
  compass = by('steer');
function restCompass() {
  steeringId = null;
  steerX = steerY = 0;
  compass.firstElementChild.style.transform = '';
}
function steer(e) {
  if (steeringId !== e.pointerId) return;
  const box = compass.getBoundingClientRect();
  const dx = e.clientX - box.left - box.width * 0.5;
  const dy = e.clientY - box.top - box.height * 0.5;
  const radius = box.width * 0.32,
    length = Math.max(radius, hypot(dx, dy));
  steerX = dx / length;
  steerY = -dy / length;
  compass.firstElementChild.style.transform = `translate(-50%,-50%) translate(${steerX * radius}px,${-steerY * radius}px)`;
}
compass.onpointerdown = (e) => {
  if (e.button !== 0 || steeringId !== null) return;
  compass.setPointerCapture(e.pointerId);
  steeringId = e.pointerId;
  steer(e);
};
compass.onpointermove = steer;
compass.onlostpointercapture = restCompass;
function leaveGallery() {
  gallery = false;
  outgoing = [];
  responding = false;
  waterKeyAt = -9;
  $body.classList.remove('in-gallery', 'listening');
  if (lens) lens.u.powered.value = 1;
}
function climb() {
  if (!lens || trip) return;
  if (panel.open) panel.close();
  if (mode !== 'world') explore();
  if (gallery) return;
  stop();
  cancelAnswer();
  atDesk = false;
  info('');
  travelTo([TX + 1.34, 8.92, TZ + 0.11, 0.154, -0.017, 0], 3.22, () => {
    gallery = true;
    $body.classList.add('in-gallery');
    startWatch = now;
    freeLook = false;
    snd.touchdown();
  });
}
by('climb').onclick = ascend.onclick = climb;
function transmit() {
  if (!gallery) return;
  if (outgoing.length) {
    outgoing = [];
    responding = false;
    return;
  }
  waterKeyAt = -9;
  const music = tune.length ? tune : [0, 1, 2];
  let at = now + 0.09;
  for (let i = 0; i < music.length; i++) {
    if (i) at += tune.length ? timing[i] / 1000 : [0, 0.86, 1.02][i];
    outgoing.push({ at, key: music[i], reply: false });
  }
  const last = music.at(-1);
  at += 1.47;
  const reply = outgoing.map((event) => ({ ...event, at: event.at + at - now, reply: true }));
  outgoing.push(...reply, {
    at: reply.at(-1).at + 1.37,
    key: last === 3 ? 0 : 3,
    reply: true,
    final: true,
  });
  startWatch = now;
}
signal.onclick = transmit;
function waterKey(key, spot) {
  outgoing = [];
  if (now - waterKeyAt >= 1.54) {
    tune = [];
    timing = [];
    duet = null;
  }
  timing = timing
    .concat(tune.length ? Math.round(limit((now - waterKeyAt) * 1000, 60, 1540)) : 667)
    .slice(-8);
  waterKeyAt = now;
  tune = tune.concat(key).slice(-8);
  keepPhrase();
  broadcast(key, false, false, spot);
  report = 'You  ·  ' + tune.map((i) => i + 1).join('   ');
}
function broadcast(key, reply, end = false, spot) {
  const u = lens.u;
  u.lamps.value.setComponent(key % 4, reply ? -1.25 : 1.25);
  const sx = spot?.x ?? -6 + key * 2.15;
  const sz = spot?.z ?? (reply ? -31 : -14);
  if (!spot && !reply && !lowMotion.matches) ripple(TX, TZ, -1);
  else ripple(sx, sz, 2.36);
  if (end && tune.length && tune.length < 8) duet = { i: key, gap: 1370, phrase: tune.join('') };
  if (end) keepPhrase();
  const pitch = scaleNotes[key];
  if (reply) u.reply.value = 1;
  else u.send.value = 1;
  u.chord.value = end ? 1.42 : 0.88;
  if (!lowMotion.matches) u.gift.value.set(key, clock, end ? 1.21 : 0.65);
  snd.note(pitch, 0.17, limit((sx - x) * 0.063, -0.74, 0.74), reply, end);
  if (end) snd.call(142, 4.1, 0.47, 0.054);
  else if (!reply) snd.note(pitch - 12, 0.059, -0.55, true);
  report = end ? 'The whale adds a note.' : (reply ? 'Whale  ·  ' : 'Beacon  ·  ') + (key + 1);
  reportedAt = now;
  responding = reply;
}

const phone = () => limit((1.52 - ratio()) / 1.04);
const shore = () => [0, home[1], home[2] + phone() * 0.76, 0, home[4], 0];
const desk = () => [
  0,
  1.746,
  8.57 + phone() * 0.49,
  0,
  -0.058 + 0.044 * phone() - 0.119 * limit((680 - canvas.clientHeight) / 320) * (1 - phone()),
  0,
];
const treeView = () => [0, 1.79, -27 + phone() * 3.4, 0, 0.285, 0];
function info(text, timeout = 3800) {
  clearTimeout(timer);
  message.textContent = text;
  if (timeout) timer = setTimeout(() => (message.textContent = ''), timeout);
}
function idle() {
  restCompass();
  held.clear();
  down = null;
}
function setMode(which) {
  mode = which;
  $body.dataset.mode = mode;
  if (mode !== 'world') leaveGallery();
  $body.classList.remove('quiet', 'hide-ui');
  journey.hidden = which !== 'world';
  stage.hidden = which !== 'film';
  cover.hidden = which !== 'front';
  canvas.tabIndex = which === 'world' ? 0 : -1;
  canvas.setAttribute('aria-hidden', String(which !== 'world'));
  idle();
  info('');
  clearTimeout(autoHide);
}
function audio(on) {
  sound = on;
  film.muted = !on;
  music.setAttribute('aria-pressed', String(on));
  by('soundState').textContent = on ? 'Sound on' : 'Sound off';
  music.setAttribute('aria-label', on ? 'Mute sound' : 'Turn on sound');
  snd.enable(on && mode === 'world');
}
music.onclick = () => {
  audio(!sound);
  if (mode === 'world') {
    if (studioWord && sound)
      snd.say(
        studioWord,
        tune.map((i) => scaleNotes[i]),
        timing,
      );
    info(sound ? 'Sound on' : 'Sound off', 1400);
  }
};
function resize() {
  if (!lens) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const factor =
    scale * Math.min(2, devicePixelRatio || 1, (mobile.matches ? 1290 : 2048) / Math.max(w, h));
  lens.resize(Math.max(2, Math.round(w * factor)), Math.max(2, Math.round(h * factor)));
  if (mode === 'world' && atDesk && !trip) [x, y, z, yaw, pitch, roll] = desk();
  stillFrame = false;
}
function resetWorld() {
  if (!lens) return;
  leaveGallery();
  const u = lens.u;
  clock = lastTime;
  now = 0;
  stride = 0;
  phase = 0;
  birth = 0;
  foot = 0;
  melody = [];
  answer = [];
  played = 0;
  responded = 0;
  unfinished = null;
  lens.whales.reset();
  offered = returning = nightfall = gathering = null;
  report = '';
  first = true;
  trip = null;
  travel = '';
  dest = null;
  atDesk = true;
  freeLook = false;
  studioWord = '';
  tune = [];
  timing = [];
  duet = null;
  imprint = false;
  island = false;
  tintGoal.set(0.51, 0.62, 1);
  accentGoal.set(0.36, 0.86, 1);
  u.tint.value.copy(tintGoal);
  u.accent.value.copy(accentGoal);
  for (const k of [
    'growth',
    'blossom',
    'burst',
    'focus',
    'focal',
    'timeOfDay',
    'weather',
    'watch',
    'film',
    'send',
    'reply',
    'chord',
    'chime',
  ])
    u[k].value = 0;
  u.powered.value = 1;
  u.gift.value.set(0, -10, 0);
  u.lamps.value.set(0, 0, 0, 0);
  for (let w of u.waves.value) w.set(0, 0, -9, 0);
  by('skyLabel').textContent = '';
  by('skyLabel').hidden = false;
  canvas.setAttribute('aria-label', seaLabel);
  by('studio').setAttribute('href', 'studio.html');
  lens.camera.fov = lens.camera.userData.fov;
  lens.camera.updateProjectionMatrix();
}
function rewind() {
  film.pause();
  film.currentTime = 0;
  autoPaused = false;
  if (location.hash) history.replaceState(null, '', location.pathname);
  stillFrame = false;
  resetWorld();
  setMode('front');
  snd.enable(false);
  by('play').focus({ preventScroll: true });
}
function explore(fromFilm = false, received = false) {
  if (!lens) {
    rewind();
    return;
  }
  autoPaused = false;
  film.pause();
  setMode('world');
  resetWorld();
  if (!received && location.hash) history.replaceState(null, '', location.pathname);
  [x, y, z, yaw, pitch, roll] = fromFilm ? shore() : desk();
  if (received) {
    sound = false;
    [x, y, z, yaw, pitch, roll] = treeView();
    atDesk = false;
  }
  if (fromFilm && !lowMotion.matches)
    travelTo(desk(), 1.41, () => {
      atDesk = true;
    });
  if (fromFilm && lowMotion.matches) [x, y, z, yaw, pitch, roll] = desk();
  audio(sound);
  tip.textContent = '';
  canvas.focus({ preventScroll: true });
  update(0, lowMotion.matches);
}
function wake() {
  if (mode !== 'film') return;
  clearTimeout(autoHide);
  $body.classList.remove('quiet');
  if (!film.paused)
    autoHide = setTimeout(() => {
      $body.classList.add('quiet');
    }, 2260);
}
function resume() {
  film.play().catch((e) => {
    if (mode !== 'film' || e.name === 'AbortError') return;
    if (e.name === 'NotAllowedError' && sound) {
      audio(false);
      resume();
    } else {
      pause.textContent = 'Play';
      wake();
    }
  });
}
function play() {
  if (film.error) {
    film.onerror();
    return;
  }
  if (panel.open) panel.close();
  if (location.hash) history.replaceState(null, '', location.pathname);
  resetWorld();
  setMode('film');
  if (sound) snd.open();
  audio(sound);
  film.currentTime = 0;
  autoPaused = false;
  pause.textContent = 'Pause';
  seek.value = 0;
  playFrame();
  resume();
  wake();
}
function playFrame() {
  const t = film.currentTime;
  const face = t >= 44.5 && t < 56,
    live = !!lens && !face;
  const dissolve = face && t >= 55.57 && !!lens;
  if (live || dissolve) shot(lens, t);
  stage.classList.toggle('dissolve', dissolve);
  film.style.opacity = dissolve ? String(1 - ease((t - 55.57) / 0.43)) : '';
  stage.classList.toggle('live', live);
  stage.classList.toggle('face', !!lens && face);
  by('credit').hidden = !live || t < 59.12;
  by('credit').style.opacity = limit((t - 59.12) * 1.27);
  const s = lines.find(([start, end]) => t >= start && t < end)?.[2] || '';
  if (by('ending').textContent !== s) by('ending').textContent = s;
  seek.value = t;
  by('time').textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  stillFrame = true;
}
function togglePause() {
  if (film.paused) resume();
  else film.pause();
  wake();
}
film.onended = () => {
  if (mode === 'film') explore(true);
};
film.onplaying = () => {
  pause.textContent = 'Pause';
  wake();
};
film.onpause = () => {
  pause.textContent = 'Resume';
  wake();
};
film.onseeked = () => {
  if (mode === 'film') playFrame();
};
film.onerror = () => {
  if (mode === 'film') rewind();
  by('play').disabled = by('replay').disabled = true;
  by('loading').textContent = 'Film unavailable. Find the full HD download in Code.';
};
seek.oninput = () => {
  film.currentTime = Number(seek.value);
  stillFrame = false;
  wake();
};
pause.onclick = togglePause;
by('play').onclick = play;
by('replay').onclick = play;
by('explore').onclick = () => explore();
by('skip').onclick = () => explore();
by('title').onclick = rewind;
stage.addEventListener('pointermove', wake);
stage.onpointerdown = wake;
document.addEventListener('focusin', wake);
function ripple(a, b, weight = 1) {
  lens.u.waves.value[wave++ % 5].set(a, b, clock, weight);
}
function stop() {
  travel = '';
  freeLook = false;
  dest = null;
  if (trip) {
    trip = null;
    y = 1.79;
    roll = 0;
  }
  idle();
}
function travelTo(to, length, done) {
  travel = '';
  idle();
  dest = null;
  trip = {
    from: [x, y, z, yaw, pitch, roll],
    to,
    at: 0,
    length: lowMotion.matches ? 0.001 : length,
    done,
  };
}
function cancelAnswer() {
  offered = returning = gathering = null;
  melody = [];
  answer = [];
  unfinished = null;
  report = '';
  played = 0;
}
function returnHome() {
  leaveGallery();
  stop();
  cancelAnswer();
  travelTo(desk(), limit(hypot(x, z - Z) * 0.12, 0.54, 3.96), () => {
    atDesk = true;
    first = !tune.length;
    info(tune.length ? 'Melody kept. Play to replace it.' : '', 2650);
    [x, y, z, yaw, pitch, roll] = desk();
  });
}
back.onclick = returnHome;
function cross() {
  if (message.textContent) info('');
  if (travel === 'walk' || travel === 'point') {
    stop();
    return;
  }
  if (trip) return;
  if (travel === 'air') {
    land();
    return;
  }
  stop();
  cancelAnswer();
  atDesk = false;
  if (lowMotion.matches) {
    [x, y, z, yaw, pitch, roll] = treeView();
    island = true;
    lens.u.growth.value = 1.09;
    lens.u.timeOfDay.value = 1;
    return;
  }
  travel = 'walk';
  birth = now;
  freeLook = false;
}
walk.onclick = cross;
// The pod carries a phrase out of the bay. Each voice has a position
// on the migration path and takes one pitch from the last performance.
function follow(i) {
  companion = i;
  freeLook = false;
  flightOffset = flightSide = 0;
  const phrase = tune.length ? tune : [0, 1, 2, 3, 0];
  const key = phrase[i % phrase.length];
  const pitch = scaleNotes[key];
  snd.note(pitch, 0.16, 0, true, true);
  lens.u.chord.value = 1.54;
  report = 'Whale ' + (i + 1) + '  ·  ' + (tune.length ? 'Your note ' : 'Note ') + (key + 1);
  reportedAt = now;
}
pod.onclick = () => follow((companion + 1) % lens.whales.members.length);
function fly(i = 0) {
  if (trip) return;
  leaveGallery();
  if (travel === 'air') return land();
  stop();
  atDesk = false;
  cancelAnswer();
  travel = 'air';
  follow(i);
  snd.lift();
}
function land() {
  stop();
  travelTo(island ? treeView() : desk(), 3.37, () => {
    atDesk = !island;
    snd.touchdown();
  });
}
flight.onclick = () => fly();
function lamp(i, reply, accent = false) {
  const u = lens.u;
  u.lamps.value.setComponent(i, reply ? -1.23 : 1.29);
  if (reply) {
    u.reply.value = 1;
    lens.u.chime.value = accent ? 1 : 0.6;
    if (!lowMotion.matches) u.gift.value.set(i, clock, accent ? 1 : 0.48);
  } else u.send.value = 1;
  u.chord.value = accent ? 1.24 : 0.56;
  const pos = lampX[i] * 3.42;
  ripple(pos, reply ? -7 : 5, 1.48);
  if (!reply) snd.mechanism(i * 0.22 - 0.33, 440 * 2 ** ((scaleNotes[i] - 69) / 12));
  snd.note(scaleNotes[i], accent ? 0.198 : reply ? 0.174 : 0.19, i * 0.22 - 0.33, reply, accent);
  if (accent) snd.call(118, 3.2, 0.31, 0.049);
}
function perform(i) {
  if (mode !== 'world' || trip || !atDesk) return;
  if (message.textContent) info('');
  // Wait for a pause before interpreting a single note as a deliberate
  // answer. A longer phrase must still be playable from any key.
  const candidate = offered && offered.i === i && now < offered.until ? offered : null;
  if (gathering) gathering = null;
  if (answer.length || now - played > 1.58) {
    const cut = answer.length ? answer.at(-1).i : null;
    cancelAnswer();
    unfinished = cut;
    lens.u.lamps.value.set(0, 0, 0, 0);
  }
  returning = candidate;
  offered = null;
  first = false;
  // A pause ends the phrase. Carry the melody the visitor just heard,
  // including its rhythm, without splicing in a previous experiment.
  if (!melody.length) {
    tune = [];
    timing = [];
    duet = null;
  }
  // Preserve quick rolls even when multiple inputs arrive on one animation frame.
  melody.push({ i, at: now });
  melody = melody.slice(-8);
  const spacing = melody.length > 1 ? Math.round(limit((now - played) * 1000, 60, 1540)) : 667;
  timing = timing.concat(spacing).slice(-8);
  played = now;
  tune = tune.concat(i).slice(-8);
  keepPhrase();
  report = '';
  lamp(i, false);
}
// The short gets its second ending when you echo the animal. The entire
// exchange, including its note, can travel through the ring as one phrase.
function nightWatch(previous) {
  melody = [];
  offered = returning = duet = null;
  nightfall = now;
  const notes = previous.tune.concat(previous.i);
  const durations = previous.timing.concat(previous.gap);
  tune = notes.slice(-8);
  timing = durations.slice(-8);
  keepPhrase();
  let at = 1.73;
  const voices = [];
  for (let j = 0; j < notes.length; j++) {
    if (j) at += j === notes.length - 1 ? 1.36 : limit(durations[j] * 0.001, 0.34, 1.14);
    voices.push({ at, i: notes[j], last: j === notes.length - 1 });
  }
  gathering = { voices, finish: at };
  snd.mechanism(-0.47, 0, true);
  report = 'The light goes out.';
  reportedAt = now;
}
function nightChorus() {
  const t = now - nightfall;
  const u = lens.u;
  if (!gallery) u.powered.value = 1 - ease(t / 0.23);
  u.timeOfDay.value = Math.max(u.timeOfDay.value, ease(t / 2.59));
  if (!gathering) return;
  const { voices, finish } = gathering;
  while (voices.length && t >= voices[0].at) {
    const { i, last } = voices.shift();
    const note = scaleNotes[i];
    lamp(i, true, last);
    // Unlike a reflection, each new singer holds a different interval.
    snd.note(note - 12, 0.123, -0.63, true, true, 0.17);
    snd.note([57, 64, 59, 69][i], last ? 0.102 : 0.068, 0.65, true, true, last ? 0.67 : 0.32);
    if (last) {
      const f = 440 * 2 ** ((note - 69) / 12);
      snd.call(f * 0.5, 5.8, -0.44, 0.043);
      snd.call(f * 0.75, 5.25, 0.49, 0.038);
      if (!lowMotion.matches) u.burst.value = 0.095;
    }
    report = last ? 'Three voices.' : 'Your melody, in harmony.';
    reportedAt = now;
  }
  if (t >= finish + 1.4 && t < finish + 5.95)
    report = '“I thought they came for the light.”  — Astra';
  if (t >= finish + 5.95) {
    gathering = null;
    report = '';
    reportedAt = now - 2.25;
  }
}
function echo() {
  if (nightfall !== null) nightChorus();
  if (melody.length && now - played >= 1.54) {
    if (returning && melody.length === 1) {
      nightWatch(returning);
      return;
    }
    const start = melody[0].at;
    answer = melody.map((n) => ({ i: n.i, at: n.at - start + now }));
    const tail = answer[answer.length - 1];
    const average = melody.length > 1 ? (tail.at - now) / (melody.length - 1) : 0.61;
    const hush = 1.25 + limit(average * 0.69, 0.16, 0.74);
    const cadence =
      !responded || melody.length < 2
        ? tail.i === 3
          ? 0
          : 3
        : (tail.i + 1 + ((melody[0].i + melody.length + responded) % 3)) % 4;
    answer.push({ i: cadence, at: tail.at + hush, extra: true, gap: Math.round(hush * 1000) });
    // If we interrupted the previous answer, let it finish its thought
    // before it takes up the new phrase. The old note stays out of the gift.
    if (unfinished !== null) {
      for (const beat of answer) beat.at += 1.36;
      answer.unshift({ i: unfinished, at: now, finishing: true });
      unfinished = null;
    }
    melody = [];
    report = 'Listen';
    reportedAt = now;
  }
  while (answer.length && now >= answer[0].at) {
    const e = answer.shift();
    lamp(e.i, true, e.extra || e.finishing);
    report = e.extra ? 'The whale added note ' + (e.i + 1) + '.' : 'Whale  ·  ' + (e.i + 1);
    if (e.finishing) report = 'The note you missed  ·  ' + (e.i + 1);
    if (e.extra) {
      responded++;
      if (nightfall === null && !island)
        offered = {
          i: e.i,
          gap: e.gap,
          tune: tune.slice(),
          timing: timing.slice(),
          until: now + 21,
        };
      if (tune.length < 8) duet = { i: e.i, gap: e.gap, phrase: tune.join('') };
      keepPhrase();
    }
    reportedAt = now;
  }
}
const labels = ['D', 'A', 'E', 'F sharp'];
for (let i = 0; i < 4; i++) {
  const key = document.createElement('button');
  const text = document.createElement('span');
  key.type = 'button';
  key.setAttribute('aria-label', 'Play lamp ' + (i + 1) + ', ' + labels[i]);
  text.textContent = String(i + 1);
  key.append(text);
  key.onclick = () => perform(i);
  keysPlayed.append(key);
}
const coord = new T.Vector3();
function placeButtons() {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  let within = atDesk && !trip && !travel;
  keysPlayed.hidden = !within;
  if (!within) return;
  for (let j = 0; j < 4; j++) {
    const h = 1.116 + [0.257, 0.38, 0.304, 0.519][j];
    coord.set(lampX[j], (h + 0.104 + 1.035) / 2, Z).project(lens.camera);
    const cx = (coord.x + 1) * width * 0.5,
      cy = (1 - coord.y) * height * 0.5;
    const step = (height * 0.5) / (Math.tan((lens.camera.fov * PI) / 360) * (z - Z));
    const b = keysPlayed.children[j];
    b.style.left = cx + 'px';
    b.style.top = cy + 'px';
    b.style.width = Math.max(32, step * 0.33 - 1) + 'px';
    b.style.height = Math.max(46, step * (h - 0.74)) + 'px';
    b.hidden = cx < 0 || cy < 0 || cx > width || cy > height;
    const l = lens.u.lamps.value.getComponent(j);
    b.classList.toggle('lit', l > 0.12);
    b.classList.toggle('response', l < -0.12);
  }
}
const narrow = matchMedia('(max-width:510px) and (max-height:550px) and (orientation:landscape)');
const compact = matchMedia(
  '(max-width:650px), (max-height:550px) and (orientation:landscape) and (max-width:940px)',
);
function label(button, name, short, shorten = narrow.matches) {
  const text = shorten && short ? short : name;
  if (button.textContent !== text) button.textContent = text;
  if (name !== text) {
    if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label', name);
  } else if (button.hasAttribute('aria-label')) button.removeAttribute('aria-label');
}
function display() {
  const busy = !!trip,
    air = travel === 'air',
    moving = travel === 'walk' || travel === 'point',
    near = z <= -22 && island;
  const canWrite = !air && !busy && !moving && near;
  const canShare = imprint && canWrite && phase >= 2.61;
  compass.hidden = !(air && mobile.matches);
  signal.hidden = !gallery;
  if (gallery)
    label(signal, outgoing.length ? 'Stop signal' : tune.length ? 'Send melody' : 'Send signal');
  walk.hidden = busy || air || canWrite || gallery;
  label(
    walk,
    moving ? 'Stop walking' : island ? 'Walk to tree' : 'Walk through the ring',
    moving ? 'Stop' : 'Walk',
  );
  flight.hidden = busy || moving || (!air && !gallery && !canWrite && !atDesk);
  // Revealing travel options beneath a stationary pointer used to redirect
  // the next tap. Keep the shortcuts in place from the first frame.
  ascend.hidden = busy || !atDesk;
  pod.hidden = !air;
  label(ascend, 'Climb tower', 'Tower', compact.matches);
  label(
    flight,
    air ? 'Land' : 'Fly with whales',
    air ? 'Land' : 'Fly',
    narrow.matches || (!ascend.hidden && compact.matches),
  );
  const write = by('write');
  const becameAvailable = canWrite && write.hidden;
  const arriving = becameAvailable && !studioWord;
  if (air && !by('skyLabel').hidden) {
    by('skyLabel').hidden = true;
    canvas.setAttribute(
      'aria-label',
      'Above the bay. Steer with the arrow keys. Choose a whale with keys 1 to 5. F lands.',
    );
  } else if (!air && by('skyLabel').hidden) {
    by('skyLabel').hidden = false;
    canvas.setAttribute('aria-label', seaLabel);
  }
  if (!canWrite && !studioWord && by('skyLabel').textContent) by('skyLabel').textContent = '';
  write.hidden = !canWrite;
  label(write, studioWord ? 'Edit sky' : 'Write in the sky', studioWord ? 'Edit sky' : 'Write');
  if (becameAvailable && studioWord) readSky();
  if (arriving) {
    by('skyLabel').textContent =
      'Through the ring. A tree grows from the water. Write in the sky is available.';
    if (
      document.activeElement === walk ||
      document.activeElement === document.body ||
      document.activeElement === canvas
    )
      write.focus({ preventScroll: true });
  }
  copy.hidden = !canShare;
  back.hidden = atDesk || busy || air || moving;
  by('trail').hidden = busy;
  let msg = '';
  if (gallery) {
    if (report && now - reportedAt < 2.21) msg = report;
    else if (now - startWatch < 10) msg = 'Tap the sea to play. Drag to look.';
  } else if (atDesk && !busy) {
    if (gathering || answer.length || (report && now - reportedAt < 2.18)) msg = report;
    else if (melody.length && unfinished !== null) msg = '“I did that for 63 nights.”  — Astra';
    else if (melody.length) msg = 'You  ·  ' + melody.map((k) => k.i + 1).join('   ');
    else if (first)
      msg = sound ? 'Tap the lamps. Pause for an answer.' : 'Tap the lamps. Watch for a reply.';
    else if (offered && now < offered.until) msg = 'Play ' + (offered.i + 1) + ' back. Then wait.';
    else if (responded && now - reportedAt < 7) msg = 'Take your melody through the ring.';
    else if (responded && now - reportedAt < 13)
      msg = mobile.matches
        ? 'Tap the ground to walk. Drag to look.'
        : 'Walk with WASD. Drag to look.';
  } else if (
    !busy &&
    !air &&
    !atDesk &&
    !canWrite &&
    !moving &&
    now - reportedAt < 8 &&
    !island &&
    z > 1
  ) {
    msg = mobile.matches ? 'Tap the ground to move. Drag to look.' : 'WASD to move. Drag to look.';
  } else if (air) {
    if (freeLook)
      msg = mobile.matches ? 'Tap to follow the whale.' : 'Tap or press R to follow the whale.';
    else if (now - reportedAt < 2.2) msg = report;
    else if (now - reportedAt > 8)
      msg = mobile.matches ? 'Tap another whale to follow it.' : 'Tap another whale or press 1–5.';
    else
      msg = mobile.matches
        ? 'Steer with the compass. Drag to look.'
        : 'Steer with WASD. Drag to look.';
  }
  if (tip.textContent !== msg) tip.textContent = msg;
  $body.classList.toggle('at-station', atDesk);
  $body.classList.toggle('listening', atDesk && !!gathering);
  keysPlayed.classList.toggle('invite', first && atDesk);
  walk.classList.toggle('quiet', atDesk && !responded);
  placeButtons();
}

let draft = [],
  draftTiming = [],
  lastTap = 0,
  queue;
const keys = by('keys'),
  hear = by('hear');
function silencePreview() {
  clearTimeout(queue);
  queue = undefined;
  for (const b of keys.children) b.classList.remove('active');
  hear.textContent = sound ? 'Play' : 'Hear notes';
}
function showScore() {
  const empty = !draft.length;
  const join = by('duet');
  join.hidden = !duet || draft.join('') !== duet.phrase;
  if (!join.hidden) join.textContent = 'Add reply ' + (duet.i + 1);
  for (const id of ['hear', 'clear', 'undo']) by(id).disabled = empty;
  by('composition').textContent = empty
    ? 'Play up to eight notes, or let the word sing.'
    : 'Melody  ·  ' + draft.map((i) => i + 1).join('  ·  ');
}
function lightKey(i) {
  const key = keys.children[i];
  key.classList.add('active');
  setTimeout(() => key.classList.remove('active'), 290);
  if (sound) snd.note(scaleNotes[i], 0.157, i / 7 - 0.5);
}
for (let i = 0; i < 8; i++) {
  const k = document.createElement('button');
  k.type = 'button';
  k.textContent = String(i + 1);
  k.setAttribute('aria-label', 'Add note ' + (i + 1));
  k.style.setProperty('--key', String(i));
  k.onclick = () => {
    silencePreview();
    const at = performance.now();
    draftTiming = draftTiming
      .concat(lastTap && at - lastTap < 1540 ? Math.round(Math.max(60, at - lastTap)) : 667)
      .slice(-8);
    lastTap = at;
    draft = draft.concat(i).slice(-8);
    lightKey(i);
    showScore();
  };
  keys.appendChild(k);
}
by('duet').onclick = () => {
  if (!duet || draft.join('') !== duet.phrase) return;
  silencePreview();
  draft.push(duet.i);
  draftTiming.push(duet.gap);
  lastTap = 0;
  lightKey(duet.i);
  showScore();
};
by('undo').onclick = () => {
  silencePreview();
  draft.pop();
  draftTiming.pop();
  lastTap = 0;
  showScore();
};
by('clear').onclick = () => {
  silencePreview();
  draft.length = 0;
  draftTiming = [];
  lastTap = 0;
  showScore();
};
hear.onclick = () => {
  if (queue !== undefined) {
    silencePreview();
    return;
  }
  if (!sound) audio(true);
  let i = 0;
  hear.textContent = 'Stop';
  function next() {
    if (i >= draft.length) {
      silencePreview();
      return;
    }
    lightKey(draft[i++]);
    queue = setTimeout(next, draftTiming[i] || 420);
  }
  next();
};
panel.addEventListener('close', silencePreview);
function showPanel(edit) {
  for (const details of panel.querySelectorAll('details')) details.open = false;
  idle();
  letters.hidden = !edit;
  by('how').hidden = edit;
  if (edit) {
    draft = [...tune];
    draftTiming = [...timing];
    lastTap = 0;
    word.value = studioWord;
    word.setCustomValidity('');
    silencePreview();
    showScore();
  }
  by('heading').textContent = edit ? 'Your sky' : 'The Fourth Note';
  panel.showModal();
  if (edit && !mobile.matches) word.focus();
  panel.scrollTop = 0;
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
    timing,
  );
  if (!lens.tree.setWord(value, seed)) return;
  const tint = new T.Color().setHSL((seed % 1009) / 1009, 0.93, 0.63, T.SRGBColorSpace);
  tintGoal.set(tint.r, tint.g, tint.b);
  tint.offsetHSL(0.26, 0.03, 0.036);
  accentGoal.set(tint.r, tint.g, tint.b);
  const u = lens.u;
  u.blossom.value = 0;
  studioWord = value;
  readSky();
  island = true;
  atDesk = false;
  imprint = false;
  phase = 0;
  if (received) {
    u.timeOfDay.value = 1;
    u.growth.value = 1.09;
  }
  history.replaceState(null, '', location.pathname + fragment());
  travelTo(treeView(), received ? 0.08 : 1.17, () => {
    imprint = true;
    snd.say(
      value,
      tune.map((i) => scaleNotes[i]),
      timing,
    );
    phase = 0;
  });
}
letters.onsubmit = (e) => {
  e.preventDefault();
  const value = clean(word.value);
  if (!value) {
    word.setCustomValidity('Type a visible word.');
    word.reportValidity();
    return;
  }
  tune = [...draft];
  timing = [...draftTiming];
  panel.close();
  gift(value);
};
word.oninput = () => word.setCustomValidity('');
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    info('Copied your sky and melody.');
  } catch {
    info('Copy the address in your browser to share this sky.', 6800);
  }
};
by('camera').onclick = () => {
  if (!lens || mode !== 'world') return;
  lens.draw(clock, x, y, z, yaw, pitch, roll);
  canvas.toBlob((b) => {
    if (!b) {
      info('Unable to save.');
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'The-Fourth-Note.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    info('View saved.', 1800);
  });
};
function tap(s, t) {
  if (mode !== 'world' || trip) return;
  pointer.set(s * 2 - 1, 1 - t * 2);
  ray.setFromCamera(pointer, lens.camera);
  const line = ray.ray;
  const hit = ray.intersectObjects(lens.whales.members, false)[0];
  const member = hit ? lens.whales.members.indexOf(hit.object) : -1;
  if (travel === 'air') {
    if (member >= 0) follow(member);
    else freeLook = false;
    return;
  }
  if (gallery) {
    if (member >= 0) {
      fly(member);
      return;
    }
    const p = line.at(Math.min(53, y / Math.max(0.01, -line.direction.y)), new T.Vector3());
    waterKey(limit(Math.floor(s * 8), 0, 7), p);
    return;
  }
  if (
    line.intersectsBox(
      new T.Box3(
        new T.Vector3(TX - 1.34, 0.33, TZ - 1.34),
        new T.Vector3(TX + 1.34, 9.8, TZ + 1.34),
      ),
    )
  ) {
    climb();
    return;
  }
  if (island && lens.u.growth.value > 0.63 && lens.tree.hit(line)) {
    showPanel(true);
    return;
  }
  if (z > -10 && line.intersectsSphere(new T.Sphere(new T.Vector3(0.13, 3.12, -11), 3.99))) {
    if (travel !== 'walk') cross();
    return;
  }
  if (member >= 0) {
    fly(member);
    return;
  }
  if (
    !atDesk &&
    line.intersectsBox(
      new T.Box3(new T.Vector3(-0.89, 0.39, 6.15), new T.Vector3(0.89, 1.81, 6.85)),
    )
  ) {
    returnHome();
    return;
  }
  if (line.direction.y < -0.012) {
    if (travel === 'walk' || travel === 'point') {
      stop();
      return;
    }
    const p = line.at(Math.min(39, y / -line.direction.y), new T.Vector3());
    ripple(p.x, p.z, 2.4);
    cancelAnswer();
    atDesk = false;
    travel = 'point';
    birth = now;
    dest = [limit(p.x, -10.4, 10.4), limit(p.z, -42, 16.6)];
    if (lowMotion.matches) {
      [x, z] = safe(dest[0], dest[1]);
      stop();
    }
  }
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || mode !== 'world' || trip || down) return;
  if ($body.classList.contains('hide-ui')) {
    $body.classList.remove('hide-ui');
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, drag: false };
};
canvas.onpointermove = (e) => {
  if (!down || down.id !== e.pointerId || trip) return;
  const dx = e.clientX - down.x,
    dy = e.clientY - down.y;
  if (hypot(dx, dy) > 6) down.drag = true;
  if (!down.drag) return;
  freeLook = true;
  yaw = down.yaw - (dx * 2.51) / Math.max(canvas.clientWidth, 360);
  pitch = limit(down.pitch + (dy * 1.77) / canvas.clientHeight, -1.17, 1.41);
  considerDesk();
};
canvas.onpointerup = (e) => {
  if (!down || down.id !== e.pointerId) return;
  const move = down.drag;
  down = null;
  if (!move) tap(e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight);
};
canvas.onpointercancel = idle;
window.addEventListener('blur', idle);
window.addEventListener('keydown', (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (mode === 'film') {
    wake();
    if (key === 'escape') {
      rewind();
      return;
    }
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      togglePause();
    }
    if (e.target !== seek && (key === 'arrowleft' || key === 'arrowright')) {
      e.preventDefault();
      film.currentTime = limit(film.currentTime + (key === 'arrowright' ? 5 : -5), 0, 63);
    }
  }
  if (key === 'm' && !e.repeat) music.click();
  if (key === '?' && mode !== 'film') {
    showPanel(false);
    return;
  }
  if (mode !== 'world') return;
  if (key === 'escape') {
    if ($body.classList.contains('hide-ui')) {
      $body.classList.remove('hide-ui');
      return;
    }
    if (travel === 'air') land();
    else if (travel) stop();
    else if (!trip) {
      if (atDesk) rewind();
      else returnHome();
    }
    return;
  }
  if (key === 'h' && !e.repeat) {
    $body.classList.toggle('hide-ui');
    return;
  }
  if (trip) return;
  if (travel === 'air' && /^[1-5]$/.test(key) && !e.repeat) {
    follow(+key - 1);
    return;
  }
  if (key === 'r' && travel === 'air') {
    freeLook = false;
    return;
  }
  if (key === 't' && !e.repeat) {
    if (gallery) returnHome();
    else climb();
    return;
  }
  if (gallery && /^[1-8]$/.test(key) && !e.repeat) {
    waterKey(+key - 1);
    return;
  }
  if (/^[1-4]$/.test(key) && !e.repeat) {
    if (atDesk) perform(+key - 1);
    else info('Return to the lamps to play.', 2000);
    return;
  }
  if (key === 'f' && !e.repeat) {
    fly();
    return;
  }
  if (['j', 'k', 'i', 'l'].includes(key)) {
    e.preventDefault();
    freeLook = true;
    yaw += 0.088 * ((key === 'l') - (key === 'j'));
    pitch = limit(pitch + 0.092 * ((key === 'i') - (key === 'k')), -1.17, 1.41);
    considerDesk();
    return;
  }
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft'].includes(key)) {
    e.preventDefault();
    if (gallery) {
      yaw += 0.062 * (+['d', 'arrowright'].includes(key) - +['a', 'arrowleft'].includes(key));
      pitch = limit(
        pitch + 0.054 * (+['w', 'arrowup'].includes(key) - +['s', 'arrowdown'].includes(key)),
        -1.17,
        1.41,
      );
      return;
    }
    if (travel === 'air') {
      held.add(key);
      return;
    }
    if (atDesk) {
      cancelAnswer();
      atDesk = false;
    }
    travel = '';
    freeLook = false;
    dest = null;
    held.add(key);
  }
});
window.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
const pressed = (a, b) => +(held.has(a) || held.has(b));
function considerDesk() {
  if (!travel && !trip && abs(z - desk()[2]) < 0.32 && abs(x) < 0.42) {
    atDesk = cos(yaw) > Math.cos(0.33 * (1 - 0.44 * phone())) && abs(pitch - desk()[4]) < 0.26;
  }
}
function safe(x, z) {
  x = limit(x, -10.45, 10.45);
  z = limit(z, -42, 16.65);
  // Stand on the causeway or wade in the shallows. Keep the body of the
  // tower, edges of the ring and the instrument out of the camera.
  for (const [a, b, r] of [
    [-6.4, -8.2, 2.47],
    [-3.23, -10.83, 0.67],
    [3.45, -11.25, 0.67],
  ]) {
    const d = hypot(x - a, z - b);
    if (d < r) {
      x = a + ((x - a) * r) / (d || 1);
      z = b + ((z - b) * r) / (d || 1);
    }
  }
  // Slide past the physical keyboard instead of walking through glass.
  if (abs(x) < 1.05 && abs(z - Z) < 0.68) {
    const side = x < 0 ? -1 : 1;
    x = side * Math.sqrt(Math.max(0, 1 - ((z - Z) / 0.68) ** 2)) * 1.06;
  }
  if (!island && abs(x) >= 2.95 && z < -10.68) {
    z = -10.68;
    if (travel !== 'walk' && now - reportedAt > 3) {
      info('Walk through the ring to reach the tree.', 2500);
      reportedAt = now;
    }
  }
  return [x, z];
}
function update(dt, still) {
  const { u, whales } = lens;
  const k = still ? 1 : 1 - exp(-dt * 3.44);
  now += dt;
  clock += dt * (still ? 0.064 : 1);
  u.tint.value.lerp(tintGoal, still ? 1 : 1 - exp(-dt * 1.48));
  u.accent.value.lerp(accentGoal, still ? 1 : 1 - exp(-dt * 1.48));
  u.spin.value = -1.49 - 0.72 * clock;
  u.send.value *= exp(-dt * 4.6);
  u.reply.value *= exp(-dt * 4.6);
  u.chord.value *= exp(-dt * 2.36);
  u.burst.value *= exp(-dt * 2.88);
  u.lamps.value.multiplyScalar(exp(-dt * 2.7));
  u.chime.value *= exp(-dt * 1.58);
  echo();
  whales.listen(
    atDesk && !trip,
    gallery,
    melody.length || answer.length || outgoing.length || now - waterKeyAt < 1.6,
    dt,
    still,
    nightfall !== null ? ease((now - nightfall - 0.51) / 3.42) : 0,
  );
  let advanced = 0;
  if (trip) {
    const tr = trip;
    tr.at += dt;
    const p = ease(tr.at / tr.length);
    [x, y, z, yaw, pitch, roll] = tr.from.map((v, i) =>
      i === 3 ? turn(v, tr.to[i], p) : mix(v, tr.to[i], p),
    );
    if (!still) y += sin(PI * p) * Math.min(2.6, abs(tr.to[2] - tr.from[2]) * 0.091);
    if (p >= 1) {
      trip = null;
      tr.done();
    }
  } else if (gallery) {
    // Walk the circular gallery with each turn so the lantern stays
    // beside the viewer and the sea stays in reach of the instrument.
    pitch = limit(pitch, -0.8, 0.85);
    const around = yaw - 0.154;
    const radius = 1.34 + 0.21 * ease((abs(pitch) - 0.09) / 0.55);
    x = TX + radius * cos(around) - 0.11 * sin(around);
    z = TZ + radius * sin(around) + 0.11 * cos(around);
    while (outgoing.length && now >= outgoing[0].at) {
      const beat = outgoing.shift();
      broadcast(beat.key, beat.reply, beat.final);
    }
    u.powered.value = responding ? 0.66 + 0.34 * u.reply.value : 0.81 + 0.19 * u.send.value;
    u.spin.value = -1.49 - 0.72 * clock;
  } else if (travel === 'air') {
    const whale = whales.path(companion, clock),
      phaseAngle = 0.066 * clock - 0.353 - companion * 0.43,
      a = companion < 3 ? phaseAngle : phaseAngle * 1.21 + PI;
    const size = whales.members[companion].userData.length;
    const framing = (size + 5.4) / 26;
    flightOffset = limit(
      flightOffset + dt * 6 * (steerY + pressed('w', 'arrowup') - pressed('s', 'arrowdown')),
      -12,
      7.1,
    );
    flightSide = limit(
      flightSide + dt * 8 * (steerX + pressed('d', 'arrowright') - pressed('a', 'arrowleft')),
      -16,
      16,
    );
    const side =
        23 +
        companion * 6 +
        framing * (flightOffset + (ratio() < 0.84 ? -39.6 : -21.35 + 2.8 * sin(0.19 * clock))),
      tail = framing * (flightSide + (ratio() < 0.84 ? 8.1 : 7.4 * sin(clock * 0.138)));
    const point = new T.Vector3(
      -side * sin(a) + tail * cos(a),
      whale.y + (companion ? 7.61 : -1.89) + 2.15 * sin(clock * 0.27),
      -10 + companion * 1.41 - side * cos(a) - tail * sin(a),
    );
    const l = still ? 1 : k * 0.48;
    x = mix(x, point.x, l);
    y = mix(y, point.y, l);
    z = mix(z, point.z, l);
    if (!down && !freeLook) {
      const v = whale
        .add(new T.Vector3(cos(a) * 1.27, 0, -sin(a) * 1.27))
        .sub(new T.Vector3(x, y, z));
      yaw = turn(yaw, Math.atan2(v.x, -v.z), still ? 1 : k * (ratio() < 0.84 ? 0.99 : 0.64));
      pitch = mix(pitch, Math.atan2(v.y, hypot(v.x, v.z)), still ? 1 : k * 0.58);
      roll = mix(roll, (still ? 0 : 0.048) * sin(clock * 0.24), k * 0.67);
    }
  } else if (!atDesk) {
    let nx = x,
      nz = z;
    if (travel === 'walk') {
      const step = dt * 4.73 * ease((now - birth) / 0.7);
      nz = Math.max(-30.5, z - step);
      nx = mix(x, route(nz) + 0.82 * exp(-(((nz - Z) / 2.04) ** 2)), k);
      if (!freeLook) {
        yaw = turn(yaw, (route(nz - 4) - x) * 0.112, k);
        pitch = mix(
          pitch,
          0.138 + 0.206 * exp(-(((z + 7.3) / 5.78) ** 2)) + 0.111 * ease((-z - 16) / 13),
          k,
        );
      }
      if (nz <= -30.49) {
        const watching = freeLook;
        stop();
        if (!watching) {
          yaw = 0;
          pitch = 0.252;
        }
      }
    } else if (travel === 'point') {
      const dx = dest[0] - x,
        dz = dest[1] - z;
      const d = hypot(dx, dz),
        l = dt * 4.85 * ease((now - birth) / 0.33);
      if (d < 0.071) {
        stop();
      } else {
        nx += dx * limit(l / d);
        nz += dz * limit(l / d);
      }
    } else {
      const f = pressed('w', 'arrowup') - pressed('s', 'arrowdown'),
        r = pressed('d', 'arrowright') - pressed('a', 'arrowleft');
      const step = (4.4 * dt) / Math.max(1, hypot(r, f));
      nx += (f * sin(yaw) + r * cos(yaw)) * step;
      nz += (-f * cos(yaw) + r * sin(yaw)) * step;
    }
    [nx, nz] = safe(nx, nz);
    advanced = hypot(nx - x, nz - z);
    if (travel === 'point' && ((advanced < 0.002 && now - birth > 0.48) || now - birth > 15))
      stop();
    x = nx;
    z = nz;
    if (
      !travel &&
      held.size === 0 &&
      !down &&
      !freeLook &&
      !island &&
      abs(x) < 0.49 &&
      z > 7.88 &&
      z < 9.56 &&
      cos(yaw) > 0.93 &&
      abs(pitch) < 0.27
    ) {
      atDesk = true;
      travelTo(desk(), 0.35, () => {
        atDesk = true;
      });
    }
    if (z < -11 && !island && abs(x) < 2.95) {
      island = true;
      snd.crossing();
    }
    foot += advanced;
    const pace =
      2.16 + 0.14 * sin(stride * 2.47) + 0.098 * sin(stride * 0.81) + 0.072 * cos(stride * 3.1);
    if (foot > pace) {
      foot -= pace;
      stride++;
      const side = stride % 2 === 0 ? 0.21 : -0.21;
      const sx = x + side * cos(yaw),
        sz = z + side * sin(yaw);
      const wet = lens.wetness(sx, sz, clock);
      ripple(sx, sz, 0.61 + 0.49 * wet);
      snd.stepSound(side, wet);
    }
    y = mix(y, 1.805 + (still ? 0 : 0.036 * sin((foot * tau) / pace) * limit(advanced * 7.5)), k);
    roll *= 1 - k;
    if (travel === 'walk' && z > 5.2) {
      y = Math.max(y, 1.89 + 0.23 * exp(-((z - Z) ** 2)));
    }
  }
  if (island) {
    u.timeOfDay.value = limit(u.timeOfDay.value + dt * (still ? 18 : 0.213));
    u.growth.value = limit(u.growth.value + dt * (still ? 18 : 0.241), 0, 1.09);
    if (imprint) {
      phase += dt * (still ? 30 : 1);
      u.blossom.value = ease(phase / 2.4);
    }
  }
  const lead = whales.path(travel === 'air' ? companion : 0, clock);
  const offsetX = lead.x - x,
    offsetZ = lead.z - z;
  const distance = hypot(offsetX, lead.y - y, offsetZ);
  const bearing = (offsetX * cos(yaw) + offsetZ * sin(yaw)) / Math.max(1, distance);
  const silence = gathering
    ? 1 - ease((now - nightfall - 1.25) / 1.23)
    : answer.length === 1 && answer[0].extra
      ? 1 - ease((answer[0].at - now - 0.54) / 0.49)
      : 0;
  const singing = snd.clock(
    u.timeOfDay.value,
    imprint && !atDesk && !gallery && z < -8 && phase > 0.64,
    y,
    distance,
    bearing,
    silence,
  );
  if (singing) u.chord.value = 0.87;
  lens.draw(clock, x, y, z, yaw, pitch, roll);
  display();
}
function poster(dt) {
  if (lowMotion.matches && stillFrame) return;
  if (!lowMotion.matches) ambient += dt;
  const t = ambient;
  const u = lens.u;
  u.film.value = 1;
  u.weather.value = 0.84;
  u.watch.value = 0.1;
  u.spin.value = -1.92 - 0.25 * t;
  u.powered.value = 1;
  u.focal.value = 0;
  const n = phone();
  lens.camera.fov = 49.1 + 14.5 * n;
  lens.camera.updateProjectionMatrix();
  lens.draw(
    t,
    -0.67 + 0.29 * sin(0.18 * t),
    4.86 + 0.116 * sin(0.41 * t),
    5.68 - 2.64 * n,
    -0.196 - 0.204 * n,
    0.107 - 0.123 * n,
    -0.008,
  );
  stillFrame = true;
}
function loop(ms) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = limit((ms - last) / 1000, 0, 0.093);
  last = ms;
  if (panel.open) return;
  if (mode === 'film') {
    if (!film.paused || !stillFrame) playFrame();
  } else if (lens) {
    if (mode === 'front') poster(dt);
    else update(dt, lowMotion.matches);
  }
  if (
    !lens ||
    dt === 0 ||
    (film.paused && mode === 'film') ||
    (mode === 'front' && lowMotion.matches)
  )
    return;
  quality += dt;
  nframes++;
  if (quality > 3.2) {
    if (nframes / quality < 25 && scale > 0.59) {
      scale *= 0.808;
      resize();
    }
    nframes = 0;
    quality = 0;
  }
}
document.addEventListener('visibilitychange', () => {
  snd.visibility(!document.hidden);
  if (document.hidden) {
    autoPaused = mode === 'film' && !film.paused;
    if (autoPaused) film.pause();
    idle();
  } else if (autoPaused && mode === 'film') {
    autoPaused = false;
    resume();
  }
});
function fallback() {
  lens = null;
  if (film.textTracks[0]) film.textTracks[0].mode = 'showing';
  canvas.hidden = true;
  by('explore').hidden = by('home').hidden = by('climb').hidden = by('skip').hidden = true;
  by('loading').textContent = 'The film is available here. Exploring requires WebGL 2.';
  if (mode === 'world') rewind();
  if (mode === 'film') playFrame();
}
async function boot() {
  try {
    lens = world(canvas);
    if (film.textTracks[0]) film.textTracks[0].mode = 'disabled';
    resize();
    addEventListener('resize', resize);
    canvas.addEventListener('webglcontextlost', fallback);
    resetWorld();
    const receive = () => {
      if (!lens) return;
      const params = new URLSearchParams(location.hash.slice(1));
      const value = clean(params.get('sky') || '');
      if (panel.open) panel.close();
      const notes = params.get('notes') || '';
      const hasTune = /^[0-7]{1,8}$/.test(notes);
      if (!value && !hasTune) {
        if (mode !== 'front') rewind();
        poster(0);
        return;
      }
      sound = false;
      explore(false, !!value);
      if (hasTune) tune = Array.from(notes, Number);
      const beats = params.get('beat') || '';
      const intervals = /^\d{2,4}(\.\d{2,4}){0,6}$/.test(beats) ? beats.split('.').map(Number) : [];
      timing =
        intervals.length === tune.length - 1 && intervals.every((v) => v >= 60 && v <= 2000)
          ? [667, ...intervals]
          : tune.map(() => 667);
      if (value) {
        gift(value, true);
        info('Turn on sound to hear this sky.', 4600);
      } else {
        const reply = params.get('reply')?.match(/^([0-7])\.(1\d{3})$/);
        if (reply && tune.length < 8) duet = { i: +reply[1], gap: +reply[2], phrase: notes };
        first = false;
        responded = duet ? 1 : 0;
        keepPhrase();
        info('Melody kept. Walk to the tree or play a new phrase.', 4700);
      }
    };
    if (location.hash) await document.fonts.ready;
    window.addEventListener('hashchange', receive);
    receive();
  } catch (e) {
    console.warn(e);
    fallback();
  }
  if (film.error) film.onerror();
  requestAnimationFrame(loop);
  document.dispatchEvent(new Event('coast-ready'));
}
boot();
