# Nugget Faceoff

Round-based arena shooter (practice vs bots, 1v1–5v5, first to 5 rounds) built around models made in Nugget Modeler.

## Models
Put `.model.json` exports in `models/`. Until a file exists the game uses a block placeholder.

| File | Weapon |
|---|---|
| `models/ak47.model.json` | Assault Rifle |
| `models/sniper.model.json` | Sniper |
| `models/deagle.model.json` | Desert Eagle ✅ |
| `models/knife.model.json` | OTF Knife |

Attach points the game reads: **Muzzle** (spike out of the barrel — sets which way the gun faces), **Hand** (grip), **Eye** (aim-down-sights spot). A group named **Mag** drops out on reload. An animation named **fire** plays on each shot. Any size is fine — guns are scaled to real length in code.
