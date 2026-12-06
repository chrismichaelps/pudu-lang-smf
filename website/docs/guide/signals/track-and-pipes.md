---
title: Keyed Tracking & Pure Pipes
description: Minimal keyed list reconciliation with Track.diff and memoized pure transforms with Pipe.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Signals</span>
  <h1>Keyed Tracking &amp; Pure Pipes</h1>
  <p class="smf-banner-lead">Reconcile dynamic collections with minimal churn using Track.diff and memoize pure formatting transforms with Pipe.</p>
</div>

## Keyed List Reconciliation (`Track.diff`)

`PuduLangSmf.Signals.Track.diff` compares two ordered arrays using a key selector and computes `added`, `removed`, `retained`, and `moved` slices:

```pudu
let diff = Track.diff(&["a", "b", "c"], &["b", "d", "a"], |s: &Str| *s)
// diff.added == ["d"], diff.removed == ["c"], diff.retained == ["b", "a"]
```

## Pure Memoized Pipes (`Pipe.pure`)

`Smf.pipe(name, transform)` wraps a pure value transformation in a memoized `Pipe[I, O]` so repeated renders with equal inputs reuse the cached output without recomputing.
