// This tiny script runs before any module dependency. Hold the user's first
// choice through a slow import, and keep the captioned film if WebGL can't load.
(() => {
  const by = (id) => document.getElementById(id);
  const film = by('film'),
    panel = by('panel'),
    status = by('loading');
  let pending = '',
    mute = false,
    active = true;
  const sound = () => {
    by('music').setAttribute('aria-pressed', String(!mute));
    by('music').setAttribute('aria-label', mute ? 'Turn on sound' : 'Mute sound');
    by('soundState').textContent = mute ? 'Sound off' : 'Sound on';
    film.muted = mute;
  };
  const showError = () => {
    by('play').disabled = by('replay').disabled = true;
    status.textContent = 'Film unavailable. Find the full HD download in Code.';
  };
  function waiting(e) {
    const target = e.target.closest('button');
    if (!active || !target) return;
    const id = target.id;
    if (
      !['play', 'replay', 'explore', 'climb', 'home', 'help', 'music', 'title'].includes(id) &&
      !target.classList.contains('close')
    )
      return;
    e.stopImmediatePropagation();
    if (id === 'help') {
      if (!panel.open) panel.showModal();
      return;
    }
    if (id === 'music') {
      mute = !mute;
      sound();
      return;
    }
    if (panel.open) panel.close();
    if (id === 'title' || !id) {
      pending = '';
      status.textContent = '';
      return;
    }
    pending = id;
    status.textContent = 'Opening the coast…';
  }
  document.addEventListener('click', waiting, true);
  film.addEventListener('error', () => {
    if (active) showError();
  });
  if (film.error) showError();
  function ready() {
    active = false;
    document.removeEventListener('click', waiting, true);
    if (status.textContent === 'Opening the coast…') status.textContent = '';
    const next = by(pending);
    if (next && !next.hidden && !next.disabled) next.click();
  }
  function screening() {
    for (const id of ['explore', 'climb', 'home', 'skip', 'filmControls', 'sea'])
      by(id).hidden = true;
    document.body.classList.add('screening');
    status.textContent = 'The world could not load. Watch the short here or reload to try again.';
    function exit() {
      film.pause();
      by('stage').hidden = true;
      by('cover').hidden = false;
      document.body.dataset.mode = 'front';
      by('play').focus();
    }
    const play = () => {
      if (panel.open) panel.close();
      document.body.dataset.mode = 'film';
      by('cover').hidden = true;
      by('stage').hidden = false;
      film.controls = true;
      if (film.textTracks[0]) film.textTracks[0].mode = 'showing';
      film.currentTime = 0;
      film.play().catch(() => film.focus());
    };
    by('play').onclick = by('replay').onclick = play;
    by('title').onclick = film.onended = exit;
    by('help').onclick = () => panel.showModal();
    panel.querySelector('.close').onclick = () => panel.close();
    by('music').onclick = () => {
      mute = !mute;
      sound();
    };
    film.onerror = () => {
      exit();
      showError();
    };
    if (film.error) showError();
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.open) exit();
    });
    ready();
  }
  document.addEventListener('coast-ready', ready, { once: true });
  import('./stage.js').catch(screening);
})();
