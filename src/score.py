"""An original 19.2 s score, Foley and voice mix. Generates the performance track too."""

from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
SR = 48000
FPS = 30
DURATION = 19.2
SAMPLES = round(SR * DURATION)
TAU = 2 * np.pi
BEAT = 6.3 / 12
CUES = [
    (0.03, "thumb"),
    (1.755, "time"),
    (9.93, "hello"),
    (12.64, "score"),
    (14.65, "wait"),
    (15.46, "mute"),
    (17.19, "again"),
]


def make_mix():
    WORK.mkdir(exist_ok=True)
    rng = np.random.default_rng(7311)
    music, fx, dialogue, wet = np.zeros((4, SAMPLES, 2))

    def times(length):
        return np.arange(round(SR * length)) / SR

    def hz(note):
        return 440 * 2 ** ((note - 69) / 12.0)

    def attack(t, d):
        return 1.0 - np.exp(-t / d)

    def smooth(t):
        return 0.5 - 0.5 * np.cos(np.pi * np.clip(t, 0, 1))

    def add(x, start, vol, pan=0, room=0.17, source=music):
        idx = round(start * SR)
        a, b = max(0, idx), min(idx + len(x), SAMPLES)
        if a >= b:
            return
        y = x[a - idx : b - idx]
        if y.ndim == 1:
            y = y[:, None]
        y = y * vol * np.sqrt([1 - pan, 1 + pan])
        source[a:b] += y
        wet[a:b] += y * room

    def filter_audio(x, fc, btype="lowpass", order=2):
        return signal.sosfilt(
            signal.butter(order, fc, btype, fs=SR, output="sos"), x, axis=0
        )

    def glass(start, note, gain, pan=0, decay=1.7):
        t = times(decay * 2)
        # Bent upper partial on a hard onset, followed by a long, soft pair of beats.
        phase = TAU * hz(note) * t
        voice = sum(
            np.sin(phase * h + np.exp(-t * 22) * 0.61 * np.sin(phase * 3.01))
            * level
            * np.exp(-t * (3 / decay + fall))
            for h, level, fall in [
                (1.0, 1.0, 0),
                (1.003, 0.35, 0),
                (2.003, 0.33, 3),
                (3.987, 0.1, 5),
                (5.12, 0.046, 12),
            ]
        )
        add(voice * attack(t, 0.002), start, gain, pan, 0.58)

    def swell(start, notes, duration, gain, sharp=0.3):
        t = times(duration)
        env = smooth(t / sharp) * smooth((duration - t) / 0.6)
        for j, note in enumerate(notes):
            for side in (-1, 1):
                v = 0.0
                for spread in (-0.004, 0.0006, 0.0051):
                    phase = rng.random() * TAU
                    ph = (
                        TAU * hz(note) * t * (1 + spread + 0.0016 * side)
                        + phase
                        + 0.22 * np.sin(28 * t + phase)
                    )
                    v += (
                        np.sin(ph)
                        + 0.38 * np.sin(ph * 2.001)
                        + 0.17 * np.sin(ph * 3)
                        + 0.079 * np.sin(ph * 4.006)
                        + 0.029 * np.sin(ph * 6)
                    )
                add(v * env, start + 0.012 * j, gain / 3, side * 0.69, 0.28)

    def drum(start, note, vol):
        t = times(1.64)
        phase = TAU * (t * hz(note) + 1.65 * attack(t, 0.019) + 0.6 * attack(t, 0.16))
        a = np.sin(phase) + 0.34 * np.sin(phase * 2) + 0.1 * np.sin(phase * 3)
        a += filter_audio(rng.normal(size=len(t)), 2400) * 0.62 * np.exp(-t * 46)
        add(
            np.tanh(1.34 * a) * np.exp(-t * 3.25) * attack(t, 0.0018),
            start,
            vol,
            0,
            0.085,
        )

    def wind(peak, length, fall, gain, cutoff, pan=0, source=music):
        t = times(length + fall)
        env = np.exp(-np.abs((t - length) / np.where(t < length, length, fall)) * 4)
        x = filter_audio(rng.normal(size=(len(t), 2)), [200, cutoff], "bandpass")
        add(x * env[:, None], peak - length, gain, pan, 0.32, source)

    def tap(start, freq, amp=0.08):
        t = times(0.073)
        v = (
            np.sin(TAU * freq * t + 0.45 * np.sin(TAU * t * freq * 1.9))
            + rng.normal(size=len(t)) * 0.17
        )
        add(v * np.exp(-t * 90) * attack(t, 0.001), start, amp, room=0.29, source=fx)

    # A near-whisper, then twelve beats exactly between the timer's first and last frame.
    swell(-0.32, [38, 50, 57, 64, 69], 4.53, 0.017, 0.66)
    glass(0.021, 81, 0.052, -0.26)
    glass(0.476, 76, 0.033, 0.42)
    glass(1.55, 69, 0.065, -0.15)
    wind(0.16, 0.21, 0.57, 0.16, 1500, 0.32, fx)
    tap(0.088, 670)
    for j in range(3):
        tap(2.08 + 0.51 * j, 1020 + 180 * j, 0.058)
    wind(3.61, 1.73, 1.08, 0.38, 4900)
    t = times(1.33)
    add(
        np.sin(TAU * (92 * t + 245 * t * t))
        * smooth(t / 1.31) ** 3
        * smooth((1.34 - t) / 0.105),
        2.28,
        0.038,
        -0.27,
        0.41,
    )
    # D minor add9, B-flat major 7, G minor 9, then up into F add9.
    parts = [
        (26, [50, 57, 62, 64, 65], [74, 81, 86, 88, 89, 88, 81, 77]),
        (22, [46, 53, 57, 62, 65], [77, 81, 86, 89, 93, 89, 86, 81]),
        (31, [43, 50, 57, 58, 62], [79, 81, 82, 86, 89, 93, 94, 96]),
        (29, [41, 48, 57, 60, 67], [93, 88, 84, 81, 79, 81, 84, 88]),
        (24, [48, 55, 60, 62, 65], [79, 84, 88, 91, 96, 93, 91, 88]),
    ]
    for j, (root, chord, arp) in enumerate(parts):
        base = 3.6 + j * 4 * BEAT
        swell(base - 0.063, chord, 2.92, 0.041, 0.21)
        swell(base - 0.02, [root, root + 12, root + 19], 2.56, 0.049, 0.09)
        drum(base, root + 0.0, 0.31 if j in [0, 2, 3] else 0.205)
        drum(base + 2.50 * BEAT, root + 12, 0.121)
        if j == 2:
            drum(base + 3.25 * BEAT, 38, 0.155)
        for n, key in enumerate(arp):
            glass(
                base + n * BEAT / 2,
                key,
                0.055 if n % 2 == 0 else 0.029,
                0.53 * np.sin(n * 1.3 + j),
                1.0,
            )
            glass(
                base + 0.197 + n * BEAT / 2,
                key - 12,
                0.016,
                -0.74 * np.sin(n * 1.3 + j),
                0.56,
            )
        for n in range(4):
            time = base + n * BEAT
            if j < 3:
                tap(time, 1500 - 32 * n, 0.045)
            if n % 2 == 1:
                wind(time, 0.094, 0.33, 0.092, 9100, (-1) ** j * 0.26)
    for j, note in enumerate((62, 69, 74, 77, 81, 86)):
        glass(5.43 + 0.064 * j, note, 0.037, -0.75 + 0.25 * j, 0.86)
    wind(5.649, 0.764, 0.58, 0.245, 9900)
    wind(7.71, 1.16, 0.62, 0.274, 6400)
    wind(9.893, 1.52, 1.24, 0.372, 4800)
    wind(14.17, 0.34, 0.36, 0.167, 8800)
    glass(9.9, 77, 0.097, 0.21, 2.68)
    glass(10.425, 72, 0.063, -0.31, 2.18)
    glass(12.0, 76, 0.089, 0.15, 2.09)
    glass(14.1, 81, 0.14, -0.02, 1.56)
    drum(14.1, 29, 0.28)
    # Short bright room, explicitly synthesized. Only the score goes through the brake.
    rt = times(2.89)
    for side in [0, 1]:
        ir = (
            filter_audio(rng.normal(size=len(rt)), [160, 6500], "bandpass")
            * np.exp(-rt * 2.63)
            * attack(rt, 0.024)
        )
        ir[:1200] = 0
        ir /= np.linalg.norm(ir)
        music[:, side] += signal.fftconvolve(wet[:, side], ir)[:SAMPLES] * 0.63
    t = times(DURATION)
    music = filter_audio(music, 26, "highpass")
    stretch = np.maximum(0, t - 14.253)
    read = t - stretch + 0.115 * (1 - np.exp(-stretch / 0.115))
    for side in range(2):
        music[:, side] = np.interp(read, t, music[:, side])
    music *= smooth((14.52 - t) / 0.085)[:, None]
    tap(14.485, 336, 0.103)
    tap(14.529, 189, 0.068)
    wind(14.398, 0.083, 0.134, 0.127, 7300, -0.2, fx)
    # A two-note wink, then the tape runs back into the start.
    for cue, frequency in [(18.03, 1340), (18.093, 2020)]:
        tap(cue, frequency, 0.039)
    wind(18.99, 0.54, 0.3, 0.185, 5430, 0.2, fx)
    tr = times(0.52)
    add(
        np.sin(TAU * (660 * tr - 555 * tr * tr)) * np.sin(np.pi * tr / 0.52) ** 3,
        18.67,
        0.047,
        0.1,
        0,
        fx,
    )
    # Close, dry dialogue, with a very short stereo tail on the introductions.
    for cue, stem in CUES:
        mono, sr = sf.read(ROOT / "assets/voice" / f"{stem}.wav")
        v = signal.resample_poly(mono, SR, sr)
        v = filter_audio(v, 87, "highpass")
        v += 0.11 * filter_audio(v, [2300, 4600], "bandpass")
        rms = np.sqrt(np.maximum(1e-7, ndimage.uniform_filter1d(v * v, 2304)))
        v *= np.minimum(2.2, (0.117 / rms) ** 0.51)
        v *= 0.113 / np.sqrt(np.mean(v**2))
        v = np.tanh(1.31 * v)
        add(v, cue, 1.0, 0, 0, dialogue)
        if cue < 14.51:
            add(v, cue + 0.060, 0.068, -0.68, 0, dialogue)
            add(v, cue + 0.095, 0.041, 0.59, 0, dialogue)
    env = np.sqrt(np.maximum(1e-8, ndimage.uniform_filter1d(dialogue[:, 0] ** 2, 2250)))
    env = ndimage.uniform_filter1d(np.clip((env - 0.008) * 8.0, 0, 1), 3800)
    duck = ndimage.uniform_filter1d(ndimage.maximum_filter1d(env, 6500), 8640)
    music *= 1.0 - 0.53 * duck[:, None]
    master = np.tanh(1.32 * (music + fx + dialogue))
    master *= 0.728 / np.max(abs(master))
    master *= smooth((DURATION - t) / 0.019)[:, None] * smooth(t / 0.014)[:, None]
    sf.write(WORK / "mix.wav", master, SR, subtype="PCM_24")
    # Sampled jaw aperture and musical energy for the 3D performance.
    n = round(FPS * DURATION)
    music_rms = np.sqrt(np.mean(music.reshape(n, -1) ** 2, axis=1))
    vowels = filter_audio(dialogue[:, 0], [190, 1170], "bandpass")
    rms = np.sqrt(np.mean(vowels.reshape(n, -1) ** 2, 1))
    jaw = ndimage.gaussian_filter1d(np.clip((rms - 0.027) * 4.5, 0, 1), 0.674)
    jaw = 0.88 * jaw + 0.12 * np.roll(jaw, -1)
    data = np.column_stack((np.clip(jaw * 0.89, 0, 1), np.clip(music_rms * 7.0, 0, 1)))
    data.astype("<f4").tofile(WORK / "performance.bin")
    print(f"{SAMPLES:,} stereo samples | {n} facial and music cues")


if __name__ == "__main__":
    make_mix()
