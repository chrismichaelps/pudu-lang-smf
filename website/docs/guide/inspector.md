---
title: State Inspector
description: Render a standalone page that lists live signals, the injector, and the reactive epoch, enabled through the inspector unstable feature in pudu.toml.
---

> [!TIP]
> The inspector reads signals and injectors, so start with [Signals and reactivity](signals.md) and [Dependency injection](di.md). For the hydration snapshot it displays, read [Rendering and hydration](rendering.md) first.

The state inspector is a standalone HTML page that shows what an environment holds at the moment it renders. It lists the reactive epoch, the injector name and layer depth, and one row for each signal with its kind, version, and current value. A search box filters the rows in the browser.

The inspector is an unstable feature. Its API is gated by the `inspector` entry in the `[unstable]` table of `pudu.toml`, so you must enable that entry before you call it.

## Enabling the feature

Add `inspector` to the `features` list under `[unstable]`. The repository's own manifest already lists four unstable features, and you can enable any subset of them:

```toml
[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]
```

Run `pudu install` after you edit the manifest, because editing `pudu.toml` alone does not update the lock file. Each unstable function is declared with `@unstable("<feature>")`, so a call without the matching feature entry is not available to your program.

| Feature | Unlocks | Documented on |
|---------|---------|---------------|
| `inspector` | `Smf.inspectorPage` and `PuduLangSmf.Web.InspectorLayout.page` | This page |
| `time-travel` | `SignalStore.undo`, `SignalStore.redo`, `SignalStore.historyDepth` | [Stores](store.md) |
| `http-resource` | The `PuduLangSmf.Resource.HttpResource` module | [Resources](resources.md) |
| `signal-forms` | `Smf.form` and the `PuduLangSmf.Forms.SignalForm` module | [Forms](forms.md) |

Enable only the features your code calls. A listed feature with no calls has no effect on the program.

> [!NOTE]
> Unstable APIs can change between releases while their ergonomics settle. Check [Versioning and releases](../reference/releases.md) before you depend on one in production code.

## Rendering the inspector

`Smf.inspectorPage` takes a title, a lead paragraph, the injector to inspect, and the hydration entries to show. It returns the complete document as text. Each entry wraps a read-only `Str` signal, so the values shown in the table are text.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Signal as Signal
import PuduLangSmf.Web.Hydration as Hydration

let env = Smf.createEnvironment("cart", [])
let qty = Smf.signal(&env, "2")
let note = Smf.signal(&env, "gift wrap")

let entries = [
  Hydration.entry("qty", "signal", Signal.asReadonly(&qty)),
  Hydration.entry("note", "signal", Signal.asReadonly(&note))
]

let html = Smf.inspectorPage("Cart State", "Live signals for the cart", &env, &entries)
```

The document is built from `InspectorLayout.page`, which `Smf.inspectorPage` renders to text. Use that function directly only when you need the `Html.Html` value before rendering.

Each entry in the list becomes one table row. The row's value is read when the page renders. Values change in the browser only when code calls `window.__smf.set`, so a server-side write does not update an open page until it is rendered again.

## How it works

Rendering the page is a single pass over the environment and the entries, and the browser only adds filtering and in-place updates on top of the result.

1. The page reads the reactive epoch of the injector's runtime and the number of layers in its ancestor chain. Both appear in the stat cards.
2. It encodes every entry into a hydration state script, using each entry's name and its current value.
3. For each entry it reads the value and the version of the signal, then writes one table row. The value cell carries a binding that names the signal, so the browser can find and update the cell later.
4. It assembles the document: the stylesheet in the head, then a body marked `data-smf-inspector`, with the masthead, banner, stat cards, toolbar, table, and footer. The state script and the bridge script follow the content, so the table is already parsed when the bridge runs.

Because all of these reads happen at render time, the output is a snapshot. The browser can filter rows and apply `window.__smf.set` changes, but it cannot fetch new server values.

## A worked example: a linked selection

The example application in the repository shows a linked signal in the inspector. A linked signal can be read through `Linked.asReadonly`, which gives the `Signal[Str]` that an entry needs.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Linked as Linked
import PuduLangSmf.Signals.Signal as Signal
import PuduLangSmf.Web.Hydration as Hydration

let env = Smf.createEnvironment("checkout", [])
let plans = Smf.signal(&env, ["Starter", "Enterprise"])
let chosen = Smf.linkedSignal(&env, Signal.asReadonly(&plans), fn(list: Array[Str], _p: Option[Linked.Previous[Array[Str], Str]]) -> Str {
    list[0]
  })

let entries = [Hydration.entry("plan", "linked", Linked.asReadonly(&chosen))]
let html = Smf.inspectorPage("Checkout", "The plan currently selected", &env, &entries)
```

The row for `plan` shows `Starter`. Because the entry is named `plan`, a call such as `window.__smf.set("plan", "Enterprise")` in the browser updates that row's value cell in place.

## Verifying the page

`WebTest` renders the inspector from a small environment and checks four facts: the skip link exists, the root is marked with `data-smf-inspector`, every signal has a row with `data-smf-signal-row`, and the state script is embedded with `data-smf-state`. A separate check confirms that the stylesheet is generated with the `[data-smf-inspector]` scope. Run the web suite with `pudu test` after you change the layout or the styles.

## What the page contains

The document has one `<body>` marked `data-smf-inspector="true"`. The page is laid out in this order:

| Part | Content |
|------|---------|
| Skip link | "Skip to content", which points at the main region |
| Masthead | The inspector title, a badge with the injector name, and a badge with the reactive epoch |
| Banner | The label "Pudu SMF", the page title as the heading, and the lead paragraph |
| Stat cards | Epoch, Signals (the entry count), Injector (the name), and DI Depth (the layer count) |
| Toolbar | A search field with `data-smf-filter` and a badge with the number of tracked signals |
| Signal table | One row per entry with `data-smf-signal-row`, showing the signal name, kind, version, and value |
| Footer | The library name and a short description |

The value cell in each row carries a `data-smf-text` binding for its signal name. That binding is what lets a `window.__smf.set` call update the table in place.

The state snapshot and the bridge script are placed after the content, so the browser has the table before it reads the snapshot. The page also embeds the stylesheet in its head.

### Filtering rows

The search field is wired by the browser bridge. Each input event lowercases the query and hides every row whose text does not contain it. An empty query shows every row. Filtering works only in the browser, so the server still renders all rows.

## The page layout helpers

`InspectorLayout` exports one helper that is not gated by the feature. `banner` renders the page header that the inspector uses, and you can reuse it in your own pages for a matching look:

```pudu
import PuduLangSmf.Web.InspectorLayout as InspectorLayout
import Std.Html.Build as H

let header = InspectorLayout.banner("Pudu SMF", "Orders", "Live order state", [
  H.p().says("Updated on each render.")
])
```

`banner` takes a label, a title, a lead, and extra nodes. It omits the lead paragraph when the lead is empty.

## Styles

`PuduLangSmf.Web.InspectorStyles` builds its stylesheet with `Std.Web.Style`, so the CSS is generated from typed rules rather than written by hand. Three values are exposed:

| Member | Purpose |
|--------|---------|
| `InspectorStyles.STYLES` | The rendered stylesheet text |
| `InspectorStyles.styleNode()` | A `<style>` node that embeds `STYLES` |
| Layer order | `smf.base`, `smf.layout`, `smf.components` |

The rules are written under the `[data-smf-inspector]` root, and the test suite checks that the stylesheet contains that scope. Colour tokens use `light-dark` values, so the page follows the viewer's colour scheme. The layers are declared in the order above, so they cascade predictably against any other stylesheet on the page.

> [!WARNING]
> Do not remove the `data-smf-inspector` attribute from the body. The stylesheet and the row selectors depend on it, and the test suite checks that the page keeps it.

## Constants used by the page

`PuduLangSmf.Constants.Limits` holds the names the inspector and bridge share. Use these constants rather than copying the strings, because a rename would otherwise break the bridge silently.

| Constant | Value |
|----------|-------|
| `INSPECTOR_TITLE` | `"SMF Reactive State Inspector"` |
| `ATTR_INSPECTOR` | `"data-smf-inspector"` |
| `ATTR_STATE_SCRIPT` | `"data-smf-state"` |
| `ATTR_BIND_TEXT` | `"data-smf-text"` |
| `ATTR_SIGNAL_ROW` | `"data-smf-signal-row"` |
| `ATTR_FILTER` | `"data-smf-filter"` |

## Behaviour details

- The `kind` text of an entry is shown as given. It is a label for people, and the page does not check it against a list of kinds.
- The version shown in each row is the signal's version at render time. Two renders of an unchanged signal show the same version.
- The row name is the binding key for browser updates. Two entries with the same name share one update target, so give every entry a unique name.
- An entry for a signal from another injector still renders, but the epoch and the layer counts describe only the injector you pass in.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A call to `Smf.inspectorPage` is rejected | The `inspector` feature is not listed under `[unstable]` | Add the feature to `pudu.toml` and run `pudu install` |
| A row shows an old value after a server write | The table is a snapshot taken at render time | Render the page again to show the new value |
| The search field does nothing | The bridge script or the `data-smf-filter` field is missing | Keep the body and the bridge script, and check the page with a test |
| A signal is missing from the table | Its entry was not in the list passed to the page | Add an entry for each signal you want to show |
| `window.__smf.set` does not update the table | The name passed to `set` does not match the entry name | Use the same name for the entry and for the call |

## Common mistakes

- **Calling the inspector without the feature.** The call is not available until `inspector` appears under `[unstable]`. Add the feature and run `pudu install`.
- **Expecting live server updates.** The table is a snapshot taken at render time. Render the page again to show new server-side values.
- **Listing entries for signals you did not create.** Build each entry from a signal that belongs to the injector you pass to `inspectorPage`, so the epoch and the values describe the same environment.
- **Editing the layout without the constants.** Use the `Limits` constants for every `data-smf` attribute so the bridge and the inspector stay in step.

## Next steps

- [Rendering and hydration](rendering.md) explains the snapshot format and the bridge.
- [Dependency injection](di.md) explains the injector and the layers the stat cards count.
- [Signals and reactivity](signals.md) explains the reactive epoch shown in the masthead.
- [Configurations](../reference/configurations.md) lists every key in `pudu.toml`.
- [Versioning and releases](../reference/releases.md) lists the compatibility rules for unstable features.
- [Testing](testing.md) explains how to test code that renders a page.
