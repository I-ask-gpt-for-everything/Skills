---
name: garden-3d-page
description: Build the client 3D garden page, one self-contained HTML file a landscaper sends to a client, from an AutoCAD garden plan (DWG) or a scene.json already read from one. The page turns, zooms, names every plant, has a walking mode, and falls back to still pictures on weak phones. Use when the user asks for a 3D page, 3D walkthrough or 3D view of a garden or of an AutoCAD plan, or wants to continue or change an existing one. For pages sent by Outdoor Design (the user's own studio, the default for their client gardens) use garden-3d-outdoor, which builds on this skill.
argument-hint: "<garden name or folder> [what to change]"
---

# garden-3d-page

Make or change the client 3D page for: **$ARGUMENTS**

Status: second version, 2026-11-29. The template is data-driven: a garden is two files, `scene.json` (geometry) and `garden.json` (title, views, walking start, overrides). It was proven on two gardens (a client garden rebuilt from the template, plus the invented example). The first client garden still runs on the old code in its own folder. This public copy holds the instructions and plant data; the template's page code stays on the Owner's PC.

## What you produce

One HTML file, under 7.4 MB, that opens by double click with no server and no internet: the garden in 3D with three.js, plant data, optional tree models and the fallback pictures all inside the file.

## Continuing an existing page

If the garden folder already has `3d/STATE.md`, read it and work there. Do not start from the template. The finished examples are client gardens on the Owner's PC; they are not in this repo.

## Starting a new garden

All commands are PowerShell, run from `<garden folder>\3d`.

1. **Copy the template.** Create `<garden folder>\3d\` and copy `template\` from this skill into it. Then `npm ci` and `npx playwright install chromium`. If local Playwright fails, the tests fall back to `C:/Users/User/lf-dwg/node_modules/playwright` and say so.
2. **Read the drawing (if there is no scene.json yet).** Follow `reader\README.md`: a temporary detached worktree of the app repo at `origin/main`, `npx tsx read-dwg.ts <drawing> <out>` gives `model.json` and a layer list; `node reader/render-plan.cjs` draws the plan; `node reader/list-fills.cjs <model>` numbers every hatch, and `list-fills.cjs <model> '0' '1,2'` puts chosen fills side by side to tell them apart. Copy `reader/make-scene.cjs`, fill the one mapping block at the top (lot, entrance, layer to species, fill index to area role and key, object kinds), and run it to write `scene.json`. Remove the app worktree afterwards (`git -C <app> worktree remove <path>`); never commit in it.
3. **Write `garden.json`.** Copy `example\garden.json`: Greek title and subtitle, output file name, views (key, Greek label, camera position and target in plan metres), walking start, `modelTransform` printed by make-scene (for the floor overlay), and any `areaOverrides`. The contract for both files is in `SCENE.md`; read it, do not guess fields.
4. **Build:** `node make.cjs` (build, grab the still pictures from the page, build again; about 4 minutes).
5. **Check** as below, look at every picture yourself, fix, repeat.
6. **Write `3d\STATE.md`:** what the page is, commands, what was guessed, what the Owner or client said, open items.

Nothing garden-specific belongs in `src\` or the test scripts. If a garden needs something the code cannot express, add a general option (read from `garden.json` or `scene.json`) and document it in `SCENE.md`, so the next garden gets it too.

## Rules that came from the Owner and the client

- Trees and positioned plants keep the drawing's coordinates. Trees may never be moved. Spread shrubs (`beds` with `mixes`) are placed by code inside their bed and may be re-spread.
- Nothing is invented outside the garden: no house, no neighbour trees, no background. An unknown side stays empty.
- Unknown surfaces or heights are not guessed silently: pick the plainest reading, write it in STATE.md as a guess, list it for the Owner.
- Floor: the whole lot is planting soil; gravel only where the drawing hatches gravel (`role: gravel`); paving, beds and edging sit on top. Unhatched strips that hold plants are planting ground, not gravel.
- No angles that are not in the plan. Drawn hatches carry spikes, slivers and notches where three surfaces meet; `clean.cjs` tidies them at load (see `SCENE.md`). After any floor change look at the junctions close up (`closeshot.cjs` with a camera there), not only the overview.
- Trees on paving or gravel stand in round pits (soil, thin steel ring), never in the square patch the drawing leaves.
- Vegetable gardens are in the ground unless the Owner says raised: a drawn `vegetable-table` that is really a bed maps to `vegetable-bed` with `objectKinds`. A tap is a Greek stone wall fountain (arched niche, split schist, stone trough) with its back to the plot edge; `tap: "post"` only if asked.
- All page text is Greek. Plant cards show the Greek name and the Latin name.
- No firm or brand name on the page unless the Owner asks for one. A brand is the optional `brand` field in `garden.json` (`SCENE.md`); the Outdoor Design one is set by the `garden-3d-outdoor` skill. No external requests (no web fonts, no CDN).
- Client files (drawings, model.json, scene.json, garden.json, the built page) stay on this PC. Never commit or push them, never host the page. The Owner's copy goes to their Google Drive, private and unshared. The skill folder and template must never hold a client's outline, coordinates, layer names or text: grep before copying anything back into the skill.

## Plant realism

Plants are thousands of small flat cards with painted pictures (`src\textures.js` painters, species in `src\species.js`, building in `src\main.js`). The starter library has 11+ species; add new ones there (species data is not client data). What made plants read as real in plan 2:

- Leaf card size matches the real leaf relative to the plant. Myrtle, hebe, erigeron, lavender, salvia and mastic leaflets are small; pittosporum, photinia and lemon medium. Big uniform cards read as painted tiles.
- Irregular silhouette, never a perfect ball or egg: a few bulges and dips, sprigs past the outline, an uneven top, a wider skirt where the species has one.
- Depth: interior and lower leaves darker, sunlit outer leaves lighter, a slight highlight on glossy species, small per-leaf colour variation with a few older leaves. A soft dark contact shadow where the plant meets the ground.
- Kept garden form: lower branches pruned, stems visible, tidy crown. Trees get a short clear trunk and 3-4 scaffold branches into an open crown, never a ball on a pole; bark colour and texture first, a little crookedness, thicker at the base.
- Species habit: compare with at least 6 photos of garden-kept specimens (not wild plants) or written descriptions before the Owner sees it. Flowers sit where the species carries them (lavender on thin stems above the foliage, salvia spread over the outer half), not as a coloured cap.
- Height fits the drawn footprint: for `dome` or `ball` shapes keep height at most about 1.1 times the drawn width, or small-footprint shrubs turn into columns. The sheet's same-scale row shows sizes between species.
- After every pass check the contact sheet for two failures: leaves too big, and plants going bare or see-through (salvia overshot to bare twigs once).
- Budget: keep desktop cards within about +15% per pass; pay for added outer cards by dropping hidden inner ones. Plan 2 sits at about 16,400 desktop cards.
- Realism passes go well with Codex `gpt-6.2-sol` at xhigh, with a brief that lists per species what reads as fake and what the real plant looks like, and forbids touching `courtyard.js` and `plot.js`.

## How the page is built (so changes land in the right place)

- `build.mjs` reads `garden.json`, embeds scene, bundle, stills and optional GLB models, and checks the 7.4 MB limit on the real byte size.
- `config.cjs` reads both files and runs `clean.cjs` once (cached in the temp folder); every build and test sees the cleaned floor, `drawn` keeps the original.
- `src\courtyard.js` builds the ground from `areas` by `role` and objects by `kind` (`src\fountain.js` and `src\stone.js` build the wall fountain); `src\plot.js` turns hatch loops into shapes. Crossed CAD hatches fill every part the outline wraps; `fill: "evenodd"` per area opts out (see `SCENE.md`).
- Phones get a lighter version (every other card, each bigger). `?full` forces the computer version; `?specimen` shows every species alone.
- If the device cannot draw 3D, loses the picture twice, or takes over 45 s, the page shows still pictures; the overview turns by drag through pre-made frames. The hint line ends with a letter A to F that tells why.
- Walking mode (computer only): captured mouse looks, W A S D moves, Space and C go up and down, stops at the plot edge and at trunks.
- Debug hooks for tests: `window.__ready`, `window.__screen`, `window.__surfaceAt(x, y)`.

## Build and check

From `3d\`, PowerShell. Add `--garden <path>` to any command to use another garden.json.

```powershell
node make.cjs
node test-all.cjs
```

`test-all.cjs` runs check (positions, species), uitest, hovertest, stilltest, losstest and floortest, one PASS/FAIL line each, non-zero exit on any failure. Then, with a real GPU window:

```powershell
$env:GPU = '1'
node turntest.cjs
node perf.cjs
node frametest.cjs
node walktest.cjs
node shot.cjs
$env:SPEC = '1'
node plantshots.cjs
node sheet.cjs
Remove-Item Env:GPU, Env:SPEC
```

- **Floor check (every garden, every floor change):** `node floortest.cjs` samples a grid over the lot, compares the surface scene.json predicts with what the page draws (`__surfaceAt`), fails above 1%, and writes `shots\floor-overlay.jpg` (drawing outlines red, scene areas blue). The number only proves page and scene agree; look at the overlay against `plan.png` to see that the scene matches the drawing.
- `node closeshot.cjs` writes close shots of every fountain, tree pit and vegetable bed, plus any camera given as `name=x,y,h:tx,ty,th` (plan metres). Use it to look at floor junctions after a floor change.
- `frametest`: walking under about 55 frames per second feels rough. After adding leaves compare `window.__ready.cards` and `perf.cjs` load time with the run before.
- Look at `shots\` (five views, overlay, sheet) yourself before saying anything is done. The tests do not judge looks.

Known traps:

- The software renderer (no `GPU`) is very slow and hangs on close views. Use `$env:GPU='1'` for anything that moves the camera.
- Mouse capture in the walking tests only works while the test window keeps focus. A run where walking never captures the mouse is a focus problem, not a page problem.
- The Drive upload tool takes at most 10 MB after encoding, so the page must stay under 7.4 MB. Still pictures and turning frames are the first place to save size.
- Drive content cannot be replaced in place: upload the new file under the same name and rename the previous one "OLD n (what changed)".
- Never put the `THREE` namespace itself in a debug hook: the whole library lands in the file.
- Codex runs in this folder need the sandbox off (Playwright, esbuild). Tell the Owner model and effort for each run.

## Finishing

Report to the Owner in plain words: what changed, what you checked and how, what you guessed, and the list of your own choices for veto. Update `3d\STATE.md` in the same turn.
