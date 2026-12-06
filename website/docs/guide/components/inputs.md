---
title: Accepting Data with Inputs
description: Pass reactive read-only values into components using Binding.InputSignal.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Accepting Data with Inputs</h1>
  <p class="smf-banner-lead">Declare reactive component inputs with Binding.input so derived state and templates update automatically whenever parent values change.</p>
</div>

## Declaring an `InputSignal[T]`

Use `Smf.input(&env, name, defaultValue)` (or `Binding.input`) to create a reactive input backed by the environment's signal runtime:

```pudu
let title = Smf.input(&env, "title", "Untitled")
let upper = Smf.computed(&env, fn() -> Str { Binding.readInput(&title) })

Binding.writeInput(&title, "Dashboard")
let current = Computed.get(&upper) // "Dashboard"
```

## Why Reactive Inputs?

Because `InputSignal[T]` participates directly in the `Epoch.Runtime` dependency graph:
- Downstream `Computed[T]` derivations recompute lazily only when the input value actually changes.
- Equal writes are short-circuited automatically.
- Effects reading the input inside a component clean up automatically when the component's `DestroyRef` is torn down.
