---
type: module
path: "@root/src/PuduLangSmf/Core/Kind.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Kind]
---

# PuduLangSmf.Core.Kind

## Purpose

closed Kind sum types and const factory tables across SMF

## Interface

### Signatures

```pudu
export type ProvidedIn = Root | Environment | Feature | Transient
export type ProviderKind = UseValue | UseFactory | UseExisting | Multi
export type ResourceStatus = Idle | Loading | Reloading | Resolved | Failed | Local
export type ResourceSpec
export const RESOURCE_SPECS: Map[ResourceStatus, ResourceSpec]
export fn resourceSpec(status: ResourceStatus) -> ResourceSpec
export type ParamKind = TextParam | IntParam | SlugParam
export type ParamSpec
export const PARAM_SPECS: Map[ParamKind, ParamSpec]
export const PARAM_KINDS: Map[Str, ParamKind]
export fn paramSpec(kind: ParamKind) -> ParamSpec
export fn canonicalInt(value: &Str) -> Option[Int]
export type RenderPhase = EarlyRead | Write | MixedReadWrite | Read
export const RENDER_PHASES: Array[RenderPhase]
export const PHASE_LABELS: Map[RenderPhase, Str]
export fn phaseLabel(phase: RenderPhase) -> Str
```

## Algorithm

Implements `PuduLangSmf.Core.Kind` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

Route parameter kinds are the closed sum `ParamKind`: `TextParam`, `SlugParam`, and `IntParam`. Each has a `ParamSpec` in `PARAM_SPECS` with three fields: a `label` used inside `:name<...>` in a route pattern, a `rank` that orders specificity (int 3, slug 2, text 1), and an `accepts` predicate on the URL segment. `anyText` accepts any non-empty segment, `slug` accepts lowercase letters, digits, and inner hyphens, and `integral` accepts only the canonical decimal form described below. `PARAM_KINDS` maps each label back to its kind, so a pattern parser resolves `<int>` with one lookup. `paramSpec` returns the factory descriptor and falls back to the text spec, so an unknown kind can never leave a segment without a rule.

`canonicalInt(value)` is the one reader for integers in route text. It accepts an optional leading `-` followed by digits, with no leading zero, and it rejects a `+` sign, `-0`, and any value outside the 64-bit signed range. The accepted text must equal how the integer prints, so each number has exactly one spelling. `Web.Route.intParam` and `Web.Route.queryInt` both read through it. The `integral` predicate in `PARAM_SPECS` repeats the same check inline, because a function held in a const table cannot call another function of its module at runtime in 0.1.4. The two copies must change together.

Render phases are the closed sum `RenderPhase`: `EarlyRead`, `Write`, `MixedReadWrite`, and `Read`. `RENDER_PHASES` fixes the order a flush runs them, and `PHASE_LABELS` gives each its label (earlyRead, write, mixedReadWrite, read). `phaseLabel` returns the label of a phase.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Core.Kind` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Core.Kind` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why were ScopeSpec, SCOPE_SPECS, scopeSpec, PROVIDER_LABELS, and providerLabel removed?
  **A:** They had no callers. Removed unused declarations, so every declaration in Core.Kind is used.
- **Q:** Why are parameter kinds a closed sum with a factory table rather than string checks in the matcher?
  **A:** A typed segment names its kind once, and the rank and the acceptance rule live beside it. The matcher and the ranking read the same record, so a kind cannot rank one way and match another. _Rejected:_ a chain of string comparisons inside `RoutePath`, which would repeat the kind list in each reader.
- **Q:** Why are render phases a Kind sum with an order table?
  **A:** The flush, the spec builder, and labels read one table, so the phase order is defined once.
- **Q:** Why accept only the canonical form of an integer in a route?
  **A:** Several URLs naming one resource is aliasing. `/users/+7`, `/users/007`, and `/users/-0` would all reach the record for `7` or `0`, but each is a different cache key, and a per-URL authorization rule could allow one spelling and refuse another. Accepting one spelling means each value has one URL under `:id<int>`. A non-canonical spelling falls through to a looser sibling, such as a text parameter, instead of matching the typed route. _Rejected:_ normalizing `007` to `7` inside the matcher, which would hide the alias from the cache and from any check that reads the raw segment.
- **Q:** Why does the `integral` predicate in `PARAM_SPECS` repeat the canonical check instead of calling `canonicalInt`?
  **A:** In 0.1.4 a function stored in a const table cannot call another function of its module at runtime, so the predicate inlines the rule. The duplication is the cost of the workaround and is filed upstream. Both copies are named in this page so a change to one is checked against the other.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/PuduLangSmf/App/RenderHooks]]
