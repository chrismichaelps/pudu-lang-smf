---
type: module
path: "@root/src/PuduLangSmf/Web/BridgeDefer.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.BridgeDefer]
---

# PuduLangSmf.Web.BridgeDefer

## Purpose

browser-side deferred block reveal and incremental hydration scheduling

## Interface

### Signatures

```pudu
export fn declarations() -> Array[Js.Stmt]
export fn boot() -> Js.Stmt
export fn byId(run: Str) -> Js.Expr
```

## Algorithm

Emits the defer runtime spliced into the bridge program. `schedulers` is a null-prototype table keyed by trigger name (`immediate`, `idle`, `viewport`, `interaction`, `hover`, `when`), mirroring `Defer.TRIGGER_ATTRS`; unknown names fall back to `idle`. `boot` schedules every `[data-smf-defer]` block: a ready block waits for its `data-smf-hydrate` trigger, a pending block waits for its `data-smf-trigger` trigger. `revealDefer` replaces the placeholder with a clone of the block's own `<template data-smf-defer-content>`, marks it ready, re-syncs every known signal into the new nodes, emits `smf:defer`, and schedules hydration. `hydrateDefer` only hydrates ready blocks, marks `data-smf-hydrated="true"`, and emits `smf:hydrate`. `isLive` reports whether an element's nearest deferred block is hydrated; the bridge gates actions and input bindings on it. `findDefer` compares the attribute value instead of building a selector from the ID.

## Negative Logic (Prohibited Paths)

- Never build a selector from a caller-supplied block ID.
- Never hydrate a block that has not been revealed.
- Never read a nested block's template when revealing its parent (`:scope >`).

## Grill Log

- **Q:** Why split the defer runtime from `BridgeScript`?
  **A:** It keeps the bridge program file small and isolates the trigger table, which is a closed kind dispatched through a lookup table. _Rejected:_ one large bridge program function.
- **Q:** Why do interaction triggers listen in the capture phase?
  **A:** The first click on a pending block must reveal and hydrate it before the document-level action delegate sees the same click, so that click is not lost. _Rejected:_ replaying recorded events after hydration.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]] · [[src/PuduLangSmf/Web/BridgeScript]]
