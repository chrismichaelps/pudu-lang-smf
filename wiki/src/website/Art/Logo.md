---
type: module
path: "@root/website/Art/Logo.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Logo]
---

# Art.Logo

## Purpose

The Pudu P mark as vector parts, traced from `template/public/logo.png` at 192 pixels: a top bar with a rounded top left corner, a square bottom left corner, and a fully round right end, painted with a horizontal gradient from `#f31d29` through `#ec0b54` to `#cc098e`; and a stem in `#f87de5` hanging from the bar's left end, rounded only at its bottom right corner. The mark comes in two finishes: `Full`, in brand colour; and `Ghost`, one flat tone with the stem shortened so it sits apart from the bar.

## Interface

### Signatures

```pudu
export type Finish = Full | Ghost
export const VIEW_BOX: Str
const BAR_FROM: Str
const BAR_MID: Str
const BAR_TO: Str
const STEM: Str
const GHOST: Str
const BAR_PATH: Str
const STEM_PATH: Str
const STEM_APART_PATH: Str
const BAR_GRADIENT: Str
export const GRADIENTS: Array[Gradient]
export const FINISHES: Map[Finish, Array[Part]]
```

## Algorithm

`VIEW_BOX` is `0 0 192 192`, the canvas the mark is drawn on. `BAR_PATH` draws the bar from `M48 19` across to x 128, closes its right end with a 37.5 unit arc back to y 94, runs left to x 20, and rounds only the top left corner with a 28 unit arc. `STEM_PATH` hangs from the bar's bottom edge at y 94, spans x 20 to 76, and rounds only its bottom right corner with a 20 unit arc. `STEM_APART_PATH` is the same stem with its top moved down to y 103, so the gap to the bar is 9 units.

`GRADIENTS` holds one `linear` gradient, `BAR_GRADIENT`, running left to right across the full width of the bar with stops at 0, 0.5, and 1. A drawing lists the gradients once in its defs, and each bar names its gradient through `paint`.

`GHOST` is `#3346b8`, the brand deep blue. The mask reads only the coverage of the drawing, so the tone's colour does not reach the home banner's mask; the share and README cards paint the ghost directly at reduced opacity. The ghost finish is used by the home banner mask and by the share and README cards in `Banners`.

`FINISHES` is a const `Map` keyed by `Finish`, so each finish is a table entry and never a branch. `Full` paints the stem with `STEM` and the bar with `BAR_GRADIENT`, back to front. `Ghost` paints both pieces with `GHOST`, one flat tone, and uses the shortened stem. A drawing for a finish reads its parts from this table only.

## Negative Logic (Prohibited Paths)

- Never embed or trace the PNG at render time; the vector parts are the only source of the mark.
- Never paint the `Full` bar with a flat fill; it uses `BAR_GRADIENT` through `paint`.
- Never give the `Ghost` finish a colour other than `GHOST`, and never restore the full stem length in it; the 9 unit gap is what separates the two pieces.
- Never add a blur filter or a stroke to either finish; the edges are the hard geometry only.

## Grill Log

- **Q:** Why draw the mark as vector parts instead of using the 192 pixel PNG?
  **A:** Vector parts stay crisp at banner scale, and a stylesheet can tint them through a mask, which a raster image cannot do cleanly. _Rejected:_ the PNG, which blurs when scaled up and cannot be recoloured by a theme. _Resolved._
- **Q:** Why a mask with one flat tone for the watermark instead of a second colour file?
  **A:** The light and dark themes recolour the watermark with `--banner-mark`, so one mask file serves both themes. Only the coverage of the drawing matters to the mask, so one tone is enough; the tone is the brand deep blue `#3346b8`, which the share and README cards paint directly at reduced opacity. _Rejected:_ a separate light file and a separate dark file. _Resolved._
- **Q:** Why leave a gap between the bar and the stem in the ghost?
  **A:** Two separate facets read as a mark, while a solid P silhouette reads as a letter that is hard to tell apart from its surroundings at low opacity. The 9 unit gap keeps the two shapes distinct. _Rejected:_ a solid silhouette with no gap. _Resolved._

## Referenced by

[[src/website/_MOC]]
[[src/website/Banners]]
