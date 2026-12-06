---
type: module
path: "@root/src/PuduLangSmf/Web/BridgeScript.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.BridgeScript]
---

# PuduLangSmf.Web.BridgeScript

## Purpose

zero-dependency browser reactive signal runtime built via Std.Web.Script

## Interface

### Signatures

```pudu
export const RUNTIME_SCRIPT: Str
export fn scriptNode() -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.BridgeScript` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.BridgeScript` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.BridgeScript` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
