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

Draws one line-art banner per shared page family and per written page as SVG, the social card, and the stylesheet that places each drawing on its page.

## Interface

### Signatures

```pudu
const OUT_DIR: Str
const OUT_CSS: Str
const OUT_SOCIAL: Str
const SOCIAL_TITLE: Str
const SOCIAL_LEAD: Str
const VIEW_BOX: Str
const MASCOT_SCALE: Int
const SOCIAL_FROM: Str
const SOCIAL_TO: Str
fn elementOf(p: &Ink.Part) -> H.Node
fn elements(parts: &Array[Ink.Part]) -> Array[H.Node]
fn halfClip() -> H.Node
fn mascotIn(mood: Mascot.Mood, x: Int, y: Int) -> H.Node
fn drawing(art: Props.Art) -> H.Node
fn words(x: Int, y: Int, size: Int, weight: Int, content: Str) -> H.Node
fn socialCard() -> H.Node
fn fileOf(page: Str) -> Str
fn placement(selector: S.Selector, file: Str) -> S.Statement
fn written(path: Str, content: Str) -> Bool
fn main() -> Int
```

## Algorithm

`VIEW_BOX` is `0 0 360 240`, the canvas every scene is drawn on. `drawing` takes the subject's `Props.Scene` (falling back to a calm scene at (180, 200) with no objects), starts with the half clip, adds the scene's objects, and places the mascot last so it stands in front of them. `mascotIn` wears the scene's mood and scales the mascot to `MASCOT_SCALE`, 55 hundredths, which is 0.55. It translates the drawing so the mascot's `SPLIT_X` and `FOOT_Y` land on the scene's perch point. `main` writes one drawing per `Pages.SHARED` family (the API and release-notes drawings) with a rule keyed on the family's path prefix, then one SVG per `Pages.PAGES` entry named from its path with folders joined by dashes, and appends one background rule per page to `banners.css`. It then writes the 1200 by 630 social card (`social.svg`) and the stylesheet. The social card is a navy gradient from `SOCIAL_FROM` to `SOCIAL_TO`, the title and lead in white, and the overview drawing at the right. A failed write goes to stderr and makes the exit code 1.

## Negative Logic (Prohibited Paths)

- Never write a drawing without its matching rule; both are appended in the same loop iteration.
- Never write outside the fixed `OUT_DIR`, `OUT_CSS`, and `OUT_SOCIAL` paths under `website/template/public`.
- Never scale the mascot away from `MASCOT_SCALE`; the perch points were chosen for that size.

## Grill Log

- **Q:** Why generate the drawings with a program instead of checking in SVG files?
  **A:** The 49 page drawings stay in step with the `Art` tables, so a palette or object change is one regeneration. _Rejected:_ hand-edited SVG files per page.
- **Q:** Why scale the mascot to 0.55 and perch it by its hooves?
  **A:** At 0.55 the mascot fits beside the objects on the 360 by 240 canvas, and the hooves on the perch point make it look like it stands on the scene. _Rejected:_ centring the mascot on the canvas, which covers the objects.

## Referenced by

[[src/website/_MOC]]
