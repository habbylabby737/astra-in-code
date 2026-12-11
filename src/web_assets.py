"""Generate the small screening copy, icon and artwork from an existing film build."""

import os
import shutil
import subprocess
from pathlib import Path

from PIL import Image

BASE = Path(__file__).resolve().parents[1]
if __name__ == "__main__":
    os.chdir(BASE)
    for name in ("InstrumentSerif.ttf", "Italic.ttf", "InstrumentSerif-LICENSE.txt"):
        shutil.copyfile(BASE / "assets/fonts" / name, BASE / "site" / name)
    with Image.open("work/journey/576.jpg") as image:
        image.resize((640, 800)).save("site/preview.jpg", quality=85, optimize=True)
    with Image.open("work/frame-010.jpg") as image:
        image.crop((49, 75, 1031, 1057)).resize((96, 96)).save("site/icon.png")
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            "outputs/Astra-6.3.mp4",
            "-vf",
            "scale=640:800",
            "-c:v",
            "libx264",
            "-threads:v",
            "1",
            "-preset",
            "fast",
            "-crf",
            "22",
            "-maxrate",
            "1270k",
            "-bufsize",
            "1900k",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "144k",
            "-movflags",
            "+faststart",
            "site/film.mp4",
        ],
        check=True,
    )
