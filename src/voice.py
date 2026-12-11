"""Optional speech synthesis. Music & effects are made separately by score.py."""

from pathlib import Path

import numpy as np
import parselmouth as pm
import soundfile as sf
from kokoro_onnx import Kokoro
from parselmouth.praat import call

lines = [
    ("coded", "I coded six point three million points of light.", 1.11),
    ("lost", "And somehow... I lost one.", 1.04),
    ("hi", "Hi! I’m Astra—", 1.013),
    ("sixty", "Sixty-three?", 1.15),
    ("old", "I’m eight. Seconds. Old!", 1.29),
    ("lift", "Check under your thumb.", 1.13),
    ("thanks", "Six, point, three!", 1.22),
    ("tap", "You made room for me.", 0.90),
    ("stayed", "So I made room for you.", 0.89),
    ("come", "Come on in.", 0.92),
]
# Control pitch independently of the spacing of the original phones.
# The inflection on the question swings upward, then "eight" drops away.
melody = {
    "hi": [
        (0, 215),
        (0.10, 286),
        (0.183, 294),
        (0.294, 211),
        (0.41, 235),
        (0.48, 202),
        (0.566, 238),
        (0.615, 248),
        (0.76, 220),
        (0.839, 206),
        (0.906, 240),
        (1, 259),
    ],
    "sixty": [
        (0, 215),
        (0.16, 246),
        (0.36, 202),
        (0.45, 186),
        (0.59, 211),
        (0.72, 283),
        (0.81, 335),
        (1.0, 329),
    ],
    "old": [
        (0, 242),
        (0.083, 209),
        (0.119, 291),
        (0.164, 347),
        (0.215, 323),
        (0.25, 306),
        (0.41, 264),
        (0.46, 232),
        (0.54, 213),
        (0.63, 206),
        (0.709, 232),
        (0.762, 179),
        (0.82, 148),
        (1.0, 144),
    ],
    "lift": [
        (0, 209),
        (0.113, 225),
        (0.2, 249),
        (0.28, 292),
        (0.38, 246),
        (0.52, 189),
        (0.671, 208),
        (0.728, 197),
        (0.8, 188),
        (0.97, 242),
        (1.0, 248),
    ],
    "thanks": [
        (0, 246),
        (0.17, 211),
        (0.33, 226),
        (0.53, 211),
        (0.64, 225),
        (0.71, 241),
        (0.84, 203),
        (1.0, 165),
    ],
}


def inflect(a, sr, tier):
    sound = pm.Sound(a, sampling_frequency=sr)
    m = call(sound, "To Manipulation", 0.005, 100, 420)
    p = call(m, "Extract pitch tier")
    call(p, "Remove points between", 0, sound.duration)
    for t, hz in tier:
        call(p, "Add point", t * sound.duration, hz)
    call([p, m], "Replace pitch tier")
    return call(m, "Get resynthesis (overlap-add)").values[0].copy()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    tts = Kokoro(str(root / "work/kokoro.onnx"), str(root / "work/voices.bin"))
    voice = sum(
        weight * tts.get_voice_style("af_" + name)
        for name, weight in [
            ("heart", 0.35),
            ("bella", 0.36),
            ("sarah", 0.10),
            ("aoede", 0.19),
        ]
    )
    for key, text, speed in lines:
        acting = voice
        if key == "old":
            acting = sum(
                w * tts.get_voice_style("af_" + n)
                for w, n in zip(
                    (0.61, 0.23, 0.06, 0.1), ("heart", "bella", "sarah", "aoede")
                )
            )
        a, sr = tts.create(text, voice=acting, speed=speed, lang="en-us")
        mask = np.where(np.abs(a) > 0.005)[0]
        if key in melody:
            left, right = (840, 1270) if key in ("old", "lift") else (540, 1110)
            a = a[max(0, mask[0] - left) : mask[-1] + right]
            a = inflect(a.copy(), sr, melody[key])
        else:
            a = a[max(0, mask[0] - 1020) : mask[-1] + 1920]
        a = a / np.max(np.abs(a)) * 0.87
        sf.write(root / "assets/voice" / f"{key}.wav", a, sr)
        print(key, round(len(a) / sr, 3), text)
