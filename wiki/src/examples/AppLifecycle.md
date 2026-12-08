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

a storefront booted with `View.bootstrap`: a root component loads its catalogue as tracked work, registers phased hooks through its services, reports a failure to the application handler, and re-renders only when a signal it read changes

## Interface

### Signatures

```pudu
// this module exports no declarations; its entry point is main()
```

## Algorithm

`main` builds a storefront config with two root providers, the catalogue endpoint as a value and the cart signal as a factory, one initializer that records readiness, and an error sink that records each report. It boots the view with `View.bootstrap` and the storefront root component.

The root's `onInit` reads the endpoint from its injector and creates the catalogue resource with `PendingTasks.opener` of the application's services, so the load counts as pending work until it resolves. It starts the load in the background and binds the resource's loader to the endpoint. It registers a one-shot after-render hook with an early read and a write phase, and a repeating after-render hook, both through `ctx.services.hooks`. It reports a review failure through `ErrorHandler.guard` on `ctx.services.errors`, so the failure reaches the application's sink and the root keeps rendering.

The root's template shows the catalogue text, or `loading` until the load resolves, and the cart size from its signal. `main` calls `View.renderToString`, which waits for the load before it captures the page. It then runs a tick that finds nothing changed and renders nothing, sets the cart signal, and runs a second tick, which renders the page again. It prints the recorded events, the settled page, both tick results, and a summary of the tick count, error count, and stability, then destroys the view. Exit status is 0 when the application is destroyed afterwards, and 1 otherwise. A failed boot prints its reports and exits with status 1.

## Negative Logic (Prohibited Paths)

- Never remove the `View.destroy` call from the example; it shows that the hooks and the load end with the view that registered them.
- Never read the page before `View.renderToString` in the example, because the page is only settled after the load.
- Never use the example as a substitute for the App layer tests.

## Grill Log

- **Q:** Why this example?
  **A:** It is the runnable caller of the App layer and the view layer together. CI runs every example, so the lifecycle API stays exercised outside the unit tests.
- **Q:** Why is the catalogue load tracked?
  **A:** A tracked load counts as pending work, so `renderToString` waits for it and the captured page shows the catalogue, not the loading text.
- **Q:** Why does the quiet tick not render?
  **A:** Nothing the root read has changed, so the page keeps its version and the tick returns without rendering. The example shows that a tick is cheap when nothing changed.
- **Q:** Why does the cart change render?
  **A:** The root's template read the cart signal, so setting it changes the page version, and the next tick renders the page again.
- **Q:** Why is the failing review fetch guarded rather than fatal?
  **A:** The guard reports the failure to the application handler and returns `None`, so the application keeps running, and the summary shows the error count.

## Related

- [[src/PuduLangSmf/Web/View]] — boots the root view and renders its settled page.
- [[src/PuduLangSmf/App/Services]] — the hooks, tasks, and handler the root uses.
- [[src/PuduLangSmf/App/Application]] — the lifecycle the view runs on.
- [[src/PuduLangSmf/Resource/Resource]] — the tracked catalogue load.
- [[src/PuduLangSmf/App/PendingTasks]] — counts the catalogue load as pending work.
- [[src/PuduLangSmf/App/RenderHooks]] — the phased hooks the root registers.
- [[src/PuduLangSmf/App/ErrorHandler]] — the guard and the sink the example uses.
- [[src/examples/_MOC]] — the runnable examples catalogue.

## Referenced by
[[src/examples/_MOC]]
