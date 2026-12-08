---
type: module
path: "@root/website/Art/Mascot.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Mascot]
---

# Art.Mascot

## Purpose

The pudu mascot as a front-facing bust: a large round head, floppy ears with pink insides, two short antlers, and a neck that runs off the bottom edge. Sparse gradients light it from the top left, hard-edged facets shade it, and thin slivers catch the light along its edges, plus the mood extras drawn around its head.

## Interface

### Signatures

```pudu
export type Mood = Calm | Love | Busy
export const GRADIENTS: Array[Gradient]
export const MASCOT: Array[Part]
export const MOODS: Map[Mood, Array[Part]]
fn eye(x: Int, y: Int) -> Array[Part]
fn neck() -> Array[Part]
fn behindHead() -> Array[Part]
fn head() -> Array[Part]
fn face() -> Array[Part]
```

## Algorithm

`GRADIENTS` defines every gradient the mascot paints with, once, so a drawing lists them in its defs: a linear fur gradient from the lit top left to the shaded bottom right, a radial head gradient, a horizontal neck gradient, and cream, ear, and antler gradients. Each gradient is a `linear` or `radial` record from `Art.Ink`, and each shape names its gradient through `paint`.

`MASCOT` is built with `layers` back to front: `neck` (the neck rectangle running off the bottom edge, a hard-edged head shadow, and a cream throat), `behindHead` (both ears with pink insides and the two antlers, each with a glint), `head` (a radial-lit dome, a hard-edged shadow facet along the lower right, and a glint on the upper left), and `face`. `face` holds the cheek blush, the cream muzzle, the nose, the mouth, and two eyes built by `eye`, each a dark pupil with a large and a small catch light. `NECK_FACET` shades the neck under the head.

`MOODS` maps each mood to its extras: `Calm` adds nothing, `Love` a red heart beside the head at about (152, 37-56), and `Busy` two pairs of motion strokes at the head's sides. `Banners` places the whole bust at the right of each banner, scaled by `MASCOT_SCALE` at `MASCOT_X` and `MASCOT_Y`.

## Negative Logic (Prohibited Paths)

- Never paint a shape with a flat fill where a gradient is defined for it; the fur, head, neck, cream, ear, and antler colours come from `GRADIENTS`.
- Never add a blur filter to the facets or glint; depth comes from the gradients and the hard edges only.
- Never recolour the eyes, nose, or mouth in a second tone; they stay `DARK`, `WHITE`, or `MOUTH`.
- Never move the face parts out of the face layer; `Banners` assumes the coordinates in this module.

## Grill Log

- **Q:** Why gradients plus hard-edged facets instead of flat shading?
  **A:** Gradients give the fur a light source and facets give it volume, and both stay crisp at every size because neither relies on a blur filter. _Rejected:_ flat two-tone halves that read as clip art.
- **Q:** Why a mood table instead of a separate mascot drawing per mood?
  **A:** One body keeps every banner the same character, and only the extras change between moods. _Rejected:_ a separate full mascot drawing for each mood.
- **Q:** Why draw the full mascot instead of a bust?
  **A:** The legs and hooves ground the figure, and the whole body reads as the same character at banner size. _Rejected:_ a bust cropped at the canvas edge, which hid the body and made the shading look cut off.
- **Q:** Why change the full-body figure to a front-facing bust?
  **A:** The user preferred the large bust composition; it keeps the shaded technique, and the neck runs off the banner's bottom edge so the head fills the right of the canvas. _Superseded:_ the full-body entry above.

## Referenced by

[[src/website/_MOC]]
