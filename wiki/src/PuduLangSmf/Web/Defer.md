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

`TRIGGER_ATTRS` maps each `TriggerKind` to its attribute value. `render` emits `data-smf-defer`, `data-smf-trigger`, `data-smf-hydrate`, `data-smf-ready`, and `data-smf-hydrated="false"`. A ready block renders `content`; a pending block renders `placeholder` followed by `<template data-smf-defer-content="true">` holding `content`, which stays inert until the browser bridge reveals it. Attribute names come from `Constants.Limits`.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Defer` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Defer` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why ship pending content inside a template?
  **A:** The bridge can reveal it without a network round-trip and the browser does not render, run, or load anything inside a template before then. _Rejected:_ fetching the block's content on trigger, which needs a server endpoint per block.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
