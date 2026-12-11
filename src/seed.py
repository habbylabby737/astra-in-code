"""Uniform surface sampling, with extra density in the features of the face."""

from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
COUNT = 3_520_000


def seed():
    data = np.load(ROOT / "assets/head.npz")
    pos, normal, faces = [data[k] for k in ("pos", "normal", "faces")]
    tri = pos[faces]
    cen = tri.mean(axis=1)
    a, b, c = tri.transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    weight = area * (0.13 + 0.87 * np.clip((cen[:, 2] + 0.42) * 1.4, 0, 1))
    weight *= 0.22 + 0.78 * np.clip((cen[:, 1] + 2.21) * 1.8, 0, 1)
    weight *= 1 + 1.62 * np.exp(-2.8 * (cen[:, 1] + 0.14) ** 2) * np.maximum(
        0.0, cen[:, 2]
    )
    cdf = np.cumsum(weight, dtype="f8")
    cdf /= cdf[-1]
    out = ROOT / "work/head.bin"
    out.parent.mkdir(exist_ok=True)
    rng = np.random.default_rng(631126)
    with out.open("wb") as file:
        for batch in range(0, COUNT, 160000):
            count = min(160000, COUNT - batch)
            fi = faces[np.searchsorted(cdf, rng.random(count))]
            s, t = rng.random((2, count), dtype="f")
            s = np.sqrt(s)
            w = np.stack((1 - s, s * (1 - t), s * t), axis=1)
            p = np.einsum("ij,ijk->ik", w, pos[fi])
            n = np.einsum("ij,ijk->ik", w, normal[fi])
            n /= np.maximum(0.001, np.linalg.norm(n, axis=1)[:, None])
            # A slight smile and a lift to the outer corners of the eyes.
            x, y, z = p.T
            mask = np.clip((z - 0.45) * 4, 0, 1)
            y += (
                0.046
                * mask
                * np.exp(-(((np.abs(x) - 0.27) / 0.13) ** 2) - ((y + 0.65) / 0.18) ** 2)
            )
            y += (
                0.026
                * mask
                * np.exp(-(((np.abs(x) - 0.47) / 0.12) ** 2) - (y / 0.13) ** 2)
            )
            p[:, 0] *= 1 - 0.046 * mask * np.exp(-(((y + 0.8) / 0.38) ** 2))
            np.hstack((p, n)).astype("<f4").tofile(file)
    assert out.stat().st_size == COUNT * 24
    print(
        f"{COUNT:,} points on the head. The other {6_300_000 - COUNT:,} are procedural."
    )


if __name__ == "__main__":
    seed()
