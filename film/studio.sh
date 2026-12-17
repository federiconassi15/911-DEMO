#!/usr/bin/env bash
set -euo pipefail
mkdir -p work/studio
python3 scripts/panel.py
node film/studio.mjs
LP_NUM_THREADS=7 python3 -u film/render.py work/studio 1920 stream | ffmpeg -y -nostdin -loglevel error -f rawvideo -pix_fmt rgba -s 1920x1080 -framerate 60 -i pipe:0 -vf 'scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p' -threads 4 -c:v libx264 -preset veryfast -crf 15 -g 120 -color_primaries bt709 -colorspace bt709 -color_trc bt709 -movflags +faststart work/studio.mp4
