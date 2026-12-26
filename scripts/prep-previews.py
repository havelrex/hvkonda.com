#!/usr/bin/env python3
"""Cuts the silent hover previews for the promo cards on the Creative page.
Run from the project folder:  python3 scripts/prep-previews.py
Each shot is (start, end, centre): seconds, and where the crop sits (0 left, 1 right)."""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

CLIPS = {
    "2027": ("source/promo-2027.mp4", [(35.0, 36.3, .47), (7.3, 8.5, .5), (24.4, 25.5, .43), (22.9, 24.2, .74), (27.1, 28.5, .49), (28.8, 30.0, .6), (30.2, 31.35, .5)]),
    "2026": ("source/promo-2026.mp4", [(.6, 2.0, .49), (8.1, 9.3, .5), (16.9, 17.8, .5), (40.5, 41.9, .68), (43.45, 44.3, .45), (69.0, 70.5, .49)]),
    # The hoodie video itself is 360p; these are the same shots in HD from the 2026 film.
    "hoodies": ("source/promo-2026.mp4", [(57.26, 57.78, .55), (58.74, 59.62, .5), (61.52, 62.5, .55), (62.62, 63.48, .5), (63.58, 64.55, .47), (57.86, 58.64, .5)]),
}

def cut(name):
    src, shots = CLIPS[name]
    inputs, chain = [], ""
    for i, (a, b, x) in enumerate(shots):
        inputs += ["-ss", str(a), "-t", f"{b - a:.3f}", "-i", src]
        crop = f"crop=ih*4/3:ih:max(0\\,min(iw-ow\\,iw*{x}-ow/2)):0"
        chain += f"[{i}:v]{crop},scale=1200:900,setsar=1,fps=24000/1001,format=yuv420p[v{i}];"
    chain += "".join(f"[v{i}]" for i in range(len(shots))) + f"concat=n={len(shots)}[v]"
    out = f"assets/video/preview-{name}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", chain, "-map", "[v]", "-an",
                    "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", out], check=True)
    if name != "hoodies":  # its first shot differs from the card's picture, which stays as it is
        a, _, x = shots[0]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-i", src, "-frames:v", "1", "-q:v", "3", "-vf",
                        f"crop=ih*4/3:ih:iw*{x}-ow/2:0,scale=1440:1080,format=yuvj420p", f"assets/images/promo-{name}.jpg"], check=True)

names = sys.argv[1:] or CLIPS  # e.g. python3 scripts/prep-previews.py hoodies
with ThreadPoolExecutor() as pool:
    list(pool.map(cut, names))
