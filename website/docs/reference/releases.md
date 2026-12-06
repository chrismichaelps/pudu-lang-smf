---
title: Versioning and Releases
description: Semantic versioning policy, lifecycle attributes, and stability commitments for Pudu State Management Foundation.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Releases</span>
  <h1>Versioning and Releases</h1>
  <p class="smf-banner-lead">Predictable Semantic Versioning paired with compiler-checked @since, @unstable, and @deprecated lifecycle attributes on every public symbol.</p>
</div>

## Semantic Versioning

`@chrismichaelps/pudu-lang-smf` follows Semantic Versioning (`MAJOR.MINOR.PATCH`):

- **Patch (`0.1.x`):** Bug fixes, performance improvements, and documentation updates with zero breaking API changes.
- **Minor (`0.x.0`):** New backward-compatible primitives, modules, and stabilized features.
- **Major (`x.0.0`):** Breaking API changes accompanied by a dedicated migration guide.

## Lifecycle Attributes

Every exported module, type, and function carries explicit compiler metadata:

| Attribute | Meaning |
| --- | --- |
| `@since("0.1.0")` | Marks the version in which a stable public declaration was introduced. |
| `@unstable("feature")` | Marks a preview API that requires explicit opt-in under `[unstable]` in `pudu.toml`. |
| `@deprecated("since", "replacement")` | Warns callers at compile time and names the replacement API before removal. |

## Current Preview Features (`0.1.0`)

Four feature flags are currently gated behind `@unstable`:
- `inspector` — standalone DevTools state inspector (`Smf.inspectorPage`)
- `time-travel` — `SignalStore.undo`, `SignalStore.redo`, and `SignalStore.historyDepth`
- `http-resource` — resilient `HttpResource` integration
- `signal-forms` — `SignalForm` schema-driven reactive forms
