---
title: Content Projection
description: Compose reusable container components with default and named content projection slots.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Components](../components.md).

Content projection lets a component define where caller-supplied markup goes. A card, dialog, or panel owns its structure and styling, while the code that mounts it decides what fills the header, the body, and the footer. The component stays generic, and the caller stays in control of its domain content.

SMF implements projection with plain data. A component receives a `Map[Str, H.Node]` of slots when it is mounted, and its template looks up each slot by name. There is no compile-time transform and no hidden magic. A slot is a `H.Node` value, and the component decides whether to use it.

## Why projection exists

Without projection, a reusable container has two bad options. It can hard-code the content, which makes it useless for anything except one screen. Or it can accept a raw string of markup, which bypasses the node tree and the escaping that `Std.Html` applies to text. Projection avoids both. The caller builds real `H.Node` values, so the output stays structured, and the component keeps its landmarks, classes, and ARIA attributes in one place.

Named slots give a component more than one insertion point. The default slot holds the main body, and named slots such as `header` and `footer` hold the parts that need their own container in the markup.

## Projecting slots inside a component

Inside a component's template, call `Component.project(ctx, slotName, fallback)`. It returns the node supplied for `slotName`, or `fallback` when the caller did not supply that slot. The template receives a `&Component.Context`, and `project` reads its `slots` field.

```pudu
let panelSpec = Component.define("app-panel", fn(ctx: &Component.Context) -> H.Node {
  H.article().holding([
    H.header().holding([Component.project(ctx, "header", H.h2().says("Panel"))]),
    H.div().holding([Component.project(ctx, "default", H.p().says("No content"))]),
    H.footer().holding([Component.project(ctx, "footer", H.nothing())])
  ])
})
```

Each call to `project` names one slot and supplies its fallback. The fallback is used only when the caller leaves that slot out. An empty footer slot uses `H.nothing()`, which renders no node at all, so the `<footer>` element still appears but holds nothing.

> [!NOTE]
> The fallback is a value, not a thunk. It is built on every render whether or not the slot is supplied. For a cheap node this does not matter. Keep fallbacks small and free of side effects.

## Supplying slots at mount time

Pass a `Map[Str, H.Node]` as the third argument to `Smf.mountComponent`. The keys are slot names, and the values are the nodes to project. The `mapOf` helper builds the map from a list of pairs.

```pudu
let slots = mapOf([
  ("header", H.h2().says("Billing Summary")),
  ("default", H.p().says("All invoices are paid."))
])
let mounted = Smf.mountComponent(&env, &panelSpec, slots)
```

In this call, the `header` slot replaces the default heading, and the `default` slot replaces the default paragraph. The `footer` slot is not supplied, so the template renders the empty `H.nothing()` fallback. The caller never touches the `<article>` or `<header>` elements, so the component's structure stays intact.

An empty map is valid. Pass `mapOf([])` when a component has no content to project, and every slot falls back to its default.

```pudu
let bare = Smf.mountComponent(&env, &panelSpec, mapOf([]))
```

## Building a reusable container

A good container component names its slots and keeps its landmarks outside them. The following dialog component puts the accessible structure in the template and leaves the content to the caller.

```pudu
let dialogSpec = Component.Spec {
  ..Component.define("app-dialog", fn(ctx: &Component.Context) -> H.Node {
      H.section().at("role", "dialog").holding([
        H.header().class("dialog-head").holding([
          Component.project(ctx, "title", H.h2().says("Notice"))
        ]),
        H.div().class("dialog-body").holding([
          Component.project(ctx, "default", H.nothing())
        ]),
        H.footer().class("dialog-actions").holding([
          Component.project(ctx, "actions", H.nothing())
        ])
      ])
    }),
  hostAttrs: [("aria-modal", "true")]
}
```

A caller can then open the dialog with only the parts it needs.

```pudu
let confirm = Smf.mountComponent(&env, &dialogSpec, mapOf([
  ("title", H.h2().says("Delete project")),
  ("default", H.p().says("This removes every deployment. It cannot be undone.")),
  ("actions", H.button().says("Delete"))
]))
```

The `role` and `class` attributes stay with the component. The caller supplies only the text and the action button, and the dialog's landmarks do not change between callers.

## Rendering a mounted component

A mounted component exposes its rendered node as `mounted.node`. Embed that node in a page, or call `Component.html` to render it to text directly.

```pudu
let markup = Component.html(&mounted)
```

`Component.html` returns the component's HTML as a `Str`. Use it for tests or for hand-built output. Pages that need the full document should pass `mounted.node` to `Smf.appPage` instead, so the page chrome and hydration payload come along.

## Projection and the render pass

Projection runs during the template call. `Component.project` reads from `ctx.slots` at that moment, so a slot is resolved once per render. The `ctx` value is the same one passed to the `onInit` and `afterRender` hooks, so a hook can read the same slots the template saw.

Projected nodes are ordinary nodes. The component does not re-escape them and does not re-parse them. A caller who builds a node with `H.p().says(text)` gets the same escaping as any other node in the tree.

## Choosing slot names

Slot names are plain strings, and SMF does not check them against the template. A caller that supplies a name the template never reads gets no error, and the node is simply not rendered. Pick names once for each component and document them with the component, so every caller uses the same set.

| Slot name | Convention |
| --- | --- |
| `default` | The main body. Use it when the component has one insertion point. |
| `header` | Content for the top of a container, such as a title. |
| `footer` | Content for the bottom of a container, such as actions. |
| `actions` | A row of buttons or links that belong to a dialog or form. |

Use `default` for the main body, because it is the slot most callers fill. Named slots are for the parts that need their own element in the markup. A component that needs three named slots should document all three in its spec comment, so the caller knows what to supply.

## Checking projected output

A projected slot is ordinary markup, so you can check it with `Component.html`. Mount the component with known slots, render it to text, and assert on the result. The test suite for the Web module uses this approach to confirm that a supplied slot replaces the fallback.

```pudu
let mounted = Smf.mountComponent(&env, &panelSpec, mapOf([
  ("default", H.p().says("Projected body"))
]))
let html = Component.html(&mounted)

let replaced = html.contains("Projected body")
let fallbackGone = !html.contains("No content")
```

Both checks should hold. The first shows that the caller's node is rendered, and the second shows that the fallback is not. Repeat the check with no slots to confirm the fallback is used. Testing both paths catches a slot name that was misspelled in either the template or the caller.

## How it works

Projection happens in three steps. First, the caller builds a `Map[Str, H.Node]` and passes it to `Smf.mountComponent`. The mount function stores that map in the component's `Context` as `slots`, and the same map is visible to `onInit`, the template, and `afterRender`. Second, the template calls `Component.project(ctx, name, fallback)` for each place where caller content belongs. `project` looks the name up in `ctx.slots`, returns the node it finds, and otherwise returns the fallback it was given. Third, the template embeds the returned node in its own tree, and rendering that tree produces the final markup.

Because the lookup is a map lookup on the name, slot names are exact strings. `"header"` and `"Header"` are different slots, and a slot that the template never asks for is simply not rendered. The fallback argument is evaluated when the template runs, not when the slot is looked up, so a fallback is built on every render even if the caller supplied the slot. Keep fallbacks cheap for that reason.

Projected nodes are placed as they are. They are not parsed or escaped a second time, so text inside a node built with `H.p().says(text)` is escaped once, by the node itself.

The example below mounts a panel with a header, a default body, and no footer. It then checks the HTML for the supplied body and the absence of the fallback text. This mirrors the Web test that checks slot replacement.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H
import Std.Map as Map

let panelSpec = Component.define("app-panel", fn(ctx: &Component.Context) -> H.Node {
  H.article().holding([
    H.header().holding([Component.project(ctx, "header", H.h2().says("Panel"))]),
    H.div().holding([Component.project(ctx, "default", H.p().says("No content"))]),
    H.footer().holding([Component.project(ctx, "footer", H.nothing())])
  ])
})

let env = Smf.createEnvironment("panels", [])
let filled = Smf.mountComponent(&env, &panelSpec, mapOf([
  ("default", H.p().says("Projected body"))
]))
let filledHtml = Component.html(&filled)

let empty = Smf.mountComponent(&env, &panelSpec, Map.empty())
let emptyHtml = Component.html(&empty)
```

`filledHtml` contains `Projected body` and the default header `Panel`, and it does not contain `No content`. `emptyHtml` contains `No content`, because the default slot falls back. Both checks together confirm that the slot was looked up under the right name in both directions.

## Behaviour details

- A slot that is supplied but not read by the template is dropped silently. There is no warning, so compare the slot names used at mount with the names in the template.
- The header slot in the example falls back to a heading, so a caller that omits it still gets a valid `<header>`. A fallback of `H.nothing()` produces an empty element instead.
- Projection does not pass the caller's context into the slot node. A slot node that needs injected services must be built by the caller with the values it already has.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Caller content never appears | The slot name in the mount call does not match the name in `Component.project` | Use the same exact string in both places |
| The fallback shows even though a slot was supplied | The caller used a different case, such as `Default` instead of `default` | Rename the key to match the template |
| A header element is present but empty | The header slot fallback is `H.nothing()` and the caller omitted it | Give the slot a visible fallback, or supply the header |
| A slot is rebuilt on every render and costs time | Fallback nodes are evaluated eagerly | Keep fallback nodes simple, or move expensive content into a caller-supplied slot |
| Output contains duplicated markup | The same node was embedded in two template positions | Build a separate node for each position |

## Common mistakes

| Mistake | Effect | Fix |
| --- | --- | --- |
| Using a slot name the template never reads | The caller's node is silently dropped | Match names exactly, or read the slot in the template |
| Forgetting the fallback is always built | A costly fallback runs on every render | Keep fallbacks to cheap nodes |
| Omitting the fallback for a required slot | The slot renders nothing when the caller forgets it | Give required slots a visible default |
| Putting landmarks inside a slot | Callers can remove or duplicate them | Keep `role` and `aria-*` in the template |

## Functions used in this guide

| Function | Purpose |
| --- | --- |
| `Component.define(selector, template)` | Creates a component spec with no-op hooks and no providers |
| `Component.project(ctx, slotName, fallback)` | Returns the supplied slot node or the fallback |
| `Smf.mountComponent(&env, &spec, slots)` | Mounts a spec with a `Map[Str, H.Node]` of projected slots |
| `Component.html(&mounted)` | Renders a mounted component to HTML text |
| `mapOf(pairs)` | Builds the slot map from a list of `(name, node)` pairs |
| `H.nothing()` | An empty node, used as a fallback that renders nothing |

## Next steps

- [Host elements and scoped injectors](host-elements.md) explains the injector each mounted component receives.
- [Lifecycle and teardown](lifecycle.md) covers the hooks that run around projection.
- [Directives](directives.md) adds reusable host behaviour to the nodes a component renders.
- [AppLayout and programmatic rendering](layout.md) places mounted components inside a page.
- [Components](../components.md) gives the overview of the component model.
