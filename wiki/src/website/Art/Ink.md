---
type: module
path: "@root/website/Art/Ink.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Ink]
---

# Art.Ink

## Purpose

Palette, part and gradient records, and shape constructors for the mascot drawings and the flat objects; every banner and the social card are built from these parts.

## Interface

### Signatures

```pudu
export const FUR: Str
export const FUR_LIGHT: Str
export const MUZZLE: Str
export const MUZZLE_LIGHT: Str
export const ANTLER: Str
export const ANTLER_LIGHT: Str
export const EAR: Str
export const RED: Str
export const INK: Str
export const WHITE: Str
export const BLUE: Str
export const BLUE_SOFT: Str
export const GREEN: Str
export const GREEN_SOFT: Str
export const BRAND: Str
export const PAPER: Str
export const LINE: Str
export const LINE_SOFT: Str
export const SHADOW: Str
export const SHADOW_OPACITY: Str
const SHEEN_OPACITY: Str
export type Part = { tag: Str, attrs: Array[(Str, Str)] }
export type Sweep = Linear | Radial
export type Gradient = { id: Str, sweep: Sweep, geometry: Array[(Str, Str)], stops: Array[(Str, Str)] }
export const SWEEP_TAGS: Map[Sweep, Str]
export const SHADE_GRADIENTS: Array[Gradient]
export fn linear(id: Str, x1: Str, y1: Str, x2: Str, y2: Str, stops: Array[(Str, Str)]) -> Gradient
export fn radial(id: Str, cx: Str, cy: Str, r: Str, stops: Array[(Str, Str)]) -> Gradient
export fn paint(id: Str) -> Str
fn n(value: Int) -> Str
export fn rect(x: Int, y: Int, w: Int, h: Int, r: Int, fill: Str) -> Part
export fn tilted(x: Int, y: Int, w: Int, h: Int, r: Int, deg: Int, fill: Str) -> Part
export fn circle(cx: Int, cy: Int, r: Int, fill: Str) -> Part
export fn ellipse(cx: Int, cy: Int, rx: Int, ry: Int, deg: Int, fill: Str) -> Part
export fn blob(d: Str, fill: Str) -> Part
export fn stroke(d: Str, colour: Str, width: Int) -> Part
export fn dotted(d: Str, colour: Str, width: Int) -> Part
export fn flat(part: Part, fill: Str) -> Part
export fn deep(colour: Str) -> Str
export fn sheen(d: Str, width: Int) -> Part
export fn rim(cx: Int, cy: Int, r: Int, width: Int) -> Part
export fn silhouette(part: Part) -> Part
export fn line(d: Str) -> Part
export fn layers(groups: Array[Array[Part]]) -> Array[Part]
```

## Algorithm

Each constructor returns a `Part` whose attributes are ordered string pairs, so the SVG writer emits them unchanged. `linear` and `radial` return a `Gradient` record: its id, its `Sweep`, the geometry attributes (`x1`, `y1`, `x2`, `y2` for a line, `cx`, `cy`, `r` for a radial), and its `(offset, colour)` stops. `SHADES` lists each prop colour with its light, base, and dark ends. Each gradient runs through three stops, at offsets 0, 0.45, and 1, so the base tone holds across the middle of the shape. `deep` maps a prop colour to the dark end of its shade for recesses and grooves, and returns other colours unchanged. `sheen` and `rim` draw a white arc at reduced opacity along a lit edge; `rim` takes the top-left quarter of a circle. `silhouette` turns a part's fill and stroke into `SHADOW`, dropping the sheen opacity, and `SHADOW_OPACITY` sets how faint the cast shadow layer is drawn. `SWEEP_TAGS` gives the SVG element for each sweep, and `paint` returns the `url(#id)` reference a shape fills with.

Each prop colour in the private `SHADES` table has a light and a dark end. `SHADE_GRADIENTS` builds one linear gradient per entry, lighter at the top left and darker at the bottom right, so a drawing defines them once in its defs. `flat` looks up the fill in the shade map: a shaded colour is painted with its soft gradient, any other fill is kept. `flat` drops any incoming fill and sets the new one. An open shape, one given `none`, becomes a soft detail line: its stroke is `LINE_SOFT` at width `LINE` (2 canvas units), with round caps and joins. `line` is an open path drawn through `flat` with `none`, used for rules and wires. `PAPER` is the white fill of the flat objects in `Art.Things`.

## Negative Logic (Prohibited Paths)

- Never write a colour literal outside the palette constants; callers take every colour from this module.
- Never let `flat` keep an incoming fill; the base attributes drop it before the new fill is added.
- Never outline a filled shape; a filled object goes through `flat` with no stroke, and only open shapes take `LINE_SOFT`.
- Never add a gradient for a colour outside `SHADES`; a colour missing from the table draws flat.
- Never draw a shadow in a colour other than `SHADOW`; `silhouette` is the only path that produces shadow parts.

## Grill Log

- **Q:** Why draw prop colours with a soft gradient instead of a flat fill?
  **A:** A gradient gives the props the same light source as the mascot, and each colour's gradient is defined once in the drawing's defs, so the shading costs no filter. _Rejected:_ flat fills, which looked like clip art beside the shaded mascot.
- **Q:** Why drop the outline from filled shapes?
  **A:** Shaded shapes read cleaner at banner size, and the soft detail lines keep open shapes legible without a heavy ink edge. _Rejected:_ a thin ink outline on every shape, which made the scenes look like line art.

- **Q:** Why cast each object's shadow as one offset silhouette layer?
  **A:** One translucent group at a fixed opacity gives every object a shadow with no filter and no extra gradient. _Rejected:_ a blur filter per object, which is costly across many banners.

## Referenced by

[[src/website/_MOC]]
