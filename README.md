# Heirs to Everything

A dynasty roguelite by Wolter Studios: Burgundy, 1384 to 1420. Live at https://heirs-to-everything.vercel.app

`npm install`, then `npm run dev` (http://localhost:5199). A push to `main` runs the tests, builds, and goes live. If a test fails, the old version stays online.

## Adding things

Every file in `src/content` is picked up by itself. Nothing has to be registered.

| You want | Do | Then change |
|---|---|---|
| a scene at the council | `npm run new scene wool-strike` | `src/content/scenes/85-wool-strike.js` |
| a scene with roles, for whoever fits | add `cast: (s, r) => ({ one: id })` | see `src/content/scenes/65-blood.js` |
| a person | `npm run new person isabella` | `src/content/people/isabella.js` |
| someone who can raise a child | add a line in `src/content/teachers.js` | skills, one trait, friends |
| a place to walk through | `npm run new place dijon` | `src/content/places/dijon/` (`place.js` words, `scene.js` 3D) |
| a fact | add a line in `src/content/facts/` | needs a source from `sources.js` |
| an action on the map | add a line in `src/content/actions/` | `n`, `d`, `cost`, `on`, `h`, `do` |
| a screen | a new file in `src/ui/screens/` | its methods are the names used in `btn('name:argument')` |
| a real child or marriage | `src/content/names.js` | with a fact in `facts/15-family.js` |
| an heirloom, motto, trait | `src/content/lists.js` | its effect is in `src/rules/` |

`npm test` explains mistakes in plain words, for example: *scene "wool-strike": choice 1: land "flandres" does not exist*.

## Where things live

- `src/content`: words, people, facts, places. Start here.
- `src/rules`: what the game does with them. Plain functions on one state object, no screen code. `family.js` is blood, births, upbringing and weddings; `will.js` is the will, who accepts whom, and the day a ruler dies.
- `src/kits`: building blocks for places: `build.js` (walls, roofs, windows), `folk.js` (townspeople), `walk.js` (walking and crowds), `human.js` (faces up close), `surface.js` (weathered stone, leaded glass, painted wood, the sky).
- `src/world`: the map and the candle-lit room.
- `src/engine`: loading, drawing, changing place, updates. Rarely needs a change.
- `src/ui`: the screens.

## The family

- Everyone with `kin: 1` is in the family tree. `dad`, `mum` and `wed` are ids; `in: 1` means married in, and those never inherit. What people are to each other is worked out by `relation()`.
- `traits` has three places: `born`, `raised`, `life`. `sk` holds four skills from 0 to 10. A child also has `gift` (talent) and `by` (who raises it).
- A land with `by` belongs to the house, but that relative rules it. `held(s)` is only what you rule yourself; `won(s)` also counts loyal relatives.
- Nobody becomes a parent before eighteen, and there are never more than about 28 living people in the family.
- The dossier with sources is `docs/dossier-family.json`.

## Rules that keep it smooth

- Load pictures and models only through a `bag()` from `engine/assets.js`, and empty it in `dispose()`. That gives retries, progress, caching and memory use for free.
- Go to a place only through `director.go()`. It shows a picture and a bar, prepares everything behind it, and offers a way out if something fails.
- In long building work, `await breathe()` between steps.
- Changed the shape of a run (the state object)? Raise `SAVE` in `rules/setup.js` and add a step in `rules/saves.js`. New lands, people and numbers are filled in by themselves.
- All text in the game is English. Every historical claim is a fact with a label and a source.

## Checks

- `npm test`: rules, balance, old saves, all content.
- `npm run many 1000`: plays a thousand dynasties in six ways, and reports wins, brothers with armies, stuck runs and the slowest turn.
- `npm run build && npm run preview`, then `npm run trouble` (breaks downloads, graphics and screens on purpose) and `npm run smooth` (waiting times and memory at iPad size). `node tools/auto.mjs 3` plays whole dynasties.
- `lab.html?p=bruges` shows one place without the game; add `&cam=x,y,z,tx,ty,tz` to look from anywhere. `npm run still bruges` makes its loading picture.
- `npm run portraits` makes the small faces for the family tree again (needs `npm run dev`).
- `?gl` forces WebGL2, `?quality=low|medium|high` sets the picture.
- `tools/*.py` rebuild the models and the map; not needed to run the game.

Not built yet: choosing marriages, goals and secrets, council seats and factions (steps 2 to 4 of the dynasty design), the wedding prologue of 1369, a second starting ruler.

Credits: Poly Haven and MakeHuman (CC0), Mapzen terrain tiles, Natural Earth, three.js (MIT), Alegreya and Grenze Gotisch (OFL). Borders checked against Cliopatria (CC BY 4.0).
