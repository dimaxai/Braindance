#!/usr/bin/env bash
# Full film with more of the phone-sized file budget on the etched iris and drops.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
out=${1:-Shatter-the-Silence-Ink-Cut.mp4}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
BD_COMPACT=1 BD_WIDTH=768 BD_CRF=16 BD_RATE=4600k BD_BUFFER=5600k BD_AUDIO=160k \
  node "$root/scripts/render-film.mjs" "$tmp/master.mp4" --finale
opts="aq-mode=3:aq-strength=0.78:zones=0,299,b=1.15/665,1050,b=1.86/1110,1375,b=1.12/1376,1850,b=1.25/2445,3100,b=1.16/3976,4620,b=1.31/6500,7228,b=0.74"
video=(-map 0:v:0 -c:v libx264 -preset medium -threads 4 -b:v 415k -qcomp 0.72 -x264-params "$opts")
ffmpeg -v error -i "$tmp/master.mp4" "${video[@]}" -an -pass 1 -passlogfile "$tmp/encode" -f null -
ffmpeg -v error -i "$tmp/master.mp4" "${video[@]}" -map 0:a:0 -pass 2 -passlogfile "$tmp/encode" \
  -c:a aac -b:a 108k -movflags +faststart "$out"
