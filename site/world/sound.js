// The decimal's notes are D, A, E. The visitor changes the harmony, tempo,
// placement and octave. Every voice in the room is synthesized in Web Audio.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export function orchestra() {
  let ctx,
    master,
    room,
    delay,
    enabled = false,
    beat = 0,
    next = 0,
    breath = 0,
    step = 0,
    seed = 1;
  let pattern = [62, 69, 64, 57, 61, 57, 62, 69];
  function open() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -19;
    comp.ratio.value = 6;
    comp.attack.value = 0.018;
    master.connect(comp);
    comp.connect(ctx.destination);
    room = ctx.createConvolver();
    const n = Math.round(ctx.sampleRate * 2.8);
    let impulse = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let side = 0; side < 2; side++) {
      const f = impulse.getChannelData(side);
      for (let i = 0; i < n; i++)
        f[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4) * Math.min(1, i / 530);
    }
    room.buffer = impulse;
    room.connect(master);
    delay = ctx.createDelay(1);
    delay.delayTime.value = 0.516;
    const echo = ctx.createGain();
    echo.gain.value = 0.24;
    delay.connect(echo);
    echo.connect(delay);
    echo.connect(room);
    const surf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
      v = surf.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    for (let j = 0; j < 2; j++) {
      let s = ctx.createBufferSource(),
        g = ctx.createGain(),
        b = ctx.createBiquadFilter(),
        w = ctx.createOscillator(),
        a = ctx.createGain();
      s.buffer = surf;
      s.loop = true;
      s.playbackRate.value = 0.784 + j * 0.27;
      b.type = 'lowpass';
      b.frequency.value = 480 + 430 * j;
      g.gain.value = 0.034;
      w.frequency.value = 0.117 + 0.037 * j;
      a.gain.value = 0.026;
      w.connect(a).connect(g.gain);
      w.start();
      s.connect(b).connect(g).connect(master);
      s.start();
    }
  }
  function enable(on) {
    enabled = on;
    if (on) {
      open();
      ctx.resume().catch(() => {});
      next = ctx.currentTime + 0.22;
      breath = next + 3.7;
    }
    if (ctx) master.gain.setTargetAtTime(on ? 0.75 : 0, ctx.currentTime, 0.09);
  }
  function note(key, power = 0.12, pan = 0, start = 0, length = 2, bend = 0, attack = 0.007) {
    if (!ctx || !enabled) return;
    const at = ctx.currentTime + start,
      f = hz(key),
      gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.min(1, Math.max(-1, pan));
    gain.connect(stereo).connect(master);
    stereo.connect(room);
    stereo.connect(delay);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(power, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    for (let [ratio, amp] of [
      [1, 1],
      [2.003, 0.17],
      [3.996, 0.033],
    ]) {
      let w = ctx.createOscillator(),
        a = ctx.createGain();
      a.gain.value = amp;
      w.frequency.setValueAtTime(f * ratio, at);
      w.frequency.exponentialRampToValueAtTime(f * ratio * (1 + bend), at + length * 0.47);
      w.frequency.exponentialRampToValueAtTime(f * ratio * 0.985, at + length);
      w.connect(a).connect(gain);
      w.start(at);
      w.stop(at + length + 0.1);
      w.onended = () => {
        w.disconnect();
        a.disconnect();
      };
    }
  }
  function say(text, custom = []) {
    seed = 193;
    pattern = Array.from(text || 'hi', (c) => {
      seed = (Math.imul(seed, 31) + c.codePointAt(0)) >>> 0;
      return [50, 57, 62, 64, 66, 69, 73, 74, 76, 78, 81][seed % 11];
    });
    if (custom.length) pattern = [...custom];
    pattern.push(62, 69, 64);
    beat = 0;
    if (ctx) next = ctx.currentTime + 0.35;
    return seed;
  }
  function stepSound(x) {
    note(48 + (step++ % 2) * 3, 0.031, x, 0.02, 0.23, -0.48);
    note(81 + (step % 7), 0.021, x, 0.065, 0.22, -0.27);
  }
  function clock(night) {
    if (!ctx || !enabled || document.hidden) return;
    let t = ctx.currentTime;
    if (t >= next) {
      if (beat % 4 === 0) {
        let root = [38, 35, 31, 33][(beat >> 2) % 4];
        for (let i of [0, 7, 16]) note(root + i, 0.048, i / 19 - 0.44, 0, 6.83, 0.003, 1.48);
      }
      note(
        pattern[beat % pattern.length],
        0.057,
        Math.sin(beat * 1.24) * 0.63,
        0,
        2.93,
        0.001,
        0.014,
      );
      beat++;
      next = t + 0.526 + (night > 0.6 ? 0.129 : 0.001);
    }
    if (t >= breath) {
      note(51, 0.049, 0.65, 0, 5.81, 0.47, 1.34);
      note(62, 0.029, -0.38, 0.51, 5.45, -0.23, 1.06);
      breath = t + 14.8;
    }
  }
  function visibility(on) {
    if (ctx && enabled) {
      if (on) ctx.resume().catch(() => {});
      else ctx.suspend().catch(() => {});
    }
  }
  return { enable, note, stepSound, say, clock, visibility };
}
