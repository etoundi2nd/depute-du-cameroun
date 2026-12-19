# Députés du Cameroun

Site statique, mobile first, listant les 180 députés de la 10e législature de l'Assemblée nationale du Cameroun : photo, nom, parti, région, circonscription et ethnie, avec filtres multi-sélection (région, parti, ethnie) et recherche. Les filtres sont dans l'URL, donc partageables.

Aucune dépendance, aucun build côté front : tout le site est dans `public/`.

## Données

| Fichier | Rôle |
|---|---|
| `data/annuaire.json` | Données brutes de l'[annuaire officiel](https://assnatcm.com/fr/deputes/annuaire) (généré par `scripts/scrape.py`) |
| `data/tribes-by-circonscription.json` | Ethnie dominante par circonscription, utilisée comme estimation (`≈`) |
| `data/overrides.json` | Corrections par député (clé = slug) : `tribe`, `tribeConfidence`, `region`, `circonscription`, `note` |
| `public/data/deputes.json` | Fichier final lu par le site (généré par `scripts/build.py`) |

Pour renseigner ou corriger une ethnie, ajoutez une entrée dans `data/overrides.json` :

```json
"osih-joshua": { "tribe": "Bakweri", "tribeConfidence": "manual" }
```

puis :

```sh
python3 scripts/build.py        # régénère public/data/deputes.json, liste les ethnies manquantes
```

Pour rafraîchir depuis le site officiel (nouvelles photos incluses) :

```sh
python3 scripts/scrape.py && python3 scripts/build.py
```

`tribeConfidence` : `manual` (vérifié), `high` (nom + circonscription concordants), `low` (estimé d'après la circonscription, affiché avec `≈`).

## Développement local

```sh
python3 -m http.server -d public 8000
```

## Déploiement (Cloudflare Pages)

- **Build command** : *(vide)* — ou `python3 scripts/build.py`
- **Build output directory** : `public`

Ou en ligne de commande : `npx wrangler pages deploy public --project-name depute-du-cameroun`
