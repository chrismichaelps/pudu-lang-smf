---
title: Signals & Reactivity
description: Reactive primitives with automatic dependency tracking, lazy memoization, linked state, effects, and keyed list diffing.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>Signals &amp; Reactivity</h1>
  <p class="smf-banner-lead">Glitch-free pull-push reactivity powered by epoch-versioned WritableSignal, lazy Computed, LinkedSignal, Effects, and component bindings.</p>
</div>

## WritableSignal

A `WritableSignal[T]` stores a typed value inside the injector's `Epoch.Runtime`. Writes short-circuit when the new value equals the current value, preventing redundant downstream invalidations.

```pudu
let count = Smf.signal(&env, 0)
Signal.set(&count, 5)
Signal.update(&count, fn(n: Int) -> Int { n + 1 })
let current = Signal.get(&count) // 6
```

Expose a read-only view with `Signal.asReadonly(&count)` whenever consumers should read without mutating.

## Lazy Computed Signals

`Computed[T]` records every signal read during derivation using an epoch-tracked `CaptureFrame`. Re-evaluation happens lazily on read and skips recomputation when no dependency epoch has advanced.

```pudu
let price = Smf.signal(&env, 100)
let qty = Smf.signal(&env, 2)
let total = Smf.computed(&env, fn() -> Int {
  Signal.get(&price) * Signal.get(&qty)
})
```

## LinkedSignal

`LinkedSignal[S, T]` models writable local state that automatically resets whenever its source signal changes—ideal for selections tied to dynamic lists.

```pudu
let options = Smf.signal(&env, ["Standard", "Express"])
let selected = Smf.linkedSignal(
  &env,
  Signal.asReadonly(&options),
  fn(opts: Array[Str], _prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    opts[0]
  }
)
```

## Effects & Untracked Reads

`Smf.effect` attaches a reactive side effect to the injector's `DestroyRef`, runs cleanup callbacks before re-execution and on teardown, and supports `Smf.untracked` for reading values without subscribing.

## Component Bindings & Keyed Tracking

- `Binding.input` / `Binding.output` / `Binding.model` provide typed one-way and two-way component bindings.
- `Track.diff` computes minimal added, removed, retained, and moved slices for keyed list reconciliation.
- `Pipe.pure` memoizes pure value transformations across repeated renders.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="store.html">
    <span class="smf-card-title">SignalStore &amp; Entities</span>
    <span class="smf-card-desc">Compose signal state into domain stores with history and logging.</span>
  </a>
  <a class="smf-card" href="components.html">
    <span class="smf-card-title">Components &amp; Directives</span>
    <span class="smf-card-desc">Bind inputs, outputs, and models across component trees.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Signals/Signal.html">
    <span class="smf-card-title">API: Signals.Signal</span>
    <span class="smf-card-desc">Full reference for WritableSignal and Signal.</span>
  </a>
</div>
