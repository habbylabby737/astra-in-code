// Shared by the theatrical cut and the real-time camera. Time 0 is the plink.
export const landTime = 19.2,
  cue = 14.27;
export const home = [0, 1.79, 9.4, 0, 0.169, 0];
export function shot(lens, t, linear = false) {
  const u = Math.min(1, Math.max(0, (t - cue) / (landTime - cue)));
  const p = 1 - Math.pow(1 - u, 1.62);
  const f = -1.04 + 4.6 * u + 0.5 * u * u;
  const yaw = -0.084 * (1 - p) + 0.024 * Math.sin(Math.PI * p);
  const pitch = 0.169 + 0.29 * (1 - p);
  // Once browser viewers have the camera, the standalone loop gets a
  // different last beat. Fly through the ring and find the opening pupil.
  const run = linear ? Math.max(0, Math.min(1, (t - 16.42) / 2.55)) : 0;
  const rush = run * run * (3 - 2 * run);
  const look = Math.min(1, run * 1.54);
  const tilt = look * look * (3 - 2 * look);
  lens.u.burst.value = 0.36 * (1 - p) ** 3;
  lens.draw(
    f,
    -0.31 * (1 - p) + 0.13 * tilt - 0.56 * Math.sin(Math.PI * 2 * run) * run * (1 - run),
    1.79 + 1.72 * (1 - p) + 1.16 * rush - 0.69 * Math.sin(Math.PI * run) ** 2,
    9.4 + 6.44 * (1 - p) - 24.16 * rush,
    yaw * (1 - tilt),
    pitch * (1 - tilt) + 0.086 * tilt,
    -0.067 * (1 - p) + 0.115 * Math.sin(Math.PI * run * 2) * Math.sin(Math.PI * run),
  );
  return f;
}
export const lastTime = 4.06;
