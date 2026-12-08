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
export fn attach(services: &Services.Services, parent: &Injector.Injector, spec: &Spec, slots: Map[Str, H.Node]) -> Context
export fn renderHost(spec: &Spec, ctx: &Context) -> H.Node
export fn mountWith(services: &Services.Services, parent: &Injector.Injector, spec: &Spec, slots: Map[Str, H.Node]) -> ComponentRef
export fn mount(parent: &Injector.Injector, spec: &Spec, slots: Map[Str, H.Node]) -> ComponentRef
export fn validateSpec(spec: &Spec) -> Validation.ValidationResult
export fn html(comp: &ComponentRef) -> Str
export fn destroy(comp: &ComponentRef) -> ()
```

## Algorithm

A component's context is built from three steps, split so each step runs as often as it must.

`attach` creates the component's host injector under the parent, wires its `onDestroy` to the injector's destroy reference, builds the context with a copy of the application's services, and runs `onInit` once. Nothing is rendered by attach. `renderHost` renders the host element from the spec and the context: the sanitized selector, the safe host attributes, the optional stylesheet, and the template body. The signals the template reads are read there, so a computed that calls `renderHost` tracks them. `mountWith` attaches, renders once, and runs `afterRender`, and it leaves draining the hooks to the owning application.

`mount` gives the component detached services from `Services.detached`, calls `mountWith`, and then drains those hooks once, so a component mounted outside an application still runs its after-render hooks.

Split this way, `View` re-renders the root with `renderHost` alone on each changed tick, and runs `attach` once at bootstrap. Re-rendering therefore never creates a second host injector or a second set of `onInit` effects.

Implements `PuduLangSmf.Web.Component` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Component` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Component` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why do attribute names come from the Limits constants?
  **A:** Attribute names are read from the Limits attribute constants so renderers and the browser bridge cannot drift.
- **Q:** Why split mounting into attach, renderHost, and mountWith?
  **A:** `View` re-renders the root with `renderHost` alone, because the host injector and `onInit` must run once per component, not once per tick. `attach` runs once; `renderHost` runs on every changed tick. `mountWith` joins the two for a one-shot mount inside an application.
- **Q:** Why does `mount` use detached services and drain their hooks once?
  **A:** A component mounted outside an application has no tick to drain its hooks, so the mount drains them once after its single render. Its errors go to a collecting handler that keeps them for the caller. See [[src/PuduLangSmf/App/Services]].

## Related

- [[src/PuduLangSmf/Core/Callback]] — `Callback` and `CallbackOf` for lifecycle hooks.
- [[src/PuduLangSmf/App/Services]] — the services each context carries.
- [[src/PuduLangSmf/Web/View]] — re-renders the root with `renderHost` on each tick.
- [[src/PuduLangSmf/Web/Directive]] — directives transform nodes produced for a component.
- [[src/PuduLangSmf/Testing/Fixtures]] — provides named component renderers for specs.
- [[src/PuduLangSmf]] — the facade mounts components.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/App/Services]]
[[src/PuduLangSmf/Web/View]]
[[src/PuduLangSmf/Web/Directive]]
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf]]
[[src/tools/Smf/Sources]]
