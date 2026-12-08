---
type: module
path: "@root/src/PuduLangSmf/Web/View.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.View]
---

# PuduLangSmf.Web.View

## Purpose

a root component mounted into an application, re-rendered by ticks only when the signals its template read changed

## Interface

### Signatures

```pudu
export type ViewRef
export type TickReport = { rendered: Bool, hooks: Int }
export fn bootstrap(setup: &Application.AppConfig, root: &Component.Spec) -> Result[ViewRef, Array[ErrorHandler.ErrorReport]]
export fn tick(view: &ViewRef) -> TickReport
export fn html(view: &ViewRef) -> Str
export fn renderToString(view: &ViewRef, millis: Int) -> Result[Str, Str]
export fn destroy(view: &ViewRef) -> ()
```

## Algorithm

`bootstrap` boots the application from its setup, then attaches the root component under the application's injector with the application's services. The root's `onInit` runs during attach. The page is a computed value that calls `Component.renderHost` on the root, so every signal the template reads is tracked. Nothing is rendered by bootstrap; the first tick produces the first page.

`tick` reads the page's version. The view remembers the version the last tick rendered, and it swaps in the current one. A different version means the root's template read a changed signal, so the tick renders the page and runs the root's `afterRender` hook. Then the tick drains the application's after-render hooks through `Application.tick`, and it returns a `TickReport` with whether the page rendered and how many hooks ran. A quiet tick therefore costs one version check and runs no template. A torn-down view returns the idle report, which renders nothing and runs no hook.

`renderToString` settles the view. Each pass ticks the view, waits for pending work with `Application.waitStable`, and stops with the page when the pass rendered nothing and the page is still clean after the wait. Otherwise it runs another pass. Pending work that does not finish in `millis` ends the call with the `SMF0600` (`ViewTimedOut`) message, `pending work still open after N ms`. Passes stop at `Limits.MAX_SETTLE_PASSES`, and the `SMF0601` (`ViewUnstable`) message, `still changing after N passes`, names that bound, so a view that keeps changing is reported instead of looping. `html` returns the text of the latest page, and `destroy` tears the application down with its teardown hooks.

## Negative Logic (Prohibited Paths)

- Never render the root outside a tick; bootstrap leaves the page unrendered until the first tick.
- Never tick a destroyed view for its render or its hooks; a destroyed view returns the idle report.
- Never capture the page while pending work is open; `renderToString` waits for it first.
- Never settle a view without the pass bound `Limits.MAX_SETTLE_PASSES`.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why render inside a Computed?
  **A:** The template's signal reads are tracked, so a tick re-renders only when something the root read has changed, and a quiet tick costs one version check. _Rejected:_ rendering on every tick, which runs the template even when no output could differ.
- **Q:** Why does afterRender run only after a render?
  **A:** It marks a changed page, not a tick. A tick that renders nothing does not call it. Hooks registered on the application still drain on every tick through `Application.tick`.
- **Q:** Why does renderToString settle by tick, wait, repeat?
  **A:** Tracked loads and hooks may change what the root reads. The page is captured only once a tick renders nothing and the page is still clean after waiting. Hooks that run on every tick do not block settling, because they do not change the page.
- **Q:** Why is settling bounded by MAX_SETTLE_PASSES and a wait in milliseconds?
  **A:** A view that keeps changing, or work that never finishes, is reported instead of hanging the caller. The bound is the number of passes, and the wait bounds each pass.
- **Q:** Why does nothing render before the first tick?
  **A:** Boot, initializers, and `onInit` all finish before the first page, so the first render sees the state they set up.

## Related

- [[src/PuduLangSmf/App/Application]] — boots the application and drains its hooks on each tick.
- [[src/PuduLangSmf/App/Services]] — the services the root component is attached with.
- [[src/PuduLangSmf/Web/Component]] — attaches the root and renders its host element.
- [[src/PuduLangSmf/Signals/Computed]] — holds the page and tracks the signals it reads.
- [[src/PuduLangSmf/Constants/Limits]] — bounds the settle passes with `MAX_SETTLE_PASSES`.

## Referenced by
[[src/PuduLangSmf/Web/_MOC]]
[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Constants/Limits]]
[[src/examples/AppLifecycle]]
[[src/tools/Smf/Project]]
