---
type: module
path: "@root/website/Art/Things.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Things]
---

# Art.Things

## Purpose

The flat object vocabulary the banner scenes are built from: paper shapes with no outline, soft detail lines, and one flat accent colour per object.

## Interface

### Signatures

```pudu
const TEETH: Array[(Int, Int, Int)]
fn n(v: Int) -> Str
fn pt(x: Int, y: Int) -> Str
fn rule(x0: Int, x1: Int, y: Int) -> Part
fn paper(part: Part) -> Part
fn turned(parts: Array[Part], deg: Int, cx: Int, cy: Int) -> Array[Part]
export fn confetti(points: Array[(Int, Int)]) -> Array[Part]
export fn window(x: Int, y: Int, w: Int, h: Int, accent: Str) -> Array[Part]
export fn monitor(x: Int, y: Int, w: Int, h: Int, accent: Str) -> Array[Part]
export fn terminal(x: Int, y: Int, w: Int, h: Int) -> Array[Part]
export fn globe(cx: Int, cy: Int, r: Int) -> Array[Part]
export fn gear(cx: Int, cy: Int, r: Int, fill: Str) -> Array[Part]
export fn card(x: Int, y: Int, w: Int, h: Int, fill: Str) -> Array[Part]
export fn book(x: Int, y: Int, w: Int, h: Int, fill: Str) -> Array[Part]
export fn shield(cx: Int, y: Int, s: Int, fill: Str) -> Array[Part]
export fn signpost(x: Int, y: Int) -> Array[Part]
export fn sprout(x: Int, y: Int) -> Array[Part]
export fn bars(x: Int, y: Int) -> Array[Part]
export fn graph(points: Array[(Int, Int)], links: Array[(Int, Int)], fill: Str) -> Array[Part]
export fn clipboard(x: Int, y: Int, w: Int, h: Int, done: Int) -> Array[Part]
export fn magnifier(cx: Int, cy: Int, r: Int) -> Array[Part]
export fn slabs(x: Int, y: Int, w: Int, fills: Array[Str]) -> Array[Part]
export fn crate(x: Int, y: Int, w: Int, h: Int, fill: Str) -> Array[Part]
export fn cloud(x: Int, y: Int, fill: Str) -> Array[Part]
export fn rocket(x: Int, y: Int) -> Array[Part]
export fn bolt(x: Int, y: Int) -> Array[Part]
export fn braces(x: Int, y: Int, h: Int, gap: Int) -> Array[Part]
export fn coin(cx: Int, cy: Int, r: Int, fill: Str) -> Array[Part]
export fn chain(x: Int, y: Int) -> Array[Part]
export fn calendar(x: Int, y: Int, w: Int, h: Int) -> Array[Part]
export fn warning(x: Int, y: Int, s: Int) -> Array[Part]
export fn house(x: Int, y: Int, w: Int) -> Array[Part]
export fn heart(cx: Int, cy: Int, fill: Str) -> Array[Part]
export fn star(cx: Int, cy: Int, fill: Str) -> Array[Part]
export fn pencil(x: Int, y: Int, len: Int, deg: Int) -> Array[Part]
export fn pulse(x: Int, y: Int, w: Int, h: Int) -> Array[Part]
export fn piece(x: Int, y: Int, s: Int, fill: Str) -> Array[Part]
export fn spool(x: Int, y: Int, h: Int) -> Array[Part]
```

## Algorithm

Each object is a list of `Part` values from `Art.Ink`. A filled shape goes through `flat`, which drops any fill it was given and applies its own, with no outline. An open stroke goes through `line` or `stroke` and takes the soft detail tone. Paper pieces (cards, windows, page blocks) use the `paper` helper, which is `flat` with `PAPER`, so a scene's accent colour appears only on the object it names. `turned` appends a `rotate` transform to a group of parts, and `gear` places eight teeth from `TEETH` around a wheel, scaled to the radius, then a recessed groove in the `deep` tone, a paper hub with an axle hole, and a `rim` arc on the lit edge. `coin` is a shaded face with a stamped inner ring in the `deep` tone and a `rim` arc. `globe` is a `BLUE_SOFT` shaded sphere with meridians, parallels, and a `rim` arc. `confetti` scatters small paper squares. `slabs`, `calendar`, `clipboard`, and `braces` loop over their counts and push one part per step. Each object takes its position in the scene's own canvas (360 by 240), so a scene composes objects by coordinates alone.

## Negative Logic (Prohibited Paths)

- Never give an object a colour outside `Art.Ink`; each accent comes from the palette constants.
- Never fill a paper object with anything but `PAPER`; the flat white fill is what keeps the drawings uniform.
- Never outline a filled object with a stroke; only open strokes take the soft detail tone.
- Never add an exported object that no `Art.Props` scene uses; an unused object is dead code.

## Grill Log

- **Q:** Why build the banners from a shared object vocabulary instead of one drawing per page?
  **A:** Forty-nine scenes reuse about thirty objects, so a change to an object lands in every banner at once and a new scene is a list of coordinates. _Rejected:_ hand-drawn SVG per page.
- **Q:** Why flat objects with no outline rather than line art?
  **A:** Without outlines the objects sit beside the bust as solid shapes and read at small size. _Rejected:_ thin ink outlines on every object, which competed with the mascot's face.

## Referenced by

[[src/website/_MOC]]
