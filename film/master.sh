#!/usr/bin/env bash
set -euo pipefail
mkdir -p delivery
if [[ "${1:-}" != "--mixed" ]]; then bash film/audio.sh; fi
ffmpeg -v error -y -i work/studio.mp4 -i work/track.mp4 -i work/end.mp4 -i work/mix.wav -filter_complex "[0:v]setsar=1[v0];[1:v]setsar=1[v1];[2:v]setsar=1[v2];[v0][v1][v2]concat=n=3:v=1:a=0[v]" -map '[v]' -map '3:a' -c:v libx264 -crf 16 -preset veryfast -threads 7 -g 120 -pix_fmt yuv420p -colorspace bt709 -color_trc bt709 -color_primaries bt709 -metadata title="FED-003 — Engineered for the Limit" -c:a aac -af volume=-0.5dB -b:a 256k -movflags +faststart -t 90 work/final.mp4
cat work/final.mp4 > delivery/FED-003.mp4
ffmpeg -v error -y -i delivery/FED-003.mp4 -vf 'fps=30,scale=1280:720:flags=lanczos' -threads 6 -preset fast -crf 24 -c:v libx264 -g 60 -c:a aac -b:a 128k -movflags +faststart work/web.mp4
mkdir -p site/film
rm -f site/film/p[0-9][0-9][0-9]
split -b 768k -d -a 3 work/web.mp4 site/film/p
python3 -c 'import json,glob;json.dump(sorted(x[5:] for x in glob.glob("site/film/p*")),open("site/film/list.json","w"))'
