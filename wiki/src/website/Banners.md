---
type: module
path: "@root/website/Banners.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Banners]
---

# Banners

## Purpose

Draws one shaded banner per shared page family, per written page, and per API lifecycle notice as SVG, the text-free share card and README header, and the stylesheet that places each drawing on its page. Each banner shows the pudu mascot as a large front-facing bust, lit by gradients, beside the props of its subject.

## Interface

### Signatures

```pudu
const OUT_DIR: Str
const OUT_CSS: Str
const OUT_SOCIAL: Str
const OUT_README: Str
const BAND: Str
const BAND_MARK_OPACITY: Str
const BAND_RATIO: Int
const VIEW_BOX: Str
const MASCOT_SCALE: Int
const MASCOT_X: Int
const MASCOT_Y: Int
const SCENE_PLACE: Str
const SHADOW_SHIFT: Str
const CARDS: Array[(Str, Int, Int)]
const LOGOS: Array[(Str, Logo.Finish)]
fn elementOf(p: &Ink.Part) -> H.Node
fn elements(parts: &Array[Ink.Part]) -> Array[H.Node]
fn gradientOf(g: &Ink.Gradient) -> H.Node
fn gradients() -> H.Node
fn castShadow(things: &Array[Ink.Part]) -> H.Node
fn decimal(cents: Int) -> Str
fn mascotIn(mood: Mascot.Mood) -> H.Node
fn drawing(art: Props.Art) -> H.Node
fn bandCard(width: Int, height: Int) -> H.Node
fn logoDrawing(finish: Logo.Finish) -> H.Node
fn fileOf(page: Str) -> Str
fn placement(selector: S.Selector, file: Str) -> S.Statement
fn markRule() -> S.Statement
fn written(path: Str, content: Str) -> Bool
fn main() -> Int
```

## Algorithm

`VIEW_BOX` is `0 0 360 240`, the canvas every scene is drawn on. `gradients` writes the defs of every drawing: the mascot's gradients from `Mascot.GRADIENTS` followed by the prop shades from `Ink.SHADE_GRADIENTS`, each turned into an SVG element by `gradientOf` with its sweep tag from `Ink.SWEEP_TAGS`. `castShadow` maps each object to its `Ink.silhouette` and groups them under `SHADOW_SHIFT` (3 and 4 scene units) at `Ink.SHADOW_OPACITY`, so the shadow falls down and to the right. `drawing` takes the subject's `Props.Scene` (falling back to a calm scene with no objects), starts with the defs, adds the scene's group shrunk into the left of the canvas by `SCENE_PLACE` (`translate(-60 72) scale(0.66)`), puts the shadow group before the objects inside that group, and places the mascot last so it stands in front of them. `mascotIn` wears the scene's mood and places the bust on the right: it scales the mascot by `MASCOT_SCALE` (160 hundredths, 1.60) and moves its origin to `MASCOT_X` (95) and `MASCOT_Y` (-58), so the head fills the right of the canvas and the neck runs off the bottom edge. `main` writes one drawing per `Pages.SHARED` family with a rule keyed on the family's path prefix, then one SVG per `Pages.PAGES` entry named from its path with folders joined by dashes, and one SVG per `Pages.NOTICES` entry. It appends one background rule per page to `banners.css`. `LOGOS` pairs each logo file name with its `Logo.Finish`: `("logo.svg", Full)` and `("logo-ghost.svg", Ghost)`. `logoDrawing` writes one mark on its own `Logo.VIEW_BOX` canvas, with every gradient in `Logo.GRADIENTS` in its defs and the parts from `Logo.FINISHES` for the given finish. `main` writes each `LOGOS` entry into the banners folder: `logo.svg` (Full) is the top bar's brand image, and `logo-ghost.svg` (Ghost) is the home banner watermark. `markRule` builds the rule that gives `.smf-home-mark` its mask, `url("banners/logo-ghost.svg")` with the `-webkit-` prefix, and `main` appends it to `banners.css`. `Pages.PAGES` no longer lists the home page, and no page or card draws the overview subject. `main` then writes every `CARDS` entry with `bandCard`: the share card (`share.svg`, 1200 by 630) and the README header (`banners/readme.svg`, 1280 by 320). `bandCard` fills the canvas with the light brand tint `BAND` (`#dbe4ff`) and no text. The band is the README band: `band = width / BAND_RATIO` (4), so it is one quarter of the width tall, and `top = (height - band) / 2` centres it vertically. The faded P mark from `Logo.GRADIENTS` and `Logo.FINISHES` is a nested svg `band * 3 / 2` square, at x = width minus width times 4 hundredths minus that size, and at y = top minus band times 12 hundredths. The mark is wrapped in a group at `BAND_MARK_OPACITY` (0.12). The README card (1280 by 320) has `top = 0`, so its layout is unchanged; the share card centres the same band on the same field, so the mark sits in the same place and size on the right. The build turns `share.svg` into `share.png` for link previews, and `README.md` shows `banners/readme.svg` at its top. It then writes the stylesheet. A failed write goes to stderr and makes the exit code 1.

## Negative Logic (Prohibited Paths)

- Never write a page drawing without its matching rule; both are appended in the same loop iteration.
- Never write outside the fixed `OUT_DIR`, `OUT_CSS`, `OUT_SOCIAL`, and `OUT_README` paths under `website/template/public`.
- Never put text in a share or README card; the preview platforms print the page title and description beside the image.
- Never place the mascot at a per-scene offset; `MASCOT_X`, `MASCOT_Y`, and `MASCOT_SCALE` fix it on every banner.
- Never draw scene objects without their cast shadow; `castShadow` is added to every scene group in `drawing`.
- Never draw a drawing without its defs; a shaded fill refers to a gradient id that only the defs define.
- Never write a logo file without its `markRule` counterpart; the watermark mask names `logo-ghost.svg` and the rule is appended in the same run.

## Grill Log

- **Q:** Why generate the drawings with a program instead of checking in SVG files?
  **A:** The page drawings stay in step with the `Art` tables, so a palette or object change is one regeneration. _Rejected:_ hand-edited SVG files per page.
- **Q:** Why draw the full mascot on the right and shrink the objects to the left?
  **A:** The mascot is the subject of each banner, so it takes the right side at a readable size, and the objects keep the space left of it. _Rejected:_ a small mascot standing on the objects, which lost the face at banner size.
- **Q:** Why define the gradients once per drawing instead of per shape?
  **A:** Each drawing names its gradients by id in one defs block, so every shaded shape refers to a definition that is written once. _Rejected:_ a gradient definition inline with each shape, which repeated the same stops many times per file.

- **Q:** Why draw the cast shadow inside the scene group?
  **A:** The shadow shares the scene's placement and scale, so it falls from the objects at the same size and position. _Rejected:_ a separate shadow layer on the canvas, which would not follow the shrink to the left.
- **Q:** Why a text-free share card?
  **A:** The preview platforms print the page title and description beside the image, so the card carries only the brand band and mark. _Rejected:_ a navy card with the title, lead, and overview drawing, which repeated the page text. _Resolved._
- **Q:** Why rename `social.png` to `share.png`?
  **A:** Link previews cache the card image by URL, so a new name makes them fetch the new card. _Rejected:_ a query-string version, which some preview fetchers ignore. _Resolved._

## Referenced by

[[src/website/_MOC]]
[[src/website/Theme/Api]]
[[src/website/Art/Logo]]
