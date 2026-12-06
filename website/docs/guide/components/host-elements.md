---
title: Host Elements & Scoped Injectors
description: How every mounted component receives its own host Injector boundary for service isolation.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Host Elements &amp; Scoped Injectors</h1>
  <p class="smf-banner-lead">Every mounted component creates a host Injector boundary that scopes local providers and isolates teardown without leaking into sibling trees.</p>
</div>

## Component-Scoped Providers

Attach `providers` to `Component.Spec` to bind services that live only for that component instance and its descendants:

```pudu
let cardSpec = Component.Spec {
  ..Component.define("app-card", renderCard),
  providers: [Injector.useValue(&accentTok, "surface-elevated")]
}
```

When `Smf.mountComponent` runs, SMF calls `Injector.createHost(parent, spec.selector, spec.providers)`. Inside `renderCard`:
- `Injector.inject(&ctx.injector, &accentTok)` resolves `"surface-elevated"`.
- Parent and sibling components continue resolving the root value unaffected.
- `Token.host()` resolution stops cleanly at this component's host boundary.
