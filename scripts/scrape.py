#!/usr/bin/env python3
"""Scrape the official directory (assnatcm.com) into data/annuaire.json and download portraits.

Usage: python3 scripts/scrape.py [--no-photos]
"""
import html, json, re, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://assnatcm.com"
UA = {"User-Agent": "Mozilla/5.0 (depute-du-cameroun scraper)"}


def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    return data if binary else data.decode("utf-8")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(s or "")).strip() or None


def parse(page):
    out = []
    for card in re.findall(r'<article class="an-card an-member">(.*?)</article>', page, re.S):
        g = lambda p: (m := re.search(p, card, re.S)) and clean(m.group(1))
        loc = g(r'an-member-loc">(.*?)</span>')
        circ, region = (loc.split(" · ") + [None])[:2] if loc else (None, None)
        out.append({
            "slug": g(r'href="/fr/deputes/annuaire/([^"]+)"'),
            "name": re.sub(r"^Hon\.\s*", "", g(r'class="an-card-link"[^>]*>(.*?)</a>') or ""),
            "party": g(r'an-member-party"><i aria-hidden="true"></i>(.*?)</span>'),
            "circonscription": circ,
            "region": region,
            "photoUrl": BASE + g(r'<img src="([^"]+)"'),
        })
    return out


def main():
    first = get(f"{BASE}/fr/deputes/annuaire")
    pages = max([1] + [int(n) for n in re.findall(r"[?&]page=(\d+)", first)])
    deps = parse(first)
    for p in range(2, pages + 1):
        deps += parse(get(f"{BASE}/fr/deputes/annuaire?page={p}"))
        time.sleep(0.3)
    deps.sort(key=lambda d: d["name"])
    (ROOT / "data/annuaire.json").write_text(json.dumps(deps, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(deps)} députés")
    if "--no-photos" not in sys.argv:
        photos = ROOT / "public/photos"
        photos.mkdir(parents=True, exist_ok=True)
        for d in deps:
            f = photos / f"{d['slug']}.webp"
            if not f.exists():
                f.write_bytes(get(d["photoUrl"], binary=True))
                time.sleep(0.1)
        print("photos ok")


if __name__ == "__main__":
    main()
