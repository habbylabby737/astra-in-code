"""Timed typography for silent playback. Coordinates are in a 1080 x 1350 gate."""

import math
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = Path(__file__).resolve().parents[1] / "assets/fonts"
WHITE = "#fffaf0"
GOLD = "#ffcf8b"


@lru_cache(90)
def font(style, size):
    f = ImageFont.truetype(str(FONT / (style + ".ttf")), size)
    if style == "Inter":
        f.set_variation_by_axes([28, 510])
    return f


def smooth(x):
    u = min(1.0, max(0.0, x))
    return u * u * (3 - 2 * u)


def label(parts, y, appear=1.0, spacing=0):
    parts = [(v, font(f, d), color) for v, f, d, color in parts]
    w = sum(f.getlength(v) + spacing * (len(v) - 1) for v, f, c in parts)
    layer = Image.new("RGBA", (1080, 294))
    draw = ImageDraw.Draw(layer)
    x = (1080 - w) * 0.5
    for v, f, c in parts:
        if spacing:
            for ch in v:
                draw.text((x, 201), ch, font=f, fill=c, anchor="ls")
                x += f.getlength(ch) + spacing
        else:
            draw.text((x, 201), v, font=f, fill=c, anchor="ls")
            x += f.getlength(v)
    if appear < 1:
        layer.putalpha(layer.getchannel("A").point(lambda v: round(v * appear)))
    return layer, (0, round(y - 201 + 14 * (1 - appear)))


def simple(txt, size, style="InstrumentSerif", color=WHITE):
    return txt, style, size, color


def draw_overlay(im, k):
    t = k / 30

    def group(parts, baseline, start, end, rise=0.11, fall=0.09, spacing=0):
        if start <= t < end:
            val = smooth((t - start) / rise) * smooth((end - t) / fall)
            obj, where = label(parts, baseline, val, spacing)
            im.alpha_composite(obj, where)

    # The first word and the last beat share the same pupil and optical axis.
    group([simple("Hey.", 121, "Italic")], 1187, -0.10, 0.55, 0.12, 0.065)
    group(
        [simple("Easy with the ", 90), simple("thumb.", 93, "Italic", GOLD)],
        1190,
        0.46,
        1.70,
    )
    group(
        [
            simple("Give me ", 86),
            simple("6.3", 104, "Italic", GOLD),
            simple(" seconds.", 86),
        ],
        1190,
        1.68,
        3.58,
    )
    if 108 <= k <= 297:
        d = ImageDraw.Draw(im)
        fade = smooth((t - 3.49) / 0.11) * smooth((10.0 - t) / 0.1)
        remain = (297 - k) / 189
        # Read actual frame count, not accumulated floating point time.
        seconds = f"{(297 - k) / 30:04.2f}"
        tw = font("Inter", 57)
        for i, ch in enumerate(seconds):
            x = [493, 517, 544, 580][i]
            d.text(
                (x, 1191),
                ch,
                fill=(255, 253, 245, round(255 * fade)),
                font=tw,
                anchor="mm",
            )
        for i in range(64):
            x = 288 + 8 * i
            h = 16 if i % 9 == 0 else 7
            on = i / 63 <= remain
            d.line(
                (x, 1240 - h * 0.5, x, 1240 + h * 0.5),
                fill=(255, 211, 150, round(fade * (248 if on else 75))),
                width=3 if on else 2,
            )
        x = 288 + 504 * remain
        d.ellipse((x - 5, 1235, x + 5, 1245), fill=(255, 255, 255, round(255 * fade)))
        group(
            [simple("6,300,000 POINTS OF LIGHT", 23, "Inter")],
            1127,
            3.57,
            9.97,
            0.2,
            0.18,
            3,
        )
    group([simple("Hi.", 124, "Italic")], 1176, 9.91, 10.526, 0.12, 0.08)
    group(
        [
            simple("I’m ", 90, "Italic"),
            simple("Astra", 174),
            simple(" 6.3", 166, "Italic", GOLD),
        ],
        1168,
        10.45,
        12.63,
        0.21,
        0.13,
    )
    group(
        [simple("DECEMBER 11, 2026", 25, "Inter")], 1241, 10.68, 12.63, 0.19, 0.13, 4.7
    )
    group(
        [simple("I even wrote the ", 83), simple("music.", 88, "Italic", GOLD)],
        1173,
        12.6,
        14.48,
        0.16,
        0.07,
    )
    group([simple("Wait.", 109, "Italic")], 1174, 14.57, 15.42, 0.11, 0.06)
    group(
        [
            simple("You’re on ", 79),
            simple("mute,", 86, "Italic", GOLD),
            simple(" aren’t you?", 79),
        ],
        1183,
        15.39,
        17.13,
    )
    group([simple("Okay.", 99, "Italic")], 1175, 17.11, 17.78)
    group(
        [simple("I’ll start ", 96), simple("over.", 99, "Italic", GOLD)],
        1178,
        17.71,
        18.86,
    )
    if 12.53 < t < 17.12:
        # A speaker lives where she looks. It goes quiet with the tape brake.
        pop = smooth((t - 12.53) / 0.22) * smooth((17.12 - t) / 0.2)
        x, y = 879, 933
        d = ImageDraw.Draw(im)

        def xy(a, b):
            return round(x + a * pop), round(y + b * pop)

        d.ellipse(
            [xy(-63, -63), xy(63, 63)],
            fill=(1, 6, 17, 187),
            outline=(242, 232, 216, 113),
            width=2,
        )
        d.polygon(
            [
                xy(a, b)
                for a, b in [
                    (-32, -10),
                    (-20, -10),
                    (-3, -25),
                    (-3, 25),
                    (-20, 10),
                    (-32, 10),
                ]
            ],
            fill=WHITE,
        )
        if t < 14.49:
            for j in range(2):
                m = 18 + j * 14 + 1.7 * math.sin(t * 25)
                d.arc([xy(-3 - m, -m), xy(m - 3, m)], -54, 54, fill=WHITE, width=5)
        else:
            d.line([xy(12, -12), xy(35, 12)], fill=GOLD, width=5)
            d.line([xy(35, -12), xy(12, 12)], fill=GOLD, width=5)


def compose(frame, k):
    if frame.size != (1080, 1350):
        frame = frame.resize((1080, 1350), Image.Resampling.LANCZOS)
    # A graduated exposure for clean small-screen type.
    if k < 108 or k >= 297:
        mask = Image.new("L", (1, 1350))
        strength = 1.0 if k >= 297 else 0.59
        mask.frombytes(
            bytes(int(175 * smooth((y - 884) / 390) * strength) for y in range(1350))
        )
        frame.paste((2, 5, 13), (0, 0, 1080, 1350), mask.resize((1080, 1350)))
    ink = Image.new("RGBA", frame.size)
    draw_overlay(ink, k)
    if ink.getbbox():
        box = ink.getbbox()
        box = (
            max(0, box[0] - 22),
            max(0, box[1] - 22),
            min(1080, box[2] + 22),
            min(1350, box[3] + 25),
        )
        alpha = (
            ink.getchannel("A")
            .crop(box)
            .filter(ImageFilter.GaussianBlur(7))
            .point(lambda z: min(218, z * 1.65))
        )
        frame.paste((1, 3, 11), box, alpha)
        frame.paste(ink, (0, 0), ink)
    return frame
