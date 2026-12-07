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

Palette, part record, and shape constructors for the mascot drawings and the line-art objects; every banner and the social card are built from these parts.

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
export const HALF_CLIP: Str
export type Part = { tag: Str, attrs: Array[(Str, Str)] }
fn n(value: Int) -> Str
export fn rect(x: Int, y: Int, w: Int, h: Int, r: Int, fill: Str) -> Part
export fn tilted(x: Int, y: Int, w: Int, h: Int, r: Int, deg: Int, fill: Str) -> Part
export fn circle(cx: Int, cy: Int, r: Int, fill: Str) -> Part
export fn ellipse(cx: Int, cy: Int, rx: Int, ry: Int, deg: Int, fill: Str) -> Part
export fn blob(d: Str, fill: Str) -> Part
export fn stroke(d: Str, colour: Str, width: Int) -> Part
export fn inked(part: Part, fill: Str) -> Part
export fn line(d: Str) -> Part
export fn dotted(d: Str, colour: Str, width: Int) -> Part
export fn teeth(cx: Int, cy: Int, r: Int, colour: Str, size: Int) -> Part
export fn hoop(cx: Int, cy: Int, r: Int, colour: Str, width: Int) -> Part
export fn frame(x: Int, y: Int, w: Int, h: Int, r: Int, colour: Str, width: Int) -> Part
export fn twoTone(part: Part, dark: Str, light: Str) -> Array[Part]
export fn layers(groups: Array[Array[Part]]) -> Array[Part]
```

## Algorithm

Each constructor returns a `Part` whose attributes are ordered string pairs, so the SVG writer emits them unchanged. `twoTone` emits the shape twice: the whole outline in the dark tone, then a copy filled with the light tone and clipped by `url(#pudu-right-half)`, which `Banners` defines at x = 100 in mascot space. `layers` flattens its groups in order so later groups paint over earlier ones.

`inked` gives a part a fill and the thin outline: it drops any incoming fill, then sets `fill`, `stroke` in `INK`, and a stroke width of `LINE`. `line` is an open `inked` path with no fill, used for rules and wires. `PAPER` is the white fill of the line-art objects in `Art.Things`, and `LINE` is the outline width in canvas units.

## Negative Logic (Prohibited Paths)

- Never write a colour literal outside the palette constants; callers take every colour from this module.
- Never let `twoTone` keep an incoming `fill`; the base attributes drop it before the dark and light copies are added.
- Never outline an object with a stroke that bypasses `inked`; every line-art outline takes `INK` and `LINE` through this one constructor.

## Grill Log

- **Q:** Why draw each two-tone shape twice instead of using a gradient?
  **A:** Flat fills with one shared clip keep the drawings in the logo's split-tone language and avoid a gradient definition per banner. _Rejected:_ per-shape `linearGradient` definitions.

## Referenced by

[[src/website/_MOC]]
