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

The two-tone pudu mascot as one fixed list of parts, plus the mood extras drawn above its head.

## Interface

### Signatures

```pudu
export type Mood = Calm | Love | Busy
export const FOOT_Y: Int
export const SPLIT_X: Int
fn eye(x: Int) -> Array[Part]
export const MASCOT: Array[Part]
export const MOODS: Map[Mood, Array[Part]]
```

## Algorithm

`MASCOT` is built with `layers` back to front: legs, body, ears and antlers, head, eyes, cheeks, muzzle, then nose and mouth. The two legs are a dark and a light rect with an antler-coloured hoof each, drawn behind the body so the body covers their tops. The body, head, and muzzle use `twoTone` so their right half takes the lighter tone at `SPLIT_X`. `MOODS` maps each mood to its extras: `Calm` adds nothing, `Love` a red heart above the head, and `Busy` two pairs of motion strokes. `FOOT_Y` is the height in mascot space where the hooves rest. `Banners` scales the mascot to 0.55 and moves it so `SPLIT_X` and `FOOT_Y` land on a scene's perch point, which is how the mascot stands on the objects of each banner.

## Negative Logic (Prohibited Paths)

- Never move the face parts out of mascot space; `Banners` assumes the coordinates in this module.
- Never recolour the eyes, nose, or mouth in a second tone; they stay `INK` or `WHITE`.
- Never place the hooves away from `FOOT_Y`; a scene's perch point assumes the hooves sit on that line.

## Grill Log

- **Q:** Why a mood table instead of a separate mascot drawing per mood?
  **A:** One body keeps every banner the same character, and only the extras change between moods. _Rejected:_ a separate full mascot drawing for each mood.
- **Q:** Why place the mascot by its hooves instead of by a fixed canvas offset?
  **A:** A perch point on each scene fixes where the feet meet the objects, so one scale and one foot line work for every scene. _Rejected:_ per-scene offset constants, which drift when a scene moves.

## Referenced by

[[src/website/_MOC]]
