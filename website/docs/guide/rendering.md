---
title: Rendering & Hydration
description: Render components and pages to HTML on the server, embed a safe state snapshot, defer blocks until they are needed, and connect the browser bridge.
---

> [!TIP]
> This page assumes you have read [Signals and reactivity](signals.md) and [Components](components.md). If you are new to the library, start with the [Essentials](essentials.md) tour, which renders one component from the same environment you will use here.

Rendering in SMF happens in two places. The server builds the complete HTML document, including the markup for every component, the current signal values, and the placeholders for deferred blocks. The browser then loads a small bridge script that attaches reactive behaviour to the markup that already exists.

## Why the server renders the full document

The server sends finished markup because the first paint should already show the content. A browser can display the page as soon as the HTML arrives, before any script runs. The user sees real text in its final position, so the layout does not jump while the bridge loads. The bridge only adds behaviour: it wires up bindings, actions, and deferred blocks to elements that are already on the page.

This split also keeps the browser payload small. The bridge is a fixed script with no dependencies, and the data it needs is a single JSON snapshot embedded in the page.

## Rendering a component

A mounted component renders to HTML text with `Component.html`. The same call works in tests, so you can check the output of a component without starting a server.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let env = Smf.createEnvironment("catalog", [])
let spec = Component.define("product-card", fn(ctx: &Component.Context) -> H.Node {
  H.article().holding([
    H.h2().says("Desk lamp"),
    Component.project(ctx, "default", H.p().says("In stock."))
  ])
})

let card = Smf.mountComponent(&env, &spec, mapOf([
  ("default", H.p().says("Ships in two days."))
]))

let html = Component.html(&card)
```

The rendered host element carries `data-smf-component="product-card"`. Use `card.node` when you need to place the component inside a larger tree instead of rendering it on its own.

## Rendering a whole application

`View.renderToString(&view, millis)` renders a booted view to settled HTML. It ticks the view, waits up to `millis` for pending work, and repeats until a tick renders nothing and the page is still clean after the wait. It then returns `Ok(html)`.

The function never hangs. It returns one of two errors instead:

- `Err("SMF0600: View did not settle in time: pending work still open after N ms. See https://www.pudu-lang-smf.dev/errors/SMF0600")` when work opened by an initializer, component, or hook is still running after the wait.
- `Err("SMF0601: View kept changing: still changing after 8 passes. See https://www.pudu-lang-smf.dev/errors/SMF0601")` when the view keeps re-rendering and does not settle.

Hooks that run on every tick do not block settling. A hook that changes a signal the root reads does, until that change has been rendered. Tracked resource loads count as pending work, so the page is captured after they finish. See [Application Lifecycle](application.md) for the view, the services, and teardown.

```pudu
match View.bootstrap(&setup, &root) {
  case Ok(view) => {
    match View.renderToString(&view, 2000) {
      case Ok(page) => { let _ = Io.writeLine(page) }
      case Err(reason) => { let _ = Io.writeErrorLine(reason) }
    }

    View.destroy(&view)
  }
  case Err(_) => ()
}
```

## Rendering a page

`Smf.appPage` wraps a content node in the shared application shell and returns the complete document as text. The shell is built with `AppLayout.shell`, which takes the application name, the brand link, the navigation items, and the footer text.

```pudu
import PuduLangSmf.Web.AppLayout as AppLayout
import PuduLangSmf.Web.Hydration as Hydration
import PuduLangSmf.Signals.Signal as Signal
import Std.Html.Build as H

let shell = AppLayout.shell("Catalog", "/", [
    AppLayout.NavItem{href: "/", label: "Home"},
    AppLayout.NavItem{href: "/search", label: "Search"}
  ], "Built with Pudu")

let query = Smf.signal(&env, "lamps")
let entries = [Hydration.entry("query", "signal", Signal.asReadonly(&query))]

let page = Smf.appPage(&shell, "Search", "Find lamps", "/search", &env, &entries, card.node)
```

The page marks the navigation item whose path matches `activePath` as the current page. `Smf.appWorkspace` takes the same arguments and renders a tool-style page without the footer. Use it for full-window screens where the footer would get in the way.

## Hydration snapshots

Signals that the browser should know about are passed to the page as hydration entries. A `Hydration.SignalEntry` has a name, a kind label, and a read-only `Signal[Str]`. Entries are text signals, so convert other values to text before you create them.

| Function | Purpose |
|----------|---------|
| `Hydration.entry(name, kind, sig)` | Wraps one read-only text signal as an entry |
| `Hydration.fromPairs(&rt, kind, &pairs)` | Creates entries from `(name, value)` pairs, all with one kind |
| `Hydration.encodeSnapshot(&rt, &entries)` | Returns the JSON text with the epoch and each entry's name, kind, value, and version |
| `Hydration.stateScript(&rt, &entries)` | Returns a `<script>` node that embeds the snapshot |

`encodeSnapshot` writes the epoch of the runtime and the version of each signal. The browser uses the versions to tell which values have changed since the page was built.

### Embedding the snapshot safely

The snapshot is embedded inside a script element, so it must not be able to close that element or break the page. `Hydration.stateScript` escapes the JSON before it writes it:

| Character | Written as |
|-----------|------------|
| `<` | `<` |
| `>` | `>` |
| U+2028 (line separator) | ` ` |
| U+2029 (paragraph separator) | ` ` |

Escaping `<` and `>` means a value such as `</script>` in a signal cannot end the script early. Escaping the two separators keeps those characters out of the page as raw text. The `HydrationRoundTripTest` suite checks these rules with generated hostile values, using a fixed seed so a failing case reproduces.

> [!NOTE]
> The round trip also checks that decoding the embedded payload and encoding it again produces the same text. A snapshot that changes shape when it is read back would fail that check.

### Reading the snapshot in the browser

The bridge parses the `data-smf-state` script once, when the page loads. Each entry sets the matching signal and updates every element bound to that name. A parse failure does not stop the page. The bridge logs a warning that begins with `smf: hydration parse failed` and leaves the signals empty.

Names that would change object internals are ignored. The bridge rejects `__proto__`, `constructor`, and `prototype` before it stores any value, so a hostile name cannot alter the bridge's own objects.

## Binding elements to signals

Three helpers attach binding attributes to an HTML node. The bridge reads them after the page loads.

| Helper | Attribute | Effect |
|--------|-----------|--------|
| `Hydration.bindText(node, name)` | `data-smf-text` | Replaces the element's text when the named signal changes |
| `Hydration.bindValue(node, name)` | `data-smf-value` | Sets an input's value when the signal changes, and writes typing back to the signal |
| `Hydration.bindAction(node, name)` | `data-smf-action` | Runs the named action on click |

```pudu
let count = Hydration.bindText(H.span().says("0"), "query")
let field = Hydration.bindValue(H.input().at("type", "text"), "query")
let save = Hydration.bindAction(H.tag("button").says("Save"), "save")
```

Actions are registered in the browser. Each handler receives the action name, the element, the event, and `get` and `set` functions for the signals. A bound element inside a deferred block that has not hydrated yet ignores clicks and input, which keeps that block inert until it is ready.

## Deferred blocks

A deferred block renders its content later than the rest of the page. It can load when the browser is idle, when the block scrolls into view, on the first interaction, on hover, or only when code asks for it. The block holds a placeholder until it is revealed.

`Defer.DeferSpec` describes one block:

| Field | Type | Role |
|-------|------|------|
| `id` | `Str` | Safe DOM identifier for the block |
| `trigger` | `Defer.TriggerKind` | When the block reveals its content |
| `hydrateOn` | `Defer.TriggerKind` | When the revealed block starts accepting input |
| `ready` | `Bool` | Renders `content` now instead of `placeholder` |
| `placeholder` | `H.Node` | Shown before the block is ready |
| `loading` | `H.Node` | Part of the record; `Defer.render` does not read it |
| `content` | `H.Node` | The block's content |

The trigger kinds are `OnIdle`, `OnViewport`, `OnInteraction`, `OnHover`, `OnImmediate`, and `When`. Each one maps to an attribute value in `Defer.TRIGGER_ATTRS`.

```pudu
import PuduLangSmf.Web.Defer as Defer

let chart = Defer.render(&Defer.DeferSpec {
  id: "chart",
  trigger: Defer.OnViewport,
  hydrateOn: Defer.OnInteraction,
  ready: false,
  placeholder: H.p().says("Loading chart..."),
  loading: H.p().says("Fetching..."),
  content: H.p().says("Chart ready")
})
```

A pending block renders the placeholder and keeps its content in an inert `<template>`. A ready block renders its content directly and waits only for the hydrate trigger.

### How each trigger runs

| Trigger | Bridge behaviour |
|---------|------------------|
| `OnImmediate` | Reveals or hydrates as soon as the bridge runs |
| `OnIdle` | Waits for `requestIdleCallback`, or a one-millisecond timer when the API is missing |
| `OnViewport` | Waits for the block to intersect the viewport, or runs at once when `IntersectionObserver` is missing |
| `OnInteraction` | Runs on the first `click`, `focusin`, or `keydown` inside the block |
| `OnHover` | Runs on the first `mouseenter` or `focusin` |
| `When` | Waits until the page calls `reveal` or `hydrate` with the block's id |

The bridge exposes `reveal` and `hydrate` on `window.__smf`. A `When` block stays pending until code calls one of them, so a deferred block can wait for a condition the page knows about and the bridge does not.

### Validating a block

`Defer.validateSpec` and `Smf.validateDefer` run a `PuduLangValidator` schema over the block. The schema checks that `id` is a safe DOM identifier that does not clobber an existing name. A failing check reports the code `SMF_DEFER_ID`, which is `SMF0705` in the [error reference](../errors/index.md).

## The bridge script

`PuduLangSmf.Web.BridgeScript` builds the browser runtime from `Std.Web.Script` nodes. The program is rendered once and stored in `Bridge.RUNTIME_SCRIPT`. `Bridge.scriptNode()` wraps it in a `<script>` element. The page builders in `AppLayout` and the inspector add that node for you.

The runtime exposes one object on `window.__smf`:

| Member | Purpose |
|--------|---------|
| `signals` | The current values of every hydrated signal |
| `get(name)` | Reads one signal |
| `set(name, value)` | Writes one signal and updates the bound elements |
| `onAction(name, handler)` | Registers the handler for a bound action |
| `reveal(id)` | Reveals a deferred block by id |
| `hydrate(id)` | Hydrates a revealed deferred block by id |

Each change dispatches a bubbling `CustomEvent` on the document or the block. Listen for `smf:signal` after a write, `smf:action` after a bound click, `smf:defer` when a block reveals, and `smf:hydrate` when it hydrates.

> [!WARNING]
> Deferred content is inert until it hydrates. Actions and inputs ignore a block that has not reached `data-smf-hydrated="true"`, so a `When` block that is never revealed will not respond to clicks.

## Testing rendered output

The web test suites render real output and check it against a list of expected facts:

- `WebTest` renders a component, a page, a workspace, and a deferred block, then checks the host attribute, projection, styles, and footer.
- `HydrationRoundTripTest` checks snapshots for decoding, pair survival, stable re-encoding, and safe embedding.
- `SecurityTest` calls `Component.validateSpec` and `Smf.validateDefer` on good and bad specs.

Run the suites with `pudu test` on the test directory, or on one module while you work on it.

## Next steps

- [Application Lifecycle](application.md) covers booting a view, shared services, and teardown.
- [Components](components.md) covers the spec, its hooks, and slots.
- [Accepting data with inputs](components/inputs.md) explains how a parent supplies values.
- [Content projection](components/content-projection.md) explains the slot fallbacks used in the examples above.
- [State inspector](inspector.md) renders the same snapshot format as a standalone page.
- [Security](security.md) describes the validation rules behind selectors, host attributes, and defer identifiers.
- [Templates](templates.md) describes the markup helpers used throughout this page.
- [Performance](performance.md) describes how to measure rendering cost.
