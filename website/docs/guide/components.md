---
title: Components & Directives
description: Declarative components with host injectors, content projection slots, lifecycle hooks, typed styles, directives, and AppLayout shells.
---

> [!TIP]
> This guide assumes you have read [Essentials](essentials.md).

## What a component is

A component in Pudu SMF is a record of type `Component.Spec`. It describes one reusable piece of UI: a custom element selector, a render function, optional providers that only the component can see, host attributes, an optional stylesheet, and three lifecycle hooks. Defining a spec renders nothing. Rendering happens when you mount it, and each mount gets its own host injector and its own teardown registry, so the same spec can be mounted many times on one page without the instances sharing state.

The module is built this way for three reasons:

- Dependencies stay inside a boundary. A provider in `Spec.providers` shadows the environment's value for that component and its children. Siblings and the parent environment are unaffected.
- Teardown follows the component tree. Destroying a mounted component destroys its host injector, which runs its `onDestroy` hook and cascades to the child injectors and effects it owns.
- The result is plain data. Mounting returns a `ComponentRef` whose `node` is an `H.Node`, so the same value renders to HTML text with `Component.html` or embeds directly in a page built with `Std.Html.Build`.

## Defining a spec

`Component.define(selector, template)` returns a `Spec` with empty providers, no host attributes, no styles, and no-op hooks. You override the fields you need with record spread:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let themeTok = Token.create[Str]("theme.surface", "Surface")

let cardSpec = Component.Spec {
  ..Component.define("smf-card", fn(ctx: &Component.Context) -> H.Node {
    H.section().holding([
      Component.project(ctx, "header", H.h2().says("Card")),
      Component.project(ctx, "default", H.p().says("Empty"))
    ])
  }),
  hostAttrs: [("role", "region")],
  providers: [Injector.useValue(&themeTok, "surface")]
}
```

The template receives a `&Component.Context` with three fields: `injector` (the component's host injector), `destroyRef` (its teardown registry), and `slots` (the projected content passed at mount time).

## Mounting a component

`Smf.mountComponent(&env, &spec, slots)` creates a host injector under `env`, runs the hooks, and renders the template with the projected slots. The `slots` argument is a `Map[Str, H.Node]` keyed by slot name:

```pudu
let env = Smf.createEnvironment("app", [Injector.useValue(&themeTok, "light")])
let card = Smf.mountComponent(&env, &cardSpec, mapOf([
  ("default", H.p().says("Projected body"))
]))

let html = Component.html(&card)
```

Inside the component the provider `"surface"` wins over the environment's `"light"`. The `header` slot falls back to the `H.h2()` node because no content was projected for it, and the `default` slot shows the projected paragraph instead of its fallback.

Mounting runs the lifecycle in a fixed order: `onInit`, then the template, then the styles, then the host element is assembled, then `afterRender`. See [Lifecycle and teardown](components/lifecycle.md) for what each hook is for.

## Attribute and structural directives

`PuduLangSmf.Web.Directive` holds reusable transforms you apply to a rendered node. Keep cross-cutting behavior there and out of each component's template.

- Attribute directives add a typed attribute or a class to a host node.
- Structural directives in the template decide whether a fragment appears and how often. The `PuduLangSmf.Web.Template` module provides `when`, `showIf`, `each`, and `switchOn` for that.

A directive is a value of type `Directive` built with `Directive.define(name, enhance)`, where `enhance` is a pure function from a node and a context to a node. The built-in directives cover the common cases:

```pudu
import PuduLangSmf.Web.Directive as Directive

let badge = Directive.compose(H.span().says("New"), &ctx, &[
  Directive.toggleClass("is-highlighted", isNew),
  Directive.hostAttr("aria-live", "polite")
])
```

`Directive.compose` applies the list in order, so each directive receives the node produced by the one before it. `Directive.hostAttr` checks the attribute with the same security rules as `Spec.hostAttrs`, and drops it silently when it is unsafe.

## Reusable AppLayout shells

`PuduLangSmf.Web.AppLayout` builds two complete document layouts from a shared shell description. Create the shell once with `AppLayout.shell(appName, brandHref, nav, footerText)`, where `nav` is an array of `AppLayout.NavItem` records:

```pudu
import PuduLangSmf.Web.AppLayout as AppLayout

let shell = AppLayout.shell("SMF App", "/", [
  AppLayout.NavItem{href: "/", label: "Home"},
  AppLayout.NavItem{href: "/state", label: "State"}
], "Built with Pudu")

let page = Smf.appPage(&shell, "Home", "SMF app page", "/", &env, &[], card.node)
let tool = Smf.appWorkspace(&shell, "Workspace", "Tool", "/state", &env, &[], H.p().says("Tool"))
```

The two layouts differ in chrome:

| Function | Result |
|----------|--------|
| `Smf.appPage` | Standard document with the navigation bar, `aria-current="page"` on the active item, the hydration payload, and the footer |
| `Smf.appWorkspace` | Full-viewport shell for dashboards and inspectors, with no footer |

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `Component.define(selector, template)` | Builds a minimal `Spec` with no-op hooks |
| `Component.project(ctx, slotName, fallback)` | Returns the projected slot node, or `fallback` when the slot is absent |
| `Smf.mountComponent(&env, &spec, slots)` | Mounts a spec under an environment and returns a `ComponentRef` |
| `Component.html(&ref)` | Renders a mounted component to HTML text |
| `Component.destroy(&ref)` | Destroys the instance and runs its `onDestroy` hook |
| `Smf.validateComponent(&spec)` | Reports selector and host attribute violations |
| `Directive.define(name, enhance)` | Creates a reusable node transform |
| `Directive.compose(node, &ctx, &directives)` | Applies directives in order |
| `Directive.hostAttr(name, value)` | Attaches a sanitized attribute to a node |
| `Directive.toggleClass(className, active)` | Adds a class only when `active` is true |
| `AppLayout.shell(appName, brandHref, nav, footerText)` | Builds the shell configuration |
| `Smf.appPage(...)` | Renders a document page |
| `Smf.appWorkspace(...)` | Renders a workspace page without a footer |

## How it works

Mounting starts by creating the host injector. `Smf.mountComponent` calls `Injector.createHost` with the environment as the parent and the spec's `providers` as the host's bindings. Everything the component resolves goes through that host layer first, then through the environment and its ancestors. The host layer is also linked to the parent's teardown registry, so destroying the parent later reaches the component.

The spec's `onDestroy` is registered on the host's teardown registry before any user hook runs. That order means a component that fails partway through its own setup still has its teardown in place. After that, the runtime calls `onInit` with the context, then the template, then renders the `styles` sheet if one is set, then assembles the host element and calls `afterRender`. The result is returned as a `ComponentRef`. Nothing reaches the page until the caller renders the node, so mounting is safe inside tests and during server rendering.

Slots are resolved during the template call. `Component.project` reads `ctx.slots` once per render, so a slot the caller did not supply falls back to the node given in the template. The same context value is passed to `onInit`, the template, and `afterRender`, so all three see the same slots.

Destruction runs in the opposite direction. `Component.destroy` destroys the host injector. That fires `onDestroy`, then cascades to any child injectors and effects the component created, in reverse registration order.

The Web test suite mounts a component with a root provider for `labelTok`, a scoped provider for the same token, a default slot, and a host attribute. The example below follows that pattern.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let labelTok = Token.create[Str]("card.label", "Card Label")
let env = Smf.createEnvironment("app", [Injector.useValue(&labelTok, "Root")])

let spec = Component.Spec {
  ..Component.define("smf-card", fn(ctx: &Component.Context) -> H.Node {
    let lbl = match Injector.inject(&ctx.injector, &labelTok) {
      case Ok(v) => v
      case Err(_) => ""
    }

    H.section().holding([
      H.h2().says(lbl),
      Component.project(ctx, "default", H.p().says("Fallback"))
    ])
  }),
  providers: [Injector.useValue(&labelTok, "Scoped Card")],
  hostAttrs: [("role", "region")]
}

let mounted = Smf.mountComponent(&env, &spec, mapOf([("default", H.p().says("Projected body"))]))
let html = Component.html(&mounted)
Component.destroy(&mounted)

let rootLabel = Injector.inject(&env, &labelTok)
```

The rendered HTML contains `Scoped Card`, the projected paragraph, and `role="region"` on the host. The `Fallback` paragraph does not appear, because the caller supplied the default slot. `rootLabel` is `Ok("Root")`, because the scoped provider never leaves the component's host layer.

## Behaviour details

- A spec is only data, so mounting the same spec twice produces two host injectors and two teardown registries. Providers and hook state are not shared between the two instances.
- `Smf.mountComponent` does not validate the spec. Run `Smf.validateComponent` in a test or at startup, because a failing selector or host attribute is only dropped at mount time.
- `Component.html` renders the component node alone, not a full document. Use `Smf.appPage` when the output must be a page with head, navigation, and hydration data.
- Passing `mapOf([])` or `Map.empty()` as the slots argument is valid. Every slot then uses its fallback.
- The template runs on every mount. Work that should happen once per instance belongs in `onInit`, not in the template body.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A `hostAttrs` entry is missing from the host element | The entry failed `Security.isSafeHostAttr` and was dropped at mount | Run `Smf.validateComponent(&spec)` and fix the reported `SMF_COMP_HOST_ATTR` entry |
| The component renders inside a `div` instead of its own tag | The selector was reserved or malformed and fell back to `div` | Use a lowercase, hyphenated custom element name |
| A component reads the environment's value and not its own | The provider was bound on the environment instead of in `Spec.providers` | Move the binding into `providers` |
| Projected content does not appear | The slot name passed at mount differs from the name in `Component.project` | Use the same string in both places |
| `Injector.inject(&ctx.injector, ...)` returns `Err` | The token is bound neither on the host nor on any ancestor | Bind it in `providers` or in the environment |
| A timer or listener keeps running after the page changes | The old `ComponentRef` was never destroyed | Keep the reference and call `Component.destroy` before mounting the replacement |

## Common mistakes

> [!WARNING]
> A host attribute that fails the security check is dropped without an error at mount time. If an attribute is missing from the output, run `Smf.validateComponent(&spec)` and read the `SMF_COMP_HOST_ATTR` failure, which is `SMF0701` in the [error reference](../errors/index.md).

- Expecting a provider to affect other components. The provider exists only in the component's host injector, so a sibling mounted under the same environment still sees the environment value.
- Forgetting to destroy mounted components. `onDestroy` runs only when `Component.destroy` is called on the instance, or when an ancestor injector is destroyed.
- Using a built-in tag name such as `script`, `style`, or `template` as a selector. Mounting does not fail. It falls back to a `div` host, so the component renders with the wrong element.
- Assuming styles are shared. Each mounted instance renders its own `<style>` element, so keep sheets small or mount with care when a component appears many times on one page.
- Building a shell with `Smf.appWorkspace` and then expecting a footer. Workspaces omit the footer by design.

## Next steps

- [Anatomy of components](components/index.md) explains each field of the spec.
- [Selectors and host attributes](components/selectors.md) covers naming rules and the validation codes.
- [Component styling](components/styling.md) attaches typed style sheets.
- [Accepting data with inputs](components/inputs.md) passes reactive values in.
- [Custom events and models](components/outputs.md) sends typed events and two-way values out.
- [Content projection](components/content-projection.md) fills named slots.
- [Lifecycle and teardown](components/lifecycle.md) runs setup and cleanup hooks.
