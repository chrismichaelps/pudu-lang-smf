---
type: module
path: "@root/src/PuduLangSmf/Web/Component.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Component]
---

# PuduLangSmf.Web.Component

## Purpose

declarative component model with scoped DI, lifecycle hooks, host bindings, and content projection

## Interface

### Signatures

```pudu
export type Context
export type Spec
export type ComponentRef
export type Renderer = fn(&Context) -> H.Node
export fn define(selector: Str, template: Renderer) -> Spec
export fn project(ctx: &Context, slotName: Str, fallback: H.Node) -> H.Node
export fn mount(parent: &Injector.Injector, spec: &Spec, slots: Map[Str, H.Node]) -> ComponentRef
export fn validateSpec(spec: &Spec) -> Validation.ValidationResult
export fn html(comp: &ComponentRef) -> Str
export fn destroy(comp: &ComponentRef) -> ()
```

## Algorithm

Implements `PuduLangSmf.Web.Component` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Component` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Component` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do attribute names come from the Limits constants?
  **A:** Attribute names are read from the Limits attribute constants so renderers and the browser bridge cannot drift.

## Related

- [[src/PuduLangSmf/Core/Callback]] — `Callback` and `CallbackOf` for lifecycle hooks.
- [[src/PuduLangSmf/Web/Directive]] — directives transform nodes produced for a component.
- [[src/PuduLangSmf/Testing/Fixtures]] — provides named component renderers for specs.
- [[src/PuduLangSmf]] — the facade mounts components.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/Directive]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
[[src/tools/Smf/Sources]]
