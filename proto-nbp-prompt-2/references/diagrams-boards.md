<!-- app: both -->
Read this when the user wants a diagram, axonometric, presentation or competition board, masterplan, program diagram, technical drawing, moodboard or material swap, rather than a photo of a built garden.

# Diagrams and boards

Defaults from the 146 course prompts behind the first skill [v1], untested on the founder's work; the founder's rules
win where they overlap.

<!-- app: write -->
Contents: 1 House style · 2 Anti-AI block · 3 Labels · 4 Closers · 5 Ratios · 6 Templates

## 1. House style

- Concrete look words: "crisp thin black linework", "muted pastel fills", "soft shadows", "generous white space".
- Palette: muted sage green, pale olive, soft beige, light grey, off-white; "no saturated colours"; hex codes only
  from the user.
- Soft natural daylight; plan, axonometric or bird's-eye views; white or light-grey background. Night, weather or
  eye level only when asked.
- A diagram made from a source keeps its layout and proportions and shows only dimensions the user supplied. From
  an eye-level sketch or photo, keep what stands left, right, near and far, and redraw it "in parallel projection,
  with no vanishing point". Say what each mark is, not where it sits.

## 2. The anti-AI block

"Avoid photorealism, rendering aesthetics, dramatic lighting, dense vegetation, excessive texture and visual clutter;
keep forms simple, diagrammatic and modular."
The strongest single lever for diagrams [v1]: realism is the model's default and style words alone do not beat it.

<!-- app: both -->
## 3. Labels and text

- Few and short; Nano Banana Pro renders short labels well [01]. The prompt stays English; only text printed in the
  picture may be another language, in double quotes: Labels: "Πισίνα", "Πέργκολα". Check Greek accents in the result.
- Thin leader lines, small black labels, monochrome icons. No text wanted: "No text or labels anywhere in the image."
- A label is not evidence that its object exists. It goes on the drawn shape or area it plainly names (a garden
  label on the planted ground). When nothing drawn plainly is that object (if you would have to guess or assume
  which one, it is not plain), leave that label out of the prompt; CHAT and direct mode ask where
  it goes. Never add, recolour or redescribe shapes to fit a label. Print only the supplied labels and end them
  with "No other text."

<!-- app: write -->
## 4. Quality closers (one sentence, at the end)

"The final image should look like a professional landscape-architecture competition board, presentation-ready." ·
"Suitable for a design presentation or portfolio." · "Like a professional construction document or permit drawing sheet."

<!-- app: direct -->
## 5. Ratios

Use one of 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9 or 21:9; every Nano Banana Pro version supports these. Use
the user's ratio; a diagram redrawn from a source picture keeps the source's ratio. The table is only for boards,
moodboards and diagrams with no source picture. (In the app, the header's shape fills every [shape].)

| Deliverable | Ratio |
|---|---|
| Planting or typology diagram | 1:1 |
| Axonometric, moodboard | 1:1 or 4:5 |
| Board | 2:3 portrait (A1 is 1:1.41; 3:4 for more width) |
| Masterplan | 16:9; 2:3 as an annotated board |
| Elevation, section, CAD | the drawing's shape (inference) |

<!-- app: write -->
## 6. Templates

Up to 150 words, boards up to 200; never pad. Use the header's number for the source.

6.1 Minimalist axonometric diagram (from a sketch or plan)
```text
Turn Image 1, a [hand-drawn site plan] of [a house garden in Vari, Athens], into a clean, minimalist competition-style axonometric diagram. [Shape].
Keep the layout and proportions of Image 1; redraw with crisp thin black linework, muted pastel fills, soft shadows, subtle textures and generous white space. Remove all sketchy lines, annotations and background, and set the model on a minimal base that follows the site's outline, to ground it.
Avoid photorealism, dramatic lighting and visual clutter; keep it diagrammatic. White background.
The final image should look like a professional landscape-architecture competition board, presentation-ready.
```

6.2 Presentation board (headered blocks make multi-panel layouts repeatable [v1]; the headers may stay in WRITE)
```text
Create a [masterplan and analysis] presentation board in a contemporary landscape-architecture style, built on the plan in Image 1. [Shape].
LOCK: keep the layout and proportions of the plan in Image 1.
STYLE: minimalist, highly organised, publication-ready, vector illustration, soft shadows only.
LAYOUT: [main plan in the upper two thirds; a strip of three small diagrams below], equal spacing, consistent scale, the same viewing angle for every view of the site.
COLOR PALETTE: muted sage green, pale olive, soft beige, light grey, off-white; no saturated colours.
ANNOTATION: thin leader lines, small black labels with exactly this text: "[...]", "[...]"; monochrome icons. No other text.
ANTI-AI STYLE CONTROL: avoid photorealism, dramatic lighting, dense vegetation, visual clutter.
```

6.3 Masterplan
```text
Generate a top-down landscape masterplan of [a 2,000 m² residential plot in Ekali, Athens] from Image 1. [Shape].
Keep the layout and proportions of Image 1, redrawn with clean geometry. Show [the zones the source shows, by the names the user gave them: lawn, terrace, olive grove, planting beds, gravel paths] as clearly separated zones in a muted natural palette, with soft daylight shadows. Presentation-ready.
```

6.4 Isometric program diagram
```text
Create an axonometric program diagram of the site in Image 1 as colour-coded 3D blocks, one per function. [Shape].
Keep the site's layout and proportions from Image 1. Label the blocks with exactly this text: "[Είσοδος]", "[Κήπος]", "[Πισίνα]". No other text. Clean linework, minimal black outlines, flat colours without shadows, white background. Conceptual academic architecture-diagram style.
```

6.5 Technical conversion (photo to elevation or CAD); without the stacked "No ..." line the model keeps the photo's
shading [v1]
```text
Convert Image 1, a photo of [the front of the house], into a black-and-white architectural elevation drawing in orthographic projection only. [Shape].
Keep the proportions of Image 1. Clean CAD-style linework, consistent line weights, dashed lines for hidden elements, standard architectural symbols; show only these dimensions and levels: [supplied values], and omit unknown measurements. No shading, no textures, no colours, no people, no landscape. White background. Like a professional construction document.
```

6.6 Moodboard
```text
From Image 1, extract the main [materials / plant species] and create a clean flat-lay moodboard. [Shape].
Labelled swatches and cut-outs in a minimal grid on a light-grey background, realistic textures, true colours. Labels: "[...]". No other text. Presentation-ready.
```

6.7 Material swap (a photo edit, job E; roles from the header)
```text
Photo edit of Image 1, [the paved terrace of a house in Kifisia, Athens]. [Shape]. Image 2 is the material reference. Change only [the terrace paving] to the material in Image 2: MATCH Image 2 EXACTLY in pattern, colour and joint width. Where it meets walls, steps and edges, it joins them the way the old surface did. Everything on it rests on the new surface with contact shadows matching the light. Keep everything else in Image 1 exactly the same, preserving the original perspective, lighting, shadows and composition.
```
