---
type: module
path: "@root/src/PuduLangSmf/Core/Fault.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Fault]
---

# PuduLangSmf.Core.Fault

## Purpose

numbered errors: the fault type, printed codes, reference addresses, rendered messages, coded panics, and lookup by code or legacy name

## Interface

### Signatures

```pudu
export type Fault = { code: Catalog.ErrorCode, detail: Str }
export fn spec(code: Catalog.ErrorCode) -> Catalog.ErrorSpec
export fn areaSpec(area: Catalog.ErrorArea) -> Catalog.AreaSpec
export fn phaseLabel(code: Catalog.ErrorCode) -> Str
export fn id(code: Catalog.ErrorCode) -> Str
export fn reference(code: Catalog.ErrorCode) -> Str
export fn message(code: Catalog.ErrorCode, detail: Str) -> Str
export fn fault(code: Catalog.ErrorCode, detail: Str) -> Fault
export fn describe(occurrence: &Fault) -> Str
export fn raise[T](code: Catalog.ErrorCode, detail: Str) -> T
export fn lookup(text: Str) -> Option[Catalog.ErrorCode]
export fn ofFailure(failure: &Validation.Failure) -> Option[Catalog.ErrorCode]
export fn inArea(area: Catalog.ErrorArea) -> Array[Catalog.ErrorCode]
```

## Algorithm

Implements `PuduLangSmf.Core.Fault` within its assigned pure dependency layer, preserving typed contracts and zero upward dependencies. The module reads `Constants.ErrorCatalog` and calls no effectful `Std.*` module, except that `raise` panics.

`Fault` pairs one catalogued code with a detail: the token, path, URL, or value the occurrence concerns. The detail may be empty.

`spec` returns the descriptor of a code from `ERROR_SPECS`. `areaSpec` and `phaseLabel` read `AREA_SPECS` and `PHASE_LABELS` the same way. Every code is listed, so the fallback descriptors are never read in practice.

`id` prints a code as `SMF` followed by its number padded with zeros to four digits, so `ProviderNotFound` prints as `SMF0201`. `reference` joins that printed code with `REFERENCE_BASE`.

`message` renders an occurrence. It starts with the printed code and the title. A non-empty detail follows after `: `. The sentence gets a closing period unless the text already ends with `.`, `!`, or `?`. The reference address follows after ` See `. The result has this shape, where the detail is `svc.cart`:

```text
SMF0201: No provider found: svc.cart. See https://www.pudu-lang-smf.dev/errors/SMF0201
```

With an empty detail the detail and its colon are omitted. `describe` renders a `Fault` through `message`. `fault` builds one.

`raise` stops the current task with the rendered message. It is for a violated invariant and not for an expected failure. Its return type is generic, so a call can stand where any value is expected.

`lookup` reads a code as written. The text is trimmed of surrounding whitespace first. When it starts with `SMF` or `smf`, the rest must be exactly four decimal digits, and that number selects the code from `ERROR_ORDER`. Otherwise the text is compared exactly, and case-sensitively, with the legacy names of every code. A bare security prefix such as `SMF_ROUTE` names no code, because its remainder is not four digits and it is not a legacy name. `ofFailure` looks up the error code of a validation failure. `inArea` lists the codes of one area in number order.

## Negative Logic (Prohibited Paths)

- Never print a code with a number outside four digits, or a message without its reference address.
- Never match a legacy name case-insensitively or by its prefix.
- Never use `raise` for an expected failure; a failure a caller can handle is returned as a value.
- Never spell a printed code as a literal at a call site; build it with `id`.

## Grill Log

- **Q:** Why is `raise` generic over its return type?
  **A:** The standard library has no bottom type, so a function that never returns still needs a type to stand in an expression. A generic return lets `raise` sit in a match arm that must yield a value of the enclosing type. _Rejected:_ a separate return type per call site, which would repeat each signature.
- **Q:** Why does `lookup` accept a lowercase prefix when the printed code is uppercase?
  **A:** Typing a code by hand in a terminal is common, and `smf explain smf0201` should work. The prefix is read only for typing convenience, and it does not change the code that results. _Rejected:_ rejecting lowercase, which would fail a reasonable input.
- **Q:** Why are legacy names still exact and case-sensitive?
  **A:** Callers match the mnemonic strings that validators report, so a near match must not select a different error than the one the validator raised. A lowercase `smf_url_denied` names no code. _Rejected:_ folding the case of legacy names, which could make two different spellings pick the same error.

## Related

- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the codes, titles, causes, and fixes that this module reads.
- [[src/PuduLangSmf/Web/NavFault]] — classifies a navigation outcome as a fault from this module.
- [[src/PuduLangSmf/Di/Diagnostics]] — renders dependency and layer errors as faults.
- [[src/tools/Smf/Explain]] — prints one code's entry, looked up through `lookup`.
- [[src/PuduLangSmf/Core/_MOC]] — the Core layer catalogue.

## Referenced by
[[src/tools/ErrorPagesTest]]
[[src/tools/Smf]]
[[src/tools/ErrorPages/Render]]
[[src/tools/Smf/Explain]]
[[src/PuduLangSmf/Di/Diagnostics]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Web/NavFault]]
[[src/PuduLangSmf/Constants/ErrorCatalog]]
