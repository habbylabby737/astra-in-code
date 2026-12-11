"""Decode the entire file and check stream length, codecs and frame count."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

file = Path(sys.argv[1] if len(sys.argv) > 1 else "outputs/Astra-6.3.mp4")
remix = "--remix" in sys.argv
seconds, frames, wh = (6.3, 189, (720, 900)) if remix else (19.2, 576, (1080, 1350))
meta = json.loads(
    subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            str(file),
        ]
    )
)
v, a = meta["streams"]
assert (v["width"], v["height"]) == wh
assert v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
assert v["r_frame_rate"] == "30/1" and int(v["nb_frames"]) == frames
assert a["codec_name"] == "aac" and a["channels"] == 2 and a["sample_rate"] == "48000"
assert (
    abs(float(v["duration"]) - seconds) < 0.0001
    and abs(float(a["duration"]) - seconds) < 0.002
)
subprocess.run(
    ["ffmpeg", "-v", "error", "-xerror", "-i", str(file), "-f", "null", "-"], check=True
)
print(
    f"{frames} frames / {seconds} s / {wh[0]} x {wh[1]} / stereo AAC / SHA-256 {hashlib.sha256(file.read_bytes()).hexdigest()}"
)
