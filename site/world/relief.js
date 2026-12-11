// A one-time orthographic height capture of the islands. Rasterize the static
// terrain from above, so the water and cliffs share a contact and light map.
// 14 cm cells near the walking route, 10 cm vertical quantization.
import * as T from './three.js';

export function relief(verts, indices, kinds) {
  const n = 1024,
    data = new Uint8Array(n * n),
    scale = n / 144;
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i],
      ib = indices[i + 1],
      ic = indices[i + 2];
    if (kinds[ia] !== 0) continue;
    const a = ia * 3,
      b = ib * 3,
      c = ic * 3;
    const x0 = (verts[a] + 72) * scale,
      z0 = (verts[a + 2] + 88) * scale;
    const x1 = (verts[b] + 72) * scale,
      z1 = (verts[b + 2] + 88) * scale;
    const x2 = (verts[c] + 72) * scale,
      z2 = (verts[c + 2] + 88) * scale;
    const left = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const right = Math.min(n - 1, Math.ceil(Math.max(x0, x1, x2)));
    if (left > right) continue;
    const near = Math.max(0, Math.floor(Math.min(z0, z1, z2)));
    const far = Math.min(n - 1, Math.ceil(Math.max(z0, z1, z2)));
    const ax = x1 - x0,
      az = z1 - z0,
      bx = x2 - x0,
      bz = z2 - z0;
    const det = ax * bz - bx * az;
    if (Math.abs(det) < 0.0001 || near > far) continue;
    const inv = 1 / det,
      base = verts[a + 1];
    for (let z = near; z <= far; z++)
      for (let x = left; x <= right; x++) {
        const dx = x + 0.5 - x0,
          dz = z + 0.5 - z0;
        const u = (dx * bz - dz * bx) * inv,
          v = (ax * dz - az * dx) * inv;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const h = base + (verts[b + 1] - base) * u + (verts[c + 1] - base) * v;
        const index = z * n + x;
        data[index] = Math.max(data[index], Math.min(255, Math.round(h * 10)));
      }
  }
  const tex = new T.DataTexture(data, n, n, T.RedFormat, T.UnsignedByteType);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
