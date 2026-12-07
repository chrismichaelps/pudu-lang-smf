---
type: module
path: "@root/src/PuduLangSmf/Web/Directive.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Directive]
---

# PuduLangSmf.Web.Directive

## Purpose

composable host-behavior directives applied to HTML nodes and components

## Interface

### Signatures

```pudu
export type Directive
export type Enhancer = fn(H.Node, &Component.Context) -> H.Node
export fn define(name: Str, enhance: Enhancer) -> Directive
export fn compose(node: H.Node, ctx: &Component.Context, directives: &Array[Directive]) -> H.Node
export fn hostAttr(name: Str, value: Str) -> Directive
export fn toggleClass(className: Str, active: Bool) -> Directive
```

## Algorithm

Implements `PuduLangSmf.Web.Directive` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Directive` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Directive` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Related

- [[src/PuduLangSmf/Web/Component]] — the component context each enhancer receives.

## Referenced by

[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Web/_MOC]]
