"""Build the two viewing sheets from a film render and browser test run."""

from pathlib import Path
from shutil import copyfile

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "outputs"


def make_sheet(folder, shots, size, title):
    w, h = size
    cols = 3
    rows = (len(shots) + cols - 1) // cols
    board = Image.new("RGB", (cols * (w + 8) - 8, rows * (h + 8) - 8), "#0d101a")
    for i, name in enumerate(shots):
        with Image.open(folder / f"{name}.jpg") as im:
            if im.width * h != im.height * w:
                raise ValueError(f"Unexpected aspect ratio at {name}")
            cell = im.resize(size, Image.Resampling.LANCZOS)
            board.paste(cell, (i % cols * (w + 8), i // cols * (h + 8)))
    board.save(OUTPUT / f"Astra-{title}.jpg", quality=94, subsampling=0)


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True)
    make_sheet(
        ROOT / "work/frames",
        [
            "0030",
            "0160",
            "0360",
            "0724",
            "0933",
            "1144",
            "1267",
            "1327",
            "1434",
            "1564",
            "1652",
            "1889",
        ],
        (640, 360),
        "storyboard",
    )
    browser = ROOT / "work/browser-check"
    make_sheet(
        browser,
        [
            "front",
            "world",
            "interrupted",
            "answer",
            "gallery",
            "path",
            "arrival",
            "flight",
            "sender",
        ],
        (640, 400),
        "world",
    )
    copyfile(browser / "postcard.png", OUTPUT / "Astra-postcard.png")
