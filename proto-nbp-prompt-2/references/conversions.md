<!-- app: write -->
Read this when the source image is a plan, colour-block export, hand sketch, CGI render or 3D-model view and the user wants a photo of it, or when a plan must become eye-level views.

Contents: 1 What a conversion adds · 2 Colour-block plan · 3 Hand sketch · 4 CGI render and season override ·
5 3D-model view · 6 Plan to eye-level views (staged) · 7 When a result fails

## 1. What a conversion adds

- The source carries layout, positions and proportions. The text adds materials, plants with their season state, the
  light and the **lock** line, and no design of its own. Positional prose makes elements move [03]; leave it out.
- The examples call the source Image 1; use the header's number. Open with the job ("Turn Image [n], a ..., into a
  photorealistic ... photograph") and state the shape within the first two sentences.
- Match the source's viewpoint. A plan becomes a top-down drone photograph: that cue is enough, with no camera line.
  A sketch, render or model view keeps its own angle and may take a camera line (light-camera.md).
- Keep what the user and the source give, and make nothing more exact: a named genus stays that genus (Liquidambar
  does not become Liquidambar styraciflua), a material stays as named, and sizes come only from the user or a scale on
  the source. An unscaled plan keeps its proportions and gets no metres. A material you had to assume is named
  plainly (stone paving), with no finish or size added.

| Source | Target → ceiling (words) |
|---|---|
| Colour-block plan | up to 90 outside the legend; the legend is not counted |
| Hand sketch, 3D-model view or CGI render | 130 → 170 |

## 2. Colour-block plan (the founder's AutoCAD pipeline)

- **Prepare** (tell the user if the plan is not ready): in AutoCAD flat-fill each zone with one solid colour, freeze
  text, hatching, dimensions and leader lines, export the top view [03]. Colour blocks lock placement as prose never
  does [03]; on the Amaliada site the corrective direction was a colour-block key plan plus a minimal prompt [02].
- **Legend:** one entry per colour that appears: colour = what the user or the chat gave it, in their words made
  visible, and plain where they named no material or plant ("grey = house roof", "olive-green circles = trees").
  Give a colour nobody explained no invented function, only a surface the photo can show ("pink = a flat matte
  surface in the same pink, with the same outline, level with the ground around it"). The legend below is one
  project's, where the user named only the paving; write yours from the chat. A blue shape is water only when
  the user called it a pool or a pond.

```text
Turn Image 1, a colour-block site plan of a garden in [Amaliada, Greece], into a photorealistic top-down drone photograph. [Shape].
Keep every zone exactly where and as large as it is in Image 1; translate each colour into its real material only.
Legend: [grey = house roof; beige = grey-green Karystos stone paving in random slabs; light green = lawn; olive-green circles = trees; blue = a flat matte blue surface with the same outline, level with the ground around it].
Soft late-morning daylight with short shadows. Documentary photograph.
```

## 3. Hand sketch to photo

- Say what each drawn element is, by how it looks in the sketch (sketch lines are ambiguous). A symbol nobody
  explained (a hatch, a circle, a dashed line) keeps its drawn outline and visible look; never invent its function.
- A plan-view sketch that should become eye-level views follows the staged workflow (section 6).

```text
Turn Image 1, a hand sketch of a front garden in [Kifisia, Athens], into a photorealistic eye-level photograph. [Shape].
Keep the layout, proportions and viewpoint of Image 1; turn every drawn line into a real built edge or plant.
The hatched band is a path of [light grey stone slabs with thin joints]; the small circles are [Pittosporum tobira, clipped glossy green balls about 80 cm]; the tall narrow shape is [one Cupressus sempervirens, a dark-green column about 6 m].
Late-afternoon sun from the left with long soft shadows. Documentary architectural photograph, Sony A7R IV, 35mm, f/8.
```

## 4. CGI render to photo (the Chelsea lesson)

For the RHS Chelsea Flower Show garden ("Mileos") the first verbose prompts made the model hallucinate. All 39 were
rebuilt at 100-130 words, each with the same lock line and only the species visible in that render [02]. Keep the
real location (Chelsea, London). The founder's lock line, used as written:
"Preserve EXACT composition, plant positions, hardscape, and camera angle of the source CGI; do not redesign or relocate elements."

**Re-photograph line.** "Translate materials to photorealistic only" held the layout and kept the CGI: hard sun,
plastic leaves, a flat backdrop (founder's test, November 2026). A render or model view therefore gets the line in the
templates below, as written, and bright overcast light unless the user asks for another. Save words on plant and
material detail.

**Season override.** Renders often show the wrong season; state the real month and each plant's state in it. Chelsea
is in May and the CGI showed autumn [02], as below (the short "not" is justified because the render shows red).
Add "only these" after "Plants" only when you have seen the render and listed every plant in it.

```text
Turn Image 1, a CGI render of a show garden at the RHS Chelsea Flower Show in London, into a [shape] documentary photograph taken in late May. Preserve EXACT composition, plant positions, hardscape, and camera angle of the source CGI; do not redesign or relocate elements.
Re-photograph the whole scene, no trace of the render: living plants with irregular leaves and uneven colour, real texture and wear on every surface, no hard shadows, any flat backdrop as real ground or sky, nothing added.
Plants, in their May state: Liquidambar orientalis in fresh palmate green leaves with bronze new growth, not autumn red; Sambucus nigra at peak bloom with creamy-white umbels; Iris sibirica in blue-purple flower; a low wildflower meadow mix only inside the raised beds.
Bright overcast sky, soft even light, true material colours. Shot on Sony A7R IV, 35mm, f/8. Plants grow from soil and mulch.
```

## 5. 3D-model view (SketchUp or Rhino) to photo

Give each flat surface its material and each placeholder tree a living tree, as the user, the chat or the model
gives them; where none is given, name them plainly (stone paving, a tree of the drawn size). When the 2D pipeline
cannot hold the layout, build quick 3D massing in Rhino or SketchUp and use a screenshot as the source [04].

```text
Turn Image 1, a SketchUp view of a roof terrace in [Glyfada, Athens], into a photorealistic photograph. [Shape].
Keep the exact geometry, proportions and camera angle of Image 1; give each surface its real material and replace the placeholder trees with living plants.
Re-photograph the whole scene, no trace of the render: living plants with irregular leaves and uneven colour, real texture and wear on every surface, no hard shadows, any flat backdrop as real ground or sky, nothing added.
Floor: [large pale limestone slabs with thin joints]; low walls: [white rough plaster]; pergola: [dark bronze aluminium frame with a reed-mat shade]; trees: [two Olea europaea about 3 m tall, gnarled grey trunks, silver-green canopy].
Bright overcast sky, soft even light, true material colours. Documentary architectural photograph, Sony A7R IV, 35mm, f/8.
```

## 6. Plan to eye-level views (staged workflow)

A 2D plan has no depth, so an eye-level view made straight from it invites invention. The founder works in stages [04]:
1. a top-down photoreal **layout** from the plan (section 2), approved before presentation renders;
2. from it, the **hero** view, locked once the angle is right;
3. other views and details from the hero or the layout, one at a time.

Real case, the Athens side-yard: the approved top-down layout led to an evening hero shot of the outdoor cooking island
and a detail of the cooking corner [02]. A new view states its viewpoint, which the image cannot show: "Same garden as
Image [n], with every material, plant and element unchanged. Show it at eye level from [the terrace door], looking
toward [the cooking island]."

## 7. When a result fails

Wrong layout or moved elements: restart from the original source with a corrected, shorter prompt; the model sticks
to its earlier output [03]. One local fault: a short fix of the result (failures.md).
