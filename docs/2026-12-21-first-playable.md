# Heirs to Everything, first playable: implementation plan

**Goal:** a complete, replayable run as Philip the Bold (Feb 1384 to c. 1419) with a real-relief 3D map, a walkable Bruges market and a face-to-face conversation with Margaret of Male.
**Architecture:** the rules (`src/core`) are pure JS, seeded and tested without a screen. The 3D (`src/world`) only draws state. The UI (`src/ui`) is DOM on top of one canvas.
**Stack:** three.js 0.188 (WebGPU, automatic WebGL2), Vite, Vitest, Blender 5.3 for models.
**Spec:** design doc "Heirs to Everything: ontwerp" (claude.ai artifact b283c1d9).

## Global constraints
- All in-game text English. No AI at runtime. No living people.
- iPad Air / iPhone 17: 30 fps or more. MacBook Air 2019: playable at low quality. First load under 15 s on wifi (assets under 40 MB).
- Playable with one thumb, and with mouse and keyboard.
- Every historical claim has a label (Documented / Disputed / Invented); documented and disputed ones a source.
- One save per run. A ruler's death is always announced a turn ahead.
- Turn = season in crisis, year in peace. 3 actions a turn. 12 to 15 turns a ruler.
- Win: Burgundy and Flanders in one hand and Brabant secured, by c. 1419.

## Units
| File | Responsibility |
| --- | --- |
| core/rng.js | `rng(seed) -> {next, int, pick, chance, state}` |
| core/setup.js | `newRun({seed, legacy}) -> state` |
| core/content.js | events, actions, heirlooms |
| core/facts.js | sourced facts |
| core/engine.js | `startTurn, choose, act, endTurn, succeed, runResult` |
| core/legacy.js | what survives a run, save and load |
| world/stage.js | renderer, quality, loop, scene switching |
| world/map.js, bruges.js, chamber.js | the three places |
| ui/*.js | screens |

## Review focus
1. Reload in the middle of a choice: same choice comes back, no reroll.
2. Storage missing or corrupt: game starts, says progress will not be kept.
3. Every random path (heir dead, no children, no gold) reaches an ending, never a dead end.
4. WebGPU absent or failing: falls back to WebGL2.
5. Phone in portrait, landscape and with large text: nothing unreachable.
