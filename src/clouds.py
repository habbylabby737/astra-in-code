"""Bake visible 3D splats for the much lighter, interactive WebGL performance."""

import os
import subprocess
from pathlib import Path

import numpy as np

BASE = Path(__file__).resolve().parents[1]
SIZE = 100000


def unique_sample(key, frame):
    rng = np.random.default_rng(frame + 399)
    raw = subprocess.check_output(
        ["work/render", "1080", str(frame), str(frame + 1), "1", "0"],
        env={**os.environ, "ASTRA_CLOUD": "1"},
    )
    m = np.frombuffer(raw, "<f4").reshape(-1, 8)
    rgb = m[:, 4:7]
    energy = rgb.max(1)
    # Importance sample: keep low-intensity surfaces and bright stars.
    prob = (np.minimum(energy, 1) ** 0.72) * np.minimum(1.65, m[:, 7] + 0.52)
    prob = prob.astype("d") / prob.sum(dtype="d")
    ix = rng.choice(len(m), SIZE, replace=False, p=prob)
    p = m[ix, :3].copy()
    p[:, 0] = (p[:, 0] - 540) / 540
    p[:, 1] = (675 - p[:, 1]) / 540 - 0.09
    p[:, 2] = p[:, 2] * 0.53
    if key == "astra":
        p[:, 1] -= 0.045
        p[:, 2] -= 0.16
    c = rgb[ix]
    c = np.sqrt(c / (energy[ix, None] + 1e-6)) * np.clip(
        (energy[ix, None] ** 0.18) * 0.82, 0.235, 1.0
    )
    # Morton-like polar ordering gives sweeping curves on transitions.
    r = np.hypot(p[:, 0], p[:, 1])
    order = np.argsort(
        180.0 * np.floor(np.arctan2(p[:, 1], p[:, 0]) * 60)
        + 80.0 * r
        + rng.random(SIZE) * 1.6
    )
    p = p[order]
    c = c[order]
    v = np.empty((SIZE, 8), dtype="uint8")
    v[:, :4] = (
        np.clip((p[:, :2] + 1.5) * 21845, 0, 65535).round().astype("<u2").view("u1")
    )
    v[:, 4] = np.clip(p[:, 2] * 78 + 127.5, 0, 255).round()
    v[:, 5:] = np.clip(c * 255, 0, 255).round()
    v.tofile(BASE / "site/clouds" / f"{key}.bin")
    print(key, len(m), len(v), np.mean(c, axis=0), flush=True)


if __name__ == "__main__":
    os.chdir(BASE)
    (BASE / "site/clouds").mkdir(parents=True, exist_ok=True)
    for name, f in [("astra", 192), ("iris", 7), ("galaxy", 58), ("butterfly", 104)]:
        unique_sample(name, f)
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-ss",
            "0",
            "-i",
            "work/instrumental.wav",
            "-t",
            "6.3",
            "-af",
            "afade=t=in:d=0.03,afade=t=out:st=5.93:d=0.37",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-f",
            "adts",
            "site/score.aac",
        ],
        check=True,
    )
