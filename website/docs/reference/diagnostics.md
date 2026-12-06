---
title: Extended Diagnostics
description: Static architectural checks, layer purity enforcement, compile-time attribute diagnostics, and vault parity checks.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Diagnostics</span>
  <h1>Extended Diagnostics</h1>
  <p class="smf-banner-lead">Compile-time and repository-level checks that prevent architectural drift, effect leakage, and attribute mistakes before code ships.</p>
</div>

## Dependency Layer & Purity Checks (`tools/Layers.pudu`)

Every shipped module under `src/` belongs to an ordered layer in `tools/Layers/Catalog.pudu`:

1. `Constants` (rank 0)
2. `Core` (rank 1)
3. `Signals` (rank 2)
4. `Di` (rank 3)
5. `Resource` (rank 4)
6. `Store` / `Forms` (rank 5)
7. `Web` (rank 6)
8. `Testing` (rank 7)
9. `Root` (rank 8)

Running `pudu run tools/Layers.pudu` fails immediately if any module:
- Imports a module from a higher-ranked layer or introduces an import cycle.
- Imports an effectful standard library module (`Std.Fs`, `Std.Io`, `Std.Net`, `Std.Http`, `Std.Process`, `Std.Env`, `Std.Db`, `Std.Random`) inside `src/`.

## Compile-Time Attribute Diagnostics

Attributes declared in `PuduLangSmf.Core.Attributes` are checked directly by the Pudu compiler:

| Compiler Code | Meaning |
| --- | --- |
| `E3104` | An undeclared attribute name was attached to a type or field (for example, a typo like `@redacts`). |
| `E3105` | An attribute argument literal does not match its declared parameter kind (for example, `@state_key(123)` instead of `@state_key("id")`). |
| `E3091` | `derives StateSnapshot` was requested on a type whose shape is unsupported or whose trait derive was not imported. |
| `W3006` | An `@unstable("...")` API was used without enabling its feature name in `pudu.toml`. |

## Package Layout & Documentation Parity

`test/Package/LayoutTest.pudu` and `test/Package/VaultTest.pudu` run as part of `pudu test test` to verify file size limits, module doc anchors, exported signature parity, and backlink completeness.
