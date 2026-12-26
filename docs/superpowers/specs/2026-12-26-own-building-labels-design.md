# Own Building Letter Labels

Date: 2026-12-26  
Status: approved design (pending implementation plan)

## Goal

Draw a short letter on each of **our** buildings in the interactive browser
viewer so a Command Center, Barracks, Factory, and the rest can be told apart
without clicking the sphere.

## Scope

**In scope**

- Viewer only: `viewer/index.html`, `viewer/viewer.js`, and
  `viewer/building_labels.js` for the pure lookup
- Own units only, and only when `is_structure === true`
- Light label centered inside the existing dark-blue structure circle
- Cache-buster bump on `viewer.js?v=` (and the new module if it is a separate
  script)

**Out of scope**

- Enemy buildings, including fog-off actual positions
- Workers and army units
- MP4 / Pillow renderer
- Extract or frame-file schema changes
- A legend panel

## Letter map

| Building | Label |
|----------|-------|
| Command Center | CC |
| Orbital Command | OC |
| Planetary Fortress | PF |
| Supply Depot | SD |
| Refinery | R |
| Barracks | Bx |
| Factory | F |
| Starport | S |
| Engineering Bay | EB |
| Armory | A |
| Bunker | B |
| Missile Turret | T |
| Sensor Tower | ST |
| Ghost Academy | GA |
| Fusion Core | FC |
| Tech Lab | TL |
| Reactor | Rx |

Aliases use the same letter as the base building:

| Variant ids | Label |
|-------------|-------|
| COMMANDCENTERFLYING (36) | CC |
| ORBITALCOMMANDFLYING (134) | OC |
| SUPPLYDEPOTLOWERED (47) | SD |
| REFINERYRICH (1943) | R |
| BARRACKSFLYING (46) | Bx |
| FACTORYFLYING (43) | F |
| STARPORTFLYING (44) | S |
| BARRACKSTECHLAB (37), FACTORYTECHLAB (39), STARPORTTECHLAB (41), TECHLAB (5) | TL |
| BARRACKSREACTOR (38), FACTORYREACTOR (40), STARPORTREACTOR (42), REACTOR (6) | Rx |

Base ids: COMMANDCENTER 18, SUPPLYDEPOT 19, REFINERY 20, BARRACKS 21,
ENGINEERINGBAY 22, MISSILETURRET 23, BUNKER 24, SENSORTOWER 25, GHOSTACADEMY 26,
FACTORY 27, STARPORT 28, ARMORY 29, FUSIONCORE 30, PLANETARYFORTRESS 130,
ORBITALCOMMAND 132.

An unmapped `unit_type` draws no letter. Older frame files that omit
`is_structure` get no letter.

## Drawing

After `drawFilledCircle` for an own structure, if the lookup returns a label,
draw it centered on the marker. Fill is light, contrasting with
`COLORS.ownStructure`. Font size scales with `markerRadius(u)` and stays at
least large enough for a two-character label to be readable at zoom 1. The
click target is unchanged.

## Architecture

| Piece | Role |
|-------|------|
| `viewer/building_labels.js` | `ownBuildingLabel(unitType)` → label or `null` |
| own-unit draw loop in `renderFrame` | after the circle, draw the label |
| `index.html` | load `building_labels.js` before `viewer.js`, bump `?v=` |

No extract change. Labels work on already-cached frame files because
`unit_type` is already stored.

## Testing

- Node tests for the lookup: each mapped Terran building, flying/lowered/addon
  aliases, SCV returns `null`, unknown id returns `null`
- Browser: load a match with a Terran base, confirm CC/SD and production
  buildings show the letters, zoom still works, clicking a labeled building
  still opens unit detail

## Success criteria

1. Each mapped own building shows its letter inside the sphere.
2. Enemy markers and own mobile units stay unlabeled.
3. Existing cached frame files show labels without re-extract.
4. Cache-buster bumped so test_lab embeds pick up the change after deploy.
