---
title: Templates & Defer
description: Declarative HTML template control flow and progressive Defer hydration blocks built on Std.Html.Build.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>Templates &amp; Defer</h1>
  <p class="smf-banner-lead">Expressive, type-checked control flow and progressive Defer hydration blocks rendered directly through Std.Html.Build.</p>
</div>

## Declarative Control Flow

`PuduLangSmf.Web.Template` provides pure, composable rendering helpers that eliminate raw string concatenation:

- `Template.when(cond, thenFn, elseFn)` — conditional branching.
- `Template.each(items, keyFn, renderItem, emptyFn)` — keyed collection rendering with empty-state fallback.
- `Template.switchOn(value, cases, fallback)` — exhaustive multi-branch matching.
- `Template.withLet(value, renderFn)` — scoped binding inside nested markup.
- `Template.classList(pairs)` and `Template.attrIf(cond, name, val)` — reactive class and attribute helpers.

## Progressive Defer Blocks

`PuduLangSmf.Web.Defer` declares deferred UI boundaries with explicit trigger strategies (`OnIdle`, `OnViewport`, `OnInteraction`, `OnHover`, `OnImmediate`, `OnTimer(ms)`) and state templates (`placeholder`, `loading`, `error`, `content`).

```pudu
let block = Defer.block("analytics-panel", Defer.OnViewport, H.div().says("Loaded chart"))
```

Server rendering emits semantic `data-smf-defer` attributes so the client bridge script can hydrate each boundary lazily without blocking initial paint.
