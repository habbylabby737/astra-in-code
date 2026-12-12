// The instrument is close and dry. Its reply is bowed, pitched from below
// and sent across the same stereo bay as the film. All signals start locally.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const tau = 2 * Math.PI;
export function orchestra() {
  let ctx,
    master,
    space,
    air,
    enabled = false,
    breath = 0,
    next = 0,
    voice = 0,
    pattern = [],
    seed = 3,
    crosswind,
    surge,
    wash,
    lastStep = -1,
    water = 0,
    gaps = [],
    airLevel,
    airFilter,
    airPan,
    shoal,
    banks,
    choir,
    creature,
    animalLevel,
    cry = 0,
    animalPitch,
    sky = 0,
    range = 32,
    nextPass = 0;
  function place(value, goal, t, speed = 0.08) {
    value.setTargetAtTime(goal, t, speed);
  }
  const samples = new Map();
  let s = 43517;
  const noise = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  function open() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -17;
    comp.ratio.value = 5;
    comp.attack.value = 0.008;
    comp.release.value = 0.21;
    master.connect(comp).connect(ctx.destination);
    space = ctx.createConvolver();
    const rate = ctx.sampleRate,
      n = rate * 3;
    const ir = ctx.createBuffer(2, n, rate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      let y = 0;
      for (let i = 0; i < n; i++) {
        y = 0.78 * y + 0.22 * noise();
        d[i] =
          i < rate * 0.047 ? 0 : y * Math.exp((-i / rate) * 2.21) * Math.min(1, (i / rate) * 12);
      }
    }
    space.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.38;
    space.connect(wet).connect(master);
    air = ctx.createBuffer(1, rate * 7, rate);
    banks = ctx.createGain();
    banks.connect(master);
    const wind = air.getChannelData(0);
    for (let j = 0; j < wind.length; j++) wind[j] = noise();
    for (let k = 0; k < 3; k++) {
      const breeze = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        g = ctx.createGain(),
        lfo = ctx.createOscillator(),
        amount = ctx.createGain(),
        p = ctx.createStereoPanner();
      breeze.buffer = air;
      breeze.loop = true;
      breeze.playbackRate.value = 0.73 + 0.161 * k;
      filter.type = 'lowpass';
      filter.frequency.value = [236, 691, 2600][k];
      filter.Q.value = 0.12;
      g.gain.value = [0.143, 0.048, 0.01][k];
      amount.gain.value = 0.53 * g.gain.value;
      lfo.frequency.value = 0.089 + 0.037 * k;
      p.pan.value = [-0.48, 0.64, 0.04][k];
      lfo.connect(amount).connect(g.gain);
      lfo.start();
      breeze.connect(filter).connect(g).connect(p).connect(banks);
      breeze.start();
    }
    // Long surf. A breaker reaches one ear before its foam trails away.
    const surf = ctx.createBufferSource();
    wash = ctx.createBiquadFilter();
    wash.type = 'bandpass';
    wash.frequency.value = 410;
    wash.Q.value = 0.58;
    surge = ctx.createGain();
    surge.gain.value = 0.001;
    crosswind = ctx.createStereoPanner();
    surf.buffer = air;
    surf.loop = true;
    surf.playbackRate.value = 0.66;
    surf.connect(wash).connect(surge).connect(crosswind).connect(master);
    surf.start();
    // Perspective follows the camera. High over the bay, the close, high
    // frequencies of surf fall away before the wider band of wind arrives.
    const gust = ctx.createBufferSource();
    gust.buffer = air;
    gust.loop = true;
    gust.playbackRate.value = 0.548;
    airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 411;
    airFilter.Q.value = -2;
    airLevel = ctx.createGain();
    airLevel.gain.value = 0;
    airPan = ctx.createStereoPanner();
    gust.connect(airFilter).connect(airLevel).connect(airPan).connect(master);
    gust.start();
    choir = ctx.createGain();
    choir.gain.value = 0;
    // The flight harmonics come from the last D chord in the short.
    for (const [note, volume] of [
      [38, 0.79],
      [45, 0.61],
      [50, 0.62],
      [54, 0.48],
      [64, 0.24],
      [69, 0.097],
    ]) {
      for (const side of [-1, 1]) {
        const bow = ctx.createOscillator(),
          g = ctx.createGain(),
          pan = ctx.createStereoPanner();
        bow.frequency.value = hz(note) * (1 + side * (0.0014 + 0.0007 * noise()));
        g.gain.value = volume * 0.47;
        pan.pan.value = 0.77 * side;
        bow.connect(g).connect(pan).connect(choir);
        bow.start();
      }
    }
    choir.connect(master);
    choir.connect(space);
    shoal = ctx.createStereoPanner();
    shoal.connect(master);
    shoal.connect(space);
    animalLevel = ctx.createGain();
    animalLevel.gain.value = 0;
    animalLevel.connect(shoal);
    creature = ctx.createOscillator();
    const spectrum = ctx.createPeriodicWave(
      Float32Array.of(0, 0, 0, 0, 0, 0, 0),
      Float32Array.of(0, 1, 0.64, 0.57, 0.15, 0.094, 0.071),
    );
    creature.setPeriodicWave(spectrum);
    animalPitch = creature.frequency;
    creature.connect(animalLevel);
    creature.start();
  }
  function enable(on) {
    if (on) {
      open();
      ctx.resume().catch(() => {});
      if (!enabled) breath = ctx.currentTime + 4.3;
    }
    enabled = !!on;
    if (ctx) master.gain.setTargetAtTime(on ? 0.94 : 0, ctx.currentTime, on ? 0.26 : 0.031);
  }
  function route(source, power, pan, wet = 1) {
    const a = ctx.createGain(),
      stereo = ctx.createStereoPanner(),
      tail = ctx.createGain();
    a.gain.value = power;
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    tail.gain.value = wet;
    source.connect(a).connect(stereo).connect(master);
    stereo.connect(tail).connect(space);
    return a;
  }
  function sample(n, reply, sustained) {
    const key = n + (sustained ? 256 : reply ? 128 : 0);
    if (samples.has(key)) return samples.get(key);
    const rate = 24000,
      len = rate * (sustained ? 4 : 3),
      buf = ctx.createBuffer(1, len, rate);
    const d = buf.getChannelData(0),
      f = hz(n);
    let scratch = 0;
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      const p = tau * f * t;
      scratch = 0.66 * scratch + 0.34 * noise();
      if (reply) {
        const q =
          p -
          tau * f * (sustained ? 0.015 : 0.0063) * (1 - Math.exp(-t * 3.3)) +
          (sustained ? 0.083 : 0.044) * Math.sin(t * 23.42) +
          0.08 * Math.sin(t * 5);
        d[i] =
          (Math.sin(q) +
            0.61 * Math.sin(0.5 * q) +
            (0.36 + 0.31 * Math.exp(-3.1 * t)) * Math.sin(2.001 * q) +
            (0.17 + 0.18 * Math.exp(-2 * t)) * Math.sin(2.99 * q) +
            (0.057 + 0.21 * Math.exp(-3.21 * t)) * Math.sin(4.003 * q) +
            0.29 * Math.sin(1.004 * q) +
            0.17 * Math.sin(0.502 * q + 0.18 * Math.sin(t * 23)) +
            0.07 * scratch) *
          (1 - Math.exp(-t * (sustained ? 8 : 17))) *
          Math.exp(-(sustained ? 0.86 : 1.58) * t);
      } else {
        d[i] =
          ((0.836 * Math.sin(p) + 0.44 * Math.sin(1.001 * p)) * Math.exp(-2.63 * t) +
            0.83 * Math.sin(2.002 * p) * Math.exp(-3.57 * t) +
            0.464 * Math.sin(2.991 * p) * Math.exp(-4.7 * t) +
            0.4 * Math.sin(4.011 * p) * Math.exp(-5.6 * t) +
            0.634 * Math.sin(0.5 * p) * Math.exp(-6 * t) +
            0.157 * Math.sin(5.428 * p) * Math.exp(-10.4 * t) +
            0.34 * scratch * Math.exp(-t * 65) +
            0.11 * Math.sin(7.96 * p) * Math.exp(-t * 10.8) +
            0.17 * Math.sin(1.004 * p) * Math.exp(-t * 1.6) +
            0.058 * Math.sin(2.005 * p) * Math.exp(-t * 1.12)) *
          (1 - Math.exp(-t * 295));
      }
      d[i] *= Math.min(1, (len - i) / 1470);
    }
    samples.set(key, buf);
    return buf;
  }
  // A different mechanical attack on every strike. Its friction, cavity and
  // pitched body have separate envelopes and slightly different start times.
  function contact(at, band, width, pan, gain, attack, fall, type = 'bandpass') {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = air;
    source.playbackRate.value = 0.89 + 0.17 * noise();
    filter.type = type;
    filter.Q.value = width;
    filter.frequency.setValueAtTime(band, at);
    filter.frequency.exponentialRampToValueAtTime(0.67 * band, at + fall);
    source.connect(filter);
    const a = route(filter, 0, pan, 0.32);
    a.gain.setValueAtTime(0, at);
    a.gain.linearRampToValueAtTime(gain, at + attack);
    a.gain.exponentialRampToValueAtTime(0.0001, at + fall);
    source.start(at, Math.abs(noise()) * 5);
    source.stop(at + fall + 0.02);
  }
  // A weighted lever, the bronze frame and the glass don't ring at the same
  // pitch. Let the key return against felt after the clear attack.
  function mechanism(pan, pitch, breaker = false) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime,
      drift = 1 + noise() * 0.019;
    const impact = (hz, start, amplitude, fall, bend = 0) => {
      const mode = ctx.createOscillator(),
        at = t + start;
      const g = route(mode, 0, pan, 0.21);
      mode.frequency.setValueAtTime(hz * drift * (1 + bend), at);
      mode.frequency.exponentialRampToValueAtTime(hz * drift, at + 0.022);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(amplitude, at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.00002, at + fall);
      mode.start(at);
      mode.stop(at + fall + 0.007);
    };
    const mass = breaker ? 1.4 : 1;
    const fall = breaker ? 0.115 : 0.136 + 0.013 * noise();
    contact(t, 430, 1, pan, 0.36 * mass, 0.002, 0.09);
    contact(t + 0.012, 1870, 1.6, pan, 0.14 * mass, 0.002, 0.051);
    impact(breaker ? 60 : 87, 0.006, 0.125 * mass, 0.286, 0.67);
    impact(breaker ? 138 : 209, 0.013, 0.07 * mass, 0.159, 0.25);
    impact(breaker ? 336 : 527, 0.012, 0.036 * mass, 0.162);
    contact(t + fall, 264, 1.1, pan, 0.3 * mass, 0.003, 0.114);
    impact(144, fall, 0.049 * mass, 0.134, 0.34);
    if (breaker) {
      contact(t + 0.198, 803, 0.6, pan, 0.22, 0.006, 0.2);
      impact(78, 0.201, 0.17, 0.367, 0.47);
      return;
    }
    impact(pitch * 5.19, 0.023, 0.025, 0.26);
    impact(pitch * 8.57, 0.023, 0.012, 0.21);
    impact(pitch * 8.62, 0.023, 0.008, 0.18);
  }
  function note(n, power = 0.152, pan = 0, reply = false, sustained = false, delay = 0) {
    if (!ctx || !enabled) return;
    const x = ctx.createBufferSource();
    x.buffer = sample(n, reply, sustained);
    const t = ctx.currentTime;
    route(x, power * (1 + 0.043 * noise()), pan, reply ? 1.43 : 0.8);
    if (!reply) {
      contact(t, 526 + 42 * noise(), 2.1, pan, 0.35, 0.002, 0.114);
      contact(t + 0.014, 2790, 0.7, pan, 0.058, 0.004, 0.077);
      contact(t + 0.081, 1360, 1.3, pan, 0.036, 0.008, 0.092);
    }
    x.start(t + delay + (reply ? 0 : 0.022));
  }
  function call(base, span, pan, gain) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    for (const [factor, power] of [
      [1, 1],
      [2.01, 0.39],
      [3.023, 0.13],
    ]) {
      const osc = ctx.createOscillator(),
        a = route(osc, 0, pan, 1.2);
      osc.frequency.setValueCurveAtTime(
        Float32Array.from(
          [0.84, 0.96, 1.12, 1.19, 1.12, 1.09, 1.022, 0.92, 0.88],
          (v) => v * factor * base,
        ),
        now,
        span,
      );
      a.gain.setValueCurveAtTime(
        Float32Array.from(
          [0, 0.09, 0.39, 0.94, 1, 0.86, 0.64, 0.39, 0.12, 0.04, 0],
          (v) => v * power * gain,
        ),
        now,
        span,
      );
      osc.start();
      osc.stop(now + span + 0.01);
    }
  }
  function stepSound(x, wet) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    if (t - lastStep < 0.24) return;
    lastStep = t;
    const stone = 1 - wet;
    const weight = (x < 0 ? 0.91 : 1.03) + 0.19 * noise();
    const roll = 0.086 + 0.032 * noise();
    // The heel plants first. Submerged slabs lose their hard attack.
    contact(
      t,
      105 + 47 * stone + 27 * noise(),
      1.52,
      x,
      (0.19 + 0.36 * stone) * weight,
      0.012 + 0.027 * wet,
      0.26 + 0.13 * wet,
      'lowpass',
    );
    if (stone > 0.035) {
      const solid = weight * stone;
      contact(t + 0.016, 360 + 103 * noise(), 0.86, x, 0.118 * solid, 0.01, 0.16);
      contact(
        t + roll,
        762 + 224 * noise(),
        0.91,
        x,
        (0.052 + 0.024 * noise()) * solid,
        0.019,
        0.235,
      );
      if (noise() > 0.04)
        contact(t + roll + 0.036, 1560 + 360 * noise(), 1.15, x, 0.024 * solid, 0.031, 0.187);
    }
    if (wet > 0.04) {
      // Water parts round the toe, then trickles back into the print.
      const mass = wet * weight;
      contact(t + 0.012, 415 + 97 * noise(), 0.57, x, 0.172 * mass, 0.029, 0.483);
      contact(t + roll, 1280 + 413 * noise(), 0.48, x, 0.078 * mass, 0.05, 0.54 + 0.098 * noise());
      const count = 2 + Math.floor(4 * wet + noise());
      for (let i = 0; i < count; i++) {
        const delay = 0.084 + 0.14 * (1 + noise());
        contact(
          t + delay,
          2510 + 1100 * noise(),
          2.2,
          x + 0.14 * noise(),
          0.044 * mass * (1.27 - 2 * delay),
          0.006 + 0.004 * noise(),
          0.134 + 0.076 * noise(),
        );
      }
    }
  }
  // Near the animal the air opens onto a resonant throat and a soft
  // pressure transient. The brief release on landing is the room closing in.
  function lift() {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    call(106, 3.27, 0.12, 0.088);
    contact(t, 317, 0.75, -0.16, 0.22, 0.49, 2.5, 'lowpass');
    contact(t + 0.05, 1600, 0.42, 0.16, 0.066, 0.38, 1.98);
    cry = t + 0.93;
    nextPass = cry;
  }
  function touchdown() {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    contact(t, 153, 2.2, -0.08, 0.78, 0.023, 0.55, 'lowpass');
    contact(t + 0.08, 750, 0.55, 0.17, 0.142, 0.062, 0.89);
    contact(t + 0.22, 2080, 0.67, 0.28, 0.053, 0.057, 0.53);
  }
  function crossing() {
    if (!ctx || !enabled) return;
    call(115, 4.84, -0.22, 0.089);
    call(221, 3.37, 0.26, 0.048);
    contact(ctx.currentTime, 610, 0.41, 0.11, 0.126, 0.29, 2.77);
    note(62, 0.101, -0.28, true, true);
  }
  function say(text, custom = [], timing = []) {
    gaps = timing.slice();
    seed = 193;
    pattern = Array.from(text, (c) => {
      seed = (Math.imul(seed, 31) + c.codePointAt(0)) >>> 0;
      return [38, 45, 50, 54, 57, 59, 62, 64, 66][seed % 9];
    });
    if (custom.length) pattern = [...custom];
    voice = 0;
    if (ctx) next = ctx.currentTime + 0.51;
    return seed;
  }
  function clock(night, show, altitude, distance, pan, hush) {
    if (!ctx || !enabled || document.hidden) return false;
    let t = ctx.currentTime;
    if (t >= water) {
      const dt = Math.min(0.16, Math.max(0.02, t - water + 0.046));
      water = t + 0.046;
      const flight = Math.min(1, Math.max(0, (altitude - 2.44) / 7));
      const relative = Math.min(1, (Math.abs(distance - range) / dt) * 0.097);
      const climb = Math.min(1, Math.abs(flight - sky) / dt);
      const near = Math.min(1, Math.max(0.1, (36 - distance) / 24));
      const moving = 0.5 + 0.29 * Math.cos(0.641 * t) + 0.19 * Math.sin(1.83 * t + pan);
      const foam = 1 - 0.94 * flight;
      const bay = (1 - 0.87 * hush) * foam;
      sky = flight;
      range = distance;
      const phase = t * 0.824 + 0.72 * Math.sin(0.41 * t) + 0.6 * Math.sin(0.138 * t);
      const crest =
        Math.pow(Math.max(0, Math.sin(phase)), 2.32) * (0.71 + 0.29 * Math.sin(0.282 * t));
      place(surge.gain, (0.008 + 0.053 * crest) * bay, t, 0.21);
      place(banks.gain, (1 - 0.76 * hush) * (1 - 0.68 * flight), t, 0.16);
      place(wash.frequency, 322 + 765 * crest * foam, t, 0.48);
      place(crosswind.pan, 0.56 * Math.cos(0.47 * t), t, 0.19);
      place(
        airLevel.gain,
        flight * (0.096 + 0.145 * moving + 0.061 * relative) + 0.111 * climb,
        t,
        0.24,
      );
      place(airFilter.frequency, 420 + 311 * moving + 480 * climb + 138 * relative, t, 0.18);
      place(airPan.pan, 0.48 * Math.sin(0.843 * t) - 0.38 * pan, t, 0.32);
      place(choir.gain, (0.037 + 0.045 * moving) * flight, t, 0.68);
      if (flight > 0.25 && t >= nextPass) {
        cry = t;
        nextPass = t + 6.3 + 1.8 * noise();
        contact(t, 637, 0.62, pan, 0.157 * near, 0.23, 1.58);
        contact(t + 0.22, 2410, 0.52, pan, 0.029 * near, 0.15, 0.75);
      }
      const age = Math.max(0, t - cry);
      const curve = age < 4.76 ? Math.pow(Math.sin(age * 0.66), 1.64) : 0;
      const hz =
        119 +
        41 * Math.sin(age * 1.03 - 0.34) +
        14 * Math.sin(age * 2.2) +
        1.63 * Math.sin(t * 18.8);
      place(animalPitch, hz + 3 * relative, t, 0.042);
      place(animalLevel.gain, Math.max(0, curve * 0.348 * flight * near), t, 0.071);
      place(shoal.pan, pan * 0.9, t, 0.067);
    }
    if (t >= breath) {
      if (sky < 0.2 && !hush)
        call(86 + night * 39 + 11 * noise(), 5.47 + 0.51 * noise(), 0.59 * noise(), 0.037);
      breath = t + 16.9 + noise() * 4.04;
    }
    if (show && pattern.length && t >= next) {
      note(pattern[voice], 0.135, 0.37 * Math.sin(1.91 * voice), true);
      voice = (voice + 1) % pattern.length;
      next = t + (voice ? (gaps[voice] || 667) * 0.001 : 8.3);
      return true;
    }
    return false;
  }
  function visibility(on) {
    if (ctx && enabled) (on ? ctx.resume() : ctx.suspend()).catch(() => {});
  }
  return {
    open,
    enable,
    note,
    mechanism,
    stepSound,
    call,
    say,
    clock,
    visibility,
    lift,
    touchdown,
    crossing,
  };
}
