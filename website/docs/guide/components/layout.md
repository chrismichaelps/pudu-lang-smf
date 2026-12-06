---
title: AppLayout & Programmatic Rendering
description: Rendering full documents and workspace shells with PuduLangSmf.Web.AppLayout and programmatic component mounting.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>AppLayout &amp; Programmatic Rendering</h1>
  <p class="smf-banner-lead">Wrap mounted component trees in reusable document or full-viewport workspace shells with automatic hydration scripts and active navigation state.</p>
</div>

## Reusable `AppShell`

Define your application chrome once using `AppLayout.shell`:

```pudu
let shell = AppLayout.shell(
  "SMF App",
  "/",
  [
    AppLayout.NavItem{href: "/", label: "Overview"},
    AppLayout.NavItem{href: "/state", label: "State"}
  ],
  "Built with Pudu"
)
```

## Document vs. Workspace Pages

- **`Smf.appPage(...)`:** Standard scrollable document layout with masthead, `aria-current="page"`, main content region, SSR hydration payload, bridge script, and footer.
- **`Smf.appWorkspace(...)`:** Full-viewport application shell (`workspace-page`) without a document footer—ideal for interactive dashboards and inspectors.

## Programmatic Component Mounting

Because `Component.Spec` is a first-class value, you can choose and mount components dynamically at runtime (for example, inside a `Router` outlet or modal host) by calling `Smf.mountComponent(&ctx.injector, &dynamicSpec, slots)`.
