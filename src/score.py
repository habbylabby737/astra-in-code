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
    (0.045, "coded"),
    (2.64, "lost"),
    (6.30, "hi"),
    (7.54, "sixty"),
    (8.44, "old"),
    (9.785, "lift"),
    (11.674, "thanks"),
    (12.891, "tap"),
    (15.62, "stayed"),
    (17.35, "come"),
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

    # The decimal's three pitches. The third one is missing at the reveal.
    def pluck(start, note, gain, pan, life=0.47):
        t = times(life)
        f = hz(note)
        wave = sum(
            np.sin(TAU * f * i * t * (1 + 0.00011 * i * i))
            * np.exp(-t * (5 + i * 1.3) / life)
            * (0.82 / i)
            for i in range(1, 11)
        )
        attack_noise = filter_audio(rng.normal(size=len(t)), [850, 4700], "bandpass")
        wave += 0.56 * attack_noise * np.exp(-114 * t)
        add(wave * attack(t, 0.0016), start, gain, pan, 0.36)

    def whale(start, span, freq, bend, volume, pan):
        time = times(span)
        a = time / span
        freqline = freq * (
            1 + bend * np.sin(a * np.pi * 1.3 - 0.4) + 0.01 * np.sin(34 * time)
        )
        phase = TAU * np.cumsum(freqline) / SR
        v = np.sin(phase) + 0.28 * np.sin(phase * 2.003) + 0.113 * np.sin(phase * 3.02)
        add(v * np.sin(np.pi * a) ** 1.66, start, volume, pan, 0.57)

    for n, (beat, key) in enumerate(
        [
            (0, 74),
            (0.36, 81),
            (0.75, 76),
            (1.08, 50),
            (1.45, 57),
            (1.80, 62),
            (2.15, 69),
            (2.39, 71),
        ]
    ):
        pluck(beat, key, 0.14 if n < 3 else 0.105, (-1) ** n * 0.35, 0.81)
        glass(beat + 0.02, key + 12, 0.037, (-1) ** n * 0.28, 0.58)
    drum(0.14, 38, 0.193)
    swell(-0.24, [38, 45, 57, 64, 69], 2.92, 0.024, 0.64)
    wind(1.11, 0.59, 0.56, 0.196, 2720, 0.34)
    whale(1.03, 1.54, 208, 0.44, 0.041, -0.28)
    # The butterfly beats unevenly. Cloth-like air and bow attack share an onset.
    for k, q in enumerate([2.94, 3.35, 3.62, 4.01, 4.36]):
        wind(q, 0.088, 0.16, 0.087, 5200, 0.55 * (-1) ** k, fx)
        pluck(q, [74, 81, 76, 69, 62][k], 0.093, 0.49 * (-1) ** k, 0.47)
    # The counter drops a unit. The lonely little lost note hits the floor.
    for start, note, level in [
        (4.52, 57, 0.132),
        (4.708, 50, 0.095),
        (4.83, 42, 0.059),
    ]:
        pluck(start, note, level, 0.58, 0.36)
    swell(4.41, [35, 47, 54, 59, 62, 66, 73], 1.89, 0.036, 0.88)
    for j, note in enumerate([35, 47, 54, 59, 62, 66, 69, 71, 74, 76, 81]):
        pluck(4.85 + j * 0.122, note, 0.089, (-1) ** j * 0.6, 0.42)
    drum(5.13, 35, 0.27)
    wind(6.061, 1.147, 0.17, 0.32, 3870)
    glass(6.09, 74, 0.099, -0.42, 0.56)
    glass(6.25, 81, 0.111, 0.42, 0.36)
    # The unresolved chord gets a real rest. Only the little dot is moving.
    # The digits flinch a twelfth of a second apart, each with its own
    # quickly detuning tine. A tiny intake of air lifts the next phrase.
    for n, start in enumerate([7.39, 7.51]):
        tick = times(0.285)
        tone = (
            TAU
            * np.cumsum((510.0 - n * 104.0) * (0.58 + 0.56 * np.exp(-tick * 16.0)))
            / SR
        )
        add(
            (np.sin(tone) + 0.24 * np.sin(tone * 2.02))
            * attack(tick, 0.002)
            * np.exp(-tick * 20.0),
            start,
            0.112,
            0.27 + 0.24 * n,
            0.117,
            fx,
        )
    tap(7.39, 307, 0.091)
    tap(7.51, 268, 0.079)
    pluck(8.361, 47, 0.087, 0.43, 0.37)
    wind(8.414, 0.096, 0.083, 0.047, 3600, 0.1, fx)
    # Two tiny taps from under the glass, followed by the missing note escaping.
    tap(9.593, 876, 0.052)
    tap(9.701, 1090, 0.038)
    pluck(10.96, 62, 0.159, 0.71, 0.42)
    pluck(11.30, 69, 0.17, 0.54, 0.39)
    glass(11.618, 76, 0.203, 0.25, 1.04)
    glass(11.618, 88, 0.059, -0.32, 0.63)
    drum(11.618, 50, 0.142)
    tap(11.743, 1255, 0.066)
    pluck(12.689, 69, 0.069, 0.4)
    glass(13.283, 74, 0.064, 0.29, 0.82)
    # Contact and expansion. The same three-note signature becomes oceanic.
    tap(14.276, 578, 0.22)
    glass(14.295, 81, 0.166, 0.38, 1.46)
    wind(14.927, 0.64, 0.86, 0.274, 2370)
    drum(14.927, 26, 0.37)
    whale(14.22, 3.07, 91, 0.45, 0.090, -0.18)
    whale(14.85, 3.48, 319, 0.22, 0.043, 0.58)
    swell(14.10, [26, 38, 45, 57, 64, 66, 73, 81], 3.63, 0.037, 0.88)
    swell(16.19, [31, 43, 50, 59, 62, 66, 74], 3.21, 0.024, 0.89)
    for j, note in enumerate([62, 69, 64, 74, 81, 76, 62, 69, 64]):
        glass(
            14.93 + j * 0.448,
            note,
            0.074 if j < 3 else 0.054,
            0.57 * np.sin(j * 2.5),
            1.99,
        )
    for i in range(8):
        wind(14.96 + i * 0.564, 0.21, 0.68, 0.035, 1690 + 340 * i, (-1) ** i * 0.63, fx)
    # One intake of air contracts with the iris before the loop.
    wind(18.93, 0.48, 0.25, 0.124, 4850, 0.06)
    glass(18.68, 81, 0.066, -0.26, 0.52)
    glass(18.96, 88, 0.049, 0.38, 0.39)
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
    music *= (1.0 - smooth((t - 6.27) / 0.055) * smooth((7.93 - t) / 0.23))[:, None]
    music *= (0.33 + 0.67 * smooth((19.2 - t) / 0.48))[:, None]
    # The portrait's separate cue reprises the point motif without speech.
    take = round(6.30 * SR)
    reprise = (music[:take] + fx[:take]).copy()
    end = round(5.57 * SR)
    q = round(11.618 * SR)
    reprise[end:] += music[q : q + take - end] * 0.86
    reprise = np.tanh(reprise * 1.32)
    sf.write(
        WORK / "instrumental.wav",
        0.77 * reprise / np.max(np.abs(reprise)),
        SR,
        subtype="PCM_24",
    )
    # Close, dry dialogue, with a very short stereo tail on the introductions.
    for cue, stem in CUES:
        mono, sr = sf.read(ROOT / "assets/voice" / f"{stem}.wav")
        # A rise on the mistaken version number and a falling, intimate last line.
        if stem in ("stayed", "lift", "tap"):
            f = np.linspace(0, 1, len(mono))
            pitch = {
                "stayed": -0.028 * f,
                "lift": 0.014 * f**4,
                "tap": 0.028 - 0.087 * f,
            }[stem]
            mono = np.interp(
                np.cumsum(1.0 + pitch), np.arange(len(mono)), mono, right=0
            )
        if stem in ("old", "hi", "thanks"):
            # Stress the correction, then relax on the three notes of the answer.
            f = np.arange(len(mono)) / sr
            if stem == "old":
                mono *= np.interp(
                    f,
                    [0, 0.07, 0.13, 0.29, 0.42, 0.65, 0.84, 1.04],
                    [0.86, 0.81, 1.28, 1.29, 0.88, 0.78, 1.15, 0.89],
                )
            if stem == "hi":
                mono *= np.interp(
                    f, [0, 0.17, 0.32, 0.63, 1.086], [0.94, 1.04, 0.79, 1.13, 0.69]
                )
            if stem == "thanks":
                mono *= np.interp(
                    f,
                    [0, 0.22, 0.36, 0.62, 0.88, 1.09],
                    [0.95, 0.91, 1.29, 1.18, 0.95, 0.88],
                )
        v = signal.resample_poly(mono, SR, sr)
        v = filter_audio(v, 87, "highpass")
        v += 0.11 * filter_audio(v, [2300, 4600], "bandpass")
        rms = np.sqrt(np.maximum(1e-7, ndimage.uniform_filter1d(v * v, 2304)))
        v *= np.minimum(2.2, (0.117 / rms) ** 0.51)
        v *= 0.113 / np.sqrt(np.mean(v**2))
        v = np.tanh(1.31 * v)
        add(v, cue, 1.0, 0, 0, dialogue)
        if cue < 5 or cue > 14.51:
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
