"""The Fourth Note. Multitrack synthesis at 48 kHz. Run from the project root."""

import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import ndimage, signal

from voice import script

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
SR = 48000
FPS = 30
DURATION = 63
SAMPLES = round(SR * DURATION)
TAU = 2 * np.pi
CUES = [(start, key) for start, end, key, textSpeed, text in script]


def make_mix(*, stems=False):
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

    def whale(start, span, freq, bend, volume, pan):
        time = times(span)
        a = time / span
        freqline = freq * (
            1 + bend * np.sin(a * np.pi * 1.3 - 0.4) + 0.01 * np.sin(34 * time)
        )
        phase = TAU * np.cumsum(freqline) / SR
        v = np.sin(phase) + 0.28 * np.sin(phase * 2.003) + 0.113 * np.sin(phase * 3.02)
        add(v * np.sin(np.pi * a) ** 1.66, start, volume, pan, 0.57)

    def keystrike(at, n, amp, pan, distant=False, solo=False):
        # The ocean has a different embouchure. Pitch settles from below and
        # the harmonic series opens as the sound travels towards the viewer.
        length = 4.45 if solo else 2.53
        t = times(length)
        f = hz(n)
        airy = filter_audio(rng.normal(size=len(t)), [260, 1930], "bandpass")
        if distant:
            cycle = f * t - f * 0.043 * (1 - np.exp(-t * 3.3)) * (
                0.32 if solo else 0.11
            )
            phase = TAU * cycle + 0.038 * np.sin(t * 23) + 0.08 * np.sin(t * 5)
            env = attack(t, 0.107 if solo else 0.052) * np.exp(
                -t * (0.884 if solo else 1.76)
            )
            body = (
                np.sin(phase)
                + 0.6 * np.sin(0.4998 * phase)
                + (0.38 if solo else 0.78) * np.sin(2.001 * phase)
                + (0.144 if solo else 0.39) * np.sin(2.99 * phase)
                + (0.034 if solo else 0.27) * np.sin(4.003 * phase)
                + 0.1 * airy
            ) * env
            body += 0.29 * np.sin(phase * 1.004) * env
            add(body, at, amp, pan, 0.92)
        else:
            phase = TAU * f * t
            body = np.zeros_like(t)
            for i, level, fall in [
                (1, 0.86, 2.63),
                (1.001, 0.46, 3.3),
                (2.002, 0.87, 3.57),
                (2.991, 0.472, 4.7),
                (4.011, 0.39, 5.6),
                (5.428, 0.16, 10.4),
                (7.96, 0.105, 12.5),
                (9.22, 0.049, 13.0),
            ]:
                body += level * np.sin(phase * i) * np.exp(-t * fall)
            body += 0.66 * np.sin(phase * 0.5) * np.exp(-t * 6.0)
            body += airy * 0.32 * np.exp(-t * 47.0)
            add(body * attack(t, 0.004), at, amp, pan, 0.72)
            release(at - 0.038, 0.42 * amp, pan)

    def release(at, gain, pan):
        t = times(0.53)
        for offset, level in [(0.0, 1.0), (0.053, 0.48), (0.118, 0.211)]:
            knock = filter_audio(rng.normal(size=len(t)), [420.0, 5960.0], "bandpass")
            wood = sum(
                np.sin(TAU * q * t) * np.exp(-t * r) * a
                for q, r, a in [
                    (84, 36, 1.4),
                    (193, 46, 0.682),
                    (468, 65, 0.37),
                    (1351, 68, 0.215),
                    (2839, 88, 0.127),
                ]
            )
            add(
                (wood + 2.8 * knock * np.exp(-t * 94)) * attack(t, 0.0008),
                at + offset,
                gain * level,
                pan,
                0.36,
                fx,
            )

    def felt(at, n, amp, pan, hold):
        t = times(hold)
        p = TAU * hz(n) * t
        v = np.zeros_like(t)
        for k in range(1, 11):
            phase = p * k * np.sqrt(1 + 0.000145 * k * k)
            v += (
                (np.sin(phase) + 0.44 * np.sin(phase * 1.0013 + 0.4))
                * (1.0 / k**1.45)
                * np.exp(-t * (0.92 + 0.237 * k))
            )
        v += (
            0.49
            * filter_audio(rng.normal(size=len(t)), [230, 2100], "bandpass")
            * np.exp(-64 * t)
        )
        add(v * attack(t, 0.006) * smooth((hold - t) / 0.31), at, amp, pan, 0.64)

    # Wind hitting the tower. Diffuse surf in slow overlapping swells.
    t = times(DURATION)
    squall = (0.89 + 0.11 * np.sin(t * 1.18)) * (
        1 - smooth((t - 24.58) / 1.84)
    ) + 0.12 * smooth((t - 31.0) / 3.0)
    for side in [-1, 1]:
        gusts = filter_audio(rng.normal(size=len(t)), [49, 350], "bandpass")
        surf = filter_audio(rng.normal(size=len(t)), [385, 2800], "bandpass")
        rain = filter_audio(rng.normal(size=len(t)), [1540, 8900], "bandpass")
        a = 0.5 + 0.5 * np.sin(1.09 * t + 0.42 * side + 0.65 * np.cos(t * 0.711))
        wash = gusts * (0.141 + 0.087 * a) + surf * (0.018 + 0.018 * a) + rain * 0.008
        add(wash * squall, 0, 1, side, 0.024, fx)
        for j in range(186):
            start = rng.uniform(0, 25.06)
            ramp = times(0.15)
            wetwood = filter_audio(
                rng.normal(size=len(ramp)), [935.0, 4412.0], "bandpass"
            )
            add(
                wetwood * np.exp(-ramp * 134) * attack(ramp, 0.001),
                start,
                rng.uniform(0.009, 0.063),
                rng.uniform(-1, 1),
                0.24,
                fx,
            )
    # The same three attacks. A fourth starts once just as she cuts back in.
    for j, at in enumerate([4, 10.77, 17.14, 23.08]):
        for k, n in enumerate([50, 57, 52]):
            keystrike(
                at + [0, 0.86, 1.88][k],
                n,
                [0.124, 0.133, 0.116, (0.138, 0.107, 0.088)[k]][j],
                [-0.28, -0.07, 0.12][k],
            )
    for j, at in enumerate([7.17, 13.96, 26.48]):
        for k, n in enumerate([50, 57, 52]):
            keystrike(
                at + [0, 0.86, 1.88][k],
                n,
                [0.123, 0.119, 0.126][j],
                0.29 - 0.18 * k,
                True,
            )
    for at in [16.71]:
        p = times(0.47)
        voice = TAU * hz(66) * (p - 0.047 * (1 - np.exp(-p * 3.3)))
        add(
            (np.sin(voice) + 0.58 * np.sin(voice * 0.5) + 0.34 * np.sin(voice * 2.001))
            * attack(p, 0.153)
            * smooth((0.466 - p) / 0.068),
            at,
            0.083,
            0.33,
            0.06,
        )
    release(25.33, 0.068, -0.16)
    release(25.52, 0.046, -0.23)
    wind(25.51, 0.129, 0.48, 0.07, 1370, 0.13, fx)
    keystrike(30.46, 66, 0.177, 0.14, True, True)
    # Held-open fifths. The third is withheld until the stranger supplies it.
    swell(-1.85, [26, 38, 45, 52], 6.6, 0.016, 2.44)
    swell(5.43, [33, 45, 50, 52], 4.94, 0.011, 1.9)
    swell(10.3, [26, 38, 45, 52, 59], 7.62, 0.011, 1.85)
    swell(16.73, [33, 40, 47, 52, 59, 62], 4.84, 0.014, 1.71)
    swell(20.83, [26, 38, 45, 52, 57], 4.56, 0.016, 1.81)
    felt(19.008, 59, 0.061, -0.4, 3.1)
    felt(20.77, 52, 0.061, 0.39, 3.4)
    whale(29.59, 4.34, 69, 0.31, 0.052, -0.32)
    whale(41.25, 2.63, 161, -0.236, 0.075, -0.327)
    whale(42.59, 1.85, 204, 0.16, 0.053, 0.184)
    # A very low bow emerges from the breath of the answer.
    swell(30.54, [26, 38, 45, 50, 57, 66], 6.97, 0.015, 2.45)
    wind(36.21, 3.42, 1.39, 0.144, 2350, -0.15, fx)
    whale(32.76, 6.37, 144, 0.36, 0.078, 0.64)
    # The held note returns in the rising call of the creature.
    whale(34.61, 3.24, hz(54), 0.17, 0.081, -0.25)
    whale(34.88, 2.56, hz(66), 0.183, 0.038, -0.18)
    whale(34.84, 4.66, 79, 0.29, 0.069, -0.14)
    keystrike(55.67, 66, 0.109, -0.29, True, True)
    # At first light the original interval becomes a line for horns and strings.
    for at, root, notes, span, weight in [
        (35.02, 35, [42, 50, 57, 62, 66, 73], 3.57, 0.026),
        (37.73, 31, [38, 47, 54, 57, 62, 71], 3.51, 0.025),
        (40.09, 33, [40, 45, 52, 57, 62, 69], 4.70, 0.014),
        (43.72, 26, [38, 45, 52, 54, 57, 64, 69], 4.04, 0.022),
        (46.96, 31, [38, 47, 54, 57, 59, 66], 4.04, 0.014),
        (52.28, 35, [42, 50, 57, 61, 62, 66], 3.74, 0.019),
        (54.27, 31, [38, 47, 54, 57, 62, 71, 74], 3.42, 0.011),
        (56.81, 33, [40, 45, 52, 57, 62, 64, 69], 3.48, 0.016),
        (59.51, 26, [38, 45, 50, 54, 57, 64], 3.66, 0.014),
    ]:
        swell(at, [root] + notes, span, weight, 0.97)
        felt(at + 0.39, root + 12, 0.104, -0.04, span)
    for at, pitch in [
        (36.11, 62),
        (36.97, 69),
        (37.99, 64),
        (39.01, 66),
        (40.02, 59),
        (42.91, 57),
        (43.76, 61),
        (44.57, 62),
        (45.41, 69),
        (46.45, 64),
        (47.61, 59),
        (48.75, 57),
        (49.67, 54),
        (53.32, 50),
        (54.48, 62),
        (55.34, 69),
        (56.36, 64),
        (58.79, 66),
        (60.92, 57),
    ]:
        felt(at, pitch, 0.075 if at < 40 else 0.036, np.sin(at * 4) * 0.43, 3.52)
    for at, n, power in [
        (0.12, 26, 0.123),
        (25.37, 30, 0.052),
        (30.55, 26, 0.151),
        (36.09, 23, 0.195),
        (38.33, 31, 0.109),
        (44.52, 26, 0.159),
        (55.49, 31, 0.061),
    ]:
        drum(at, n, power)
    whale(37.2, 3.52, 242, -0.35, 0.081, -0.38)
    whale(43.72, 3.61, 137, 0.37, 0.051, 0.21)
    whale(53.56, 4.25, 120, 0.31, 0.081, -0.42)
    whale(54.14, 4.61, 308, -0.29, 0.034, 0.37)
    wind(44.48, 1.13, 1.83, 0.048, 1210, -0.27, fx)
    wind(55.39, 1.09, 2.94, 0.066, 2360, 0.23, fx)
    # Two breaths at different scales. Air passes the microphone on the first,
    # then catches in the keeper's throat just before her first word.
    wind(37.42, 0.53, 1.84, 0.193, 962, 0.21, fx)
    wind(37.62, 0.49, 0.93, 0.047, 4580, 0.06, fx)
    wind(50.872, 0.44, 0.28, 0.021, 4020, -0.09, fx)
    wind(50.965, 0.21, 0.275, 0.028, 1720, -0.08, fx)
    wind(40.266, 0.222, 0.23, 0.017, 3110, 0.045, fx)
    whale(35.82, 3.05, 69, 0.16, 0.102, 0.284)
    # Asymmetric, decaying impulse responses to suggest an open bay.
    rt = times(4.3)
    for side in [0, 1]:
        ir = (
            filter_audio(rng.normal(size=len(rt)), [110, 4270], "bandpass")
            * np.exp(-rt * 1.93)
            * attack(rt, 0.072)
        )
        ir[:1920] = 0
        ir /= np.linalg.norm(ir)
        music[:, side] += signal.fftconvolve(wet[:, side], ir)[:SAMPLES] * 0.42
    music = filter_audio(music, 26, "highpass")
    music *= (
        0.08 + 0.92 * smooth((30.13 - t) / 1.25) + 0.92 * smooth((t - 30.43) / 0.12)
    )[:, None]
    music *= (1.0 - 0.91 * smooth((t - 50.08) / 0.61) * smooth((52.47 - t) / 0.25))[
        :, None
    ]
    if stems:
        # A listening copy without the dips that make room for dialogue.
        folder = WORK / "stems"
        folder.mkdir(exist_ok=True)
        score = np.tanh(1.59 * music)
        score *= 0.811 / np.max(np.abs(score))
        score *= smooth((DURATION - t) / 0.41)[:, None] * smooth(t / 0.014)[:, None]
        sf.write(folder / "Score.wav", score, SR, subtype="PCM_24")
    # Studio gets the expansion phrase, without narration.
    reprise = music[int(35.6 * SR) : int(41.9 * SR)].copy()
    sf.write(
        WORK / "instrumental.wav",
        0.81 * reprise / np.max(np.abs(reprise)),
        SR,
        subtype="PCM_24",
    )
    for cue, stem in CUES:
        mono, sr = sf.read(ROOT / "assets/voice" / f"{stem}.wav")
        v = signal.resample_poly(mono, SR, sr)
        if stem in ("hi", "last", "oh", "sorry"):
            rate = {"hi": 0.975, "oh": 0.934, "sorry": 0.975, "last": 0.961}[stem]
            v = np.interp(np.arange(0, len(v), rate), np.arange(len(v)), v)
        if stem in ("wait", "last", "sorry"):
            v *= np.interp(
                np.arange(len(v)) / len(v),
                [0.0, 0.31, 0.7, 1.0],
                [0.98, 1.05, 0.88, 0.71],
            )
        if stem == "glass":
            # A small hold for eye contact before the cut back to the bay.
            v = np.insert(v, int(0.421 * SR), np.zeros(int(0.486 * SR)))
        if stem == "hi":
            v *= smooth(times(len(v) / SR) / 0.028)
        if stem == "four":
            v *= 0.24 + 0.76 * smooth(times(len(v) / SR) / 0.085)
        v = filter_audio(v, 79, "highpass")
        rms = np.sqrt(np.maximum(1e-7, ndimage.uniform_filter1d(v * v, 2304)))
        v *= np.minimum(2.2, (0.117 / rms) ** 0.51)
        v *= 0.116 / np.sqrt(np.mean(v**2))
        v = np.tanh(1.33 * v)
        if stem in ("hi", "four", "listen"):
            v -= 0.52 * filter_audio(v, 4950, "highpass")
        # Leave the hesitation and the quiet consonants intact.
        v *= {"last": 0.91, "oh": 0.72, "sorry": 0.88, "hi": 0.826, "listen": 0.82}.get(
            stem, 1.0
        )
        add(v, cue, 1.0, 0, 0.072, dialogue)
        add(v, cue + 0.045, 0.039, -0.68, 0, dialogue)
        add(v, cue + 0.078, 0.032, 0.59, 0, dialogue)
    env = np.sqrt(np.maximum(1e-8, ndimage.uniform_filter1d(dialogue[:, 0] ** 2, 2250)))
    env = ndimage.uniform_filter1d(np.clip((env - 0.008) * 8.0, 0, 1), 3800)
    duck = ndimage.uniform_filter1d(ndimage.maximum_filter1d(env, 6500), 8640)
    music *= 1.0 - 0.41 * duck[:, None]
    if stems:
        # The three stereo buses share the same starting sample. Preserve
        # their relative gains before the final nonlinear mastering stage.
        for name, samples in (
            ("Music", music),
            ("Effects", fx),
            ("Dialogue", dialogue),
        ):
            if not np.isfinite(samples).all() or np.max(np.abs(samples)) >= 1:
                raise ValueError(f"{name} cannot be represented as 24-bit PCM")
            sf.write(folder / f"{name}.wav", samples, SR, subtype="PCM_24")
    master = np.tanh(1.59 * (music + fx + dialogue))
    master *= 0.811 / np.max(abs(master))
    master *= smooth((DURATION - t) / 0.41)[:, None] * smooth(t / 0.014)[:, None]
    sf.write(WORK / "mix.wav", master, SR, subtype="PCM_24")
    n = round(FPS * DURATION)
    music_rms = np.sqrt(np.mean(music.reshape(n, -1) ** 2, axis=1))
    data = np.column_stack((np.zeros(n), np.clip(music_rms * 7.0, 0, 1)))
    data.astype("<f4").tofile(WORK / "performance.bin")
    print(f"{SAMPLES:,} stereo samples | {n} music cues")
    prompts = [
        (start, end, phrase)
        for start, end, key, speed, phrase in script
        if key not in ("line", "glass")
    ]
    prompts.extend(
        [
            (4.0, 6.52, "[ Three notes ]"),
            (7.17, 9.47, "[ The same three, far out at sea ]"),
            (15.05, 16.55, "[ Three notes back ]"),
            (26.48, 29.23, "[ Three notes return ]"),
            (30.46, 31.81, "[ A higher tone holds ]"),
            (45.41, 47.61, "Sixty-three nights in that tower."),
            (47.71, 49.76, "I had a whole speech."),
            (54.48, 55.42, "You,"),
            (55.42, 57.49, "on the other side of the glass."),
        ]
    )
    prompts.sort()

    def stamp(sec):
        return f"00:{int(sec // 60):02d}:{sec % 60:06.3f}"

    (ROOT / "site/world/cues.js").write_text(
        "export const lines = "
        + json.dumps(prompts, ensure_ascii=False, indent=2)
        + ";\n"
    )
    (ROOT / "site/dialogue.vtt").write_text(
        "WEBVTT\n"
        + "".join(f"\n{stamp(a)} --> {stamp(b)}\n{s}\n" for a, b, s in prompts)
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--stems",
        action="store_true",
        help="also export the score and three synchronized stems to work/stems",
    )
    make_mix(stems=parser.parse_args().stems)
