#!/bin/sh
set -eu

# Lower peak bitrate for the vertical social cut, with the master's audio.
cd "$(dirname "$0")/.."
ffmpeg -hide_banner -v error -y -i outputs/Astra-6.3.mp4 \
  -c:v libx264 -threads:v 1 -preset slow -crf 15 -maxrate 23M -bufsize 26M \
  -pix_fmt yuv420p -profile:v high -level:v 4.1 -g 60 -bf 2 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a copy -movflags +faststart -map_metadata -1 outputs/Astra-6.3-X.mp4
