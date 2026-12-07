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

The scene each banner draws: the mascot's mood, the point its hooves rest on, and the line-art objects around it, keyed by the art kind.

## Interface

### Signatures

```pudu
export type Art =
  Overview | Install | Essentials | Signals | Computed | Linked | Effects | Pipes
  | Components | Anatomy | Selectors | Styling | Inputs | Outputs | Projection | Host | Lifecycle | Directives | Layout
  | Injection | Tokens | Providers | Hierarchy | Layers
  | Templates | Routing | Attributes | Store | Resources | Forms | Rendering
  | Security | Performance | Testing | Inspector | Ecosystem | StyleGuide | Access
  | Reference | Cli | Errors | Diagnostics | Releases | Versions | Update | Configurations | Migrations | Api | Donate | Notes
export type Scene = { mood: Mood, perchX: Int, perchY: Int, things: Array[Part] }
fn scene(mood: Mood, x: Int, y: Int, groups: Array[Array[Part]]) -> Scene
fn calm(x: Int, y: Int, groups: Array[Array[Part]]) -> Scene
fn waves(cx: Int, cy: Int) -> Array[Part]
fn toggle(x: Int, y: Int, on: Bool) -> Array[Part]
fn palette(cx: Int, cy: Int) -> Array[Part]
export const SCENES: Map[Art, Scene]
```

## Algorithm

`Art` is a closed union of 50 kinds, one per banner subject, and `SCENES` holds one `Scene` for each of them. `Notes` is the banner of the release-notes pages: a book, a card, a star, and a pencil, shared by every page under `releases/`. `scene` builds a `Scene` from a mood, a perch point, and object groups, and `layers` flattens the groups in order into `things`. `calm` is `scene` with the `Calm` mood. The scenes that need another mood set it explicitly: `Love` for overview, providers, donate, and the others marked with a heart, and `Busy` for signals, effects, and performance. Shared helpers draw repeated pieces: `waves` opens three broadcast arcs for signals, `toggle` draws a switch track with its knob on or off, and `palette` draws a four-well paint palette for styling. Every scene is drawn on a 360 by 240 canvas. Objects come from `Art.Things`, and nearly every scene scatters a confetti of small paper squares around its edges. `Banners.drawing` looks up each subject and falls back to a calm scene at (180, 200) with no objects.

## Negative Logic (Prohibited Paths)

- Never add an `Art` kind without a `SCENES` entry; a missing key draws a bare mascot and hides the gap.
- Never share one object list between two subjects by copy; each subject owns its own entry.
- Never place a perch point outside the 360 by 240 canvas; the mascot would be clipped from the banner.

## Grill Log

- **Q:** Why key scenes by a closed union rather than by page path?
  **A:** A closed union keeps the subject set in one type that `Pages` maps onto, so a renamed page cannot silently detach its drawing. _Rejected:_ keying scenes by the output path string.
- **Q:** Why store the perch point in the scene instead of a global offset?
  **A:** Each scene has its own ground line, so the mascot's hooves must meet a point chosen per scene. _Rejected:_ one shared offset for every scene.

## Referenced by

[[src/website/_MOC]]
