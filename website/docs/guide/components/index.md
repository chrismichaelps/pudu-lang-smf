---
title: Anatomy of Components
description: How Pudu SMF components combine selectors, render closures, scoped host injectors, typed styles, and lifecycle hooks.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Anatomy of Components</h1>
  <p class="smf-banner-lead">Every SMF component is a pure Spec record pairing a host selector, a typed Std.Html.Build view function, optional host providers, styles, and lifecycle hooks.</p>
</div>

## What Makes a Component?

In `PuduLangSmf.Web.Component`, a component consists of:

1. **Selector:** A custom host tag or identifier (`"smf-card"`) attached via `data-smf-component`.
2. **Render function:** `fn(&Component.Context) -> H.Node` that reads injected services, signals, and projected slots.
3. **Host Injector:** Created automatically on mount via `Injector.createHost`, giving the component its own scoped DI boundary and `DestroyRef`.
4. **Optional configuration:** Host attributes, typed `Std.Web.Style` sheet, and lifecycle hooks (`onInit`, `afterRender`, `onDestroy`).

```pudu
let spec = Component.define("smf-greeting", fn(ctx: &Component.Context) -> H.Node {
  let name = Result.unwrapOr(Injector.inject(&ctx.injector, &userTok), "Guest")
  H.section().holding([
    H.h2().says("Hello, " + name),
    Component.project(ctx, "default", H.p().says("Welcome back."))
  ])
})
```

## Mounting & Rendering

Call `Smf.mountComponent(&env, &spec, slots)` to instantiate the component under `env`. Mounting runs `onInit`, renders the view tree, runs `afterRender`, and returns a `ComponentRef` you can render to HTML with `Component.html(&mounted)` or embed directly via `mounted.node`.

## In This Section

<div class="smf-grid">
  <a class="smf-card" href="selectors.html">
    <span class="smf-card-title">Selectors &amp; Host Attributes</span>
    <span class="smf-card-desc">Configure component selectors, ARIA roles, and host metadata.</span>
  </a>
  <a class="smf-card" href="styling.html">
    <span class="smf-card-title">Component Styling</span>
    <span class="smf-card-desc">Attach typed Std.Web.Style sheets directly to component specs.</span>
  </a>
  <a class="smf-card" href="inputs.html">
    <span class="smf-card-title">Accepting Data with Inputs</span>
    <span class="smf-card-desc">Pass reactive values into components with InputSignal.</span>
  </a>
  <a class="smf-card" href="outputs.html">
    <span class="smf-card-title">Custom Events &amp; Models</span>
    <span class="smf-card-desc">Emit typed events with OutputEmitter and sync two-way ModelSignal bindings.</span>
  </a>
  <a class="smf-card" href="content-projection.html">
    <span class="smf-card-title">Content Projection</span>
    <span class="smf-card-desc">Compose flexible containers with default and named projection slots.</span>
  </a>
  <a class="smf-card" href="lifecycle.html">
    <span class="smf-card-title">Lifecycle &amp; Teardown</span>
    <span class="smf-card-desc">Run onInit, afterRender, onDestroy, and DestroyRef callbacks cleanly.</span>
  </a>
</div>
