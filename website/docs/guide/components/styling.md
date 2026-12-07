---
title: Component Styling
description: Authoring typed, scoped component stylesheets using Std.Web.Style.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md).

## Typed style sheets

A component's styles are a `Std.Web.Style` sheet stored in the `styles` field of `Component.Spec`. The field has type `Option[S.Sheet]`, so a component either has a sheet or has none. Build the sheet with `S.sheet` and `S.rule`, and select elements with `Std.Web.Style.Select`:

```pudu
import Std.Web.Style as S
import Std.Web.Style.Select as Sel
import PuduLangSmf.Web.Component as Component

let badgeSpec = Component.Spec {
  ..Component.define("app-badge", renderBadge),
  styles: Some(S.sheet([
    S.rule(Sel.el("app-badge"), [
      S.displayMode(S.Flex),
      S.paddingBlock(S.px(4)),
      S.paddingInline(S.px(10)),
      S.borderRadius(S.px(999))
    ])
  ]))
}
```

The sheet is not a string. Each property is a function call, so a misspelled property or a value of the wrong kind fails to compile. A raw property that the typed API does not cover can be written with `S.decl(name, value)`, but that path skips the typed checks, so prefer the named helpers.

## What mounting renders

On mount, the sheet is rendered with `S.render` and placed in a `<style>` element just before the component body, inside the host:

```pudu
let env = Smf.createEnvironment("app", [])
let badge = Smf.mountComponent(&env, &badgeSpec, mapOf([]))

let html = Component.html(&badge)
```

When `styles` is `None`, mounting renders no style element at all.

Because each mounted instance renders its own `<style>` element, a component that appears many times on a page repeats its rules. Keep sheets small, and put shared rules in a page-level sheet rather than repeating them in each component.

## Selecting and combining rules

Rules pair a selector with a list of declarations. Use `Sel.el` for a tag, `Sel.cls` for a class, and `Sel.root` for the document root. The `S.inLayer` helper wraps rules in a named cascade layer, which is how `PuduLangSmf.Web.InspectorStyles` orders its base, layout, and component rules:

```pudu
let sheet = S.sheet([
  S.inLayer("smf.components", [
    S.rule(Sel.el("app-badge"), [
      S.background(S.tokenRef("smf-surface")),
      S.color(S.tokenRef("smf-ink"))
    ])
  ])
])
```

Layers let a page-level sheet override a component's defaults without raising selector specificity.

## Light and dark tokens

Define colors as tokens that switch with the user's color scheme, instead of writing two stylesheets. `S.colorScheme(S.LightDark)` on the root enables the switch, and `S.lightDark(light, dark)` inside `S.token` picks a value for each scheme. `PuduLangSmf.Web.InspectorStyles` uses this pattern on `Sel.root()`:

```pudu
S.rule(Sel.root(), [
  S.colorScheme(S.LightDark),
  S.token("smf-surface", S.lightDark(S.oklch(0.985, 0.0, 0.0), S.oklch(0.19, 0.0, 0.0))),
  S.token("smf-ink", S.lightDark(S.oklch(0.145, 0.0, 0.0), S.oklch(0.985, 0.0, 0.0)))
])
```

A component then reads the token with `S.tokenRef`, as in the layer example above. The component does not need to know which scheme is active.

> [!TIP]
> Put the `S.colorScheme` and token definitions in a sheet rendered once at page level, and have components reference the tokens through `S.tokenRef`. Components then stay free of color values and need only their layout rules.

## A complete styled component

The pieces above come together in one spec. This component owns its layout, reads its colors from page-level tokens, and is checked with the same validator as every other spec:

```pudu
import PuduLangSmf as Smf
import Std.Html.Build as H
import Std.Web.Style as S
import Std.Web.Style.Select as Sel
import PuduLangSmf.Web.Component as Component

let statusSheet = S.sheet([
  S.inLayer("smf.components", [
    S.rule(Sel.el("app-status"), [
      S.displayMode(S.Flex),
      S.gap(S.px(8)),
      S.paddingBlock(S.px(4)),
      S.paddingInline(S.px(10)),
      S.borderRadius(S.px(6)),
      S.background(S.tokenRef("smf-surface")),
      S.color(S.tokenRef("smf-ink"))
    ])
  ])
])

let statusSpec = Component.Spec {
  ..Component.define("app-status", fn(ctx: &Component.Context) -> H.Node {
    H.span().holding([Component.project(ctx, "default", H.nothing())])
  }),
  styles: Some(statusSheet)
}

let report = Smf.validateComponent(&statusSpec)
```

The sheet targets `app-status`, which matches the spec's selector, so the rules reach the host. The `S.gap` helper is used the same way in `PuduLangSmf.Web.InspectorStyles`.

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `S.sheet(rules)` | Builds a sheet from a list of rules |
| `S.rule(selector, declarations)` | Pairs a selector with declarations |
| `S.inLayer(name, rules)` | Wraps rules in a named cascade layer |
| `S.displayMode(S.Flex)` or `S.displayMode(S.Block)` | Sets the display mode |
| `S.px(n)` | Makes a pixel length |
| `S.tokenRef(name)` | References a token inside a declaration |
| `S.token(name, value)` | Defines a token |
| `S.lightDark(light, dark)` | Chooses a value per color scheme |
| `S.colorScheme(S.LightDark)` | Enables light and dark switching |
| `S.render(&sheet)` | Renders a sheet to CSS text (used internally by mount) |
| `Sel.el(tag)` and `Sel.cls(name)` | Build element and class selectors |
| `Sel.root()` | Selects the document root |

## How it works

A sheet is ordinary data until mount. `Component.Spec.styles` holds an `Option[S.Sheet]`, and nothing is rendered when the spec is defined. When `Smf.mountComponent` runs, it matches the field. For `Some(sheet)` it calls `S.render(&sheet)` and wraps the resulting text in a `<style>` element with `H.style().raw`. For `None` it uses an empty node, so no element is emitted.

The style element is placed inside the host, before the template's body. That ordering keeps the rules next to the markup they style, and it means the rules are present in the same HTML string as the component. The sheet is rendered once per mount, so each instance carries its own copy. Because the text is built from typed values, a rule that names a property the typed API does not know does not compile, which is the reason the typed helpers are preferred over `S.decl`.

Token references depend on a definition elsewhere. `S.tokenRef("name")` refers to a token by name, and the value comes from an `S.token` rule in a sheet that the page renders. SMF does not check that the token exists when the component mounts, so a component that references a token must be used on a page that defines it.

The example below mounts a component with one rule, then renders the HTML and confirms that the style element sits in the host. It follows the Web test's styled component.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H
import Std.Web.Style as S
import Std.Web.Style.Select as Sel
import Std.Map as Map

let cardSpec = Component.Spec {
  ..Component.define("smf-card", fn(ctx: &Component.Context) -> H.Node {
    H.section().holding([Component.project(ctx, "default", H.p().says("Empty"))])
  }),
  styles: Some(S.sheet([S.rule(Sel.el("smf-card"), [S.displayMode(S.Block)])]))
}

let env = Smf.createEnvironment("cards", [])
let mounted = Smf.mountComponent(&env, &cardSpec, Map.empty())
let html = Component.html(&mounted)
```

The `html` string opens with `<smf-card data-smf-component="smf-card">`, followed by a `<style>` element that contains the `smf-card` rule and then the section. Changing the `styles` field to `None` removes the element and leaves the rest of the output unchanged.

## Behaviour details

- The style element is rendered inside the host, so a selector such as `Sel.el("smf-card")` targets the host itself. A selector like `Sel.cls("inner")` targets elements the template produced.
- `S.inLayer` wraps rules in a named cascade layer. A page sheet that is placed in a lower-priority layer can then be overridden without raising specificity.
- A component that is mounted many times repeats its `<style>` element once per instance. Keep the sheet small, or move shared rules into a page-level sheet.
- `S.decl(name, value)` is an escape hatch for properties the typed API does not cover. It skips the typed checks, so reserve it for cases where no typed helper exists.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The rule has no effect on the host | The selector does not match the spec's selector string | Use `Sel.el` with the exact lowercase selector |
| The `<style>` element is missing | The field is `None`, or the sheet is built from an empty rule list | Set `styles` to `Some(sheet)` with at least one rule |
| Colors are wrong in dark mode | The token was not defined on the page, or its `S.lightDark` pair is incomplete | Define the token in a page-level sheet with both light and dark values |
| The same rule appears many times in the HTML | The component is mounted several times | Move the shared rule to a page sheet and keep the component rules local |
| A declaration does not compile | A property name or value kind does not match the typed API | Use the named helper, for example `S.displayMode(S.Block)` for display |

## Common mistakes

- Writing CSS text in a string and passing it through `S.decl` for every property. That bypasses the typed checks the sheet exists to provide.
- Setting `styles` on a component that is mounted many times and expecting the rules to appear only once. Each mount emits its own `<style>` element.
- Targeting the host with a selector that does not match the selector string. The host tag is the trimmed selector, so a mismatched or mixed-case selector matches nothing.
- Hard-coding colors in every component. Define the palette once as tokens and reference them, so a theme change touches one place.
- Expecting `styles` to be scoped automatically to the host. Rules are only as scoped as their selectors, so write `Sel.el` with the component's own selector.

## Next steps

- [Anatomy of components](index.md) shows where `styles` sits in the spec.
- [Selectors and host attributes](selectors.md) explains the selector the rules should target.
- [Accepting data with inputs](inputs.md) lets a parent change what the component displays.
- [Components and directives](../components.md) returns to the section overview.
