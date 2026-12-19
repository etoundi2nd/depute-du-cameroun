#!/usr/bin/env python3
"""Merge data/annuaire.json + tribe guesses + data/overrides.json into public/data/deputes.json."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
load = lambda p: json.loads((ROOT / p).read_text())

REGIONS = {"Extreme Nord": "Extrême-Nord", "Extrême Nord": "Extrême-Nord"}
PARTIES = {
    "Rassemblement démocratique du peuple camerounais": "RDPC",
    "Union Nationale pour la Démocratie et le Progrès": "UNDP",
    "Front social démocrate": "SDF",
    "Union Démocratique du Cameroun": "UDC",
    "Parti Camerounais pour la Réconciliation Nationale": "PCRN",
    "Front pour le Salut National du Cameroun": "FSNC",
    "Mouvement pour la Défense de la République": "MDR",
    "Union des Mouvements Socialistes": "UMS",
}

annuaire = load("data/annuaire.json")
by_circ = load("data/tribes-by-circonscription.json")
overrides = load("data/overrides.json")

out = []
for d in annuaire:
    o = overrides.get(d["slug"], {})
    circ = o.get("circonscription", d["circonscription"])
    region = o.get("region", d["region"])
    guess = by_circ.get(circ) if circ else None
    tribe = o.get("tribe", guess)
    conf = o.get("tribeConfidence", "low" if tribe else None) if tribe else None
    out.append({
        "slug": d["slug"],
        "name": d["name"],
        "party": PARTIES.get(d["party"], d["party"]),
        "partyName": d["party"],
        "region": REGIONS.get(region, region),
        "circonscription": circ,
        "tribe": tribe,
        "tribeConfidence": conf,
        "note": o.get("note"),
        "photo": f"photos/{d['slug']}.webp",
    })

(ROOT / "public/data/deputes.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
missing = [d["name"] for d in out if not d["tribe"]]
print(f"{len(out)} députés · {len(missing)} sans ethnie:")
for n in missing: print("  -", n)
