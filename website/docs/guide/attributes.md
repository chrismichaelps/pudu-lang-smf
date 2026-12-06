---
title: State Attributes & Derives
description: Compile-time state annotations and zero-reflection StateSnapshot derivation in Pudu.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>State Attributes &amp; Derives</h1>
  <p class="smf-banner-lead">Annotate state records and services with compiler-checked attributes that expand at compile time into typed snapshots and persistence metadata.</p>
</div>

## Built-in State Attributes

`PuduLangSmf.Core.Attributes` declares seven attributes checked by the Pudu compiler:

| Attribute | Target | Purpose |
| --- | --- | --- |
| `@injectable("root")` | Type | Documents intended injector scope (`root`, `environment`, `component`). |
| `@state_key("name")` | Field | Renames the field in DevTools snapshots and hydration payloads. |
| `@persist("storage.key")` | Field | Marks the field for persisted storage under a stable key. |
| `@redact` | Field | Replaces the value with `[redacted]` in snapshots and logs. |
| `@transient` | Field | Excludes cached or ephemeral fields from snapshots and hydration. |
| `@input_field("name")` | Field | Marks a component input property. |
| `@model_field("name")` | Field | Marks a two-way component model property. |

## Compile-Time `StateSnapshot` Derive

Attach `derives StateSnapshot` to any state record whose fields implement `Show`. The compiler expands `snapshot()` and `persistedFields()` directly into ordinary Pudu code with no runtime reflection.

```pudu
import PuduLangSmf.Core.Attributes {StateSnapshot}

@injectable("root")
type SessionState = {
  @state_key("user_id") id: Int,
  @persist("session.theme") theme: Str,
  @redact apiToken: Str,
  @transient scratch: Int
} derives StateSnapshot
```

Calling `state.snapshot()` returns `[("user_id", "42"), ("theme", "\"dark\""), ("apiToken", "[redacted]")]` while skipping `scratch`. Calling `state.persistedFields()` returns `[("session.theme", "\"dark\"")]`. Pass `&state.snapshot()` directly into `Hydration.fromPairs(&env.rt, "state", &state.snapshot())` to serialize server state without exposing redacted or transient fields.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="store.html">
    <span class="smf-card-title">SignalStore &amp; Entities</span>
    <span class="smf-card-desc">Use annotated state records inside composable stores.</span>
  </a>
  <a class="smf-card" href="performance.html">
    <span class="smf-card-title">Performance &amp; SSR</span>
    <span class="smf-card-desc">Hydrate server state cleanly without leaking redacted fields.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Core/Attributes.html">
    <span class="smf-card-title">API: Core.Attributes</span>
    <span class="smf-card-desc">Full reference for attributes and the StateSnapshot trait.</span>
  </a>
</div>
