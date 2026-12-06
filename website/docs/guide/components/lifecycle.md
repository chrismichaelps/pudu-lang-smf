---
title: Lifecycle & Teardown
description: Deterministic component lifecycle hooks (onInit, afterRender, onDestroy) and cascading DestroyRef cleanup.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Lifecycle &amp; Teardown</h1>
  <p class="smf-banner-lead">Hook cleanly into component initialization, post-render work, and cascading teardown through Component.Spec hooks and DestroyRef.</p>
</div>

## Lifecycle Execution Order

When `Smf.mountComponent` mounts a component:

1. **Host Injector Creation:** `Injector.createHost` allocates a scoped injector linked to the parent's `DestroyRef`.
2. **`onInit(ctx)`:** Runs once before rendering so you can initialize signals or subscribe to services.
3. **Render:** Invokes `spec.render(&ctx)` to build the `Std.Html.Build` node tree.
4. **`afterRender(ctx)`:** Runs after the view tree is produced.
5. **`onDestroy()`:** Registered on the component's `DestroyRef` and invoked automatically when `Component.destroy(&mounted)` or parent `Injector.destroy(&env)` runs.

```pudu
let spec = Component.Spec {
  ..Component.define("app-timer", renderTimer),
  onInit: fn(_ctx: &Component.Context) -> () { startTimer() },
  afterRender: fn(_ctx: &Component.Context) -> () { recordMetric() },
  onDestroy: fn() -> () { stopTimer() }
}
```
