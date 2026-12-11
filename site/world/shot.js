// The real-time and offline cameras run on the same clock.
import { TX, TZ, TY, Z } from './station.js';
import { visitor, eye } from './pod.js';
export const landTime = 63,
  cue = 54.3,
  lastTime = 4.06;
export const home = [0, 1.84, 9.01, 0, 0.058, 0];
const { sin, cos, atan2, hypot, exp } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const change = (a, b, t) => ease((t - a) / (b - a));
export const pulses = [
  [4, 1],
  [7.17, -1],
  [10.77, 1],
  [13.96, -1],
  [17.14, 1],
  [23.08, 1],
  [26.48, -1],
  [36.03, -1],
];
export function lightTrack(t) {
  let l = [0, 0, 0, 0],
    peak = 0,
    low = 0;
  for (let [begin, dir] of pulses) {
    const outgoing = dir > 0;
    let times = [0, 0.86, 1.88];
    if (begin === 26.48) times.push(3.98);
    if (begin === 36.03) times.push(2.98);
    for (let i = 0; i < times.length; i++) {
      let dt = t - begin - times[i];
      const hold =
        begin === 26.48
          ? 1 - change(32.63, 33.61, t)
          : begin === 36.03
            ? 1 - change(39.93, 40.52, t)
            : 1 -
              change(
                begin + (begin === 13.96 ? 3.11 : 2.5),
                begin + (begin === 13.96 ? 3.21 : 3.01),
                t,
              );
      if (dt >= 0 && hold > 0) {
        const value = change(0, 0.074, dt) * (exp(-dt * 3.63) * 0.92 + 0.43) * hold;
        l[i] = value * dir;
        if (outgoing) peak = Math.max(peak, value);
        else low = Math.max(low, value);
      }
    }
  }
  for (const start of [16.71]) {
    const d = t - start;
    const flicker = 0.238 * change(0.049, 0.315, d) * (1 - change(0.447, 0.594, d));
    if (flicker > 0) {
      l[3] = -flicker;
      low = Math.max(low, flicker);
      if (d > 0.34) l[0] = Math.max(l[0], 0.78 * change(0.34, 0.411, d));
    }
  }
  return [l, peak, low];
}
export function shot(lens, t) {
  const u = lens.u;
  const [lamps, out, back] = lightTrack(t);
  u.lamps.value.fromArray(lamps);
  u.weather.value = 1 - change(33.98, 40.15, t);
  u.film.value = 1;
  u.watch.value = t;
  u.chord.value = 0;
  u.spin.value = -1.49 - 0.72 * t;
  u.powered.value = 1 - change(25.34, 25.46, t);
  u.reply.value = back;
  u.send.value = out * u.powered.value;
  u.burst.value = 0.249 * exp(-(((t - 1.118) / 0.149) ** 2));
  u.focus.value = 0;
  u.focal.value = 0;
  u.timeOfDay.value = 0;
  const aspect = lens.camera.aspect;
  const phone = clamp((1.52 - aspect) / 1.04);
  let frame;
  function take(x, y, z, a, b, c, fov = 49, r = 0, focal = 0) {
    const yaw = atan2(a - x, z - c),
      pitch = atan2(b - y, hypot(a - x, z - c));
    lens.camera.fov = fov * (1 + 0.44 * phone);
    lens.camera.updateProjectionMatrix();
    u.focal.value = focal;
    frame = [x, y, z, yaw, pitch, r];
  }
  function instrument(start, end, from, to, fov, aim = 0.0, alt = 1.326) {
    let a = clamp((t - start) / (end - start));
    const [x, y, z] = from.map((v, i) => mix(v, to[i], a));
    const lensAngle = (fov * (1 + 0.44 * phone) * Math.PI) / 360;
    const depth = Math.max(z - Z, 0.796 / (aspect * Math.tan(lensAngle)));
    const lateral = x * (1 - 0.57 * phone);
    const point = mix(aim, 0, phone);
    const f = hypot(lateral - point, y - alt, depth);
    take(lateral, y, Z + depth, point, alt, Z, fov, 0, f);
  }
  let tick = t;
  if (t < 3.84) {
    let q = t / 3.84;
    take(
      TX + 9.43 - 3.68 * q,
      7.78 + 1.7 * q,
      TZ + 7.53,
      TX + 1.9 - 1.42 * phone,
      TY - 0.89,
      TZ,
      38,
      -0.036 + 0.04 * q,
    );
  } else if (t < 6.92) {
    instrument(3.84, 6.92, [-0.844, 1.58, 7.84], [-0.38, 1.424, 7.68], 39, -0.041);
  } else if (t < 10.77) {
    let s = t - 6.92;
    take(7.84 - 0.84 * s, 1.08 + 0.3 * s, 3.72 - 0.17 * s, 6.74, 4.51, -18, 27);
  } else if (t < 13.19) {
    const s = t - 10.77;
    // A different scale on the second outgoing signal. The viewer can
    // see where the four little lamps sit in relation to the beacon.
    take(
      0.69 + 0.18 * s,
      1.098 + 0.238 * s,
      8.94 + 0.68 * s + 0.96 * phone,
      -1.27 + 0.37 * phone,
      2.64 + 0.42 * s,
      -0.838,
      46,
      0.019 * s - 0.027,
    );
  } else if (t < 17.67) {
    instrument(13.19, 17.67, [-0.67, 1.36, 7.929], [0.05, 1.341, 7.822], 42, 0.03);
  } else if (t < 19.13) {
    let s = t - 17.14;
    take(-4.55, 8.16 + 0.52 * s, -3.51 - 0.27 * s, TX + 0.14, TY, TZ, 32, 0.037 - 0.016 * s, 4.69);
  } else if (t < 22.28) {
    let s = t - 19.13;
    take(
      -11.5 + 0.51 * s,
      1.68 + 0.08 * sin(t * 1.56),
      4.1 + 0.77 * s,
      TX + 2 - phone,
      4.91,
      TZ,
      56,
      0.021 * sin(t * 0.7),
      14.8,
    );
  } else if (t < 25.26) {
    // On the farewell, turn around to see her from the other shore.
    const q = (t - 22.28) / 2.98;
    take(
      -10.8 + 3.94 * q,
      6.4 - 3.29 * q,
      -27.65 + 3.83 * q,
      TX + 2.3 - 1.61 * phone,
      3.81 + 0.973 * q,
      TZ,
      48.2,
      0.028 - 0.045 * q,
    );
  } else if (t < 26.45) {
    let s = t - 25;
    take(-4.6 - 0.5 * s, 8.45, -4.42, TX, TY, TZ, 34, 0, 4.14);
  } else if (t < 33.0) {
    instrument(26, 33, [0.019, 1.304, 7.975], [0.068, 1.38, 7.746], 42, 0.02, 1.373);
  } else if (t < 36.0) {
    const s = (t - 33) / 3;
    take(
      8.69 - 0.8 * s,
      1.17 + 0.28 * s + 0.074 * sin(s * 4),
      6.32 - 10.83 * s,
      7,
      0.42 + 2.82 * s * s,
      -18,
      27 + 4 * s,
      0.014 * cos(t),
    );
  } else if (t < 40.52) {
    const s = (t - 36) / 4.52,
      p = visitor(t);
    take(
      2.76 - 4.86 * s - 4.86 * phone,
      2.6 + 3.66 * s,
      5.29 + 1.66 * s + 9.8 * phone,
      p.x + 1.08 - 6.52 * phone,
      p.y - 1.16,
      p.z,
      46 - 0.88 * s + 5.88 * phone,
      -0.014 * sin(t),
    );
  } else if (t < 54.3) {
    const p = eye(t),
      s = clamp((t - 40.52) / (44.5 - 40.52));
    const d = 0.35 + 6.39 * (1 - s) ** 1.82 + 0.23 * phone;
    take(
      p.x - 0.32 * d,
      p.y + 0.175 * d,
      p.z + d,
      p.x + 0.181 * d * (1 - s) * (1 - 0.73 * phone),
      p.y - 0.025 * d,
      p.z,
      37.65,
      -0.024 * (1 - s),
      0,
    );
  } else {
    const q = (t - 54.3) / 8.7,
      r = 1 - (1 - clamp(q)) ** 2.44;
    tick = lastTime - 8.7 + t - 54.3;
    const [x, y, z, yaw, pitch] = home;
    const ph = phone * 0.76;
    take(x, y, z, 0, 1, -8, 60);
    lens.camera.fov = 60 + 18 * clamp((1.18 - aspect) * 1.36);
    lens.camera.updateProjectionMatrix();
    frame = [
      x + 1.5 * (1 - r),
      y + 3.48 * (1 - r),
      z + ph + 4.91 * (1 - r),
      yaw - 0.089 * (1 - r),
      pitch + 0.27 * (1 - r),
      -0.028 * (1 - r),
    ];
    u.spin.value = -1.49 - 0.72 * tick;
    // In dawn the whale brings light back to the station, in its own color.
    u.powered.value = change(55.82, 56.69, t);
    const answer = change(55.65, 55.91, t) * (1 - change(56.02, 57.4, t));
    u.lamps.value.w = -answer;
    u.chord.value = answer;
  }
  lens.draw(tick, ...frame);
  return tick;
}
