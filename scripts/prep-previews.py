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
    # The recap on this Mac is 360p too; these are its shots in HD, also from the 2026 film.
    "2025": ("source/promo-2026.mp4", [(41.9, 43.2, .55), (44.45, 45.2, .5), (45.3, 46.1, .5), (47.28, 48.1, .5), (48.25, 49.3, .5), (49.88, 50.8, .5)]),
    # Vertical, for the Reels row
    "2025-short": ("source/promo-2025-short.mp4", [(2.85, 3.95, .5), (6.25, 7.3, .5), (9.15, 10.4, .5), (18.3, 20.4, .5), (28.0, 30.2, .5), (33.35, 34.9, .5), (40.2, 42.4, .5)]),
    # Full 16:9 frame, the background of the podcast section
    "podcast": ("source/podcast.mp4", [(3.6, 9.0, .5), (66.6, 71.6, .5), (118.4, 123.6, .5), (186.6, 192.0, .5)]),
}

# The same shots uncropped, for the full-screen Creative part of Home.
for name in ("2027", "2026", "hoodies", "2025"):
    CLIPS[f"wide-{name}"] = CLIPS[name]

def cut(name):
    src, shots = CLIPS[name]
    inputs, chain = [], ""
    tall = name.endswith("-short")
    wide = name == "podcast" or name.startswith("wide-")
    size = "540:900" if tall else "1920:1080" if wide else "1200:900"
    for i, (a, b, x) in enumerate(shots):
        inputs += ["-ss", str(a), "-t", f"{b - a:.3f}", "-i", src]
        crop = f"crop=ih*4/3:ih:max(0\\,min(iw-ow\\,iw*{x}-ow/2)):0"
        if tall:
            crop = "crop=iw:iw*5/3"
        if wide:
            crop = "crop=min(iw\\,ih*16/9):min(ih\\,iw*9/16)"
        chain += f"[{i}:v]{crop},scale={size}:flags=lanczos,setsar=1,fps=24000/1001,format=yuv420p[v{i}];"
    chain += "".join(f"[v{i}]" for i in range(len(shots))) + f"concat=n={len(shots)}[v]"
    out = f"assets/video/preview-{name}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", chain, "-map", "[v]", "-an",
                    "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", out], check=True)
    if name.startswith("wide-"):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-frames:v", "1", "-q:v", "4", "-vf", "format=yuvj420p", f"assets/images/{name}.jpg"], check=True)
    if name != "hoodies" and not tall and not wide:  # its first shot differs from the card's picture, which stays as it is
        a, _, x = shots[0]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-i", src, "-frames:v", "1", "-q:v", "3", "-vf",
                        f"crop=ih*4/3:ih:iw*{x}-ow/2:0,scale=1440:1080,format=yuvj420p", f"assets/images/promo-{name}.jpg"], check=True)

# The Home cover: the steps shot that ends the 2027 promo, cropped in a little and
# toward the bottom so faces sit above the big name. The phone version is centred on Havel.
def cover():
    src, start, length = "source/promo-2027.mp4", 31.55, 5.0
    for name, crop, size in (("cover", "crop=iw*.9:ih*.9:iw*.032:ih*.1", "1920:1080"), ("cover-mobile", "crop=ih*.9*9/16:ih*.9:iw*.482-ow/2:ih*.1", "720:1280")):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(length), "-i", src, "-an", "-vf",
                        f"{crop},scale={size}:flags=lanczos,setsar=1,format=yuv420p", "-c:v", "libx264", "-crf", "24", "-preset", "slow",
                        "-movflags", "+faststart", f"assets/video/{name}.mp4"], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "assets/video/cover.mp4", "-frames:v", "1", "-q:v", "4", "-vf", "format=yuvj420p", "assets/video/cover.jpg"], check=True)

if sys.argv[1:] == ["cover"]:
    cover()
    sys.exit()

names = sys.argv[1:] or CLIPS  # e.g. python3 scripts/prep-previews.py hoodies
with ThreadPoolExecutor() as pool:
    list(pool.map(cut, names))
if not sys.argv[1:]:
    cover()
