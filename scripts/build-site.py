#!/usr/bin/env python3
"""Builds the site to publish: turns mockup/ into site/, with clean links and only the files it uses.
Run from the project folder after any change:  python3 scripts/build-site.py
Then publish the site/ folder on Cloudflare Pages."""
import hashlib
import re
import shutil
from pathlib import Path

URL = "https://hvkonda.com"
OUT = Path("site")
PAGES = {  # page: (title, description)
    "index": ("Havel Konda", "Havel Konda builds software and makes films. Developer, filmmaker, and president of BeaverHacks."),
    "dev": ("Dev | Havel Konda", "Apps and hackathon projects by Havel Konda: OSU Events App, Minty, Crwl, Midas and more."),
    "creative": ("Creative | Havel Konda", "Event promos, merch and the BeaverHacks Podcast, by Havel Konda."),
    "about": ("About | Havel Konda", "I build software, make films, and take people to places they never knew were possible."),
    "beaverhacks-2027": ("BeaverHacks 2027 | Havel Konda", "Oregon State's hackathon returns in April 2027. Join the waitlist, sponsor, judge, or join the team."),
    "hoodies": ("BeaverHacks hoodies | Havel Konda", "The fashion brand we started to raise money for BeaverHacks."),
}
# Clips the slideshow asks for by name
CLIPS = [f"assets/video/{clip}{end}" for clip in ("cover", "home-dev", "home-creative", "home-about") for end in (".mp4", "-mobile.mp4", ".jpg")]

def link(match):
    page = match[1]
    return "/" if page == "index" else f"/{page}"

def fix(text):
    text = re.sub(r"(?<![\w/.-])mockup/([\w-]+)\.html", link, text)
    text = re.sub(r"(?<![\w/.-])mockup/([\w-]+\.(?:css|js))", r"/ui/\1", text)
    text = re.sub(r"(?<![\w/.-])assets/([\w-]+\.(?:css|js))", r"/ui/site-\1", text)
    return re.sub(r"(?<![\w/.-])assets/", "/assets/", text)

if OUT.exists():
    shutil.rmtree(OUT)
(OUT / "ui").mkdir(parents=True)

out = {}
for page, (title, about) in PAGES.items():
    text = fix(Path(f"mockup/{page}.html").read_text()).replace('<base href="../">\n', "")
    address = URL + ("/" if page == "index" else f"/{page}")
    head = f'''<title>{title}</title>
<meta name="description" content="{about}">
<link rel="canonical" href="{address}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#0d0e0a">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{about}">
<meta property="og:url" content="{address}">
<meta property="og:image" content="{URL}/assets/images/share.jpg">
<meta name="twitter:card" content="summary_large_image">'''
    out[f"{page}.html"] = re.sub(r"<title>.*?</title>", lambda _: head, text, count=1)

out["404.html"] = re.sub(r"<main>.*</main>", '<main><section class="closing"><h1 class="statement">Nothing here.</h1><a class="button" href="/">Back to Home</a></section></main>',
                         re.sub(r'\n<link rel="canonical".*', "", out["about.html"]), flags=re.S).replace(PAGES["about"][0], "Not found | Havel Konda").replace(' aria-current="page"', "")

used = set(re.findall(r"/ui/([\w-]+\.(?:css|js))", "".join(out.values())))
for name in used:
    source = Path("assets", name[5:]) if name.startswith("site-") else Path("mockup", name)
    text = source.read_text()
    out[f"ui/{name}"] = text if name.endswith(".css") else fix(text)

everything = "".join(out.values())
files = set(CLIPS) | set(re.findall(r"assets/(?:images|video)/[\w-]+\.\w+|assets/[\w-]+\.pdf", everything))
missing = []
for name in sorted(files):
    if not Path(name).exists():
        missing.append(name)
        continue
    (OUT / name).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(name, OUT / name)

# A short fingerprint on css and js links, so visitors always get the current version
def stamp(match):
    return f"{match[1]}?v={hashlib.md5(out[match[1][1:]].encode()).hexdigest()[:8]}"
for name, text in out.items():
    if name.endswith(".html"):
        text = re.sub(r"(/ui/[\w-]+\.(?:css|js))(?:\?v=\w+)?", stamp, text)
    (OUT / name).write_text(text)

(OUT / "favicon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#efece3"/><path d="M11 12h10v13h3q8 0 8 9v18H22V35h-1v17H11zM36 24h7l3 15 3-15h7l-7 28h-6z" fill="#0d0e0a"/></svg>')
(OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {URL}/sitemap.xml\n")
(OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{URL}/{'' if p == 'index' else p}</loc></url>\n" for p in PAGES) + "</urlset>\n")
(OUT / "_headers").write_text("/ui/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/*\n  Cache-Control: public, max-age=86400\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n")

sizes = [(f.stat().st_size, f) for f in OUT.rglob("*") if f.is_file()]
print(f"{len(sizes)} files, {sum(s for s, _ in sizes) / 1e6:.0f} MB. Biggest: {max(sizes)[1]} ({max(sizes)[0] / 1e6:.0f} MB; Cloudflare's limit is 25)")
print("Missing (not used by any page if only listed in shared code):", ", ".join(missing) or "none")
print("Leftover mockup links:", sum("mockup/" in t for n, t in out.items() if n.endswith(".html")))
