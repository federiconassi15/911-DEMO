#!/usr/bin/env bash
set -euo pipefail
node film/voice.mjs
python3 film/mix.py
python3 film/mark.py | ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 1920x1080 -framerate 60 -i pipe:0 -vf 'scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p' -threads 3 -c:v libx264 -preset veryfast -crf 13 -color_primaries bt709 -colorspace bt709 -color_trc bt709 work/end.mp4
