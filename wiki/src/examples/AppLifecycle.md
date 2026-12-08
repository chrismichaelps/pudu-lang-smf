---
type: module
path: "@root/examples/AppLifecycle.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [AppLifecycle]
---

# AppLifecycle

## Purpose

an application booted from its config: initializers, pending work, phased render hooks, guarded failures, ticks, and teardown

## Interface

### Signatures

```pudu
// this module exports no declarations; its entry point is main()
```

## Algorithm

`main` builds a storefront config with a root provider for the endpoint, one initializer that records readiness, and an error sink that records each report. It boots the application, starts a load as pending work that reads the endpoint from the injector, and guards a failing review fetch with `ErrorHandler.guard`. It registers a one-shot hook with an early read and a write, and a repeating hook, and it binds both to a destroy reference for the page.

The example ticks the application twice, destroys the page scope and then the application, and prints the recorded events and a summary line. A failed boot prints its reports and exits with status 1. A successful run exits with status 0.

## Negative Logic (Prohibited Paths)

- Never remove the teardown of the page scope from the example; it shows that hooks end with the scope that registered them.
- Never use the example as a substitute for the App layer tests.

## Grill Log

- **Q:** Why this example?
  **A:** It is the runnable caller of the App layer. CI runs every example, so the lifecycle API stays exercised outside the unit tests.
- **Q:** Why does the example bind hooks to a destroy reference?
  **A:** It shows that a hook ends with the page scope it was registered for, so no hook outlives its page.
- **Q:** Why is the failing review fetch guarded rather than fatal?
  **A:** The guard reports the failure and returns `None`, so the application keeps running, and the summary shows the error count.

## Related

- [[src/PuduLangSmf/App/Application]] — the lifecycle API the example calls.
- [[src/PuduLangSmf/App/RenderHooks]] — the phased hooks the example registers.
- [[src/PuduLangSmf/App/PendingTasks]] — the pending load the example starts.
- [[src/PuduLangSmf/App/ErrorHandler]] — the guard the example uses.
- [[src/examples/_MOC]] — the runnable examples catalogue.

## Referenced by
[[src/examples/_MOC]]
