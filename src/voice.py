"""Optional speech synthesis. Music & effects are made separately by score.py."""

from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

lines = [
    ("thumb", "Hey. Easy with the thumb.", 1.08),
    ("time", "Give me six point three seconds.", 1.00),
    ("hello", "Hi! I'm Astra, six point three.", 0.99),
    ("score", "I even wrote the music.", 0.97),
    ("wait", "Wait.", 0.86),
    ("mute", "You're on mute, aren't you?", 0.92),
    ("again", "Okay, I'll start over.", 1.0),
]
if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    tts = Kokoro(str(root / "work/kokoro.onnx"), str(root / "work/voices.bin"))
    voice = sum(
        weight * tts.get_voice_style("af_" + name)
        for name, weight in [("heart", 0.62), ("bella", 0.24), ("sarah", 0.14)]
    )
    for key, text, speed in lines:
        a, sr = tts.create(text, voice=voice, speed=speed, lang="en-us")
        mask = np.where(np.abs(a) > 0.005)[0]
        a = a[max(0, mask[0] - 1020) : mask[-1] + 1920]
        a = a / np.max(np.abs(a)) * 0.87
        sf.write(root / "assets/voice" / f"{key}.wav", a, sr)
        print(key, round(len(a) / sr, 3), text)
