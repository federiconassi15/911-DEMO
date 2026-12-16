#!/usr/bin/env bash
set -euo pipefail
mkdir -p delivery
node film/voice.mjs
python3 film/mix.py
ffmpeg -v error -y -i work/picture.mp4 -loop 1 -framerate 48 -t 3 -i work/end.png -i work/mix.wav -filter_complex "[0:v]setsar=1,fade=t=out:st=35.55:d=0.45[v0];[1:v]format=yuv420p,setsar=1,fade=t=in:st=0:d=0.24,fade=t=out:st=2.57:d=0.43[v1];[v0][v1]concat=n=2:v=1:a=0[v]" -map '[v]' -map '2:a' -c:v libx264 -crf 17 -preset fast -threads 7 -g 96 -pix_fmt yuv420p -colorspace bt709 -color_trc bt709 -color_primaries bt709 -metadata title="FED-003 — Engineered for the Limit" -c:a aac -b:a 256k -movflags +faststart -t 39 delivery/FED-003.mp4
ffmpeg -v error -y -i delivery/FED-003.mp4 -vf 'fps=24,scale=1280:720:flags=lanczos' -threads 6 -preset fast -crf 25 -c:v libx264 -g 48 -c:a aac -b:a 128k -movflags +faststart work/web.mp4
mkdir -p site/film
rm -f site/film/p[0-9][0-9][0-9]
split -b 768k -d -a 3 work/web.mp4 site/film/p
python3 -c 'import json,glob;json.dump(sorted(x[5:] for x in glob.glob("site/film/p*")),open("site/film/list.json","w"))'
