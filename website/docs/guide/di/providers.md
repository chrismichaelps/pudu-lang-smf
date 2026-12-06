---
title: Dependency Providers
description: Binding values, memoized factories, token aliases, and multi-provider collections.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Dependency Injection</span>
  <h1>Dependency Providers</h1>
  <p class="smf-banner-lead">Bind static values, lazily memoized factories, aliases, and extensible multi-providers inside any Injector.</p>
</div>

## Provider Constructors

- **`Injector.useValue(&tok, val)`** — binds a constant value immediately.
- **`Injector.useFactory(&tok, fn(inj) -> Str)`** — evaluates lazily on first injection and caches the singleton result on that injector layer (safely preserving nested factory cache entries).
- **`Injector.useExisting(&aliasTok, &targetTok)`** — delegates resolution to `targetTok` with cycle protection (`DiError.AliasCycle`).
- **`Injector.useMultiValue` / `Injector.useMultiFactory`** — appends entries collected in root-to-local order via `Injector.injectMulti`.
