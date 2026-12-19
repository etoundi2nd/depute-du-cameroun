# Députés du Cameroun

Site statique, mobile first, listant les 180 députés de la 10e législature de l'Assemblée nationale du Cameroun : photo, nom, parti, circonscription, région d'élection et région d'origine, avec filtres multi-sélection (région d'élection, région d'origine, parti) et recherche. Les filtres sont dans l'URL, donc partageables.

Aucune dépendance, aucun build côté front : tout le site est dans `public/`.

## Données

| Fichier | Rôle |
|---|---|
| `data/annuaire.json` | Données brutes de l'[annuaire officiel](https://assnatcm.com/fr/deputes/annuaire) (généré par `scripts/scrape.py`) |
| `data/overrides.json` | Corrections par député (clé = slug) : `origin`, `originConfidence`, `region`, `circonscription`, `note` |
| `public/data/deputes.json` | Fichier final lu par le site (généré par `scripts/build.py`) |

Par défaut, la région d'origine est celle de la circonscription (affichée avec `≈`). Pour la renseigner ou la corriger, ajoutez une entrée dans `data/overrides.json` :

```json
"osih-joshua": { "origin": "Sud-Ouest", "originConfidence": "manual" }
```

puis :

```sh
python3 scripts/build.py        # régénère public/data/deputes.json, liste les régions d'origine manquantes
```

Pour rafraîchir depuis le site officiel (nouvelles photos incluses) :

```sh
python3 scripts/scrape.py && python3 scripts/build.py
```

`originConfidence` : `manual` (vérifié), `high` (forte présomption), `low` (région de la circonscription, affichée avec `≈`).

## Développement local

```sh
python3 -m http.server -d public 8000
```

## Déploiement (Cloudflare Pages)

- **Build command** : *(vide)* — ou `python3 scripts/build.py`
- **Build output directory** : `public`

Ou en ligne de commande : `npx wrangler pages deploy public --project-name les-deputes-du-cameroun`
