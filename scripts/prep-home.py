#!/usr/bin/env python3
"""Cuts the Home slideshow clips from the full 4K film. Takes a few minutes.
Run from the project folder:  python3 scripts/prep-home.py
Each shot is slowed a little, with in-between frames, so it keeps moving for as long as
its slide is on screen (see TURN and HOLD in mockup/louver.js)."""
import subprocess
from concurrent.futures import ThreadPoolExecutor

SOURCE = "source/promo-2027-4k.mp4"
SHOTS = {"dev": (54.47, 57.22), "creative": (8.55, 11.34), "about": (0.0, 2.75)}  # start, end
LENGTH = 3.6  # seconds, after slowing

def run(*args):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", *map(str, args)], check=True)

def cut(name):
    start, end = SHOTS[name]
    out = f"assets/video/home-{name}"
    run("-ss", start, "-t", end - start, "-i", SOURCE, "-an", "-vf",
        f"scale=1920:1080:flags=lanczos,setpts={LENGTH / (end - start):.4f}*PTS,minterpolate=fps=24000/1001:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", 22, "-maxrate", "8M", "-bufsize", "16M", "-movflags", "+faststart", f"{out}.tmp.mp4")
    run("-i", f"{out}.tmp.mp4", "-vf", "scale=-2:720", "-c:v", "libx264", "-preset", "medium", "-crf", 24, "-movflags", "+faststart", f"{out}-mobile.mp4")
    run("-i", f"{out}.tmp.mp4", "-frames:v", 1, "-update", 1, "-q:v", 4, "-vf", "scale=-2:900,format=yuvj420p", f"{out}.jpg")
    subprocess.run(["mv", f"{out}.tmp.mp4", f"{out}.mp4"], check=True)

with ThreadPoolExecutor() as pool:
    list(pool.map(cut, SHOTS))
