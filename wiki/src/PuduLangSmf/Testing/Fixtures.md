---
type: module
path: "@root/src/PuduLangSmf/Testing/Fixtures.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Testing.Fixtures]
---

# PuduLangSmf.Testing.Fixtures

## Purpose

named callback fixtures for specs, so each rule predicate, guard, renderer, factory, and counter callback is written once and read by its role

## Interface

### Signatures

```pudu
export fn holds(fact: Bool) -> Bool
export fn fails(fact: Bool) -> Bool
export fn refuse(_ctx: &Route.RouteContext) -> Route.Verdict
export fn page(label: Str) -> Route.Renderer
export fn view(label: Str) -> Component.Renderer
export fn text(label: Str) -> Thunk[H.Node]
export fn constant(value: Str) -> Injector.Factory[Str]
export fn bump(counter: Sync.Counter, amount: Int) -> Callback
```

## Algorithm

Each fixture is a small named function. The predicates `holds` and `fails` return the fact or its negation, so they can be passed directly to `Security.check` or a `Predicate` slot. `refuse` is the `Route.Guard` that always answers `Deny`, so a spec can make a route refuse entry or exit without any predicate. `page` and `view` build a renderer that ignores its context and shows one paragraph; they are separate because `Route.Renderer` and `Component.Renderer` take different context types. `text` builds a node thunk and `constant` builds an injector factory that always yields the same string. `bump` captures a shared `Sync.Counter` handle, so the spec observes the same counter the callback increments. No fixture keeps state of its own.

## Negative Logic (Prohibited Paths)

- Never hold global mutable state in a fixture; any counting goes through a `Sync.Counter` the spec owns.
- Never add a fixture that only one spec uses; a single-use closure stays inline.
- Never let a fixture depend on the test runner or on any effectful `Std.*` module beyond the counter it is given.
- Never spell a fixture's function type inline; use the `Callback`, `Thunk`, `Route.Renderer`, `Component.Renderer`, and `Injector.Factory` aliases.

## Grill Log

- **Q:** Why name the fixtures instead of writing closure literals in each spec?
  **A:** A repeated closure literal in several specs hides what it means and drifts when one copy changes. One named helper makes the spec read as its intent, and a change lands in one place. _Rejected:_ shared closure literals copied between spec files.
- **Q:** Why are both `holds` and `fails` provided?
  **A:** A rule predicate either accepts a fact or refuses it. Specs that expect refusal read better with `fails`, and the pair keeps the expectation visible at the call site.
- **Q:** Why are `page` and `view` separate fixtures?
  **A:** A route renderer receives a `Route.RouteContext` and a component renderer receives a `Component.Context`. One fixture cannot satisfy both types, so each role has its own.
- **Q:** Why does `bump` take a `Sync.Counter` rather than a number it counts internally?
  **A:** The spec must read the count after the callback runs. Passing the counter handle lets the fixture and the spec share one cell, and the fixture stays stateless.
- **Q:** Why is there a `refuse` guard only for routes?
  **A:** Route guards are the only guard shape the specs need. A generic refusal fixture would need a type parameter that no spec uses, which would break the no-dead-code rule.

## Related

- [[src/PuduLangSmf/Core/Callback]] — supplies `Callback` and `Thunk[T]` for the returned values.
- [[src/PuduLangSmf/Web/Route]] — types `refuse` and `page`.
- [[src/PuduLangSmf/Web/Component]] — types `view`.
- [[src/PuduLangSmf/Di/Injector]] — types `constant`.

## Referenced by

[[src/PuduLangSmf/Core/Callback]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Testing/_MOC]]
[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Web/Route]]
