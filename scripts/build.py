#!/usr/bin/env python3
"""Merge data/annuaire.json + data/overrides.json into public/data/deputes.json.

Region of origin defaults to the region of the circonscription (confidence "low")."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
load = lambda p: json.loads((ROOT / p).read_text())

VALID = {"Adamaoua", "Centre", "Est", "Extrême-Nord", "Littoral", "Nord", "Nord-Ouest", "Ouest", "Sud", "Sud-Ouest"}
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
overrides = load("data/overrides.json")

out = []
for d in annuaire:
    o = overrides.get(d["slug"], {})
    circ = o.get("circonscription", d["circonscription"])
    region = o.get("region", d["region"])
    region = REGIONS.get(region, region)
    origin = REGIONS.get(o.get("origin", region), o.get("origin", region))
    if origin and origin not in VALID:
        raise SystemExit(f"{d['slug']}: région d'origine inconnue « {origin} »")
    conf = o.get("originConfidence", "low") if origin else None
    out.append({
        "slug": d["slug"],
        "name": d["name"],
        "party": PARTIES.get(d["party"], d["party"]),
        "partyName": d["party"],
        "region": region,
        "circonscription": circ,
        "origin": origin,
        "originConfidence": conf,
        "note": o.get("note"),
        "photo": f"photos/{d['slug']}.webp",
    })

(ROOT / "public/data/deputes.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
missing = [d["name"] for d in out if not d["origin"]]
print(f"{len(out)} députés · {len(missing)} sans région d'origine:")
for n in missing: print("  -", n)
