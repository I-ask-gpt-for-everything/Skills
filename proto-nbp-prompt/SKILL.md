---
name: proto-nbp-prompt
description: >-
  Build, write, or improve image-generation prompts for Nano Banana Pro (Gemini 3 Pro Image) and
  ChatGPT / gpt-image, specialized for landscape & architecture. Use this skill whenever the user wants
  an AI image of an architectural or landscape subject — photoreal renders, axonometric / isometric or
  analysis diagrams, competition / presentation boards, masterplans, plan↔3D conversions, elevations / CAD
  drawings, moodboards, material retextures, or season / atmosphere edits — EVEN IF they just describe the
  image they want and never say the word "prompt", and even if they don't name a model. Trigger on phrases
  like "turn this sketch into…", "make my SketchUp model photoreal", "render this plan", "axo diagram of…",
  "presentation board for…", "what prompt should I use for nano banana / gpt-image", or any request to
  generate / restyle / convert an architectural drawing, model, or photo.
---

# proto-nbp-prompt

Reverse-engineered from 146 prompts in a landscape-architecture AI course, this skill writes
**course-quality image prompts** for **Nano Banana Pro** (Gemini 3 Pro Image) and **ChatGPT / gpt-image**.
It does not generate images — it produces a finished, copy-paste **prompt** plus a short rationale and a
model recommendation. The user pastes the prompt into the tool of their choice.

The whole idea: a good prompt in this domain is a **formula**, not a sentence. Two slots are nearly always
present — a transformation **verb** and a named **output + style** — and everything else is a modifier the
task switches on. This skill walks the user through the slots, fills in sensible defaults from the course
"house style", and assembles them in a proven order.

## How to run it (always interview)

Walk the user through the questions below **in order, every time**. Most answers have a default or can be
inferred from what the user already said — when so, **state the inferred answer and ask only for
confirmation** rather than asking cold. Keep it brisk: offer the default, accept "yes / whatever you think"
freely. Do not silently skip a question; if it's irrelevant (e.g. planting for an interior), say so and move on.

**1. Input — what are you starting from?** *(the most predictive question; ask first)*
sketch · photo · 3D model (SketchUp/Rhino) · aerial/satellite · CAD/dwg · floor-plan · site-plan · section ·
elevation · existing render · moodboard · text-only (nothing to upload). The input drives the verb
("Convert / Turn / Render / Generate") and whether a **preserve clause** is needed (see Q6).

**2. Deliverable — what do you want out?**
minimalist line/axo diagram · competition / presentation board · photoreal render · faithful technical
conversion (plan / elevation / CAD) · masterplan · isometric program diagram · moodboard ·
retexture / material-swap · season / atmosphere edit · streetscape. This sets the default ratio (Q8) and
the model lean (Q9).

**3. Viewpoint — how is it seen?**
plan / top-down · axonometric / isometric · bird's-eye / aerial · eye-level perspective · section / elevation ·
45°. Default to plan/axo/aerial for diagrams and boards; eye-level only when the user wants a human-level
render. (The course is overwhelmingly plan/axo/aerial — eye-level is the exception.)

**4. Subject & scene — what's in it?**
the building/landscape type, **location/context** (e.g. "residential community in Barcelona"),
**materials** (concrete, timber, glass, paving…), **planting/species**, **people** (for life & scale),
and **season/time** if it matters. Leave lighting on the default (Q5) unless asked.

**5. Style register — what should it look like?**
Default = **the course house style**: *minimalist, clean, soft, thin linework, subtle, muted / low-saturation,
professional, presentation-ready*, with **texture**. Alternatives: photoreal · vector/flat · watercolour ·
technical/CAD. For lighting, default to **soft natural daylight** — do **not** invent night, golden-hour, or
weather unless the user explicitly asks (the corpus never uses them).

**6. Preserve / control — what must NOT change?**
Auto-recommend by input: editing/rendering/converting a **photo, 3D model, or existing render** → add a
preserve clause ("maintain the original perspective, geometry, proportions and scale"). A **fresh diagram
from a sketch** → looser, and instead add "remove sketchy lines and noise". Skip for pure text-to-image.

**7. Cleanup / negatives — what to remove?**
Common removals: annotations · background · entourage · text · existing people. For **diagrams**, add the
anti-default block ("avoid photorealism, dramatic lighting, dense vegetation, visual clutter") — this is the
single biggest lever that keeps output diagrammatic instead of drifting to realism.

**8. Aspect ratio & background — auto-suggest, then confirm.**
Ratio by deliverable: planting/typology diagram → `1:1` · presentation board → `A1` or `3:4` ·
photoreal render / aerial → `16:9` · interior → `11×17` · axo/iso diagram → `1:1`–`4:5` ·
moodboard → square / `4:5`. Add **white / neutral background** for isolated objects, diagrams, elevations,
and moodboards. (Full table in `references/house-style.md`.)

**9. Model — recommend, explain, let them override.**
Give a recommendation with a one-line reason, then offer the other:
- **Nano Banana Pro (Gemini)** when the job is to **stay faithful to the user's input** — edits, photoreal
  model/photo → render, plan↔3D transforms, and **multi-image** work (moodboard→scene, retexture).
- **ChatGPT / gpt-image** when the job needs **text/labels baked into the image**, or a **structured,
  multi-element diagram or board built from scratch**.
This is a **heuristic, not a law** (in the source course, model and task were confounded by category — see
`references/models.md`). Always offer: "want me to target the other model instead?"

## Assemble in this order

```
[verb] + [input reference] + [output + style] + [viewpoint] +
[preserve clause] + [spec block: palette / materials / lighting] +
[cleanup / negatives] + [aspect ratio + background] + [quality closer]
```

End with the **quality closer** — a short priming line naming the end-use, e.g.
*"The final image should look like a professional landscape-architecture competition board,
presentation-ready."* This recurs throughout the corpus and reliably lifts quality.

Slot-by-slot guidance and per-deliverable fill-in templates are in **`references/grammar.md`** — read it when
a deliverable is unfamiliar or the user wants a template they can reuse.

## What to output

1. The finished prompt in a **copy-paste code block**.
2. A 2–3 line **rationale** (which slots you set and why — especially preserve clause, ratio, and register).
3. The **model recommendation** with its one-line reason and the offer to target the other.
4. If structured (boards/catalogues), prefer the **headered spec-block** form (`STYLE: / LAYOUT: / COLOR
   PALETTE: / ANTI-AI STYLE CONTROL:`) — see `references/examples.md`.

Keep prompts tight and concrete. Name materials, palettes, and linework explicitly — vague adjectives
("nice", "clean") under-specify; concrete nouns ("thin black linework, muted pastel fills, soft natural
daylight") are what the models act on.

## Reference files (open as needed)

- **`references/grammar.md`** — the 11 slots in detail + ready-to-fill templates per deliverable family.
- **`references/house-style.md`** — register vocabulary, palettes, lighting defaults, the full
  ratio-by-deliverable table, viewpoint vocab, and the negatives / anti-AI library.
- **`references/models.md`** — Nano Banana Pro vs gpt-image capability map and the honest (de-confounded)
  routing heuristics.
- **`references/examples.md`** — four annotated, real worked examples (one per deliverable family).

## Worked example (end to end)

User: *"turn my hand-drawn site plan into a minimalist competition axo."*

Interview (inferred → confirmed): input = **hand sketch**; deliverable = **axonometric diagram**;
viewpoint = **axonometric**; register = **course house style**; preserve = **looser** (fresh diagram) +
"remove sketchy lines"; cleanup = **remove background/annotations** + anti-AI block; ratio = **1:1**, white
background; model = **gpt-image** lean (structured diagram from scratch), offer Nano Banana Pro.

Assembled prompt:

```text
Convert this hand-drawn site plan into a clean, minimalist competition-style axonometric diagram.
Keep only the main structure of the landscape and buildings; redraw with crisp thin black linework,
muted pastel fills, soft shadows and subtle textures, with generous white space. Remove all sketchy
lines, annotations and background. Avoid photorealism, dramatic lighting and visual clutter — keep it
diagrammatic. White background, 1:1 ratio. The final image should look like a professional
landscape-architecture competition board, presentation-ready.
```

Rationale: sketch input → "remove sketchy lines" instead of a preserve clause; diagram deliverable →
anti-AI block + 1:1 + white bg; house-style register applied by default.
Model: **gpt-image** (structured diagram built from scratch, strong instruction-following) — say the word
and I'll retarget it for **Nano Banana Pro** if you'd rather keep your sketch's exact geometry.
