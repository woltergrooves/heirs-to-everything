# Heirs to Everything

A dynasty roguelite by Wolter Studios. First playable: Philip the Bold, 1384 to 1420.

- `npm install`, `npm run dev` to play locally, `npm test` for the rules, `npm run build` for the site in `dist/`.
- `src/core` holds the rules and the words (no screen code), `src/world` the 3D places, `src/ui` the screens.
- `tools/` rebuilds the models and the map: `fetch_assets.py`, `terrain.py`, `people.py`, `crowd.py`, then `pack.py`. Not needed to run the game.
- `tools/auto.mjs` plays whole dynasties through the real screens. `?gl` forces WebGL2, `?quality=low|medium|high` sets the picture.
- Every historical claim lives in `src/core/facts.js` with a label and a source. A test refuses facts without one.

Not built yet: the court in Dijon on foot, the wedding prologue of 1369, a second starting ruler.

Credits: Poly Haven and MakeHuman (CC0), Mapzen terrain tiles, Natural Earth, three.js (MIT), Alegreya and Grenze Gotisch (OFL). Borders checked against Cliopatria (CC BY 4.0).
