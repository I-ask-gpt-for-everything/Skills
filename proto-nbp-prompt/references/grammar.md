# Grammar — the 11 slots + per-deliverable templates

The course prompts are remarkably consistent: a transformation **verb** and a named **output + style** are
almost always present (≈79% and ≈82% of 146 prompts); the other slots are modifiers the task switches on.
Assemble in the order below. Not every slot fires every time — the per-deliverable templates at the end show
which slots matter for each job.

## Table of contents
1. The 11 slots (what each is, when to include, examples)
2. Assembly order
3. Per-deliverable fill-in templates

---

## 1. The 11 slots

**① Transformation verb** — the action that opens the prompt. Pick by intent:
`Convert / Turn … into` (restyle, keep subject) · `Render` (model/photo → realism) · `Generate / Create`
(make from scratch or from a plan) · `Replace / Apply` (retexture, material/element swap) · `Transform`
(season/atmosphere). One verb, up front.

**② Input reference** — name what the model is looking at, usually right after the verb:
"this hand-drawn site plan", "this SketchUp model", "the building photo", "the landscape section drawing",
"Image 1 (moodboard) … Image 2 (backyard)". For multi-image jobs, label the images explicitly. Skip for
pure text-to-image.

**③ Output + style descriptor** — the single most important slot: name the deliverable AND its look.
"a clean, minimalist competition-style **axonometric diagram**", "a **photorealistic rendering**", "a
black-and-white **construction drawing** with orthographic projections", "a landscape **masterplan**".
Naming the deliverable fixes the projection and register before anything else is read.

**④ Viewpoint** — plan/top-down · axonometric/isometric · bird's-eye/aerial · eye-level perspective ·
section/elevation · 45°. Often implied by ③, but state it when it matters ("45-degree top-down", "eye-level
perspective from the courtyard"). Course default skews plan/axo/aerial.

**⑤ Subject & scene specifics** — building/landscape type, location/context, materials, planting/species,
people, season/time. Concrete nouns only: "red tile roofs typical of Barcelona", "light-textured concrete
paving", "native shrubs and mature trees", "light human activity".

**⑥ Preserve / control clause** — what must not change. Include when the input is a **photo, 3D model, or
existing render** you are editing/rendering: "maintain the original perspective, geometry, proportions and
scale"; "do not modify the building massing or facade rhythm". For a **fresh diagram from a sketch**, drop the
preserve clause and instead add "remove sketchy lines and noise". (Preserve ≈46% of corpus.)

**⑦ Spec block — palette / materials / lighting.** The detail that separates believable from generic.
- *Palette:* short, low-saturation list — "muted sage green, pale olive, soft beige, light grey, off-white".
- *Materials:* "thin black linework, muted pastel fills" (diagram) or "concrete, glass curtain walls,
  timber" (render).
- *Lighting:* default **soft natural daylight, subtle shadows**. Do not add night/golden-hour/weather unless
  asked.
For structured deliverables (boards, catalogues), promote this to **headered blocks**:
`STYLE:` · `LAYOUT:` · `COMPOSITION:` · `COLOR PALETTE:` · `ANNOTATION:` — the model parses them
section-by-section, which is what makes multi-element layouts repeatable.

**⑧ Cleanup / negatives** — what to remove: "remove all annotations and background", "no shading, no
textures, no colors, no people, no landscape". For **diagrams**, add the anti-default block:
`ANTI-AI STYLE CONTROL: avoid photorealism, dramatic lighting, dense vegetation, visual clutter`. This is the
strongest single lever for keeping output diagrammatic. (Cleanup ≈15%, but high-impact when present.)

**⑨ Aspect ratio** — auto-suggest by deliverable (see house-style.md table). State it literally:
"1:1 ratio", "A1", "3:4", "16:9", "11×17". Put the ratio token early for boards/catalogues (some course
prompts open with "4:5 ratio …").

**⑩ Background / format** — "white background" / "neutral white or gray background" for isolated objects,
diagrams, elevations, moodboards. Omit for in-context renders (they keep their environment).

**⑪ Quality closer** — a short priming line naming the end-use:
"the final image should look like a professional landscape-architecture competition board, presentation-ready"
· "suitable for a design presentation or portfolio" · "like a professional construction document". Recurs
throughout the corpus; cheap and reliably lifts quality.

---

## 2. Assembly order

```
① verb  ② input  ③ output+style  ④ viewpoint  ⑤ subject/scene
⑥ preserve  ⑦ spec (palette/materials/lighting)  ⑧ cleanup/negatives
⑨ ratio  ⑩ background  ⑪ closer
```

Read naturally; merge slots into clean sentences rather than emitting a checklist. The order is what matters,
not one-slot-per-sentence.

---

## 3. Per-deliverable fill-in templates

Fill the brackets. Bold slots are the load-bearing ones for that deliverable.

### Minimalist line / axonometric diagram  (from sketch or plan)
> Convert **[input]** into a clean, minimalist competition-style **[axonometric / isometric] diagram**. Keep
> only the main structure; redraw with **crisp thin black linework, muted pastel fills, soft shadows, subtle
> textures, generous white space**. Remove all sketchy lines, annotations and background. **Avoid
> photorealism, dramatic lighting and visual clutter — keep it diagrammatic.** White background, **[1:1 / 4:5]**.
> The final image should look like a professional competition board, presentation-ready.

### Competition / presentation board  (structured, headered)
> **[A1 / 3:4]** Create a **[masterplan + analysis] presentation board** in a contemporary landscape/urban
> design style.
> STYLE: minimalist, highly organized, publication-ready, Illustrator-style vector rendering, soft shadows only.
> LAYOUT: **[grid of panels / main plan + diagram strip]**, equal spacing, consistent scale.
> COLOR PALETTE: muted sage, pale olive, soft beige, light grey, off-white. No saturated colours.
> ANNOTATION: thin leader lines, small black labels, monochrome program icons.
> ANTI-AI STYLE CONTROL: avoid photorealism, dramatic lighting, dense vegetation, visual clutter.

### Photoreal render  (from 3D model or photo)
> **Render / Convert** **[this model/photo]** into a **photorealistic rendering**. **Maintain the original
> perspective, layout and proportions.** Apply **[materials: concrete paving, glass curtain walls, native
> planting…]**. Include **soft natural daylight, subtle shadows** and **light human activity** for scale.
> Modern, calm, professionally **[landscaped / visualised]**. **16:9.**

### Faithful technical conversion  (photo/model → elevation / plan / CAD)
> Convert **[the building photo]** into a **[black-and-white construction drawing / rear elevation / plan]**
> with **orthographic projections only**. Use **consistent line weights, dashed lines for hidden elements,
> standard architectural symbols**; add dimensions and callouts where appropriate. **No shading, no textures,
> no colors, no people, no landscape. White background.** Like a professional construction/permit drawing sheet.

### Masterplan  (perspective/plan → top-down scaled plan)
> Generate a **landscape masterplan** for **[a 200×500 m site]** from **[this perspective/plan]**. Reinterpret
> in a **top-down, scaled** format; keep the spatial organisation. Include **[lawns, plazas, tree-lined walks,
> water, planting beds]** with clear zone differentiation; clean geometry, **muted natural palette**.
> Presentation-ready. **[16:9 / A1].**

### Isometric program diagram  (massing/function blocks)
> Create an **axonometric program diagram** using **color-coded 3D blocks** for spatial functions; label each
> ("Retail", "Office", …). **Clean linework, minimal black outlines, no shadows, white background.** Conceptual
> academic architecture-diagram style. **1:1.**

### Moodboard  (image → material / planting board)
> Analyse **[the building/planting in the reference]** and extract the main **[materials / plant species]**.
> Create a **clean flat-lay moodboard** of labelled swatches/cutouts in a **minimal grid on a neutral
> background**. Realistic textures and accurate colours. Presentation-ready. **Square / 4:5.**

### Retexture / material swap  (multi-image edit)
> Replace **[the facade/paving in Image 1]** with **[the texture in Image 2]**. **Maintain the same
> perspective and lighting.** Blend naturally with the structure, shadows and surrounding context.

### Season / atmosphere edit
> Transform **[this scene]** into **[a cozy winter setting]**: **[snow on ground/roofs, warm interior glow,
> soft overcast winter light]**. Keep the architecture and composition unchanged; serene, atmospheric, balanced.
