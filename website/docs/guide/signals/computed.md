---
title: Lazy Computed Signals
description: Derive glitch-free memoized values with automatic dependency capture and diamond short-circuiting.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Signals</span>
  <h1>Lazy Computed Signals</h1>
  <p class="smf-banner-lead">Compute derived state lazily with automatic dependency capture, structural equality short-circuiting, and cycle protection.</p>
</div>

## Automatic Dependency Capture

`Smf.computed(&env, derive)` records every signal read inside `derive` using an epoch-tracked `CaptureFrame`. You never list dependencies manually:

```pudu
let base = Smf.signal(&env, 2)
let left = Smf.computed(&env, fn() -> Int { Signal.get(&base) * 10 })
let right = Smf.computed(&env, fn() -> Int { Signal.get(&base) + 1 })
let total = Smf.computed(&env, fn() -> Int { Computed.get(&left) + Computed.get(&right) })
```

## Lazy Evaluation & Equality Short-Circuiting

- `Computed[T]` evaluates only when read via `Computed.get` or `Computed.peek`.
- If no upstream producer's version changed since the last clean epoch, the cached value is returned immediately without re-running `derive`.
- Use `Computed.createWith(&env.rt, derive, customEqual)` when you need a domain-specific equality predicate.
- Reading a `Computed[T]` inside its own derivation triggers an immediate cycle panic rather than hanging.
