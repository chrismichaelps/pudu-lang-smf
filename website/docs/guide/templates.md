---
title: Templates & Defer
description: Declarative conditional rendering, keyed lists, branch tables, and Defer blocks that reveal and hydrate server-rendered UI on the client.
---

## What these helpers are for

Server-rendered HTML in Pudu is built with `Std.Html.Build`. Real pages need branches, lists, and blocks that load later, and writing those with string concatenation makes escaping and attribute rules easy to get wrong. `PuduLangSmf.Web.Template` gives you small pure functions that choose between nodes and return nodes. `PuduLangSmf.Web.Defer` gives you a container whose content can wait for a trigger, so a server page can ship a placeholder first and reveal the real content later in the browser.

Every helper in this page returns an `H.Node` or an `Array[H.Node]`. Nothing here writes to a global, reads a clock, or talks to the network. A template is a value you can compare, test, and render with `Html.render`.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import PuduLangSmf.Web.Template as Template

let badge = Template.when(true, H.span().says("Live"), H.nothing())

let html = Html.render(&H.div().holding([badge]).html())
```

## Conditional rendering

Use `Template.when` to choose between two nodes and `Template.showIf` to render a node or nothing.

```pudu
let status = Template.when(
  isOnline,
  H.span().says("Online"),
  H.span().says("Offline")
)

let banner = Template.showIf(hasUnreadMessages, H.p().says("You have unread messages"))
```

Both branches are plain values, so build only what the page needs. Branches that are expensive to build belong behind `switchOn`, which takes thunks and calls only the one it selects.

## Keyed lists with each

`Template.each` renders an array of items in order. It takes four arguments: the items, a key function, a render function that receives each item and its index, and the node to show when the list is empty.

```pudu
let users = ["ada", "grace", "linus"]

let rows = Template.each(
  &users,
  |name: &Str| *name,
  |name: &Str, idx: Int| H.li().says(show(idx + 1) + ". " + *name),
  H.li().says("No users yet")
)

let list = H.ul().holding(rows)
```

Each rendered item receives a `data-smf-key` attribute holding the key from the key function. Keys should be stable across renders, so that the same item keeps the same key when the list changes. Choose an identifier such as a database ID rather than a position.

`each` returns an `Array[H.Node]`, not a single node. Pass it to `holding` directly, or `concat` it with other children when the list sits next to a heading.

```pudu
let body = [H.h2().says("Members")].concat(rows)
let section = H.section().holding(body)
```

## Branch tables with switchOn

`Template.switchOn` selects a branch from a `Map[Str, Thunk[H.Node]]` by key. The fallback runs when the key is missing. Because each entry is a thunk, only the selected branch is built.

```pudu
let branches: Map[Str, Thunk[H.Node]] = mapOf([
  ("ok", fn() -> H.Node { H.p().says("Saved") }),
  ("err", fn() -> H.Node { H.p().says("Save failed") })
])

let message = Template.switchOn(state, &branches, fn() -> H.Node { H.p().says("Idle") })
```

The table is ordinary data. Declare it as a `const` or build it once per page, and keep the set of keys in one place so that new states show up in one edit.

## Local bindings with letBind

`Template.letBind` passes a computed value into a render function. Use it to keep an intermediate result inside one subtree.

```pudu
let card = Template.letBind(price * quantity, |total: Int| H.p().says("Total: " + show(total)))
```

## Classes and attributes

`Template.classMap` takes `(className, active)` pairs and returns the active names joined by a space. Inactive names are dropped.

```pudu
let cls = Template.classMap(&[("btn", true), ("primary", isPrimary), ("disabled", isDisabled)])

let button = H.button().class(cls).says("Save")
```

`Template.attrIf` sets one attribute only when a condition is true and the attribute passes the host attribute policy. An attribute that fails the policy is dropped and the node comes back unchanged, so a `on*` handler or an unsafe URL never reaches the markup. Nothing is reported, so check the output when an attribute seems to be missing.

```pudu
let link = Template.attrIf(H.a().says("Docs"), openInNewTab, "target", "_blank")
```

> [!WARNING]
> `attrIf` does not raise an error for a rejected attribute. It returns the node without that attribute. Test the rendered HTML if an attribute must appear.

## Defer blocks

A `DeferSpec` describes one deferred block. `Defer.render` turns it into a container that carries the trigger metadata the browser bridge reads.

```pudu
import PuduLangSmf.Web.Defer as Defer

let chart = Defer.DeferSpec {
  id: "sales-chart",
  trigger: Defer.OnViewport,
  hydrateOn: Defer.OnInteraction,
  ready: false,
  placeholder: H.p().says("The sales chart loads when it scrolls into view."),
  loading: H.p().says("Loading the chart"),
  content: H.div().says("Chart of monthly sales")
}

let node = Defer.render(&chart)
```

### Trigger kinds

Each block has two triggers. `trigger` controls when a pending block reveals its content. `hydrateOn` controls when a revealed block becomes interactive.

| Trigger | Attribute value | When it fires |
| --- | --- | --- |
| `Defer.OnIdle` | `idle` | When the browser is idle, or after a 1 ms timer where idle callbacks are missing. |
| `Defer.OnViewport` | `viewport` | When the block first intersects the viewport. |
| `Defer.OnInteraction` | `interaction` | On the first `click`, `focusin`, or `keydown` inside the block. |
| `Defer.OnHover` | `hover` | On the first `mouseenter` or `focusin` on the block. |
| `Defer.OnImmediate` | `immediate` | As soon as the bridge runs. |
| `Defer.When` | `when` | Only when page code calls `reveal(id)` or `hydrate(id)`. |

`Defer.triggerAttr` returns the attribute value for any trigger, and `Defer.TRIGGER_ATTRS` is the table it reads from.

### Markup

A ready block renders `content` directly and carries `data-smf-ready="true"`. A pending block renders `placeholder` followed by a `<template data-smf-defer-content="true">` that holds `content`. The bridge clones the template into the block when the trigger fires. Every block carries `data-smf-defer` with its ID, `data-smf-trigger`, `data-smf-hydrate`, and `data-smf-hydrated="false"`.

The `loading` field is part of the spec, but `Defer.render` does not emit it. If a loading state must appear, put it in `placeholder`, or render it in your own page code before the block.

### Browser behavior

On page load the bridge checks each block. A ready block waits for its `hydrateOn` trigger. A pending block waits for its `trigger`, reveals its content, and then waits for its `hydrateOn` trigger. Actions and inputs inside a block that has not hydrated are inert. Revealing and hydrating dispatch `smf:defer` and `smf:hydrate` events that bubble from the block.

Page code can control a block through the bridge API. The browser bridge exposes `window.__smf.reveal(id)` and `window.__smf.hydrate(id)`, which run the same steps as the triggers for the block with that ID. Use `Defer.When` for blocks that should wait for one of these calls, such as a panel that opens from a menu.

### Validation

`Defer.validateSpec` checks that `id` is a safe DOM identifier. The identifier may contain only letters, digits, `_`, `:`, and `-`, may be at most 64 characters, and may not be a reserved name such as `window`, `document`, `__proto__`, or `__smf`.

```pudu
let result = Defer.validateSpec(&chart)

if !result.isValid {
  // handle the failures listed in result
}
```

## A worked example

This example builds a dashboard page with a keyed list, a branch table for the load state, and a deferred chart that waits until it is visible.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import PuduLangSmf.Core.Callback {Thunk}
import PuduLangSmf.Web.Defer as Defer
import PuduLangSmf.Web.Template as Template

fn statusBranches() -> Map[Str, Thunk[H.Node]] {
  mapOf([
    ("ready", fn() -> H.Node { H.p().says("Data is current") }),
    ("stale", fn() -> H.Node { H.p().says("Data may be out of date") })
  ])
}

fn projectRows(projects: &Array[Str]) -> Array[H.Node] {
  Template.each(
    projects,
    |p: &Str| *p,
    |p: &Str, idx: Int| H.li().says(show(idx + 1) + ". " + *p),
    H.li().says("No projects")
  )
}

fn dashboard(projects: &Array[Str], state: Str) -> H.Node {
  let branches = statusBranches()
  let chart = Defer.DeferSpec {
    id: "usage-chart",
    trigger: Defer.OnViewport,
    hydrateOn: Defer.OnIdle,
    ready: false,
    placeholder: H.p().says("Usage chart loads on scroll."),
    loading: H.nothing(),
    content: H.div().says("Usage over 30 days")
  }

  H.main().holding([
    H.h1().says("Dashboard"),
    H.ul().holding(projectRows(projects)),
    Template.switchOn(state, &branches, fn() -> H.Node { H.p().says("Unknown state") }),
    Defer.render(&chart)
  ])
}
```

The list renders each project with a stable key, the branch table picks the status text, and the chart shows its placeholder until the viewport trigger reveals it. The chart's content sits inertly inside a `<template>` element until then, and the bridge clones it into the block on reveal.

## Common mistakes

- **Passing `each` output as a single node.** `each` returns an array. Use `holding(rows)` or `concat`, not `holding([rows])`.
- **Using positions as keys.** A key based on the index changes when items move. Use an identifier that belongs to the item.
- **Expecting `attrIf` to report a rejection.** A rejected attribute is dropped silently. Check the output in a test.
- **Building every branch eagerly.** Put expensive branches in thunks behind `switchOn`.
- **Giving a defer block an unsafe ID.** Use a short ID made of letters, digits, `_`, `:`, and `-`. Run `Defer.validateSpec` in tests.
- **Expecting `loading` to render.** `Defer.render` does not emit it. Render the loading state through `placeholder`.
- **Using `Defer.When` without a call.** A `when` block stays pending until page code calls `reveal` or `hydrate`.

## Functions and types

| Name | Module | Purpose |
| --- | --- | --- |
| `Template.when` | `Web.Template` | Returns one of two nodes based on a condition. |
| `Template.showIf` | `Web.Template` | Returns the node when the condition is true, or an empty node. |
| `Template.each` | `Web.Template` | Renders keyed items with an empty-list fallback. |
| `Template.switchOn` | `Web.Template` | Selects a branch from a thunk table, with a fallback. |
| `Template.letBind` | `Web.Template` | Passes a value into a render function for one subtree. |
| `Template.classMap` | `Web.Template` | Joins the active class names from pairs. |
| `Template.attrIf` | `Web.Template` | Sets an attribute when the condition holds and the policy allows it. |
| `Defer.DeferSpec` | `Web.Defer` | Describes a deferred block, its triggers, and its states. |
| `Defer.TriggerKind` | `Web.Defer` | The six trigger kinds: `OnIdle`, `OnViewport`, `OnInteraction`, `OnHover`, `OnImmediate`, `When`. |
| `Defer.render` | `Web.Defer` | Renders a `DeferSpec` as a container with trigger attributes. |
| `Defer.triggerAttr` | `Web.Defer` | Returns the attribute value for a trigger. |
| `Defer.validateSpec` | `Web.Defer` | Validates the block ID with the policy engine. |
| `Smf.validateDefer` | root facade | Facade entry point that runs `Defer.validateSpec`. |

## Next steps

- [Components](components.md) for host-scoped components that contain templates.
- [Routing](routing.md) for route trees whose outlets render these helpers.
- [Performance](performance.md) for how deferred blocks affect hydration cost.
- [Security](security.md) for how `attrIf` and the defer ID checks defend the markup.
