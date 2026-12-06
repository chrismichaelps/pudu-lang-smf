---
title: SignalStore & Entities
description: Composable SignalStore with structured logging, mediator commands, time-travel history, and O(1) normalized entity collections.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Application Architecture</span>
  <h1>SignalStore &amp; Entities</h1>
  <p class="smf-banner-lead">Scale domain state cleanly with SignalStore, immutable snapshots, undo/redo time-travel, structured event logs, and O(1) EntityCollection maps.</p>
</div>

## Composable SignalStore

`PuduLangSmf.Store.SignalStore` wraps domain state in a signal-backed store integrated with `@chrismichaelps/pudu-lang-log` and `@chrismichaelps/pudu-lang-mediator`.

```pudu
let cart = Smf.store(&env, "cart", 0)
SignalStore.patch(&cart, "add-item", fn(n: Int) -> Int { n + 1 })
let total = SignalStore.state(&cart) // 1
```

## Time-Travel History

Enable `@unstable("time-travel")` to inspect history depth and step backward or forward across state snapshots with `SignalStore.undo` and `SignalStore.redo`.

## Normalized O(1) Entities

`PuduLangSmf.Store.Entities` maintains an ordered `ids` array alongside a `Map[Str, T]` lookup table for O(1) `findById`, `upsertOne`, `updateOne`, and `removeOne` operations without duplicating records.
