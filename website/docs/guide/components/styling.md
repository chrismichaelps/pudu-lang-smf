---
title: Component Styling
description: Authoring typed, scoped component stylesheets using Std.Web.Style.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Component Styling</h1>
  <p class="smf-banner-lead">Attach type-checked Std.Web.Style sheets directly to Component.Spec so component styles stay co-located, valid, and free of raw CSS strings.</p>
</div>

## Typed `Std.Web.Style` Sheets

Set the `styles` field on `Component.Spec` to `Some(S.sheet([...]))`:

```pudu
import Std.Web.Style as S
import Std.Web.Style.Select as Sel

let badgeSpec = Component.Spec {
  ..Component.define("app-badge", renderBadge),
  styles: Some(S.sheet([
    S.rule(Sel.el("app-badge"), [
      S.displayMode(S.InlineFlex),
      S.paddingBlock(S.px(4)),
      S.paddingInline(S.px(10)),
      S.borderRadius(S.px(999))
    ])
  ]))
}
```

When rendered, `Component.html(&mounted)` embeds the rendered `<style>` block alongside the component markup. Because rules are constructed with `Std.Web.Style` and `Std.Web.Style.Select`, invalid CSS properties or malformed selectors are caught during compilation.

## Light & Dark Mode Tokens

Use `S.colorScheme(S.LightDark)` and `S.lightDark(...)` tokens (as used in `PuduLangSmf.Web.InspectorStyles`) so components automatically adapt to user color preferences without duplicating stylesheets.
