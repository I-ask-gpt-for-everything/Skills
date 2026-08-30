# Worked examples — four real course prompts, decoded

One per deliverable family. Each shows the **verbatim** prompt, the **slots** it uses, and **why it works**.
Use these as patterns; copy the structure, swap the specifics.

---

## 1. Minimalist axonometric diagram  (input: plan · model lean: gpt-image)

> Turn this landscape plan for a residential community in Barcelona into a clean 3D axonometric diagram.
> Remove all surrounding elements — keep only the main structure of the building and landscape. Add a minimal
> square base underneath the building to ground the composition. Use thin lines, soft shadows, and subtle
> textures to emphasize form and depth. The overall style should be clean, architectural, and diagrammatic,
> suitable for presentation or portfolio use.

**Slots:** ① Turn …into ② this landscape plan ③ clean 3D axonometric diagram ④ axonometric
⑧ "remove all surrounding elements — keep only the main structure" ⑦ "thin lines, soft shadows, subtle
textures" ⑪ "suitable for presentation or portfolio".
**Why it works:** names the projection up front (locks geometry); **subtracts** before adding; directs the
*linework* (executable) not a vibe; a small composition anchor ("square base") reads as intentional.

---

## 2. Presentation / typology board  (structured, headered · model lean: gpt-image)

> 4:5 ratio. Create a modular landscape typology catalogue in a contemporary urban design guideline style.
> STYLE: landscape architecture handbook graphic; isometric landscape catalogue; highly organized and minimal.
> LAYOUT: a grid of isometric modules — identical dimensions, identical viewing angle, consistent scale, equal
> spacing. COMPOSITION: each module a different typology (rain garden, bioswale, wetland, amphitheatre …).
> VEGETATION: soft watercolor trees, semi-transparent canopies, pale green, minimal detail.
> COLOR PALETTE: muted sage green, pale olive, soft beige, light grey, off-white. Very low saturation.
> ANNOTATION: thin leader lines, simple black labels, small monochrome program icons.
> ANTI-AI STYLE CONTROL: avoid photorealism, dramatic lighting, dense vegetation, visual clutter; keep forms
> simple, diagrammatic, modular.

**Slots:** ⑨ ratio first · ③ output+style · ⑦ as **headered blocks** · ⑧ anti-AI control block.
**Why it works:** the ratio sets the page before content; **headers** make it a brief the model parses
section-by-section (repeatable); consistency constraints ("identical angle, equal spacing") force a real grid;
the **anti-AI block** is what keeps it diagrammatic. This is the template for any multi-panel board.

---

## 3. Photoreal render  (input: 3D model · model lean: Nano Banana Pro)

> Convert this landscape design model into a photorealistic rendering. Maintain the original perspective and
> layout. Use light-textured concrete paving for all paths and stairs. Apply realistic planting materials with
> natural grasses, native shrubs, and mature trees. Include subtle shadows, soft natural daylight, and light
> human activity. Overall style is modern, calm, and professionally landscaped.

**Slots:** ① Convert …into ② this model ③ photorealistic rendering ⑥ **"Maintain the original perspective
and layout"** ⑦ materials (concrete, grasses, shrubs, trees) + **lighting** (soft natural daylight) ⑤ "light
human activity" for scale.
**Why it works:** the **preserve clause** is the whole game — it keeps *your* scheme instead of letting the
model redesign; named materials make it believable; "soft natural daylight" is the house default. Note there
is **no** night/golden-hour — don't add it.

---

## 4. Faithful technical conversion  (input: photo → CAD · model lean: gpt-image)

> Convert the building photo into a black-and-white architectural construction drawing with orthographic
> projections only. Produce clean, precise CAD-style linework showing accurate sections and elevations. Use
> consistent line weights, dashed lines for hidden elements, and standard architectural symbols. Add
> dimensions, level markers, section cuts, and material callouts where appropriate. No shading, no textures,
> no colors, no people, no landscape. White background. The result should look like a professional construction
> document or permit drawing sheet, highly accurate and technical.

**Slots:** ③ + ④ "orthographic projections only" ⑦ drafting vocabulary (line weights, dashed hidden lines,
symbols, dimensions) ⑧ **five negatives in a row** ⑩ white background ⑪ "like a permit drawing sheet".
**Why it works:** mandating the **projection** kills perspective; speaking the **drafting language** gets
drafting output; conversions live or die on the **subtraction stack**; the closer anchors to a real artifact
the model has seen.

---

## Cross-cutting lessons
- The **closer** ("should look like a professional … board / permit sheet") appears in all families — keep it.
- **Diagrams** win by *removal + anti-AI block*; **renders** win by *preserve clause + named materials + soft
  daylight*; **boards** win by *headered blocks + ratio-first + muted palette*; **conversions** win by
  *projection + drafting vocab + stacked negatives*.
- Always concrete over vague: "thin black linework, muted pastel fills" beats "clean and nice".
