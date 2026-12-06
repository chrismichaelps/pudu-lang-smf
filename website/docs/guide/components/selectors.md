---
title: Selectors & Host Attributes
description: Naming component selectors and declaring host element attributes on Component.Spec.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Selectors &amp; Host Attributes</h1>
  <p class="smf-banner-lead">Identify components cleanly with semantic selectors and bind ARIA roles, states, and data attributes onto the rendered host element.</p>
</div>

## Choosing a Selector

Pass a lowercase, hyphenated selector string as the first argument to `Component.define`:

```pudu
let cardSpec = Component.define("app-profile-card", renderProfileCard)
```

When mounted, SMF wraps the component view in a host element carrying `data-smf-component="app-profile-card"` so DevTools, stylesheets, and client bridge scripts can target it unambiguously.

## Declaring Host Attributes

Use `hostAttrs` on `Component.Spec` to bind accessibility roles, landmarks, or data attributes directly onto the component's host wrapper:

```pudu
let modalSpec = Component.Spec {
  ..Component.define("app-dialog", renderDialog),
  hostAttrs: [
    ("role", "dialog"),
    ("aria-modal", "true"),
    ("data-surface", "elevated")
  ]
}
```

Keeping host attributes on the `Spec` rather than inside the inner template avoids redundant wrapper `<div>` elements and guarantees consistent accessibility semantics across every mount site.
