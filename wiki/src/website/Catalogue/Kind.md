---
type: module
path: "@root/website/Catalogue/Kind.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Catalogue.Kind]
---

# Catalogue.Kind

## Purpose

Describes the kinds and stability states of an exported declaration, each in one factory table. A kind is what the declaration is: a function, a constant, a record, a union, an alias, or a trait. A status is how settled it is: stable, preview, or deprecated. The catalogue reads both tables to choose the token, label, filter slug, colour, and link of each row.

## Interface

### Signatures

```pudu
export type Kind = Function | Constant | Record | Union | Alias | Trait
export type KindSpec = { token: Str, label: Str, slug: Str, light: Str, dark: Str, ownPage: Bool }
export const KINDS: Map[Kind, KindSpec]
export const KIND_ORDER: Array[Kind] = [Function, Constant, Record, Union, Alias, Trait]
export type Status = Stable | Preview | Deprecated
export type StatusSpec = { label: Str, slug: Str, rank: Int }
export const STATUSES: Map[Status, StatusSpec]
export const STATUS_ORDER: Array[Status] = [Stable, Preview, Deprecated]
export fn kindSpec(kind: Kind) -> KindSpec { Option.unwrapOr(KINDS.get(kind), KindSpec{token: "fn", label: "Function", slug: "function", light: "#2f4fd1", dark: "#a9b9ff", ownPage: false}) }
export fn statusSpec(status: Status) -> StatusSpec { Option.unwrapOr(STATUSES.get(status), StatusSpec{label: "Stable", slug: "stable", rank: 0}) }
export fn stricter(left: Status, right: Status) -> Status
```

## Algorithm

`KINDS` is a const `Map` keyed by `Kind`, so each kind is one table entry and never a branch. The six entries are:

| Kind | Token | Slug | Own page |
|---|---|---|---|
| Function | fn | function | no |
| Constant | const | constant | no |
| Record | rec | record | yes |
| Union | union | union | yes |
| Alias | alias | alias | yes |
| Trait | trait | trait | yes |

Each entry also carries a light and a dark token colour; `Theme.Catalogue` reads them through `light-dark()`. The page reads them through `light-dark()` in `Theme.Catalogue`, so the colour pair lives in this table and not in the stylesheet. `ownPage` is true for types and traits, which have a generated page of their own, and false for functions and constants, which are anchors on the module page.

`KIND_ORDER` lists the kinds in legend order, and `STATUS_ORDER` lists the statuses in the same way. `STATUSES` maps `Stable`, `Preview`, and `Deprecated` to a label, a filter slug, and a rank of 0, 1, and 2.

`kindSpec` and `statusSpec` return the table entry for a key through `Option.unwrapOr`. When a lookup misses, `kindSpec` falls back to the function entry and `statusSpec` to the stable entry, so a bad key still renders a valid row. `stricter` returns the status with the higher rank. A declaration takes the stricter of its own status and its module's status, so a deprecated declaration in a preview module is shown as deprecated, and a stable declaration in a preview module is shown as preview.

## Negative Logic (Prohibited Paths)

- Never dispatch on a kind with an `if` ladder or a `match` that repeats the token or colour; read `KINDS`.
- Never add a kind without its `KINDS` entry and its place in `KIND_ORDER`; a missing entry would render as a function, so the legend and the table must be updated together.
- Never let a declaration show a less restricted status than its module; `stricter` is the only place the two are combined.
- Never hard-code a token colour in the stylesheet; the pair in `KINDS` is the source.

## Grill Log

- **Q:** Why keep the kind table in its own module rather than inside the scanner?
  **A:** The scanner decides what a declaration is, and the renderer decides how it looks. Keeping the table apart lets the two change independently and lets the renderer and the stylesheet read one source. _Rejected:_ a kind table inside `Catalogue.Scan`, which would tie the look to the parser. _Resolved._
- **Q:** Why does a declaration take the stricter of its own status and its module's?
  **A:** A reader who sees a stable declaration in a preview module would otherwise assume it is safe to rely on; the module's preview status must carry down. _Rejected:_ using the declaration's own status alone. _Resolved._
- **Q:** Why are functions and constants not given their own page?
  **A:** They are small and live beside their module's other code, so an anchor on the module page keeps them in context. Types and traits carry enough detail to need a page. _Rejected:_ one page per declaration, which would multiply the pages with little added content. _Resolved._

## Referenced by

[[src/website/Catalogue]]
[[src/website/Catalogue/Scan]]
[[src/website/Catalogue/Render]]
[[src/website/Theme/Catalogue]]
[[src/website/_MOC]]
