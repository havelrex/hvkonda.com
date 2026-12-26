#!/bin/bash
# Cuts the home page clips out of the full video.
# Each clip gets a 1440p version, a 720p phone version and a still.
# Usage: scripts/prep-video.sh source/hero-original.mp4
set -euo pipefail
[ -f "${1:-}" ] || { echo "Usage: $0 path/to/video"; exit 1; }
src=$1
out="$(cd "$(dirname "$0")/.." && pwd)/assets/video"
mkdir -p "$out"

clip() { # name, start second, length in seconds
  ffmpeg -nostdin -v error -y -ss "$2" -t "$3" -i "$src" -an -filter_complex \
    "[0:v]split=3[a][b][c];[a]scale=-2:1440[big];[b]scale=-2:720[small];[c]scale=-2:900[still]" \
    -map "[big]" -c:v libx264 -preset medium -crf 23 -maxrate 12M -bufsize 24M -pix_fmt yuv420p -movflags +faststart "$out/$1.mp4" \
    -map "[small]" -c:v libx264 -preset medium -crf 25 -pix_fmt yuv420p -movflags +faststart "$out/$1-mobile.mp4" \
    -map "[still]" -frames:v 1 -update 1 -q:v 4 "$out/$1.jpg"
}
clip about   7.25  2.05
clip dev     11.70 1.95
clip media   9.45  2.05
clip roles   3.10  1.65
clip contact 31.60 4.00
ls -lh "$out"
