---
type: module
path: "@root/src/PuduLangSmf/Di/Diagnostics.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Di.Diagnostics]
---

# PuduLangSmf.Di.Diagnostics

## Purpose

numbered faults and stable text for dependency resolution and service layer errors

## Interface

### Signatures

```pudu
export fn fault(err: &Injector.DiError) -> Fault.Fault
export fn describe(err: &Injector.DiError) -> Str
export fn layerFault(err: &Layer.LayerError) -> Fault.Fault
```

## Algorithm

Implements `PuduLangSmf.Di.Diagnostics` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. `fault` takes a `DiError` from `Di.Injector` and maps it to a `Core.Fault.Fault` with one match over its three cases. `NotFound(id)` becomes `ProviderNotFound`, printed `SMF0201`, with the token id as detail. `Cycle(path)` becomes `InjectionCycle`, printed `SMF0200`, with the path joined by `" -> "` as detail, so `[a, b, a]` gives `a -> b -> a`. `Destroyed(name)` becomes `InjectorDestroyed`, printed `SMF0202`, with the injector name as detail. Each code comes from `Constants.ErrorCatalog`.

`describe` renders that fault through `Fault.describe`, so its text is the numbered message, such as `SMF0200: Circular dependency in injection: a -> b -> a. See https://www.pudu-lang-smf.dev/errors/SMF0200`. `layerFault` maps a `Layer.LayerError` the same way: `MissingRequirement(service, missing)` becomes `LayerMissingRequirement`, printed `SMF0210`, with `service requires missing` as detail, and `CyclicLayer(token)` becomes `LayerCycle`, printed `SMF0211`, with the token as detail. The module holds no state and calls no effectful `Std.*` module.

## Negative Logic (Prohibited Paths)

- Never spell a code literal in this module; use the catalogue constants from `Constants.ErrorCatalog`.
- Never change the printed code of a released case; tooling matches the printed code, and the detail separator `" -> "` of a cycle.
- Never render an error by reading the injector; `describe` sees only the `DiError` it is given.

## Grill Log

- **Q:** Why does each text start with a printed code rather than a plain sentence?
  **A:** Tooling matches the printed code, so it stays fixed for every release. The title and the rest of the line can change wording without breaking a match, and the code also resolves through `Fault.lookup` and the reference page. _Rejected:_ plain sentences, which leave tooling to parse English.
- **Q:** Why are the cases mapped to faults here and not rendered directly?
  **A:** The fault keeps the code, the detail, and the reference address in one value, so `describe`, `smf explain`, and the generated pages read the same entry. _Rejected:_ a separate string per case, which would repeat the numbers and the addresses.

## Related

- [[src/PuduLangSmf/Di/Injector]] — defines the `DiError` cases that `fault` maps.
- [[src/PuduLangSmf/Di/Layer]] — defines the `LayerError` cases that `layerFault` maps.
- [[src/PuduLangSmf/Core/Fault]] — the fault type and the message rendering.
- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the codes, titles, causes, and fixes.

## Referenced by
[[src/PuduLangSmf/Di/_MOC]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Core/Fault]]
