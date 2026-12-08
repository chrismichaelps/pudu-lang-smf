---
type: module
path: "@root/src/PuduLangSmf/App/ErrorHandler.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.App.ErrorHandler]
---

# PuduLangSmf.App.ErrorHandler

## Purpose

the application's central error sink: every reported failure is retained, bounded, and forwarded to one handler

## Interface

### Signatures

```pudu
export type ErrorReport = { source: Str, message: Str }
export type ErrorSink = CallbackOf[ErrorReport]
export type ErrorHandler = { sink: ErrorSink, reports: Sync.Cell[Array[ErrorReport]], lock: Sync.Mutex }
export fn create(sink: ErrorSink) -> ErrorHandler
export fn collecting() -> ErrorHandler
export fn handle(handler: &ErrorHandler, source: Str, message: Str) -> ()
export fn guard[T](handler: &ErrorHandler, source: Str, work: Thunk[Result[T, Str]]) -> Option[T]
export fn reports(handler: &ErrorHandler) -> Array[ErrorReport]
export fn count(handler: &ErrorHandler) -> Int
```

## Algorithm

`create` builds a handler that forwards each report to a sink. `collecting` builds a handler with a sink that discards, for tests and for applications that read the reports back. `handle` builds an `ErrorReport` from its source and message, appends it to the retained reports under the lock, and then calls the sink outside the lock, so the sink may report again.

The retained reports are bounded by `Limits.MAX_ERROR_REPORTS`, which is 256. When a new report would exceed the bound, the oldest reports are dropped first. `guard` runs a fallible thunk and returns its value as `Some`, or reports its failure under a source and returns `None`. `reports` returns the retained reports, oldest first, and `count` returns how many are retained.

## Negative Logic (Prohibited Paths)

- Never hold the handler's lock while calling the sink; the sink may report again or read the reports.
- Never retain more than `Limits.MAX_ERROR_REPORTS` reports.
- Never return a failure from `guard` as `Err`; a guarded failure is reported and the caller receives `None`.
- Never import effectful `Std.*` modules that write outside the application.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why is the report list bounded, dropping the oldest first?
  **A:** A failure loop must not grow memory without limit, and the recent reports matter most when something keeps failing.
- **Q:** Why does the sink run outside the lock?
  **A:** A sink may report again or read the reports back. Holding the lock while it runs would deadlock on the first re-entrant call, so the report is appended under the lock and forwarded after it is released.
- **Q:** Why does guard return an Option?
  **A:** The failure is already reported, so the caller needs only to know whether a value exists. A reported failure does not need to travel further up the call stack.

## Related

- [[src/PuduLangSmf/Constants/Limits]] — uses `MAX_ERROR_REPORTS` to bound the retained reports.
- [[src/PuduLangSmf/App/Application]] — reports initializer failures through this handler.
- [[src/PuduLangSmf/App/_MOC]] — the App layer catalogue.

## Referenced by
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/_MOC]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/examples/AppLifecycle]]
[[src/PuduLangSmf/App/Services]]
