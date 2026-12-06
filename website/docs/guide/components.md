---
title: Components & Directives
description: Declarative components with host injectors, content projection slots, lifecycle hooks, typed styles, directives, and AppLayout shells.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>Components &amp; Directives</h1>
  <p class="smf-banner-lead">Compose self-contained UI units with host-scoped DI, named content projection slots, typed Std.Web.Style sheets, directives, and reusable AppLayout shells.</p>
</div>

## Defining a Component

`Component.define` creates a component `Spec` with a selector, render closure, optional host-scoped providers, host attributes, typed `Std.Web.Style` sheet, and lifecycle hooks (`onInit`, `afterRender`, `onDestroy`).

```pudu
let spec = Component.Spec {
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

Mounting with `Smf.mountComponent(&env, &spec, slots)` creates an isolated host `Injector` bound to `env`'s `DestroyRef`, runs `onInit`, renders the view with projected slots, and runs `afterRender`.

## Attribute & Structural Directives

`PuduLangSmf.Web.Directive` separates cross-cutting behavior from component templates:

- **Attribute directives** enhance host elements with typed attributes, classes, or ARIA semantics.
- **Structural directives** conditionally include, repeat, or transform template fragments.

## Reusable AppLayout Shell

`PuduLangSmf.Web.AppLayout` provides two complete document layouts built with `Std.Html.Build`:

- `Smf.appPage` — standard document page with navigation bar, `aria-current="page"`, hydration payload, and footer.
- `Smf.appWorkspace` — full-viewport application shell for interactive dashboards and inspectors.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="templates.html">
    <span class="smf-card-title">Templates &amp; Defer</span>
    <span class="smf-card-desc">Control flow helpers and progressive Defer hydration blocks.</span>
  </a>
  <a class="smf-card" href="routing.html">
    <span class="smf-card-title">Signal Routing</span>
    <span class="smf-card-desc">Mount components dynamically on nested routes.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Web/Component.html">
    <span class="smf-card-title">API: Web.Component</span>
    <span class="smf-card-desc">Full reference for Component specs, slots, and lifecycle hooks.</span>
  </a>
</div>
