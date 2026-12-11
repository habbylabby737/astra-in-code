"""Build the film from the source tree, including the 3D render and the score."""

import argparse
import hashlib
import os
import subprocess
from pathlib import Path

from PIL import Image

from lettering import compose
from score import DURATION, FPS, make_mix
from seed import seed

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--stills", action="store_true", help="render selected frames only"
    )
    parser.add_argument(
        "--width",
        type=int,
        default=1920,
        help="internal resolution of the Metal portrait before scaling to HD",
    )
    parser.add_argument(
        "--reuse", action="store_true", help="reuse the local seed and audio files"
    )
    args = parser.parse_args()
    os.chdir(ROOT)
    w = args.width
    if w % 4 or not 320 <= w <= 4320:
        parser.error("width must be in [320,4320] and divisible by 4")
    h = w * 5 // 4
    Path("work").mkdir(exist_ok=True)
    Path("outputs").mkdir(exist_ok=True)
    if not args.reuse:
        seed()
        make_mix()
    subprocess.run(
        [
            "clang++",
            "-std=c++17",
            "-fobjc-arc",
            "-O3",
            "-framework",
            "Foundation",
            "-framework",
            "Metal",
            "src/render.mm",
            "-o",
            "work/render",
        ],
        check=True,
    )
    n = round(DURATION * FPS)
    if not Path("work/journey/1889.jpg").exists() or not args.reuse:
        subprocess.run(["node", "src/vista/record.cjs"], check=True)
    output = "outputs/Astra-6.3.mp4"
    if not args.stills:
        encoder = subprocess.Popen(
            [
                "ffmpeg",
                "-hide_banner",
                "-nostdin",
                "-loglevel",
                "error",
                "-y",
                "-f",
                "rawvideo",
                "-vcodec",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-s",
                "1920x1080",
                "-r",
                str(FPS),
                "-i",
                "-",
                "-i",
                "work/mix.wav",
                "-vf",
                "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-profile:v",
                "high",
                "-crf",
                "16",
                "-threads:v",
                "8",
                "-colorspace",
                "bt709",
                "-color_primaries",
                "bt709",
                "-color_trc",
                "bt709",
                "-g",
                "60",
                "-bf",
                "2",
                "-c:a",
                "aac",
                "-ar",
                "48000",
                "-b:a",
                "256k",
                "-ac",
                "2",
                "-map_metadata",
                "-1",
                "-movflags",
                "+faststart",
                output,
            ],
            stdin=subprocess.PIPE,
        )
    stills = [
        0,
        30,
        120,
        160,
        262,
        360,
        428,
        504,
        527,
        621,
        724,
        768,
        851,
        933,
        1029,
        1086,
        1144,
        1192,
        1267,
        1327,
        1334,
        1335,
        1354,
        1381,
        1434,
        1464,
        1497,
        1513,
        1524,
        1549,
        1564,
        1591,
        1629,
        1640,
        1652,
        1669,
        1658,
        1714,
        1831,
        1889,
    ]
    sha = hashlib.sha256()
    # The transformation starts at 44.50, the face resolves at 50.80.
    # The performance continues through the introduction.
    source = None
    for k in range(n):
        if k == 1335:
            match = Image.open("work/journey/1334.jpg").convert("RGB")
            source = subprocess.Popen(
                ["work/render", str(w), "1335", "1680", "1"], stdout=subprocess.PIPE
            )
        if 1335 <= k < 1680:
            raw = source.stdout.read(w * h * 4)
            if len(raw) != w * h * 4:
                raise RuntimeError(f"Missing frame {k}")
            if k == 1679 and source.wait() != 0:
                raise RuntimeError("Metal render failed")
            gate = Image.frombytes("RGBA", (w, h), raw)
            h2 = round(w * 9 / 16)
            y = (h - h2) // 2
            frame = (
                gate.crop((0, y, w, y + h2))
                .convert("RGB")
                .resize((1920, 1080), Image.Resampling.LANCZOS)
            )
        elif k in stills or not args.stills:
            with Image.open(f"work/journey/{k}.jpg") as picture:
                frame = picture.convert("RGB")
        else:
            continue
        if 1335 <= k < 1346:
            phase = (k - 1335) / 11
            frame = Image.blend(match, frame, phase * phase * (3 - 2 * phase))
        if 1662 <= k < 1680:
            # The light in her eyes opens back onto the real-time sky.
            with Image.open(f"work/journey/{k}.jpg") as picture:
                a = (k - 1662) / 18
                frame = Image.blend(frame, picture.convert("RGB"), a * a * (3 - 2 * a))
        if args.stills and k not in stills:
            continue
        if frame.size != (1920, 1080):
            raise RuntimeError("Wrong source size")
        if not args.stills:
            # Leave room for responsive captions in the live edition.
            folder = Path("work/clean")
            folder.mkdir(parents=True, exist_ok=True)
            frame.resize((896, 504), Image.Resampling.LANCZOS).save(
                folder / f"{k}.jpg", quality=98, subsampling=0
            )
        frame = compose(frame, k)
        if k in stills:
            folder = Path("work/frames")
            folder.mkdir(parents=True, exist_ok=True)
            frame.save(folder / f"{k:04}.jpg", quality=96, subsampling=0)
        if not args.stills:
            rgb = frame.tobytes()
            sha.update(rgb)
            encoder.stdin.write(rgb)
            if k % 150 == 0:
                print("Frame", k, flush=True)
    if not args.stills:
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Encode failed")
        print("Frame SHA-256", sha.hexdigest())
        Path("work/frames.sha256").write_text(sha.hexdigest() + "\n")
        print(output)


if __name__ == "__main__":
    main()
