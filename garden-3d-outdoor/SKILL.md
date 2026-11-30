---
name: garden-3d-outdoor
description: Build or change a client 3D garden page sent by Outdoor Design, the user's own landscape studio, with the Outdoor Design logo and name on the page and on its loading screen. This is the default for the user's client gardens. Use when the user asks for a 3D page, 3D walkthrough or 3D view of a client garden or AutoCAD plan for Outdoor Design, for "our" or "us", or for a client page without naming another studio, and when continuing such a page. Builds on garden-3d-page.
argument-hint: "<garden name or folder> [what to change]"
---

# garden-3d-outdoor

Make or change the Outdoor Design client 3D page for: **$ARGUMENTS**

This skill adds the studio brand to the generic `garden-3d-page` skill. Load that skill first and follow it for everything: reading the drawing, `scene.json`, `garden.json`, build, checks, plant rules, client-file rules. Then add the steps below. The generic skill stays brand-free; never copy the Outdoor Design name or logo into it or its template.

## Brand

1. Copy `outdoor-design-logo.png` from this skill folder into the garden's `ref\` folder (next to `garden.json`).
2. Put this in `garden.json`, after `subtitle`:

   ```json
   "brand": { "name": "Outdoor Design", "logo": "ref/outdoor-design-logo.png" }
   ```

   The field is documented in the template's `SCENE.md`. It puts the logo on a small white card at the top left above the title, the same logo on the loading screen, and makes the tab title `<title> · Outdoor Design`.
3. Build with `node make.cjs` as usual. `node test-all.cjs` includes `uitest.cjs`, which fails if the logo is missing from the header or the loading screen, or if the tab title is wrong.
4. Look at the logo yourself on a computer and a phone screenshot (`node shot.cjs` and `node shot.cjs --mobile`): it must not cover the title, the info card or the view bar. The loading screen goes by fast on a computer; to see it, open the page with the CPU slowed in Playwright (`page.context().newCDPSession` then `Emulation.setCPUThrottlingRate` at 6) and screenshot before `#loading` gets the class `done`.

The logo is the studio's own, cut from outdoordesign.gr (228 × 147 PNG, white background). If the user gives a newer logo file, replace the one in this folder and tell them which gardens still carry the old one.

## Delivering

The Owner's copy goes to their Google Drive, private. They share it with the client themselves (the Drive tool cannot set sharing). Uploading a changed page creates a new file and a new link: say so before replacing a copy the client may already have, and rename the old one "OLD n (what changed)".

## Example

The first Outdoor Design page is a client garden on the Owner's PC (its `STATE.md`, section "Studio brand"); it is not in this repo.
