---
title: Writable LinkedSignal
description: Derived writable state that resets automatically whenever its upstream source signal changes.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Signals</span>
  <h1>Writable LinkedSignal</h1>
  <p class="smf-banner-lead">Model local user selections that stay writable until an upstream source signal changes and resets them cleanly.</p>
</div>

## Auto-Resetting Derived State

Use `Smf.linkedSignal` when a value depends on an upstream signal (like a list of shipping methods) yet still needs local overrides (`Linked.set` / `Linked.update`):

```pudu
let options = Smf.signal(&env, ["Standard", "Express"])
let selected = Smf.linkedSignal(
  &env,
  Signal.asReadonly(&options),
  fn(opts: Array[Str], prev: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    match prev {
      case Some(p) => if opts.contains(p.value) { p.value } else { opts[0] }
      case None => opts[0]
    }
  }
)
```

## Accessing Previous State

The second argument `Option[Linked.Previous[S, T]]` gives you both the previous source value and previous derived value so you can preserve a user's selection when it still exists in the new options list.
