---
title: Directives
description: Composing reusable attribute and structural directives with PuduLangSmf.Web.Directive.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Components](../components.md).

A directive is a reusable transform that adjusts a rendered node. It takes a node and the active component context, and it returns a node with extra attributes or classes. Directives let you share behaviour such as a safe ARIA attribute or a state class across many components without copying the same render code into each one.

A directive is pure. It does not hold state and does not run side effects. Given the same node and context, it returns the same result, so the output stays deterministic for server rendering and for tests.

## The directive model

The `Directive` module defines two types. `Enhancer` is the transform function, and `Directive` is a named record that wraps one enhancer.

| Type | Shape | Role |
| --- | --- | --- |
| `Enhancer` | `fn(H.Node, &Component.Context) -> H.Node` | Pure transform of a node |
| `Directive` | `{ name: Str, enhance: Enhancer }` | Named, reusable enhancer |

The `name` field is used for diagnostics. It does not change the output, so pick a name that describes the behaviour, such as `"hostAttr:data-dir"`.

## Defining a directive

Call `Directive.define(name, enhance)` to create a directive from your own transform. The transform receives the node and the component context, and it returns the node it wants to use.

```pudu
let highlight = Directive.define("highlight", fn(node: H.Node, _ctx: &Component.Context) -> H.Node {
  node.at("data-highlighted", "true")
})
```

The context argument lets the directive read information about the component, such as its injector or its slots. A directive that does not need the context ignores it with a leading underscore, as shown above.

> [!NOTE]
> Directives change the node they receive. They do not change the component's providers, its hooks, or its `DestroyRef`. A directive that needs a resource should be built from the component's injector, not created inside the directive itself.

## Applying directives with compose

`Directive.compose(node, ctx, &directives)` applies an ordered list of directives to a node. Each directive receives the output of the one before it, so the order matters when two directives touch the same attribute.

```pudu
fn decorate(node: H.Node, ctx: &Component.Context) -> H.Node {
  let dirs = [
    Directive.define("highlight", fn(node: H.Node, _ctx: &Component.Context) -> H.Node {
      node.at("data-highlighted", "true")
    }),
    Directive.toggleClass("urgent", true)
  ]

  Directive.compose(node, ctx, &dirs)
}
```

`compose` takes the directive list by reference, so pass it as `&dirs`. The function returns the final node. If the list is empty, `compose` returns the node unchanged.

Inside a component template, pass the context the template already received.

```pudu
let card = Component.define("app-status", fn(ctx: &Component.Context) -> H.Node {
  let body = H.p().says("Build passed")
  let dirs = [Directive.toggleClass("ok", true), Directive.hostAttr("data-state", "passed")]

  Directive.compose(body, ctx, &dirs)
})
```

## Built-in directives

The module ships two directives that cover the most common needs. Both are constructed with a function call, and both are safe by default.

`Directive.hostAttr(name, value)` attaches an attribute to the node, but only when `Security.isSafeHostAttr` approves the pair. An attribute that could run script, such as an inline event handler, is dropped and the node is returned unchanged.

```pudu
let safe = Directive.hostAttr("data-ok", "yes")
let blocked = Directive.hostAttr("onclick", "evil()")
```

Applied to the same node, `safe` adds `data-ok="yes"`, and `blocked` leaves the node alone. The test suite for this module checks both behaviours, so the drop is verified rather than assumed.

`Directive.toggleClass(className, active)` adds a class to the node when `active` is true. When `active` is false, the node is returned unchanged, so the same directive can be built once and switched by a boolean.

```pudu
let selected = Directive.toggleClass("active", isSelected)
```

## Conditional attributes and classes

For attributes that depend on a condition, use the template helpers in `Web.Template` rather than a directive. `Template.attrIf` adds an attribute only when the condition is true, and `Template.classMap` builds a class string from a list of named flags.

```pudu
let link = Template.attrIf(H.a().says("Docs"), isCurrent, "aria-current", "page")
```

Use a directive when the same transform should appear on many components. Use `Template.attrIf` when the transform belongs to one template. The two approaches produce the same HTML, and the choice is about where the logic lives.

## Structural rendering

Directives change nodes. They do not decide whether a node appears at all. For structure, use the `Web.Flow` blocks inside the template.

| Block | Purpose |
| --- | --- |
| `Flow.guard(condition, render).otherwise(render)` | Chooses between two branches, and renders only the branch shown |
| `Flow.guard(condition, render).end()` | Renders the node only when the condition is true |
| `Flow.repeat(items, keyOf, render).orEmpty(render)` | Renders a keyed list, with a replacement for no items |
| `Flow.choose(key).on(value, render).fallback(render)` | Picks a case by string key, with a fallback |

```pudu
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching}

let notice = Flow.guard(isSignedIn, || H.p().says("Welcome back"))
  .otherwise(|| H.p().says("Sign in to continue"))
```

Because the blocks close into plain nodes, you can pass the result of a Flow block straight into `Directive.compose`. A conditional node and a directive list compose without any special case.

```pudu
let dirs = [Directive.toggleClass("notice", true)]
let rendered = Directive.compose(notice, ctx, &dirs)
```

> [!TIP]
> Keep structure in templates and attributes in directives. A reader can then see at a glance which parts of the output depend on state and which parts are shared styling or semantics.

## Composing directives across components

A shared directive list is easiest to keep in a helper function that returns the list. Each component calls the helper and passes the result to its own `compose` call. Because directives are pure, two components that use the same helper do not share any state between them.

```pudu
fn sharedDirectives(active: Bool) -> Array[Directive.Directive] {
  [
    Directive.hostAttr("data-component", "panel"),
    Directive.toggleClass("panel-active", active)
  ]
}
```

Each component calls `sharedDirectives` with its own flag and composes the result. The directives are rebuilt on each call, which is cheap, and no directive keeps a reference to a previous component.

## How it works

`Directive.compose` starts with the node it receives and walks the directive array in order. For each directive it reads the `enhance` field and calls it with the current node and the context. The return value becomes the current node for the next directive, and the last return value is the result. Because each step receives the previous output, a directive sees the attributes and classes that earlier directives added.

`Directive.hostAttr` decides at the moment it is called, inside the enhancer, whether the pair is safe. It calls `Security.isSafeHostAttr` on the name and value, and it either attaches the attribute with `at` or returns the node untouched. `Directive.toggleClass` works the same way with a boolean, adding the class with `class` when the flag is true and returning the node otherwise. Neither built-in directive stores anything between calls.

The `name` field is set from the argument to `define`, `hostAttr`, or `toggleClass`. For the two built-in directives the name includes the attribute or class, so a directive list can be read in a log or a test failure without looking up the enhancer.

The example below combines the structural helpers from the Routing and Flow test. A keyed list is built with `Flow.repeat`, an empty list falls back to a single node, a branch is chosen with `Flow.choose`, and the result is passed through two directives.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import PuduLangSmf.Web.Directive as Directive
import PuduLangSmf.Web.Flow as Flow
import PuduLangSmf.Web.Flow {Branching, Repeating, Choosing}
import Std.Html.Build as H
import Std.Map as Map

let items = ["alpha", "beta"]

let spec = Component.define("smf-host", fn(ctx: &Component.Context) -> H.Node {
  let rows = Flow.repeat(&items, |s: &Str| *s, |s: &Str, slot: &Flow.Slot| H.li().says(*s))
    .orEmpty(|| H.li().says("Empty"))
  let status = Flow.choose("ok")
    .on("ok", || H.p().says("Ready"))
    .on("err", || H.p().says("Failed"))
    .fallback(|| H.p().says("Unknown"))
  let body = H.div().holding([status, rows])

  Directive.compose(body, ctx, &[
    Directive.hostAttr("data-dir", "applied"),
    Directive.toggleClass("active", true)
  ])
})

let env = Smf.createEnvironment("directives", [])
let mounted = Smf.mountComponent(&env, &spec, Map.empty())
let html = Component.html(&mounted)
```

The wrapper `div` carries `data-dir="applied"` and the `active` class. Inside it, the `Ready` paragraph comes first, followed by the two list items. Passing an empty item array to a `Flow.repeat` block with `orEmpty` shows the `Empty` placeholder instead of an empty list, which is the behaviour the Flow test checks.

## Behaviour details

- The order of directives matters only when two directives write the same attribute or class. Put the value that should win last, because each directive receives the output of the one before it.
- `Directive.hostAttr` with an unsafe name, such as an inline event handler, returns the node unchanged, so the rest of the list still runs.
- `Directive.toggleClass` with `false` leaves the node exactly as it was, so a directive built from a flag costs nothing when it is off.
- A directive cannot remove an attribute or a node. It can only add to the node it receives, so use the template helpers for anything that must disappear.
- `Flow.repeat` with an empty input and an `orEmpty` replacement shows the replacement in place of the items. The block closes into one node, so it sits in the parent's children list as a single entry.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| An attribute from `hostAttr` is missing | The name or value failed `Security.isSafeHostAttr` | Use a name and value that pass the same policy as `Spec.hostAttrs` |
| A class from `toggleClass` is not applied | The flag passed was `false` | Check the boolean source, or use a constant `true` while debugging |
| Two directives write the same attribute and the wrong value wins | The directive that should win is earlier in the list | Move the winning directive to the end of the array |
| A node that should be hidden still appears | Directives only add to a node and cannot hide it | Use a `Flow.guard` block for structure |
| The list shows only the placeholder | The item array was empty when the template ran | Check the source of the array, and confirm it is populated before mount |
| The enhancer does not compile | The enhancer type does not match `fn(H.Node, &Component.Context) -> H.Node` | Accept the node and the context, even when the context is unused |

## Common mistakes

| Mistake | Effect | Fix |
| --- | --- | --- |
| Expecting `compose` to reorder attributes | Later directives overwrite earlier values for the same attribute | Order the list so the intended value comes last |
| Calling `hostAttr` with a value that fails the safety check | The attribute is silently dropped | Check the attribute and value against `Security.isSafeHostAttr` |
| Using a directive for structure | Directives cannot hide a node | Use a `Flow.guard` block |
| Forgetting the context argument | The enhancer signature does not match | Accept `&Component.Context` even when unused, named with a leading underscore |

## Functions used in this guide

| Function | Purpose |
| --- | --- |
| `Directive.define(name, enhance)` | Creates a named directive from a transform |
| `Directive.compose(node, ctx, &directives)` | Applies an ordered list of directives to a node |
| `Directive.hostAttr(name, value)` | Attaches a safe attribute, dropping unsafe ones |
| `Directive.toggleClass(className, active)` | Adds a class when the flag is true |
| `Template.attrIf(node, condition, name, value)` | Adds an attribute only when the condition is true |
| `Flow.guard(condition, render).otherwise(render)` | Chooses between two branches |
| `Flow.guard(condition, render).end()` | Renders a node only when the condition is true |
| `Flow.repeat(items, keyOf, render).orEmpty(render)` | Renders a keyed list |
| `Flow.choose(key).on(value, render).fallback(render)` | Picks a case by key |

## Next steps

- [Content projection](content-projection.md) covers the slots that directives often decorate.
- [Lifecycle and teardown](lifecycle.md) explains the render pass directives run inside.
- [Templates](../templates.md) documents the `Web.Template` helpers in full.
- [Security](../security.md) describes the attribute and URL checks that `hostAttr` relies on.
- [Components](../components.md) gives the overview of the component model.
