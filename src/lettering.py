"""Print the dialogue on the social and gallery masters."""

import ast
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
W, H = 1920, 1080


@lru_cache
def font(style, size):
    f = ImageFont.truetype(str(ROOT / "assets/fonts" / (style + ".ttf")), size)
    if style == "Inter":
        f.set_variation_by_axes([28, 520])
    return f


@lru_cache
def read_cues():
    js = (ROOT / "site/world/cues.js").read_text().strip()
    return ast.literal_eval(js.split("=", 1)[1].strip().rstrip(";"))


@lru_cache(40)
def card(s):
    cue = s.startswith("[")
    layer = Image.new("RGBA", (W, 224))
    pen = ImageDraw.Draw(layer)
    for y in range(224):
        pen.line((0, y, W, y), fill=(1, 6, 13, int(162 * (y / 224) ** 1.43)))
    text = Image.new("RGBA", layer.size)
    draw = ImageDraw.Draw(text)
    f = font("Inter", 54 if cue else 61)
    w = draw.textlength(s, font=f)
    if w > 1680:
        f = font("Inter", int(61 * 1680 / w))
    draw.text(
        (W // 2, 121),
        s,
        font=f,
        anchor="mm",
        fill="#f3e4c5" if cue else "#fffcf6",
        stroke_width=2,
        stroke_fill="#10151e99",
    )
    shadow = Image.new("RGBA", layer.size)
    shadow.putalpha(text.getchannel("A").filter(ImageFilter.GaussianBlur(6)))
    layer.alpha_composite(shadow, (0, 4))
    layer.alpha_composite(text)
    return layer


@lru_cache
def mark():
    # A graduated piece of negative sky keeps the byline legible over passing whales.
    x, y = np.meshgrid(np.arange(870), np.arange(478))
    shadow = np.exp(-((x / 578) ** 3 + (y / 313) ** 3))
    shade = Image.new("RGBA", (870, 478), (2, 5, 19, 0))
    shade.putalpha(Image.fromarray((shadow * 192).astype("uint8")))
    ink = Image.new("RGBA", shade.size)
    d = ImageDraw.Draw(ink)
    d.text(
        (68, 56),
        "Astra",
        font=font("InstrumentSerif", 155),
        fill="#fff8ec",
        anchor="lt",
    )
    d.text((367, 57), "6.3", font=font("Italic", 152), fill="#ffda98", anchor="lt")
    d.text(
        (69, 197),
        "THE FOURTH NOTE",
        font=font("Inter", 48),
        fill="#fbf0e7",
        anchor="lt",
    )
    sh = Image.new("RGBA", ink.size)
    sh.putalpha(ink.getchannel("A").filter(ImageFilter.GaussianBlur(9)))
    shade.alpha_composite(sh)
    shade.alpha_composite(ink)
    return shade


def compose(frame, k):
    t = k / 30
    if 59.12 <= t < 63:
        m = mark()
        op = min(1, (t - 59.12) * 1.27)
        frame.paste(m, (0, 0), m.getchannel("A").point(lambda v: round(v * op)))
    for left, right, line in read_cues():
        if left <= t < right:
            c = card(line)
            frame.paste(c, (0, H - c.height), c)
            break
    return frame
