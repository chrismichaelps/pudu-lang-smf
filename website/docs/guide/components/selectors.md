---
title: Selectors & Host Attributes
description: Naming component selectors and declaring host element attributes on Component.Spec.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md).

## What the selector controls

The selector is the custom element tag that a component's host renders as. Mounting wraps the template output in that host element and also writes a `data-smf-component` attribute carrying the same name, so DevTools, stylesheets, and client scripts can target one component reliably.

```pudu
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let cardSpec = Component.define("app-profile-card", renderProfileCard)
```

A selector is checked by `Security.isSafeComponentSelector`. Mounting uses the safe form, and `Smf.validateComponent` reports every violation.

## Selector rules

A selector is trimmed and lowercased before the check. It must then pass all of these rules:

| Rule | Detail |
|------|--------|
| Shape | Starts with a lowercase letter, then lowercase letters, digits, or hyphens |
| Length | At most 64 characters |
| Denylist | Not one of the tags that can break a page or change the document, such as `script`, `style`, `iframe`, `object`, `embed`, `base`, `link`, `meta`, `head`, `html`, `body`, `title`, `template`, `svg`, `math`, or `frame` |

The checks do not require a hyphen, but custom element names conventionally contain one, so the examples in this guide use hyphenated names.

> [!NOTE]
> The check lowercases the selector before validating it, while mounting writes the trimmed selector. Write selectors in lowercase so the host tag, the `data-smf-component` value, and any CSS selectors all match exactly.

When a selector fails the check, mounting does not stop. It falls back to a `div` host through `Security.sanitizeSelector`. The component renders, but the element is wrong, so validate specs before they reach a page.

## Declaring host attributes

Use `hostAttrs` on `Component.Spec` to put ARIA roles, landmarks, and data attributes on the host element. Each entry is a `(name, value)` tuple:

```pudu
let modalSpec = Component.Spec {
  ..Component.define("app-dialog", renderDialog),
  hostAttrs: [
    ("role", "dialog"),
    ("aria-modal", "true"),
    ("data-surface", "elevated")
  ]
}
```

Attributes on the spec apply to every mount site, which keeps accessibility semantics consistent. An inner template `div` with the same role would add an extra wrapper and could drift from the host.

## Attribute security rules

Every host attribute passes `Security.isSafeHostAttr`. The name is trimmed and lowercased, then checked against a name policy. The value is then checked against a policy chosen by the attribute name.

| Attribute name | Name policy | Value policy |
|----------------|-------------|--------------|
| Any name not listed below | Lowercase letter start, then letters, digits, `_`, `:`, or `-` | None beyond the name check |
| `href`, `src`, `xlink:href`, `action`, `poster`, `srcset`, `ping`, `data`, `cite`, `longdesc` | Same | URL policy: relative paths, fragments, query strings, `https` or `http` URLs without userinfo, `mailto:`, and `tel:` only |
| `style` | Same | Style policy: no `javascript:`, `vbscript:`, `data:`, `expression(`, `@import`, `behavior:`, or `-moz-binding` |
| `id`, `name` | Same | DOM identifier policy: letters, digits, `_`, `:`, and `-` only, and not a reserved name such as `window`, `document`, `constructor`, or `__proto__` |

Names beginning with `on`, and `srcdoc`, `formaction`, `attributename`, `xmlns`, `dynsrc`, `lowsrc`, and `background`, are always rejected.

Mounting drops an unsafe attribute silently and renders the rest. The validation result lists the failure instead.

## Checking a spec

`Smf.validateComponent` runs both the selector and host attribute checks and returns a result you can inspect:

```pudu
let report = Smf.validateComponent(&modalSpec)

if !report.isValid {
  // report lists each failure with its code
}
```

The two diagnostic codes are:

| Code | Meaning |
|------|---------|
| `SMF_COMP_SELECTOR` | The selector is disallowed or malformed |
| `SMF_COMP_HOST_ATTR` | `hostAttrs` contains an unsafe attribute or URL |

The same checks are available on their own through the `Security` module:

| Function | Purpose |
|----------|---------|
| `Security.isSafeComponentSelector(selector)` | Returns whether a selector passes the selector policy |
| `Security.sanitizeSelector(selector)` | Returns the trimmed selector, or `div` when unsafe |
| `Security.isSafeHostAttr(name, value)` | Returns whether a name and value pair passes both policies |

## How it works

The selector and the host attributes are checked at two different moments, and the checks are not the same. Mounting never stops for a bad value. It sanitizes the selector and drops bad attributes, then renders. Validation is a separate call that reports every problem.

During mount, `Security.sanitizeSelector` trims and lowercases the selector and returns it if it passes `Security.isSafeComponentSelector`. Otherwise it returns `div`. The host element is then created with that tag and with the `data-smf-component` attribute set to the same value. The host attributes are applied in list order. Each entry is tested with `Security.isSafeHostAttr`, and a failing entry is skipped while the rest are kept. A later entry with the same name overwrites an earlier one, so keep attribute names unique within `hostAttrs`.

`Smf.validateComponent` runs the same two checks against the whole spec through `PuduLangValidator`. It returns a result whose `isValid` flag is false when any check fails, and whose failure list carries the code for each rule. The result lists every violation in one pass, so a single run shows all the problems in a spec.

The example below mounts a spec that contains three kinds of problem. The `role` entry is safe, the `onclick` entry is rejected by the name rule, and the `href` entry is rejected by the URL rule. The validation result lists both rejected entries, and the rendered host keeps only `role`.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H
import Std.Map as Map

let badHostSpec = Component.Spec {
  ..Component.define("smf-bad-host", fn(_ctx: &Component.Context) -> H.Node { H.p().says("Body") }),
  hostAttrs: [
    ("role", "region"),
    ("onclick", "alert(1)"),
    ("href", "javascript:alert(1)")
  ]
}

let report = Smf.validateComponent(&badHostSpec)
let env = Smf.createEnvironment("hosts", [])
let mounted = Smf.mountComponent(&env, &badHostSpec, Map.empty())
let html = Component.html(&mounted)
```

`report.isValid` is false, and the failures include `SMF_COMP_HOST_ATTR`. The `html` string contains `role="region"` and does not contain `onclick` or `javascript:`. This is the same split that the Security test checks: validation reports and mounting drops.

## Behaviour details

- The selector check lowercases the value before testing it, so `App-Card` can pass validation. The host tag, however, uses the trimmed form that `Security.sanitizeSelector` returns, which keeps the original case. Write selectors in lowercase so the tag, the `data-smf-component` value, and the CSS selectors all agree.
- A selector that fails the check does not appear as its own tag. The host becomes a `div`, and the `data-smf-component` attribute takes the same `div` value, so the fallback is visible in both places.
- `hostAttrs` order matters only for duplicate names. The later entry wins because each safe entry calls `at` on the host in turn.
- The same three functions in the `Security` module can be called directly, which is useful when a selector or attribute comes from configuration rather than from a spec literal.
- `Smf.validateComponent` does not change the spec. Call it as often as needed, for example in a startup check that fails fast.

## Worked example from the Security test

The Security test suite builds a component with an unsafe host attribute, mounts it, and then checks both the validation result and the rendered output. The same pattern works for any spec that is built from data, because the validation runs on the value and not on the page.

```pudu
let good = Component.define("app-profile", fn(_ctx: &Component.Context) -> H.Node { H.p().says("Profile") })
let goodReport = Smf.validateComponent(&good)

let unsafeSelector = Component.define("script", fn(_ctx: &Component.Context) -> H.Node { H.p().says("Blocked") })
let selectorReport = Smf.validateComponent(&unsafeSelector)
let rendered = Component.html(&Smf.mountComponent(&env, &unsafeSelector, Map.empty()))
```

`goodReport.isValid` is true. `selectorReport` lists `SMF_COMP_SELECTOR`, and `rendered` uses a `div` host because `script` is on the denylist.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The host tag is `div` | The selector is reserved, too long, or does not start with a lowercase letter | Choose a lowercase hyphenated name that is not on the denylist |
| A `hostAttrs` entry is missing from the output | The entry failed the name or value policy | Read the `SMF_COMP_HOST_ATTR` failure and fix the value |
| CSS rules do not match the host | The stylesheet selector uses a different case or spelling | Use the exact lowercase selector in `Sel.el` |
| `href` is removed | The value is a `javascript:`, `data:`, or other non-allowed URL | Use a relative path, a fragment, or an `https` URL |
| `id` is removed | The value is a reserved name such as `window` or `document`, or contains characters outside the identifier policy | Choose a plain identifier using letters, digits, `_`, `:`, or `-` |
| Validation passes but a rule is still missing in the browser | Validation checks the spec value, not the page's styles | Inspect the rendered HTML with `Component.html` |

## Common mistakes

> [!WARNING]
> An unsafe host attribute disappears at mount time with no error. A component can look correct while a `role` or `href` is missing, so run `Smf.validateComponent` in a test for every spec that sets `hostAttrs`.

- Using `on` event handler attributes such as `onclick` in `hostAttrs`. They are rejected because inline handlers are a script injection vector. Attach behavior through the client bridge or a directive instead.
- Passing a `javascript:` URL to `href`. The URL policy rejects it, and the attribute is dropped.
- Using a reserved tag name like `template` or `iframe` for a component. The mount falls back to `div`, which hides the mistake.
- Writing selectors in mixed case, so the host tag and the CSS selector do not match.
- Setting `id` to a value such as `window` or `document`. The DOM identifier policy rejects reserved names that could clobber browser globals.

## A dialog spec with validated host metadata

This spec combines a selector with several host attributes. Each attribute passes a different policy, and the whole spec is validated before it is used:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component

let dialogSpec = Component.Spec {
  ..Component.define("app-dialog", renderDialog),
  hostAttrs: [
    ("role", "dialog"),
    ("aria-modal", "true"),
    ("aria-labelledby", "dialog-title"),
    ("id", "confirm-dialog"),
    ("data-surface", "elevated"),
    ("href", "/help")
  ]
}

let report = Smf.validateComponent(&dialogSpec)
```

Each entry is checked separately. `role`, `aria-modal`, `aria-labelledby`, and `data-surface` match the name policy and have no value policy beyond that. `id` must match the DOM identifier policy, and `href` must pass the URL policy, so a relative path like `/help` passes while `javascript:` would fail. An entry that fails is dropped at mount and reported by `report`.

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `Component.define(selector, template)` | Sets the selector on a new spec |
| `Component.Spec { ..base, hostAttrs: [...] }` | Adds host attributes with record spread |
| `Smf.validateComponent(&spec)` | Returns the selector and attribute validation result |
| `Security.isSafeComponentSelector(selector)` | Checks one selector |
| `Security.sanitizeSelector(selector)` | Returns a safe selector or `div` |
| `Security.isSafeHostAttr(name, value)` | Checks one attribute |

## Next steps

- [Anatomy of components](index.md) shows how the selector fits the rest of the spec.
- [Component styling](styling.md) targets the selector with typed rules.
- [Accepting data with inputs](inputs.md) feeds the component values from its parent.
- [Components and directives](../components.md) returns to the section overview.
