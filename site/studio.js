import { Sky, COUNT } from './light.js';
import { record, canMakeFilm } from './movie.js';

// A visitor arriving from a sky keeps its word and notes on the return trip.
// Fragments remain local to the browser, including when changing pages.
const fromCoast = new URLSearchParams(location.hash.slice(1));
if (fromCoast.has('sky') || fromCoast.has('notes')) {
  for (const anchor of document.querySelectorAll('a[href="/"]')) {
    anchor.hash = location.hash;
    anchor.setAttribute(
      'aria-label',
      fromCoast.has('sky') ? 'Return to your sky' : 'Return to your melody',
    );
  }
}
const byId = (id) => document.getElementById(id);
const canvas = byId('space'),
  pick = byId('file'),
  choose = byId('choose'),
  create = byId('create');
const save = byId('save'),
  picture = byId('picture'),
  reset = byId('reset'),
  hint = byId('hint');
const dialog = byId('cinema'),
  player = byId('player'),
  status = byId('status');
const controls = [...document.querySelectorAll('button[data-id]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x) => Math.min(1, Math.max(0, x));
let sky,
  from = 0,
  to = 0,
  transition = 1,
  clock = 0,
  last = 0,
  writing = false,
  movieURL,
  canEncode = false,
  music,
  photoToken = 0;
const path = [];
let motif = 3,
  previewing = false;
const again = byId('again');
function revise() {
  if (movieURL && !writing && create.hidden) {
    create.textContent = 'Remake film';
    create.className = 'text';
    create.hidden = !canEncode;
    note('Save or replay the last film until you remake it.');
  }
}
let ready = false,
  dirty = true,
  active = false,
  force = 0,
  px = 0,
  py = 0,
  rx = 0,
  ry = 0,
  aimX = 0,
  aimY = 0;
function note(text) {
  status.textContent = text;
}
function showFilm(url, custom = false) {
  previewing = custom;
  player.querySelector('track').track.mode = 'disabled';
  player.querySelector('track').hidden = custom;
  if (custom) player.querySelector('track').removeAttribute('src');
  else player.querySelector('track').setAttribute('src', 'dialogue.vtt');
  player.src = url;
  byId('dl').hidden = !custom;
  if (custom) byId('dl').href = url;
  if (!custom) player.querySelector('track').track.mode = 'showing';
  dialog.showModal();
  player.play().catch(() => {});
}
function clearFilm() {
  if (movieURL) URL.revokeObjectURL(movieURL);
  movieURL = null;
  save.removeAttribute('href');
  again.hidden = true;
  byId('dl').removeAttribute('href');
}
again.onclick = () => {
  if (movieURL && !writing) showFilm(movieURL, true);
};
byId('play').onclick = () => showFilm('film.mp4');
byId('close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
dialog.onclose = () => {
  player.pause();
  player.removeAttribute('src');
  player.load();
  if (previewing && !save.hidden) save.focus({ preventScroll: true });
  dirty = true;
};

function resize() {
  const d = Math.min(
    2,
    window.devicePixelRatio || 1,
    1590 / Math.max(canvas.clientWidth, canvas.clientHeight),
  );
  sky.size(
    Math.max(2, Math.round(canvas.clientWidth * d)),
    Math.max(2, Math.round(canvas.clientHeight * d)),
  );
  dirty = true;
}
function change(n) {
  if (writing || !ready || !sky.clouds[n]) return;
  if (n !== 4) motif = n;
  if (sky.clouds[4]) revise();
  canvas.setAttribute(
    'aria-label',
    controls[n].textContent +
      ' in starlight. Drag to scatter. Use the left and right arrow keys for shapes, or Space for a burst.',
  );
  from = transition < 0.49 ? from : to;
  to = n;
  transition = reduced.matches || to === from ? 1 : 0;
  controls.forEach((el, j) => el.setAttribute('aria-pressed', String(n === j)));
  dirty = true;
  force = 0;
}
function pointer(e) {
  const b = canvas.getBoundingClientRect();
  const span = Math.min(b.width * 0.485, b.height * 0.432);
  px = (e.clientX - b.left - b.width * 0.5) / span;
  py = (b.top + b.height * 0.5 - e.clientY) / span;
  aimX = px * 0.21;
  aimY = py * 0.16;
  dirty = true;
}
canvas.onpointerdown = (e) => {
  if (writing || !ready || e.button !== 0) return;
  revise();
  canvas.setPointerCapture(e.pointerId);
  active = true;
  pointer(e);
  force = Math.max(0.19, force);
  hint.style.opacity = 0;
};
canvas.onpointermove = (e) => {
  if (!writing) pointer(e);
};
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    () => {
      active = false;
      dirty = true;
      aimX = aimY = 0;
    };
canvas.onpointerleave = () => {
  aimX = aimY = 0;
};
canvas.onkeydown = (e) => {
  if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
    e.preventDefault();
    if (!ready || writing) return;
    const total = sky.clouds[4] ? 5 : 4;
    change((to + (e.key === 'ArrowLeft' ? total - 1 : 1)) % total);
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (writing || !ready) return;
    revise();
    px = py = 0;
    if (sky.clouds[4]) path.push([0, 0, 1]);
    force = 1;
    dirty = true;
  }
};
controls.forEach((el, i) => (el.onclick = () => change(i)));
function frame(now) {
  requestAnimationFrame(frame);
  if (writing || !ready || document.hidden || dialog.open) return;
  const dt = Math.min(0.067, (now - last) / 1000);
  if (dt < 0.016) return;
  last = now;
  if (reduced.matches && !dirty && !active && force < 0.002) return;
  clock += dt;
  transition = clamp(transition + dt * 0.86);
  force += ((active ? 1 : 0) - force) * (1 - Math.exp(-dt * (active ? 9 : 4.4)));
  rx += (aimX - rx) * (1 - Math.exp(-dt * 3.8));
  ry += (aimY - ry) * (1 - Math.exp(-dt * 3.8));
  if (active && sky.clouds[4]) {
    path.push([px, py, force]);
    if (path.length > 240) path.shift();
  }
  sky.render(clock, from, to, transition, [px, py, force, clock], [rx, ry], reduced.matches);
  dirty = false;
}

// Image bytes are decoded in a detached canvas. Only quantized points reach WebGL.
async function photoCloud(file) {
  if (
    !file ||
    !['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic'].includes(file.type)
  )
    throw Error('Unsupported photo');
  const url = URL.createObjectURL(file),
    im = new Image();
  im.src = url;
  try {
    await im.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const layer = document.createElement('canvas'),
    ctx = layer.getContext('2d', { willReadFrequently: true });
  const ratio = Math.min(720 / im.width, 900 / im.height);
  const w = (layer.width = Math.max(2, Math.round(im.width * ratio)));
  const h = (layer.height = Math.max(2, Math.round(im.height * ratio)));
  ctx.drawImage(im, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const light = new Float32Array(w * h),
    dist = new Float32Array(w * h);
  let mean = 0;
  for (let i = 0; i < light.length; i++) {
    light[i] =
      ((0.25 * rgba[4 * i] + 0.64 * rgba[4 * i + 1] + 0.11 * rgba[4 * i + 2]) * rgba[4 * i + 3]) /
      65025;
    mean += light[i] / light.length;
  }
  // Separate relief from detail. A fine feature such as a pupil should
  // change the brightness of the stars without punching a crater in the mesh.
  const stride = w + 1,
    integral = new Float64Array((h + 1) * stride);
  for (let y = 0; y < h; y++) {
    let line = 0;
    for (let x = 0; x < w; x++) {
      line += light[y * w + x];
      integral[(y + 1) * stride + x + 1] = line + integral[y * stride + x + 1];
    }
  }
  const average = (x, y, r) => {
    const a = Math.max(0, x - r),
      b = Math.min(w, x + r + 1),
      c = Math.max(0, y - r),
      d = Math.min(h, y + r + 1);
    return (
      (integral[d * stride + b] +
        integral[c * stride + a] -
        integral[c * stride + b] -
        integral[d * stride + a]) /
      ((b - a) * (d - c))
    );
  };
  const radius = Math.max(3, Math.round(0.024 * Math.min(w, h)));
  const relief = new Float32Array(w * h);
  const tone = Math.min(1.62, 0.812 / (0.354 + mean));
  let sum = 0;
  for (let i = 0; i < light.length; i++) {
    const x = i % w,
      y = Math.floor(i / w),
      broad = average(x, y, radius),
      local = average(x, y, 1),
      edge = local - broad;
    const b = clamp((0.38 * light[i] + 0.62 * local + 0.51 * edge) * tone);
    light[i] = b;
    relief[i] = broad * tone;
    const fade = clamp(Math.min(x, w - 1 - x, y, h - 1 - y) / (0.11 * Math.min(w, h)));
    dist[i] = sum += 0.002 + fade * (Math.pow(b, 0.94) + 0.21 * Math.abs(edge));
  }
  let seed = 631213;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const array = new Uint8Array(COUNT * 8),
    point = new DataView(array.buffer),
    angle = new Float32Array(COUNT);
  const zoom = Math.min(1.87 / w, 2.14 / h);
  let j = 0;
  for (let i = 0; i < COUNT; i++) {
    const target = (sum * (i + random())) / COUNT;
    while (j < dist.length - 1 && dist[j] < target) j++;
    const z = light[j];
    const dust = Math.pow(random(), 23);
    const x = ((j % w) + random() - w / 2) * zoom + (random() - 0.5) * (0.0026 + dust * 0.14);
    const y =
      (h / 2 - Math.floor(j / w) - random()) * zoom + (random() - 0.5) * (0.0026 + dust * 0.14);
    const depth =
      (relief[j] - 0.46) * 0.337 + 0.043 * (random() - 0.5) + dust * (random() - 0.5) * 0.72;
    const heat = clamp((z - 0.29) * 1.69 + (rgba[j * 4] - rgba[j * 4 + 2]) * 0.0014);
    const intensity =
      (0.127 + 0.543 * Math.pow(z, 0.81)) * (1 - 0.55 * dust) * (0.91 + 0.18 * random());
    const rgb = [0.447 + 0.76 * heat, 0.723 + 0.139 * heat, 1.19 - 0.56 * heat];
    point.setUint16(i * 8, Math.round((1.5 + x) * 21845), true);
    point.setUint16(i * 8 + 2, Math.round((1.5 + y) * 21845), true);
    array[i * 8 + 4] = Math.round(127.5 + 78 * depth);
    for (let k = 0; k < 3; k++) array[i * 8 + 5 + k] = Math.round(255 * clamp(rgb[k] * intensity));
    angle[i] = 180 * Math.floor(Math.atan2(y, x) * 60) + 80 * Math.hypot(x, y) + random();
  }
  const ordering = Uint32Array.from({ length: COUNT }, (_, i) => i).sort(
    (a, b) => angle[a] - angle[b],
  );
  const packed = new BigUint64Array(array.buffer);
  return packed.map((_, i) => packed[ordering[i]]).buffer;
}
choose.onclick = () => pick.click();
pick.onchange = async () => {
  const file = pick.files[0];
  pick.value = '';
  if (!file || writing) return;
  const id = ++photoToken;
  note('Gathering the stars…');
  try {
    const cloud = await photoCloud(file);
    if (id !== photoToken) return;
    hint.style.opacity = 0;
    sky.put(4, cloud);
    controls[4].disabled = controls[4].hidden = false;
    create.textContent = 'Make my film';
    create.className = 'cta';
    change(4);
    choose.hidden = true;
    create.hidden = !canEncode;
    picture.hidden = reset.hidden = false;
    byId('desc').textContent = canEncode
      ? 'Drag to choreograph your film. Pick a shape to weave through your photo.'
      : 'Drag to scatter the stars. Save a portrait or a sculpture.';
    (canEncode ? create : picture).focus({ preventScroll: true });
    note(canEncode ? '' : 'This browser supports stills. Try a recent Chrome or Safari for video.');
  } catch (e) {
    note('Try a different photo in JPEG, PNG or WebP format.');
  }
};
reset.onclick = () => {
  if (writing) return;
  photoToken++;
  path.length = 0;
  motif = 3;
  clearFilm();
  sky.remove(4);
  from = to = 0;
  change(0);
  choose.hidden = false;
  choose.focus({ preventScroll: true });
  create.hidden = picture.hidden = reset.hidden = save.hidden = controls[4].hidden = true;
  byId('desc').textContent = 'Turn a photo into a 6.3‑second film made of stars.';
  note('');
  dirty = true;
};
picture.onclick = () => {
  if (writing) return;
  sky.size(1440, 1800);
  sky.render(clock, to, to, 1, [px, py, force, clock], [rx, ry], reduced.matches, true);
  canvas.toBlob((blob) => {
    if (!blob) {
      note('Unable to save on this browser.');
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Starlight.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
  resize();
};
create.onclick = async () => {
  if (writing) return;
  active = false;
  writing = true;
  canvas.style.objectFit = 'contain';
  const buttons = [...controls, create, reset, picture, again, byId('play')];
  buttons.forEach((b) => (b.disabled = true));
  try {
    document.body.classList.add('writing');
    note('Preparing your film…');
    const blob = await record(sky, music, (p) => note('Rendering on this device · ' + p + '%'), {
      path: path.slice(),
      motif,
    });
    clearFilm();
    movieURL = URL.createObjectURL(blob);
    save.href = movieURL;
    save.hidden = again.hidden = false;
    create.hidden = true;
    note('Your film is ready.');
    showFilm(movieURL, true);
  } catch (e) {
    console.error(e);
    note('The video encoder stopped. Try saving a still or using another browser.');
  } finally {
    document.body.classList.remove('writing');
    writing = false;
    canvas.style.objectFit = '';
    buttons.forEach((b) => (b.disabled = false));
    from = to;
    transition = 1;
    resize();
  }
};
async function fetchBytes(path) {
  const r = await fetch(path);
  if (!r.ok) throw Error('Could not load ' + path);
  return r.arrayBuffer();
}
async function init() {
  choose.disabled = true;
  controls.forEach((b) => (b.disabled = true));
  try {
    sky = new Sky(canvas);
    resize();
    new ResizeObserver(() => {
      if (!writing) resize();
    }).observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      ready = false;
      studioUnavailable();
      note('Graphics paused. Reload this page to restart.');
    });
    await Promise.all(
      ['astra', 'iris', 'galaxy', 'butterfly'].map(async (key, id) => {
        sky.put(id, await fetchBytes('clouds/' + key + '.bin'));
        controls[id].disabled = false;
        if (id === 0) {
          ready = true;
          requestAnimationFrame(frame);
        }
      }),
    );
    canEncode = await canMakeFilm();
    if (canEncode)
      try {
        music = await fetchBytes('score.aac');
      } catch {
        canEncode = false;
      }
    choose.disabled = false;
  } catch (e) {
    console.error(e);
    studioUnavailable();
    note('The interactive version needs WebGL 2 and a connection. You can still watch the film.');
  }
}
function studioUnavailable() {
  ready = false;
  canvas.tabIndex = -1;
  canvas.style.background = 'center / contain no-repeat url(preview.jpg)';
  canvas.setAttribute('aria-label', 'The tide road beneath a whale');
  hint.hidden = byId('choices').hidden = byId('buttons').hidden = byId('local').hidden = true;
  byId('desc').textContent = 'Watch the film or return to the tide road.';
}
init();
