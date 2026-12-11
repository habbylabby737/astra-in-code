"""Timed typography for silent playback. Coordinates are in a 1080 x 1350 gate."""

import math
from functools import lru_cache
from itertools import pairwise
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


# One misplaced decimal. It has its own animation, melody and stage mark.
DOT = (751, 1064)


def point(t):
    if t < 2.31:
        a = 0.073 + 2.98 * t
        return (
            535 + 336 * math.cos(a),
            566 - 296 * math.sin(a),
            14 + 2.4 * math.cos(17 * t),
        )
    if t < 4.08:
        p = smooth((t - 2.31) / 1.77)
        return (
            792 + 167 * math.sin(6 * p) - 237 * p,
            392 + 559 * p - 126 * math.sin(math.pi * p),
            15,
        )
    if t < 4.52:
        p = smooth((t - 4.08) / 0.44)
        return (555 + 406 * p, 951 + 332 * p * p, 15 + 6 * p)
    if t < 10.95:
        caught = smooth((t - 4.52) / 0.25)
        step = smooth((t - 10.59) / 0.36)
        return (961, 1283, 21 * (1 - caught) + caught * (4 + 19 * step))
    if t < 11.30:
        p = (t - 10.95) / 0.35
        return (961 - 97 * p, 1283 - 126 * p - 195 * math.sin(math.pi * p), 16)
    if t < 11.618:
        p = (t - 11.30) / 0.318
        return (864 - 113 * p, 1157 - 93 * p - 142 * math.sin(math.pi * p), 16)
    return (
        *DOT,
        17
        + 6 * math.exp(-9 * (t - 11.618))
        + 3 * math.sin(10.6 * t) * smooth(t - 12.1),
    )


def spark(im, x, y, r, a):
    if r <= 0:
        return
    size = 142
    halo = Image.new("RGBA", (size * 2,) * 2)
    d = ImageDraw.Draw(halo)
    for p in range(size, 0, -3):
        strength = round(a * 209 * math.exp(-p / (r * 2.55)) * smooth((size - p) / 51))
        d.ellipse(
            (size - p, size - p, size + p, size + p), fill=(255, 159, 26, strength)
        )
    for j in range(2):
        e = r * (2.7 - j * 0.64)
        d.polygon(
            [
                (size - e, size),
                (size - 3, size - 3),
                (size, size - e),
                (size + 3, size - 3),
                (size + e, size),
                (size + 3, size + 3),
                (size, size + e),
                (size - 3, size + 3),
            ],
            fill=(255, 219, 127, round(157 * a)),
        )
    d.ellipse(
        (size - r, size - r, size + r, size + r),
        fill=(255, 239, 151, round(255 * a)),
        outline=(255, 251, 239, round(255 * a)),
        width=4,
    )
    im.alpha_composite(halo, (round(x - size), round(y - size)))


@lru_cache(1)
def whorl():
    """A fictional thumb against glass, drawn from a noisy oval spiral."""
    stamp = Image.new("L", (554, 680))
    brush = ImageDraw.Draw(stamp)
    for i in range(12):
        points = []
        for j in range(187):
            u = j / 186
            theta = u * math.tau - 0.12
            r = 16 + 17 * i + u * 16
            x = r * (1 + 0.033 * math.sin(theta * 3 + i * 0.16)) * math.cos(theta)
            y = r * 1.26 * math.sin(theta)
            x += 0.14 * r * math.sin(y * 0.021 + 0.47) + 0.05 * y
            y += 0.055 * x + 10 * math.sin(0.019 * x + 0.025 * i)
            px = 276 + 0.871 * x - 0.49 * y
            py = 340 + 0.49 * x + 0.871 * y
            if (j + i * 7) % 79 < 3 or (i == 8 and 115 < j < 123):
                if len(points) > 1:
                    brush.line(points, fill=242, width=6, joint="curve")
                points = []
            else:
                points.append((px, py))
        if len(points) > 1:
            brush.line(points, fill=242, width=6, joint="curve")
    return stamp.resize((277, 340), Image.Resampling.LANCZOS)


def touch(ink, t):
    # A mark appears on impact, then knocks twice and lifts off the glass.
    if t < 4.43 or t > 11.17:
        return

    def pulse(time, width):
        return math.exp(-(((t - time) / width) ** 2))

    escape = smooth((t - 10.87) / 0.30)
    strength = (
        0.18
        + 0.615 * pulse(4.56, 0.24)
        + 0.62 * smooth((t - 9.43) / 0.32)
        + 0.05 * math.cos(7 * t)
    )
    strength *= smooth((t - 4.43) / 0.14) * (1 - escape)
    beat = pulse(9.593, 0.047) + pulse(9.701, 0.048)
    size = 1 + 0.074 * beat + 0.42 * escape + 0.13 * pulse(4.62, 0.16)
    mask = whorl().resize(
        (round(277 * size), round(340 * size)), Image.Resampling.BICUBIC
    )
    mask = mask.point(lambda x: round(x * strength))
    paper = Image.new("RGBA", mask.size, (255, 201, 111, 0))
    paper.putalpha(mask)
    x = round(961 - mask.width * 0.5)
    y = round(1283 - mask.height * 0.5) + round(60 * escape)
    ink.alpha_composite(paper, (x, y))
    for cue in (4.51, 9.59, 9.70, 10.92):
        u = (t - cue) / 0.44
        if 0 < u < 1:
            r = 22 + 142 * u
            ImageDraw.Draw(ink).ellipse(
                (961 - r, 1283 - r, 961 + r, 1283 + r),
                outline=(255, 220, 140, round(178 * (1 - u) ** 1.5)),
                width=3,
            )


def draw_overlay(im, k):
    t = k / 30

    def line(parts, y, start, end, rise=0.088, fall=0.06, spacing=0):
        if not start <= t < end:
            return
        strength = smooth((t - start) / rise) * smooth((end - t) / fall)
        obj, where = label(parts, y, strength, spacing)
        im.alpha_composite(obj, where)

    def voice(a, b, text, y=1171, sz=92):
        line([simple(text, sz)], y, a, b)

    line([simple("I coded", 77, "Italic")], 1020, -0.2, 1.52)
    line([simple("6,300,000", 166, "InstrumentSerif", GOLD)], 1182, -0.2, 1.52)
    line(
        [simple("points of ", 97), simple("light.", 106, "Italic", GOLD)],
        1168,
        1.52,
        2.595,
    )
    line([simple("And somehow…", 94, "Italic")], 1168, 2.64, 3.57)
    line(
        [simple("I lost ", 99), simple("one.", 108, "Italic", GOLD)], 1160, 3.575, 4.61
    )
    # A literal language-independent setup. The digit change is a cut on the beat.
    if 4.55 <= t < 6.19:
        line([simple("6,299,999", 164, "InstrumentSerif", GOLD)], 1160, 4.55, 6.19)
    if 6.28 <= t < 14.51:
        # Explicit optical tracking lets the point return to a known coordinate.
        plate = Image.new("RGBA", im.size)
        d = ImageDraw.Draw(plate)

        def flinch(when):
            dt = t - when
            return 0 if dt < 0 else round(-58 * math.sin(20 * dt) * math.exp(-6 * dt))

        dx = round(4 * math.sin(96 * t) * math.exp(-6 * (t - 7.51))) if t >= 7.51 else 0
        title = font("InstrumentSerif", 195)
        digit = font("Italic", 197)
        d.text((219 + dx, 1080), "Astra", font=title, fill=WHITE, anchor="ls")
        separate = smooth((t - 11.298) / 0.32)
        tracking = round((1.0 - separate) * 24)
        d.text(
            (735 + dx + tracking, 1080 + flinch(7.39)),
            "6",
            font=digit,
            fill=GOLD if 7.39 < t < 8.48 else WHITE,
            anchor="rs",
        )
        d.text(
            (786 + dx - tracking, 1080 + flinch(7.51)),
            "3",
            font=digit,
            fill=GOLD if 7.51 < t < 8.48 else WHITE,
            anchor="ls",
        )
        fade = smooth((t - 6.28) / 0.198) * smooth((14.51 - t) / 0.20)
        plate.putalpha(plate.getchannel("A").point(lambda v: round(v * fade)))
        im.alpha_composite(plate)
        voice(6.29, 7.47, "Hi. I’m Astra…", 1196, 74)
        line([simple("Sixty-three?!", 83, "Italic", GOLD)], 1198, 7.49, 8.42)
        line(
            [
                simple("I’m ", 74),
                simple("eight. Seconds. ", 77, "Italic", GOLD),
                simple("Old!", 74),
            ],
            1196,
            8.423,
            9.69,
        )
        line(
            [simple("Check under your ", 71), simple("thumb.", 79, "Italic", GOLD)],
            1196,
            9.74,
            11.035,
        )
        voice(11.66, 12.81, "Six point three.", 1196, 76)
        line(
            [simple("You made room for ", 74), simple("me.", 84, "Italic", GOLD)],
            1196,
            12.86,
            14.21,
        )
    if t < 14.42:
        if t < 4.52 or 10.95 < t < 11.62:
            # Sample at subframe resolution so the return reads as one brushstroke.
            g = ImageDraw.Draw(im)
            tail = []
            for n in range(80):
                u = n / 80
                x, y, r = point(t - u * 0.151)
                a, b, _ = point(t - u * 0.151 - 0.0007)
                h = math.hypot(x - a, y - b)
                if h < 0.01:
                    continue
                dx = (y - b) * 0.836 * r * (1 - u) / h
                dy = (a - x) * 0.836 * r * (1 - u) / h
                tail.append(((x + dx, y + dy), (x - dx, y - dy), round(197 * (1 - u))))
            for (a, b, alpha), (c, d, _) in reversed(list(pairwise(tail))):
                g.polygon([a, b, d, c], fill=(255, 185, 72, alpha))
        x, y, r = point(t)
        if 12.66 < t < 14.39:
            g = ImageDraw.Draw(im)
            p = ((t - 12.66) * 1.55) % 1
            radius = 27 + p * 36
            g.ellipse(
                (x - radius, y - radius, x + radius, y + radius),
                outline=(255, 224, 164, round((1 - p) * 217)),
                width=3,
            )
        touch(im, t)
        spark(im, x, y, r, 1.0)
    line(
        [simple("So I made room for ", 78), simple("you.", 86, "Italic", GOLD)],
        1145,
        15.61,
        17.286,
    )
    line([simple("Come on in.", 100, "Italic")], 1145, 17.34, 18.53)


def compose(frame, k):
    if frame.size != (1080, 1350):
        frame = frame.resize((1080, 1350), Image.Resampling.LANCZOS)
    t = k / 30
    if t > 18.35:
        # In the linear cut the planet and path resolve as a reflection in the
        # opening eye. The website has already handed this shot to the visitor.
        u = smooth((19.2 - t) / 0.85)
        iris_time = 2 + (t - 19.2) * 8.42 / 6.3
        edge = (
            0.286
            - 0.028
            * (
                math.exp(-(((iris_time - 0.32) / 0.18) ** 2))
                - 0.6 * math.exp(-(((iris_time - 0.95) / 0.35) ** 2))
                + 0.32 * math.exp(-(((iris_time - 2.5) / 0.34) ** 2))
            )
            + 0.027 * math.sin(2 * iris_time)
        )
        r = 540 * edge * (1.02 + 0.028 * math.sin(iris_time * 1.6)) * (1 + 6.4 * u * u)
        cx = 540 + 540 * 0.04 * math.sin(1.7 * iris_time)
        cy = 675 - 540 * (0.106 + 0.024 * math.cos(2 * iris_time))
        alpha = Image.new("L", frame.size)
        ImageDraw.Draw(alpha).ellipse(
            (cx - r, cy - r, cx + r, cy + r),
            fill=round(255 * smooth((19.155 - t) / 0.466)),
        )
        land = Image.open(FONT.parents[1] / "work/journey" / f"{k}.jpg").convert("RGB")
        frame.paste(land, mask=alpha.filter(ImageFilter.GaussianBlur(9 + 11 * u)))
    elif t > 14.27:
        u = smooth((t - 14.27) / 0.747)
        land = Image.open(FONT.parents[1] / "work/journey" / f"{k}.jpg").convert("RGB")
        if u < 1:
            # Grow the exact point into the aperture. The rim traces a real circle.
            x = DOT[0] + (540 - DOT[0]) * u
            y = DOT[1] + (703 - DOT[1]) * u
            r = 17 + 921 * u**1.44
            alpha = Image.new("L", frame.size)
            ImageDraw.Draw(alpha).ellipse((x - r, y - r, x + r, y + r), 255)
            frame.paste(land, mask=alpha.filter(ImageFilter.GaussianBlur(2 + 6 * u)))
            ring = Image.new("RGBA", frame.size)
            ImageDraw.Draw(ring).ellipse(
                (x - r, y - r, x + r, y + r),
                outline=(255, 228, 147, 248),
                width=10 + round(u * 14),
            )
            frame.paste(
                (255, 156, 46),
                mask=ring.getchannel("A").filter(ImageFilter.GaussianBlur(25)),
            )
            frame.paste(ring, mask=ring)
        else:
            frame = land
    strength = (
        (0.82 if t < 6.3 else 1.0)
        if t <= 14.27
        else 0.67 * (1.0 - smooth((t - 18.28) / 0.32))
        + 0.82 * smooth((t - 18.81) / 0.39)
    )
    if 14.27 < t < 15.7:
        strength = 1.0 - smooth((t - 14.27) / 0.68) + 0.67 * smooth((t - 15.19) / 0.51)
    grad = Image.new("L", (1, 1350))
    grad.frombytes(
        bytes(
            min(225, int(186 * strength * smooth((y - 787) / 464))) for y in range(1350)
        )
    )
    frame.paste((1, 4, 12), mask=grad.resize(frame.size))
    ink = Image.new("RGBA", frame.size)
    draw_overlay(ink, k)
    bounds = ink.getbbox()
    if bounds:
        x, y, r, b = bounds
        box = (max(0, x - 25), max(0, y - 25), min(1080, r + 25), min(1350, b + 25))
        alpha = (
            ink.getchannel("A")
            .crop(box)
            .filter(ImageFilter.GaussianBlur(6))
            .point(lambda z: min(216, z * 1.66))
        )
        frame.paste((1, 3, 11), box, alpha)
        frame.paste(ink, mask=ink)
    if t > 18.82:
        fade = smooth((t - 18.82) / 0.38)
        start = Image.new("RGBA", frame.size)
        draw_overlay(start, 0)
        start.putalpha(start.getchannel("A").point(lambda v: round(v * fade)))
        frame.paste(start, mask=start)
    return frame
