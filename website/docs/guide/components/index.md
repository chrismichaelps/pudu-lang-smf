---
title: Anatomy of Components
description: How Pudu SMF components combine selectors, render closures, scoped host injectors, typed styles, and lifecycle hooks.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md).

## What makes a component

A component is a `Component.Spec` record, defined in `PuduLangSmf.Web.Component`. A spec has eight fields. Each one controls a single part of how the component behaves when it is mounted:

| Field | Type | Role |
|-------|------|------|
| `selector` | `Str` | Custom element tag the host renders as |
| `providers` | `Array[Injector.Provider]` | Services visible only to this component |
| `hostAttrs` | `Array[(Str, Str)]` | Attributes set on the host element |
| `styles` | `Option[S.Sheet]` | Typed stylesheet rendered next to the markup |
| `onInit` | `CallbackOf[&Context]` | Runs before the template |
| `afterRender` | `CallbackOf[&Context]` | Runs after the template and host assembly |
| `onDestroy` | `Callback` | Runs when the instance is destroyed |
| `template` | `Renderer` (`fn(&Context) -> H.Node`) | Builds the body from the context |

The template receives a `Component.Context` with three fields: `injector` (the host injector), `destroyRef` (the instance's teardown registry), and `slots` (projected content).

## Building a spec step by step

Start with the smallest working component. `Component.define` supplies every field except the selector and template:

```pudu
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let greetingSpec = Component.define("smf-greeting", fn(ctx: &Component.Context) -> H.Node {
  H.section().holding([
    H.h2().says("Hello"),
    Component.project(ctx, "default", H.p().says("Welcome back."))
  ])
})
```

Next, read a service inside the template. `Injector.inject` returns a `Result`, so unwrap it with a fallback:

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token
import Std.Result as Result

let userTok = Token.create[Str]("user.name", "User name")

let greetingSpec = Component.define("smf-greeting", fn(ctx: &Component.Context) -> H.Node {
  let name = Result.unwrapOr(Injector.inject(&ctx.injector, &userTok), "Guest")

  H.section().holding([
    H.h2().says("Hello, " + name),
    Component.project(ctx, "default", H.p().says("Welcome back."))
  ])
})
```

Then add configuration with record spread. Providers, host attributes, and hooks all go on the spec, not inside the template:

```pudu
let greetingSpec = Component.Spec {
  ..greetingSpecBase,
  providers: [Injector.useValue(&userTok, "Ada")],
  hostAttrs: [("role", "status")]
}
```

## Mounting and rendering

`Smf.mountComponent(&env, &spec, slots)` instantiates the component under an environment. The call runs the hooks in this order:

1. `onInit` receives the context.
2. The template renders the view tree with the projected slots.
3. The `styles` sheet, if present, renders as a `<style>` element.
4. The host element is assembled with `data-smf-component` and the safe host attributes.
5. `afterRender` receives the context.

The call returns a `ComponentRef` with four fields: `selector`, `injector`, `destroyHandle`, and `node`. Render it to HTML text with `Component.html(&mounted)`, or embed `mounted.node` directly in a larger tree.

```pudu
let env = Smf.createEnvironment("app", [Injector.useValue(&userTok, "Grace")])
let mounted = Smf.mountComponent(&env, &greetingSpec, mapOf([
  ("default", H.p().says("Projected welcome."))
]))

let html = Component.html(&mounted)
let tree = H.div().holding([mounted.node])
```

## Choosing the right mechanism

| Need | Use |
|------|-----|
| A value that only this component reads | A provider in `Spec.providers` |
| A value the parent changes over time | An input, see [Accepting data with inputs](inputs.md) |
| A value the component reports upward | An output or model, see [Custom events and models](outputs.md) |
| Markup supplied by the parent | A slot, see [Content projection](content-projection.md) |
| Setup or cleanup work | A hook, see [Lifecycle and teardown](lifecycle.md) |

## Validating a spec

`Smf.validateComponent(&spec)` runs the selector and host attribute checks and returns a `PuduLangValidator` result. Call it in tests or at startup so problems surface before the page renders:

```pudu
let report = Smf.validateComponent(&greetingSpec)

if !report.isValid {
  // inspect report for SMF_COMP_SELECTOR or SMF_COMP_HOST_ATTR failures
}
```

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `Component.define(selector, template)` | Builds a spec with empty providers and no-op hooks |
| `Component.Spec { ..base, field: value }` | Overrides fields with record spread |
| `Component.project(ctx, slotName, fallback)` | Returns a projected slot or the fallback |
| `Smf.mountComponent(&env, &spec, slots)` | Mounts a spec and returns a `ComponentRef` |
| `Component.html(&ref)` | Renders the mounted instance to HTML text |
| `Injector.inject(&ctx.injector, &tok)` | Reads a token from the host injector, returning a `Result` |
| `Injector.useValue(&tok, value)` | Creates a provider binding a constant value |
| `Smf.validateComponent(&spec)` | Validates the selector and host attributes |

## How it works

Each field of the spec is read at a single point in the mount sequence, so the order of the fields in the record does not matter. `Smf.mountComponent` reads `selector` and passes it through `Security.sanitizeSelector` to name the host. It reads `providers` when it creates the host injector. It filters `hostAttrs` one entry at a time through `Security.isSafeHostAttr`, keeping only the safe ones. It renders `styles` through `S.render` when the field is `Some`. It calls `onInit` and `afterRender` with the same context value it passes to the template.

The `template` field has the type `fn(&Context) -> H.Node`. The template is the only field that produces output, and every other field either configures the host or runs around the template. A template that returns a node tree without touching the context is valid, so a static component needs only a selector and a template.

The hooks have a fixed type as well. `onInit` and `afterRender` take `&Component.Context` and return unit, and `onDestroy` takes no arguments. Because the types are fixed, a hook cannot return a value to the template, and the template cannot read a value computed by a hook except through a signal or a service.

The next example combines the structural helpers from the Web test suite. The template uses `Flow.repeat`, `Flow.choose`, and `Flow.guard`, and `Directive.compose` applies two directives to the wrapper.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import PuduLangSmf.Web.Directive as Directive
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching, Repeating, Choosing}
import Std.Html.Build as H
import Std.Map as Map

let items = ["alpha", "beta"]

let listSpec = Component.define("smf-list", fn(ctx: &Component.Context) -> H.Node {
  let rows = Flow.repeat(&items, |s: &Str| *s, |s: &Str, slot: &Flow.Slot| H.li().says(*s))
    .orEmpty(|| H.li().says("Empty"))
  let status = Flow.choose("ok")
    .on("ok", || H.p().says("Ready"))
    .on("err", || H.p().says("Failed"))
    .fallback(|| H.p().says("Unknown"))
  let body = H.div().holding([status, rows])

  Directive.compose(body, ctx, &[Directive.hostAttr("data-dir", "applied"), Directive.toggleClass("active", true)])
})

let env = Smf.createEnvironment("lists", [])
let mounted = Smf.mountComponent(&env, &listSpec, Map.empty())
let html = Component.html(&mounted)
```

The HTML holds the `Ready` paragraph, two list items, and the `active` class on the wrapper. A `Flow.repeat` block with `orEmpty` and an empty array renders `Empty` instead of nothing.

## Behaviour details

- `Flow.repeat` with an empty array shows the `orEmpty` replacement in place of the items. The block closes into one node, so it sits in the parent's children list as a single entry.
- `Flow.choose` compares the key against each case in order and shows the first match. An unmatched key shows the `fallback` thunk, so the template always produces a node.
- `Flow.guard` renders only the branch it shows. The thunks of unshown branches never run, so expensive work placed in them is skipped.
- `Directive.compose` takes the directive list by reference, which is why the example passes `&[...]`. An empty list returns the node unchanged.
- The `styles` field is optional. A spec with `styles: None` emits no `<style>` element at all.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Output is missing the host element | The spec was mounted into a page without its `ComponentRef.node` | Embed `mounted.node` or call `Component.html` |
| The template's class list is empty | `Template.classMap` received only `false` flags | Check each flag or pass `true` for the classes that should appear |
| A `hostAttr` directive has no effect | The attribute name or value failed `Security.isSafeHostAttr` | Use a name and value that pass the same check used by `Spec.hostAttrs` |
| `Flow.choose` always shows the fallback | The key passed does not match any case value | Compare the key string against the `on` and `onAny` values exactly |
| A hook's value is not visible in the template | Hooks return unit, so there is no value to pass | Share the value through a signal or an injected service |

## Common mistakes

- Putting `hostAttrs` inside the template. The host element is built by mount, so attributes written in the template land on an inner element and do not reach the host.
- Reading an injected service in the wrong place. Read services inside the template or a hook, using `ctx.injector`, not the environment that mounted the component.
- Assuming `onInit` runs after the template. It runs before, so use it to prepare state the template reads, and `afterRender` for work that needs the rendered output.
- Relying on the template signature alone. The spec type checks the template's shape, but not whether the selector is safe. Use `validateComponent` for that.

## Next steps

- [Selectors and host attributes](selectors.md) covers naming rules and validation codes.
- [Component styling](styling.md) attaches typed style sheets.
- [Accepting data with inputs](inputs.md) passes reactive values in from a parent.
- [Custom events and models](outputs.md) sends typed events and two-way values up.
- [Content projection](content-projection.md) fills named slots.
- [Lifecycle and teardown](lifecycle.md) covers setup and cleanup hooks.
- [Components and directives](../components.md) returns to the section overview.
