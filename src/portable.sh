#!/bin/sh
set -eu
# A compact fallback plus synchronized audio for the live renderer. The Sites
# Worker also holds the entire codebase and four local point buffers.
cd "$(dirname "$0")/.."
for pass in 1 2
do
  if [ "$pass" = 1 ]; then set -- -an -f null /dev/null
  else set -- -c:a aac -b:a 112k -ac 2 -movflags +faststart -map_metadata -1 site/film.mp4
  fi
  ffmpeg -hide_banner -loglevel error -y -i outputs/Astra-6.3.mp4 \
     -framerate 30 -start_number 0 -i work/clean/%d.jpg -map 1:v -map 0:a -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -colorspace bt709 -color_primaries bt709 -color_trc bt709  -c:v libx264 -preset slow -threads:v 6 -pix_fmt yuv420p \
     -pass "$pass" -passlogfile work/portable -g 60 -b:v 655k "$@"
done
