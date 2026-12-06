---
title: Custom Events & Models
description: Emit typed events with OutputEmitter and synchronize two-way state with ModelSignal.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Custom Events &amp; Models</h1>
  <p class="smf-banner-lead">Communicate upward from child components with typed OutputEmitter channels and bind two-way reactive state using ModelSignal.</p>
</div>

## Typed `OutputEmitter[T]`

Create an output event channel with `Smf.output(name)`, register listeners with `Binding.subscribe`, and emit payloads with `Binding.emit`:

```pudu
let saved = Smf.output("saved")
let sub = Binding.subscribe(&saved, fn(id: Str) -> () {
  // handle saved entity ID
})

Binding.emit(&saved, "order-42")
```

## Two-Way `ModelSignal[T]`

When a child component both reads and updates a parent-owned value (such as a toggle, filter input, or tab selection), use `Smf.model(&env, name, initial)`:

```pudu
let query = Smf.model(&env, "query", "")
Binding.setModel(&query, "signals")
let value = Binding.readModel(&query) // "signals"
```

`ModelSignal[T]` combines signal read tracking with controlled mutation in one typed handle.
