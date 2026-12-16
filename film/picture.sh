#!/usr/bin/env bash
# Run from repository root
set -euo pipefail
mkdir -p work/{race,review}
g++ -std=c++17 -O3 film/oaks.cpp -o work/oaks
work/oaks
python3 film/plates.py
node film/eifel.mjs
node film/run.mjs 48
python3 -u film/speed.py 2240 stream | ffmpeg -loglevel error -nostdin -y -f rawvideo -pix_fmt rgba -s 2240x1260 -framerate 48 -i pipe:0 -vf 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p' -threads 4 -c:v libx264 -preset fast -crf 15 -g 96 -color_primaries bt709 -colorspace bt709 -color_trc bt709 -movflags +faststart work/picture.mp4
