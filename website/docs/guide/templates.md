---
title: Templates & Defer
description: Declarative conditional rendering, keyed lists, branch tables, and Defer blocks that reveal and hydrate server-rendered UI on the client.
---

## What these helpers are for

Server-rendered HTML in Pudu is built with `Std.Html.Build`. Real pages need branches, lists, and blocks that load later, and writing those with string concatenation makes escaping and attribute rules easy to get wrong. `PuduLangSmf.Web.Flow` gives you control-flow blocks that choose between nodes and repeat nodes, and `PuduLangSmf.Web.Template` gives you small pure helpers for scoped bindings, class strings, and guarded attributes. `PuduLangSmf.Web.Defer` gives you a container whose content can wait for a trigger, so a server page can ship a placeholder first and reveal the real content later in the browser.

Every helper in this page returns an `H.Node`, or a block that closes into one. Nothing here writes to a global, reads a clock, or talks to the network. A template is a value you can compare, test, and render with `Html.render`.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching}

let badge = Flow.guard(true, || H.span().says("Live")).end()

let html = Html.render(&H.div().holding([badge]).html())
```

## Guarded blocks

`Flow.guard` opens a guarded block. Its first branch shows when the condition holds. Each `orGuard` adds a branch that shows when no earlier guard held and its own condition holds. The block closes with `otherwise`, which shows a fallback, or with `end`, which shows nothing.

```pudu
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching}

let status = Flow.guard(isOnline, || H.span().says("Online"))
  .otherwise(|| H.span().says("Offline"))

let banner = Flow.guard(hasUnreadMessages, || H.p().says("You have unread messages"))
  .end()
```

Each render is a thunk, written as `|| ...`. Only the branch that is shown runs its thunk. A branch that is not shown is never built, so expensive work or reads placed in an unshown branch never happen. The `end` form renders nothing when no guard holds.

A guard can also bind the value it holds. `Flow.guardSome` takes an `Option` and renders from the value inside it when one is present.

```pudu
let label = Flow.guardSome(Some(7), |n: Int| H.span().says(show(n * 6)))
  .otherwise(|| H.p().says("none"))
```

With `Some(7)`, this renders `<span>42</span>`. With `None`, it renders `<p>none</p>`.

Chained branches stop at the first match. For a level of 60, this block renders `<p>mid</p>`, and the later `low` branch is never considered:

```pudu
let grade = Flow.guard(level > 90, || H.p().says("high"))
  .orGuard(level > 50, || H.p().says("mid"))
  .orGuard(level > 10, || H.p().says("low"))
  .otherwise(|| H.p().says("none"))
```

## Repeat blocks

`Flow.repeat` renders every item of a list in order. It takes the items, a key function, and a render function that receives each item and its slot. The block closes with `orEmpty`, which shows a replacement when the list is empty, or with `end`, which shows nothing.

```pudu
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Repeating}

let users = ["ada", "grace", "linus"]

let rows = Flow.repeat(
  &users,
  |name: &Str| *name,
  |name: &Str, slot: &Flow.Slot| H.li().says(show(slot.index + 1) + ". " + *name)
).orEmpty(|| H.li().says("No users yet"))

let list = H.ul().holding([rows])
```

The repeat closes into one node, so it goes into `holding` as a single child. For the three users above, the list renders `<ul>` with three `<li>` elements. Each `li` carries a `data-smf-key` attribute holding the key from the key function. With an empty list, the replacement renders in place of the items.

The render function receives a `Flow.Slot` with the following fields:

| Field | Type | Meaning |
| --- | --- | --- |
| `index` | `Int` | Position of the item, counted from zero |
| `count` | `Int` | Number of items in the repeat |
| `first` | `Bool` | True for the item at index zero |
| `last` | `Bool` | True for the item at `count - 1` |
| `even` | `Bool` | True when `index` is even |
| `odd` | `Bool` | True when `index` is odd |

Use the slot for numbering, separators, and row striping, without counting in the page code. Keys must be stable across renders, so that the same item keeps the same key when the list changes. Use an identifier that belongs to the item, such as a database ID, and keep keys unique within the repeat. Duplicate or empty keys are reported by the key diagnostics described below.

## Keyed choices

`Flow.choose` compares a string key against a set of cases. Each `on` adds a case for one value. Each `onAny` adds one case shared by several values. The first case that matches wins, and later cases that match the same key are ignored, so there is no fallthrough. The block closes with `fallback`, which shows a replacement when no case matched, or with `end`, which shows nothing.

```pudu
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Choosing}

let message = Flow.choose(state)
  .on("ok", || H.p().says("Saved"))
  .onAny(["err", "fail"], || H.p().says("Save failed"))
  .fallback(|| H.p().says("Idle"))
```

With `state` set to `"fail"`, this renders `<p>Save failed</p>`. With `"idle"`, no case matches and it renders `<p>Idle</p>`.

Use a keyed choice for open-ended string keys, such as values read from a request or a database. For a closed union type, prefer a `match` expression. The compiler checks a `match` for exhaustiveness, so a new variant that has no branch becomes a compile error. A keyed choice cannot make that check, because any string can be a key.

## Key diagnostics

Keyed patching addresses each item by its track key. A repeated key makes the patch reuse the wrong item, and an empty key cannot be addressed at all. `Flow.validateKeys` checks the keys of a repeat and returns a validation result.

```pudu
let repeated = Flow.repeat(&users, |name: &Str| *name, |name: &Str, slot: &Flow.Slot| H.li().says(*name))

let result = Flow.validateKeys(&repeated.keys)
```

The result carries one error per failed rule, each with a stable code:

| Code | Raised when |
| --- | --- |
| `SMF_FLOW_DUPLICATE_KEY` | A key appears more than once in the repeat |
| `SMF_FLOW_EMPTY_KEY` | A key is the empty string |

For a closer look, `Flow.keyReport` returns the raw facts behind those codes. Its `duplicates` field lists each repeated key once, in the order it was first seen, and its `empties` field counts the empty keys.

```pudu
let report = Flow.keyReport(&["a", "b", "a", "a", "b", "c"])
```

Here `report.duplicates` is `["a", "b"]`, each listed once. For the keys `["", "a", ""]`, `report.empties` is `2`.

## Migrating from the eager helpers

The `Template.when`, `Template.showIf`, `Template.each`, and `Template.switchOn` helpers are deprecated since 0.1.1. They still compile, but new code should use the Flow blocks below.

| Eager helper | Flow block |
| --- | --- |
| `Template.when(cond, a, b)` | `Flow.guard(cond, \|\| a).otherwise(\|\| b)` |
| `Template.showIf(cond, node)` | `Flow.guard(cond, \|\| node).end()` |
| `Template.each(items, keyOf, render, empty)` | `Flow.repeat(&items, keyOf, render).orEmpty(\|\| empty)` |
| `Template.switchOn(key, table, fallback)` | `Flow.choose(key).on(...).fallback(\|\| fallback)` |

The eager helpers build every node before they decide anything. Both branches of `when` and the empty node of `each` exist before the condition is read, and `switchOn` needs a map of thunks built ahead of time. A Flow block takes thunks for its renders, so it builds only the branch that is shown. The `each` render also changes shape. The Flow render receives a `Flow.Slot` in place of a bare index, and `orEmpty` replaces the list rather than returning a one-element array.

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

This example builds a dashboard page with a keyed list, a keyed choice for the load state, and a deferred chart that waits until it is visible.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import PuduLangSmf.Web.Defer as Defer
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching, Repeating, Choosing}

fn dashboard(projects: &Array[Str], state: Str) -> H.Node {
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
    H.ul().holding([
      Flow.repeat(projects, |p: &Str| *p, |p: &Str, slot: &Flow.Slot| H.li().says(show(slot.index + 1) + ". " + *p))
        .orEmpty(|| H.li().says("No projects"))
    ]),
    Flow.choose(state)
      .on("ready", || H.p().says("Data is current"))
      .on("stale", || H.p().says("Data may be out of date"))
      .fallback(|| H.p().says("Unknown state")),
    Defer.render(&chart)
  ])
}
```

The repeat renders each project with its key, and the choice picks the status text. The chart shows its placeholder until the viewport trigger reveals it. The chart's content sits inertly inside a `<template>` element until then, and the bridge clones it into the block on reveal.

## Common mistakes

- **Building a branch outside its thunk.** Write the render as `|| ...` so that only the shown branch runs. A node built before the block is always built, even when hidden.
- **Passing a repeat to `holding` as a bare array.** A repeat closes into one node. Write `holding([rows])`, not `holding(rows)`.
- **Using positions as keys.** A key based on the index changes when items move. Use an identifier that belongs to the item.
- **Expecting `attrIf` to report a rejection.** A rejected attribute is dropped silently. Check the output in a test.
- **Expecting a keyed choice to check exhaustiveness.** A `choose` block accepts any string key. Use a `match` expression for a closed union.
- **Giving a defer block an unsafe ID.** Use a short ID made of letters, digits, `_`, `:`, and `-`. Run `Defer.validateSpec` in tests.
- **Expecting `loading` to render.** `Defer.render` does not emit it. Render the loading state through `placeholder`.
- **Using `Defer.When` without a call.** A `when` block stays pending until page code calls `reveal` or `hydrate`.

## Functions and types

| Name | Module | Purpose |
| --- | --- | --- |
| `Flow.guard` | `Web.Flow` | Opens a guarded block whose first branch shows when the condition holds. |
| `Flow.guardSome` | `Web.Flow` | Opens a guarded block that renders from the value an `Option` holds. |
| `Flow.repeat` | `Web.Flow` | Opens a repeat block that renders each item with its slot and track key. |
| `Flow.choose` | `Web.Flow` | Opens a keyed choice whose first matching case shows. |
| `Flow.validateKeys` | `Web.Flow` | Validates the track keys of a repeat for uniqueness and non-emptiness. |
| `Flow.keyReport` | `Web.Flow` | Lists repeated keys once each and counts empty keys. |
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
