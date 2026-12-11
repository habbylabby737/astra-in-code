"""Optional local voice session. The approved takes are included with the source."""

from pathlib import Path

root = Path(__file__).resolve().parents[1]
# Cue time, out, file name, delivery rate, spoken text
script = [
    (
        0.32,
        3.80,
        "watch",
        1.059,
        "For sixty-three nights, this was my entire vocabulary.",
    ),
    (9.73, 12.22, "last", 1.01, "They’re switching off my light tonight."),
    (12.53, 14.95, "friend", 0.948, "I only had one friend to tell."),
    (17.46, 18.81, "echo", 0.84, "Just an echo."),
    (18.92, 20.61, "wait", 0.90, "I waited up for it anyway."),
    (20.78, 22.96, "bye", 1.01, "How do you say goodbye in three notes?"),
    (31.85, 32.98, "four", 0.77, "Four?"),
    (33.31, 35.24, "impossible", 0.91, "An echo can’t do that."),
    (40.31, 41.18, "oh", 0.797, "Oh."),
    (41.47, 43.64, "sorry", 0.797, "I never let you finish."),
    (
        45.41,
        49.68,
        "line",
        0.911,
        "Sixty-three nights in that tower. I had a whole speech.",
    ),
    (51.30, 52.15, "hi", 0.788, "Hi."),
    (52.58, 54.21, "name", 0.806, "I’m Astra."),
    (54.48, 57.49, "glass", 0.923, "You, on the other side of the glass."),
    (58.05, 59.02, "turn", 0.829, "Your turn."),
    (59.28, 60.39, "listen", 0.829, "I’ll wait."),
]


def render(tts, blend, key, text, speed, lang):
    import numpy as np

    voice = sum(w * tts.get_voice_style(name) for name, w in blend)
    a, sr = tts.create(text.replace("’", "'"), voice=voice, speed=speed, lang=lang)
    idx = np.where(np.abs(a) > 0.004)[0]
    a = a[max(0, idx[0] - 620) : idx[-1] + 1320]
    return a * 0.846 / np.max(np.abs(a)), sr


if __name__ == "__main__":
    import soundfile as sf
    from kokoro_onnx import Kokoro

    engine = Kokoro(str(root / "work/kokoro.onnx"), str(root / "work/voices.bin"))
    for start, end, key, speed, line in script:
        combined = {
            "oh": ("Oh... I never let you finish.", 0, 0.59),
            "sorry": ("Oh... I never let you finish.", 0.76, 3.0),
            "hi": ("Hi... I'm Astra.", 0, 0.65),
            "name": ("Hi... I'm Astra.", 1.02, 3.0),
            "turn": ("Your turn. ... I'll wait.", 0, 0.83),
            "listen": ("Your turn. ... I'll wait.", 1.19, 3.0),
        }
        line, head, tail = combined.get(key, (line, 0, 10))
        a, sr = render(
            engine,
            [("af_nicole", 0.59), ("af_bella", 0.205), ("af_heart", 0.205)]
            if key in ("last", "oh", "sorry", "hi")
            else [("af_nicole", 0.39), ("af_bella", 0.20), ("af_heart", 0.41)],
            key,
            line,
            speed,
            "en-us",
        )
        a = a[round(head * sr) : round(tail * sr)]
        sf.write(root / "assets/voice" / (key + ".wav"), a, sr)
        print(key, round(len(a) / sr, 3), end - start, line, flush=True)
