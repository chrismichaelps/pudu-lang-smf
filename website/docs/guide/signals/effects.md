---
title: Effects & Untracked Reads
description: Synchronize reactive state with external side effects, cleanup callbacks, untracked reads, and DestroyRef teardown.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Signals</span>
  <h1>Effects &amp; Untracked Reads</h1>
  <p class="smf-banner-lead">Bridge reactive signals to logging, persistence, or external observers with automatic cleanup hooks and untracked read boundaries.</p>
</div>

## Scoped Side Effects

`Smf.effect(&env, runner)` executes `runner` immediately, tracks every signal read inside it, and registers teardown on `env`'s `DestroyRef`:

```pudu
let eff = Smf.effect(&env, fn(onCleanup: fn(fn() -> ()) -> ()) -> () {
  let current = Signal.get(&userSig)
  onCleanup(fn() -> () { releaseSubscription(current) })
})
```

Before an effect re-runs via `Effect.sync(&eff)` — or when `Injector.destroy(&env)` tears down the environment — all registered cleanup callbacks execute automatically.

## Preventing Accidental Dependencies with `untracked`

Wrap reads that should not re-trigger the effect inside `Smf.untracked(&env, fn() -> T { ... })`. Signals read inside `untracked` return their current value without registering in the active `CaptureFrame`.
