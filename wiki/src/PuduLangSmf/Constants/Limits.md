---
type: module
path: "@root/src/PuduLangSmf/Constants/Limits.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Constants.Limits]
---

# PuduLangSmf.Constants.Limits

## Purpose

fixed runtime limits, hydration attributes, and inspector constants

## Interface

### Signatures

```pudu
export const DEFAULT_HISTORY_LIMIT: Int
export const MAX_ALIAS_DEPTH: Int
export const ATTR_STATE_SCRIPT: Str
export const ATTR_BIND_TEXT: Str
export const ATTR_BIND_VALUE: Str
export const ATTR_BIND_ACTION: Str
export const ATTR_INSPECTOR: Str
export const INSPECTOR_TITLE: Str
export const ATTR_DEFER: Str
export const ATTR_DEFER_TRIGGER: Str
export const ATTR_DEFER_HYDRATE: Str
export const ATTR_DEFER_READY: Str
export const ATTR_DEFER_HYDRATED: Str
export const ATTR_DEFER_CONTENT: Str
export const ATTR_COMPONENT: Str
export const ATTR_OUTLET: Str
export const ATTR_KEY: Str
export const ATTR_SIGNAL_ROW: Str
export const ATTR_FILTER: Str
```

## Algorithm

Implements `PuduLangSmf.Constants.Limits` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Constants.Limits` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Constants.Limits` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do attribute names live in one constants module?
  **A:** Attribute names live in one constants module so renderers and the browser bridge cannot drift. Adds `ATTR_COMPONENT`, `ATTR_OUTLET`, `ATTR_KEY`, `ATTR_SIGNAL_ROW`, and `ATTR_FILTER`.

## Referenced by

[[src/PuduLangSmf/Constants/_MOC]]
