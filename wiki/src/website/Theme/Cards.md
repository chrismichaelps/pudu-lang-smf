---
type: module
path: "@root/website/Theme/Cards.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Theme.Cards]
---

# Theme.Cards

## Purpose

The overview's start panel, the feature card grids, and the staggered load reveal that brings each card in one after another.

## Interface

### Signatures

```pudu
const STAGGER_MS: Int
const STAGGERED: Int
fn staggerRules() -> Array[S.Statement]
fn startRules() -> Array[S.Statement]
fn featureRules() -> Array[S.Statement]
fn motionRules() -> Array[S.Statement]
export fn sheet() -> Array[S.Statement]
```

## Algorithm

`startRules` styles the tinted start panel: a gradient box of links to the first pages to read, each link lifting on hover. `featureRules` frames a feature section with a heading and a two-column grid of linked cards, where each card's emphasis line is underlined on hover. `staggerRules` gives the first `STAGGERED` children of a `.smf-reveal` list a delay of `STAGGER_MS` multiplied by their position, so later cards start later. The last delay is shared by every child after it. `motionRules` defines the `smf-rise` keyframes that run on each revealed child, and it switches the reveal off under `prefers-reduced-motion: reduce`. The same reduced-motion block also removes the start link's hover lift. A `max-width: 700px` query collapses the feature grid to one column. `sheet` concatenates the four groups in the order start, feature, stagger, motion.

## Negative Logic (Prohibited Paths)

- Never leave the reveal animation running under `prefers-reduced-motion`; the reduced-motion block must reset `animation` on every `.smf-reveal` child.
- Never give a card a delay outside `staggerRules`; the stagger counts are the only source of reveal timing.

## Grill Log

- **Q:** Why cap the stagger at the sixth card?
  **A:** Six steps of 60 milliseconds finish the reveal in well under half a second, and longer lists would make the later cards wait noticeably. _Rejected:_ a delay for every card in a long list.
- **Q:** Why turn the reveal off in a reduced-motion query instead of shortening it?
  **A:** A reduced-motion reader should see the cards at once, with no motion at all. _Rejected:_ a shorter animation under the same preference.

## Referenced by

[[src/website/_MOC]]
