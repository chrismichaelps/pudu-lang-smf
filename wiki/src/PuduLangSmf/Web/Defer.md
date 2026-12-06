---
type: module
path: "@root/src/PuduLangSmf/Web/Defer.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Defer]
---

# PuduLangSmf.Web.Defer

## Purpose

deferred view blocks and incremental hydration triggers

## Interface

### Signatures

```pudu
export type TriggerKind
export type DeferSpec
export const TRIGGER_ATTRS: Map[TriggerKind, Str]
export fn triggerAttr(trigger: TriggerKind) -> Str
export fn validateSpec(spec: &DeferSpec) -> Validation.ValidationResult
export fn render(spec: &DeferSpec) -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.Defer` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Defer` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Defer` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
