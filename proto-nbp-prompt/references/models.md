# Models — Nano Banana Pro vs ChatGPT / gpt-image

How to recommend a model, honestly. The source course paired models with tasks, but **model choice and task
category were confounded** there (whole categories used only one model), so "diagrams = ChatGPT" is a
**heuristic, not a capability law**. Recommend by what the job actually needs, explain the reason in one line,
and always offer to target the other model.

## Capability map (practical differences)

**Nano Banana Pro — Gemini 3 Pro Image** — the *faithful transformer*.
- Best when the output must **stay true to the user's input**: photo/model → photoreal render, plan ↔ 3D,
  elevation/section transforms.
- **Multi-image** compositing is its strength: moodboard → scene, retexture (Image 1 texture onto Image 2),
  "place all these elements into this room".
- Preserves geometry, perspective and scale well when told to.

**ChatGPT / gpt-image** — the *instruction-following generator*.
- Best when you need **text or labels baked into the image** (annotated diagrams, program labels, board titles).
- Strong at **structured, multi-element layouts built from scratch** — typology catalogues, exploded/axo
  program diagrams, presentation boards with many panels.
- Follows long, headered, multi-constraint prompts faithfully.

## Routing heuristic

Ask: *does the job hinge on preserving / combining the user's own images?*
- **Yes → Nano Banana Pro.** (edit, render-my-model, retexture, composite, season edit, plan↔3D of my plan)
- **No, it needs labels or a from-scratch structured diagram/board → gpt-image.**
- **Either could do it** for most single-subject restyles — say so, recommend one, and offer the other.

## How to phrase the recommendation

State the pick + a one-line reason + the offer. Examples:

- "I'd use **Nano Banana Pro** here — it keeps your model's exact perspective and proportions while adding
  photoreal materials. Want a **gpt-image** version instead?"
- "For a labelled program diagram built from scratch I'd lean **gpt-image** (it bakes in text and handles the
  structured layout). Say the word and I'll retarget **Nano Banana Pro**."

## Tuning differences when you do target one

- **gpt-image:** lean into headered spec blocks (`STYLE:/LAYOUT:/COLOR PALETTE:/ANTI-AI STYLE CONTROL:`),
  explicit label text, and explicit ratio. It rewards structure.
- **Nano Banana Pro:** lead with the **preserve clause**, label multiple inputs clearly ("Image 1 … Image 2 …"),
  and describe the edit as a transformation of the given image rather than a fresh generation.

## The honest caveat (keep it in mind, mention if asked)

In the 87 model-labelled course prompts, ChatGPT skewed to diagram/board/axonometric tokens and Nano Banana to
preserve/top-down/sketch tokens — but that skew is largely because whole **task categories** were single-model
(e.g. the workflow category was all Nano Banana; the image-editing category was unlabelled). Within the one
category where both were well represented, the "diagram → ChatGPT" effect was strong in some sub-areas and
absent in others. So: treat routing as a sensible default, not a rule, and never tell the user a model "can't"
do a task — both are highly capable across the board.
