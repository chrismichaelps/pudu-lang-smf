---
type: module
path: "@root/src/PuduLangSmf/Constants/ErrorCatalog.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Constants.ErrorCatalog]
---

# PuduLangSmf.Constants.ErrorCatalog

## Purpose

the numbered error catalog: every error SMF reports, with its number, title, area, phase, legacy validation codes, cause, and fix

## Interface

### Signatures

```pudu
export type ErrorArea = SignalsArea | InjectionArea | RoutingArea | TemplatesArea | SecurityArea | ViewsArea | ComponentsArea
export type ErrorPhase = AtRuntime | AtValidation
export type ErrorCode = ComputedCycle | SignalDisposed | ComputedDisposed | LinkedDisposed | InputUnbound | InjectionCycle | ProviderNotFound | InjectorDestroyed | LayerMissingRequirement | LayerCycle | LayerEmptyToken | RoutePathInvalid | RouteParamInvalid | RouteRedirectInvalid | RouteDuplicate | RouteTooDeep | RouteParamShadowed | GuardRejected | RedirectLoop | UnsafeNavigation | RouteNotFound | ResolveFailed | NavigationFailed | TrackKeyDuplicate | TrackKeyEmpty | UnsafeUrl | UnsafeRoutePath | UnsafeHttpTarget | UnsafeSelector | UnsafeStyle | UnsafeAttributeName | UnsafeDomId | HttpUrlRejected | HeadersLeaveOrigin | ViewTimedOut | ViewUnstable | ComponentSelectorInvalid | ComponentHostAttrUnsafe | ShellNameEmpty | ShellBrandHrefUnsafe | ShellNavInvalid | DeferIdInvalid
export type AreaSpec = { label: Str, base: Int, summary: Str }
export type ErrorSpec = { number: Int, title: Str, area: ErrorArea, phase: ErrorPhase, legacy: Array[Str], cause: Str, fix: Str }
export const AREA_SPECS: Map[ErrorArea, AreaSpec]
export const AREA_ORDER: Array[ErrorArea]
export const ERROR_SPECS: Map[ErrorCode, ErrorSpec]
export const ERROR_ORDER: Array[ErrorCode]
export const PHASE_LABELS: Map[ErrorPhase, Str]
export const REFERENCE_BASE: Str
```

## Algorithm

Implements `PuduLangSmf.Constants.ErrorCatalog` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. The module holds data only: sum types and const factory tables, with no `Std.*` import and no function.

`ErrorArea` names the seven parts of the framework that report errors: `SignalsArea`, `InjectionArea`, `RoutingArea`, `TemplatesArea`, `SecurityArea`, `ViewsArea`, and `ComponentsArea`. Each owns one block of one hundred numbers, starting at its `base` in `AREA_SPECS`: 100 for signals, 200 for injection, 300 for routing, 400 for templates, 500 for security, 600 for views, and 700 for components. `AREA_ORDER` fixes the order the reference index lists them.

`ErrorCode` is a closed sum of the 42 catalogued errors. `ERROR_SPECS` gives each code an `ErrorSpec`: its number, title, area, phase, legacy codes, cause, and fix. `ERROR_ORDER` lists the codes in number order, and it is the order every reader iterates. `ErrorPhase` separates two cases. `AtRuntime` errors stop a running operation, through a panic or an `Err` result. `AtValidation` errors are reported by a validator, which still carries the mnemonic code listed in `legacy`, such as `SMF_URL_DENIED`. `PHASE_LABELS` gives the words a page or the explain text uses for each phase.

`REFERENCE_BASE` is the address of the reference site. A code's page lives under `errors/`, so `Core.Fault.reference` joins it with the printed code.

## Negative Logic (Prohibited Paths)

- Never renumber a released code or reuse its number for another error.
- Never place a code outside its area's block of one hundred.
- Never list a code in `ERROR_ORDER` without its row in `ERROR_SPECS`, or the reverse.
- Never change a legacy name; validators and tooling match the mnemonic string.
- Never add a function or a non-constant value to this module; it stays data at the lowest layer.

## Grill Log

- **Q:** Why are numbers grouped by area in blocks of one hundred?
  **A:** Each area has room to grow without renumbering its neighbours, and the area of a code is readable from its number alone. A reader who sees `SMF0512` knows it is a security check without opening the catalog. _Rejected:_ a single running sequence, which would interleave the areas as they grow and move released codes.
- **Q:** Why do validators keep their mnemonic codes?
  **A:** Validation failures are part of the released API, and callers match the mnemonic string. The catalog maps each mnemonic to its numbered error through `legacy`, so both forms resolve to one code. _Rejected:_ replacing the mnemonics, which would break every caller that matches them.
- **Q:** Why does the catalog live in Constants rather than in the module that raises each error?
  **A:** A pure data module at the lowest layer lets every layer raise a coded error without importing a higher one. A check in signals, routing, or security reads the same table as the explain text. _Rejected:_ a table per module, which would let the numbers and the messages drift apart.
- **Q:** Why is each cause and fix written in the table itself?
  **A:** The prose has one source. The runtime message, the `smf explain` text, and the generated reference pages all read the same row, so a fix changed in one place changes everywhere. _Rejected:_ separate documentation files, which a code change can leave behind.

## Related

- [[src/PuduLangSmf/Core/Fault]] — reads the catalog to print, look up, and raise coded errors.
- [[src/PuduLangSmf/Constants/Codes]] — the mnemonic codes that the legacy names refer to.
- [[src/tools/ErrorPages/Render]] — renders one reference page per code from this table.
- [[src/tools/Smf/Explain]] — prints one code's entry in a terminal.
- [[src/PuduLangSmf/Constants/_MOC]] — the constants catalogue.

## Referenced by
[[src/tools/ErrorPagesTest]]
[[src/tools/ErrorPages/Render]]
[[src/tools/Smf/Explain]]
[[src/PuduLangSmf/Di/Injector]]
[[src/PuduLangSmf/Di/Diagnostics]]
[[src/PuduLangSmf/Core/Fault]]
[[src/PuduLangSmf/Web/NavFault]]
[[src/PuduLangSmf/Constants/_MOC]]
[[src/PuduLangSmf/Constants/Codes]]
