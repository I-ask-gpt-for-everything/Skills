---
name: garden-3d-page
description: Build the client 3D garden page, one self-contained HTML file a landscaper sends to a client, from a garden plan already read into scene.json (trees, beds, paving, plant mixes). The page turns, zooms, names every plant, has a walking mode, and falls back to still pictures on weak phones. Use when the user asks for a 3D page, 3D walkthrough or 3D view of a garden or of an AutoCAD plan, or wants to continue or change an existing one.
argument-hint: "<garden name or folder> [what to change]"
---

# garden-3d-page

Make or change the client 3D page for: **$ARGUMENTS**

This copy holds the instructions and the plant data only. The page code (`main.js`, `index.html`, build and test scripts) stays with the landscaper, because it holds one client's plot data. Ask for it before you start a page.

Status: first version, written from one finished garden. It has not been run on a second garden yet. Expect to change the template, and fix this file when a step turns out wrong.

## What you produce

One HTML file, under 7.4 MB, that opens by double click with no server and no internet: the garden in 3D with three.js, plant data, tree models and the fallback pictures all inside the file.

## Continuing an existing page

If the garden folder already has `3d/STATE.md`, read it and `../HANDOFF.md` first and work there. Do not start from the template. Use the finished garden folder of the first project as the example.

## Starting a new garden

You need a `scene.json` for the garden (metres; `trees` with x, y, crownRadius, species, layer; `areas` as closed loops with role and layer; `mixes`). It comes from the AutoCAD reading step of the «Σχέδια» feature. Without it, stop and say so: this skill does not read drawings.

1. Create `<garden folder>/3d/` and copy `template/` from the page code into it. Run `npm install` there (esbuild, three). Playwright must be installed in the project (`npm install playwright`).
2. Change the garden-specific spots listed below.
3. Build, look, fix, in the loop described under "Build and check".
4. Write `3d/STATE.md` for the garden: what the page is, build and test commands, what was guessed, what the client said, open items.

### Garden-specific spots in the template

The template holds one garden's values. Every one of these must be changed or checked:

- `build.mjs`: output file name, path to `scene.json`, the list of GLB tree models and where they live.
- `src/index.html`: page title and heading (two places), firm name.
- `src/main.js`
  - `CX`, `CY`: the centre of the plan, so the garden sits around the world origin (world X = x - CX, Z = CY - y, Y up).
  - `LOT`: the outline of the plot, traced by hand from the plan.
  - `areaOf(/VERANDA/)`, `/NEW STEPS/`, `/EDIBLE/`, `/POTS/`, `/EXISTING/`, `/NEW/`: layer names of that one drawing. Each client names layers differently; map the new drawing's layers to the same roles (paving next to the house, stepping stones, vegetable beds, pots, existing planting, new trees).
  - `D.areas[0]` is the dining platform; `isHedge` decides which existing bed is the clipped hedge. Both are tied to that drawing.
  - `VIEWS`: camera position and target of each named view, and their Greek labels.
  - a filter near the top removes one tree the client crossed out.
- `src/species.js`: `TREES`, `SHRUBS` (one entry per species: Greek name, height, width, leaf, colour, shape, flower) and `MIX_BY_LAYER` (which species go in which bed layer). Add every species of the new plant list; reuse entries that exist.
- `check.cjs`, `grab.cjs`, `shot.cjs` and the other test scripts: file name of the page, `CX`/`CY`, layer names, the expected species per bed.

## Rules that came from the Owner and the client

- Only trees have real positions in the drawing. Trees may never be moved. Shrubs are spread by code inside their beds and may be re-spread.
- Nothing is invented outside the garden: no house, no neighbour trees, no background. An unknown side stays empty.
- Unknown surfaces or heights are not guessed silently: pick the plainest reading, write it in STATE.md as a guess, list it for the Owner.
- Plants show the kept garden form: lower branches pruned, stems visible, tidy crown. Every tree gets a careful trunk (bark colour and texture first). Every species shows its real habit; compare with at least 6 photos before the Owner sees it.
- All page text is Greek. Plant cards show the Greek name and the Latin name.
- Client files (drawings, PDFs, scene.json, the built page) stay on the PC that builds the page. Never commit or push them, never host the page. The Owner's copy goes to their Google Drive, private and unshared.

## How the page is built (so changes land in the right place)

- Leaves are thousands of small flat cards with painted pictures (`src/textures.js`, one painter per leaf or flower kind), drawn in batches. A shrub is an outline per species (`shape`: dome, upright, mat, ball) filled with an inner and an outer layer of cards plus flowers; a tree is a trunk, branches and leaf clumps, or a GLB model from the plant library.
- Phones get a lighter version (every other card, each bigger). `?full` forces the computer version.
- If the device cannot draw 3D, loses the picture twice, or takes over 45 s, the page shows still pictures. In the overview they turn by drag through 24 pre-made frames. The hint line ends with a letter A to F that tells why the device fell back.
- Walking mode (computer only): captured mouse looks, W A S D moves, Space and C go up and down, stops at the plot edge and at trunks.
- `?specimen` shows every species alone on plain gravel, for judging plants.

## Build and check

Run from `3d/`.

- `node build.mjs` builds the page. After any change to plants or layout: `node build.mjs && node grab.cjs && node build.mjs`, because grab remakes the still pictures and turning frames from the page itself (about 4 minutes).
- `node check.cjs`: trees at their plan spots, shrubs inside their beds, no species missing.
- `node uitest.cjs`, `hovertest.cjs`, `losstest.cjs`, `stilltest.cjs`: clicks and cards, name tag, lost-picture recovery, turning still pictures.
- `GPU=1 node turntest.cjs`, `GPU=1 node perf.cjs`, `node walktest.cjs`, `node looktest.cjs`: turning in every view, phone-speed load, walking. These open a real off-screen Chrome window.
- `node frametest.cjs`: pictures per second while walking. Under about 55 the walking feels rough. The page lowers its sharpness while moving to hold 60 (`moveK` in the loop of `main.js`); if a change adds many leaves, run this again.
- `node shot.cjs` writes a screenshot of every view; `SPEC=1 node plantshots.cjs` then `node sheet.cjs <tag>` writes contact sheets of every species. Look at these pictures yourself before saying anything is done. The tests do not judge looks.

Known traps:

- The software renderer (no `GPU=1`) is very slow and hangs on close views. Use `GPU=1` for anything that moves the camera.
- The turning test sometimes reports the straight-down view as not turning. Rerun it; if it repeats, test that view alone before believing it.
- Mouse capture in the walking tests only works while the test window keeps focus. A run where walking never captures the mouse is a focus problem, not a page problem.
- The Drive upload tool takes at most 10 MB after encoding, so the page must stay under about 7.4 MB. The still pictures and turning frames are the first place to save size (fewer frames, lower JPEG quality in `window.__ring`).
- Drive content cannot be replaced in place: upload the new file under the same name and rename the previous one "OLD n (what changed)".
- Never put the `THREE` namespace itself in a debug hook: the whole library lands in the file and it passes the size limit.
- Each added leaf card costs phone speed. After a plant change compare `window.__ready.cards` and the `perf.cjs` load time with the run before.

## Finishing

Report to the Owner in plain words: what changed, what you checked and how, what you guessed, and the list of your own choices for veto. Update `3d/STATE.md` in the same turn.
