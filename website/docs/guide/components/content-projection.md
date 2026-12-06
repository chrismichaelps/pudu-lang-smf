---
title: Content Projection
description: Compose reusable container components with default and named content projection slots.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Content Projection</h1>
  <p class="smf-banner-lead">Build flexible cards, dialogs, and layout wrappers by projecting caller-supplied HTML nodes into default and named slots.</p>
</div>

## Projecting Slots Inside a Component

Inside a component's render function, call `Component.project(ctx, slotName, fallbackNode)` to insert caller-provided content or render a fallback when the slot was not supplied:

```pudu
let panelSpec = Component.define("app-panel", fn(ctx: &Component.Context) -> H.Node {
  H.article().holding([
    H.header().holding([Component.project(ctx, "header", H.h2().says("Panel"))]),
    H.div().holding([Component.project(ctx, "default", H.p().says("No content"))]),
    H.footer().holding([Component.project(ctx, "footer", H.nothing())])
  ])
})
```

## Supplying Slots at Mount Time

Pass a `Map[Str, H.Node]` to `Smf.mountComponent`:

```pudu
let slots = mapOf([
  ("header", H.h2().says("Billing Summary")),
  ("default", H.p().says("All invoices are paid."))
])
let mounted = Smf.mountComponent(&env, &panelSpec, slots)
```

Named slots keep container styling and accessibility landmarks inside the component while letting callers supply arbitrary domain markup.
