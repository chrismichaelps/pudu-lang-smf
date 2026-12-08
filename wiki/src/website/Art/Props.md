---
type: module
path: "@root/website/Art/Props.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Props]
---

# Art.Props

## Purpose

The flat scene each banner draws beside the bust: the mascot's mood and the objects around it, keyed by the art kind.

## Interface

### Signatures

```pudu
export type Art =
  Install | Essentials | Signals | Computed | Linked | Effects | Pipes
  | Components | Anatomy | Selectors | Styling | Inputs | Outputs | Projection | Host | Lifecycle | Directives | Layout
  | Injection | Tokens | Providers | Hierarchy | Layers
  | Templates | Routing | Attributes | Store | Resources | Forms | Rendering
  | Security | Performance | Testing | Inspector | Ecosystem | StyleGuide | Access
  | Reference | Cli | Errors | Diagnostics | Releases | Versions | Update | Configurations | Migrations | Api | Donate | Notes
  | Deprecation | Gated
export type Scene = { mood: Mood, things: Array[Part] }
fn scene(mood: Mood, groups: Array[Array[Part]]) -> Scene
fn calm(groups: Array[Array[Part]]) -> Scene
fn waves(cx: Int, cy: Int) -> Array[Part]
fn toggle(x: Int, y: Int, on: Bool) -> Array[Part]
fn palette(cx: Int, cy: Int) -> Array[Part]
export const SCENES: Map[Art, Scene]
```

## Algorithm

`Art` is a closed union of 51 kinds, one per banner subject, and `SCENES` holds one `Scene` for each of them. The `Overview` subject (globe, monitor, card, star, and confetti with the `Love` mood) is removed: no page or card draws it any more. A `Scene` carries no coordinates for the mascot: the bust's place is fixed by `Banners`, and the scene's objects are shrunk into the space left of it. `Notes` is the banner of the release-notes pages, shared by every page under `releases/`. `scene` builds a `Scene` from a mood and object groups, and `layers` flattens the groups in order into `things`. `calm` is `scene` with the `Calm` mood. The scenes that need another mood set it explicitly: `Love` for providers, donate, and the others marked with a heart, and `Busy` for signals, effects, and performance. Shared helpers draw repeated pieces: `waves` opens three broadcast arcs for signals, `toggle` draws a switch track with its knob on or off, and `palette` draws a four-well paint palette for styling.

Two lifecycle subjects draw the notices of API reference pages. `Deprecation` is a warning sign beside a crate, and `Gated` is a feature switch beside a sprout and a card. `Banners` writes them from `Pages.NOTICES`. `Banners.drawing` looks up each subject and falls back to a calm scene with no objects.

## Negative Logic (Prohibited Paths)

- Never add an `Art` kind without a `SCENES` entry; a missing key draws a bare bust and hides the gap.
- Never share one object list between two subjects by copy; each subject owns its own entry.
- Never reintroduce a perch point to a scene; the bust placement belongs to `Banners`.

## Grill Log

- **Q:** Why key scenes by a closed union rather than by page path?
  **A:** A closed union keeps the subject set in one type that `Pages` maps onto, so a renamed page cannot silently detach its drawing. _Rejected:_ keying scenes by the output path string.
- **Q:** Why do scenes no longer store a perch point?
  **A:** The bust now sits at one fixed place on every banner, so each scene only has to arrange its objects around that place. _Rejected:_ a perch point per scene, which tracked a ground line that no longer exists.

## Referenced by

[[src/website/_MOC]]
[[src/website/Theme/Api]]
