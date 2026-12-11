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
        default=1620,
        help="internal resolution before downsampling to 1080",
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
    if not Path("work/journey/576.jpg").exists() or not args.reuse:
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
                "1080x1350",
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
    stills = (
        0,
        10,
        22,
        33,
        47,
        68,
        83,
        94,
        106,
        120,
        139,
        159,
        174,
        189,
        198,
        217,
        232,
        248,
        256,
        270,
        293,
        306,
        313,
        324,
        328,
        334,
        348,
        370,
        393,
        408,
        415,
        422,
        427,
        449,
        468,
        490,
        520,
        543,
        551,
        557,
        561,
        564,
        568,
        571,
        575,
    )
    sha = hashlib.sha256()
    step = 1
    with subprocess.Popen(
        ["work/render", str(w), "0", str(n), str(step)], stdout=subprocess.PIPE
    ) as source:
        for k in range(n):
            raw = source.stdout.read(w * h * 4)
            if len(raw) != w * h * 4:
                raise RuntimeError(f"Missing frame {k}")
            if k not in stills and args.stills:
                continue
            frame = compose(Image.frombytes("RGBA", (w, h), raw).convert("RGB"), k)
            if k in stills:
                frame.save(f"work/frame-{k:03}.jpg", quality=96, subsampling=0)
            if not args.stills:
                rgb = frame.tobytes()
                sha.update(rgb)
                encoder.stdin.write(rgb)
        if source.wait() != 0:
            raise RuntimeError("Render failed")
    if not args.stills:
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Encode failed")
        print("Frame SHA-256", sha.hexdigest())
        Path("work/frames.sha256").write_text(sha.hexdigest() + "\n")
        print(output)


if __name__ == "__main__":
    main()
