# House style — register, palettes, lighting, ratios, viewpoint, negatives

These defaults are the "voice" of the source course. Apply them unless the user asks for something else.
They are what make a prompt read as professional landscape/architecture work rather than generic AI imagery.

## The register (the real fingerprint)

The course look is not just "minimalist" — the load-bearing vocabulary, by frequency, is a **soft, quiet,
low-contrast** register:

- **soft** (the single most common style word) · **thin** linework · **subtle** · **muted** /
  **low-saturation** · **clean** · **minimalist** · **professional** / **presentation-ready** · **texture(s)**.
- Diagram cluster: *minimalist + diagram + competition-style + clean linework* (these four travel together).
- Always prefer concrete realisations: "crisp thin black linework", "muted pastel fills", "soft shadows",
  "generous white space", "low saturation", "soft natural daylight".

Avoid, by default: heavy saturation, dramatic/high-contrast lighting, glossy CGI, dense clutter, ornate detail.

## Lighting (important finding)

Lighting in the corpus is **monotone and flat**: "soft natural daylight" with "subtle/soft shadows" is the
near-universal default. **Night, golden-hour/sunset, and weather (rain/fog/snow) are essentially absent.**
→ Default to **soft natural daylight**. Only introduce night, golden hour, overcast, or weather when the user
explicitly asks (e.g. a "winter scene" season edit). Never add mood lighting on your own initiative — it
breaks the house style.

## Palettes

- **Diagram / board:** muted sage green, pale olive, soft beige, light grey, off-white. "No saturated colours."
- **Render:** natural material colours — concrete greys, timber browns, planting greens — kept calm, not vivid.
- **Planting:** soft greens, low-saturation foliage; label species where relevant.
When a precise palette matters, the course occasionally pins **hex codes**; otherwise a short named list is enough.

## Ratio by deliverable (auto-suggest, then confirm)

| Deliverable | Ratio | Notes |
|---|---|---|
| Planting / typology diagram | `1:1` | square; "high-resolution landscape planting diagram" |
| Isometric / axonometric diagram | `1:1`–`4:5` | square or slightly tall |
| Presentation / competition board | `A1` or `3:4` | portrait; boards are vertical |
| Photoreal render / aerial bird's-eye | `16:9` | cinematic landscape |
| Masterplan | `16:9` or `A1` | fit the site; board if annotated |
| Interior | `11×17` | the course's interior ratio |
| Moodboard | square / `4:5` | flat-lay grid |
| Elevation / section / CAD | (often unspecified) | rely on white background instead |

State the ratio literally in the prompt. For boards/catalogues, put it **first** ("4:5 ratio Create a …").

## Background

Add **white / neutral background** ("white background", "neutral white or gray background") for anything
**isolated**: object/model studies, axo/iso diagrams, elevations, front/side views, moodboard swatches,
program diagrams. Omit for in-context renders, masterplans, and streetscapes that keep their environment.
≈⅓ of course prompts specify a white/neutral background.

## Viewpoint vocabulary

- **plan / top-down / orthographic** — diagrams, masterplans, planting plans.
- **axonometric / isometric / 45-degree** — the signature diagram view.
- **bird's-eye / aerial** — masterplan renders, urban context.
- **section / elevation** — technical conversions, "section to 3D".
- **eye-level perspective / street view** — human-level renders (rare; only when asked).
The course is dominated by plan / axo / aerial. Eye-level and worm's-eye are rare — don't default to them.

## Negatives / anti-AI library

Reach for these by deliverable:

- **Diagrams (the big one):** `avoid photorealism, avoid rendering aesthetics, avoid dramatic lighting,
  avoid dense vegetation, avoid excessive texture, avoid visual clutter; keep forms simple, diagrammatic,
  modular.` This block is what stops a "diagram" from drifting into a render.
- **Technical conversions:** `no shading, no textures, no colors, no people, no landscape, no entourage.`
- **Restyling a sketch:** `remove all sketchy lines and noise, remove annotations and background.`
- **Renders:** usually few negatives — instead rely on the preserve clause to stop the model redesigning.

## Recurring closers (quality priming)

- "the final image should look like a professional landscape-architecture competition board, presentation-ready"
- "suitable for a design presentation, portfolio, or competition board"
- "like a professional construction document / permit drawing sheet"
- "high-end architectural competition visualization" (for ambitious renders)

Pick one that matches the deliverable; keep it to one sentence at the end.
