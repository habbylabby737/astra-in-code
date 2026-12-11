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
    with Image.open("work/journey/1133.jpg") as image:
        image.save("studio.jpg", quality=93, optimize=True, subsampling=0)
    with Image.open("work/journey/30.jpg") as image:
        image.resize((1280, 720), Image.Resampling.LANCZOS).save(
            "site/preview.jpg", quality=88, optimize=True
        )
    with Image.open("work/frames/1335.jpg") as image:
        image.crop((420, 0, 1500, 1080)).resize(
            (96, 96), Image.Resampling.LANCZOS
        ).save("site/icon.png")
    subprocess.run(["sh", "src/portable.sh"], check=True)
