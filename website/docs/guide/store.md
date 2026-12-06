---
title: SignalStore & Entities
description: Composable SignalStore with structured logging, mediator commands, time-travel history, and normalized entity collections.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Application Architecture</span>
  <h1>SignalStore &amp; Entities</h1>
  <p class="smf-banner-lead">Scale domain state cleanly with SignalStore, immutable snapshots, undo/redo time-travel, structured event logs, and normalized EntityCollection maps.</p>
</div>

## Composable SignalStore

`PuduLangSmf.Store.SignalStore` wraps domain state in a signal-backed store integrated with `@chrismichaelps/pudu-lang-log` and `@chrismichaelps/pudu-lang-mediator`.

```pudu
let cart = Smf.store(&env, "cart", 0)
SignalStore.patchState(&cart, "add-item", fn(n: Int) -> Int { n + 1 })
let total = SignalStore.state(&cart) // 1
```

## Time-Travel History

Enable `@unstable("time-travel")` to inspect history depth and step backward or forward across state snapshots with `SignalStore.undo` and `SignalStore.redo`.

## Normalized Entities

`PuduLangSmf.Store.Entities` maintains an ordered `ids` array alongside a `Map[Str, T]` lookup table for fast `findById`, `upsertOne`, `updateOne`, and `removeOne` operations without duplicating records.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="attributes.html">
    <span class="smf-card-title">State Attributes &amp; Derives</span>
    <span class="smf-card-desc">Redact secrets and mark persisted fields on store state records.</span>
  </a>
  <a class="smf-card" href="resources.html">
    <span class="smf-card-title">Resources &amp; HTTP</span>
    <span class="smf-card-desc">Pair local store state with resilient async HTTP resources.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Store/SignalStore.html">
    <span class="smf-card-title">API: Store.SignalStore</span>
    <span class="smf-card-desc">Full module reference for SignalStore and Entities.</span>
  </a>
</div>
