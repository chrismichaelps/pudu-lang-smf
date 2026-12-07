---
title: Accessibility
description: Render accessible markup with SMF components and Std.Html, including landmarks, heading order, focus, ARIA host attributes, and reduced motion.
---

> [!TIP]
> Read [Templates](templates.md) and [Components](components.md) first. The examples below use `Template.attrIf`, `Directive.hostAttr`, and component host attributes, which those pages define.

SMF renders HTML from typed values, so accessibility is a property of the markup each component produces. This page covers the parts the framework controls directly: landmarks and labels, focus and keyboard access, and the ARIA attributes that pass through the host attribute policy. It also covers the parts an application owns, such as colour contrast and motion preferences.

## Use landmarks and native elements

Assistive technology builds its navigation from landmarks. The shared masthead in `Web.AppLayout` marks its navigation with a labelled `nav` element, and it marks the active link with `aria-current`:

```pudu
let linked = if item.href == activePath { base.at("aria-current", "page") } else { base }
let nav = H.nav().class("top-nav").at("aria-label", "Main navigation").holding(links)
```

A component should use the element that matches its job. A link that navigates is an `a` element, and an action that changes state is a `button`. Native elements receive focus, respond to the keyboard, and expose their role without extra attributes. Reach for an ARIA role only when no native element fits.

> [!TIP]
> Give each navigation landmark a label with `aria-label` when a page has more than one. A screen reader user can then tell the main navigation from a secondary one.

## Heading order

Headings describe the outline of a page, so their levels must follow the content, not the styling. A component that renders a title should accept the level from its caller rather than fix one. A card used inside a page section and a card used on its own need different heading levels, and the caller knows which applies.

Keep one `h1` for each page, and never skip a level to reach a smaller size. Adjust the size with a class, and leave the level alone.

## Labels, names, and descriptions

Every control needs an accessible name. Use the visible text where it exists, and add `aria-label` only when the visible text is an icon or a bare symbol. Link a description to a control with `aria-describedby`, and point it at the `id` of an element that is rendered with the same page.

```pudu
let field = Template.attrIf(input, hasHint, "aria-describedby", hintId)
```

The `id` value is checked by `DomIdContext`, which allows letters, digits, `_`, `:`, and `-`, and rejects reserved names such as `window` and `document`. Generate identifiers from a stable prefix and a key, so they stay unique on the page and never take a reserved name.

## Focus and keyboard access

A focus indicator must be visible on every focusable element. The inspector stylesheet shows the pattern: its skip link sets a visible background and inset only under `focus-visible`, so the indicator appears for keyboard users and stays hidden for pointer users.

```pudu
S.rule(Sel.focusVisible(Sel.cls("skip")), [Ex.insetBlockStart(S.px(12)), S.padding(S.px(8)), S.background(S.tokenRef("smf-surface"))])
```

Deferred blocks reveal on interaction, and the browser bridge listens for `click`, `focusin`, and `keydown` for the `interaction` trigger. A keyboard user who tabs into a deferred block therefore reveals it, the same as a pointer user who clicks. Put a focusable control inside a deferred block where the user needs to reach it, and do not depend on a hover to reveal it.

> [!WARNING]
> Bind actions to native `button` or `a` elements. The `data-smf-action` attribute is wired to click handling, and an element that is only a `div` or `span` is not focusable, so a keyboard user cannot reach it.

## ARIA through host attributes

Components and templates write ARIA attributes through the host attribute path. Three entry points carry them:

| Entry point | Use |
|---|---|
| `Template.attrIf(node, condition, name, value)` | Add an attribute to a node when a condition holds |
| `Directive.hostAttr(name, value)` | Add an attribute to a component's host element through a directive |
| `spec.hostAttrs` on a component | Set attributes on the host element when it mounts |

Each one checks the attribute with `Security.isSafeHostAttr(name, value)`. The check first requires the name to match `^[a-z][a-z0-9_:-]*$` after it is lowercased and trimmed. It then rejects a small set of names: any name beginning with `on`, along with `srcdoc`, `formaction`, `attributename`, `xmlns`, `dynsrc`, `lowsrc`, and `background`.

The names `aria-*` and `role` match the name pattern and are not on the denylist, so they are accepted. The value check applies only to the sink names listed in the policy: `href`, `src`, `action`, and similar URL attributes use the URL policy, `style` uses the style policy, and `id` and `name` use the DOM identifier policy. An `aria-*` value is not checked against any of those, so validate it yourself.

```pudu
let current = Template.attrIf(link, isActive, "aria-current", "page")
let hidden = Directive.hostAttr("aria-hidden", "true")
```

Both lines are accepted. A value that a sink does check is dropped when it fails. A `href` with a `javascript:` value is removed, and the node is returned without it.

> [!NOTE]
> A rejected attribute is dropped without an error. If a missing `aria-*` attribute matters to your page, check the rendered HTML in a test rather than relying on the render.

## How it works

The three entry points run the same check at different times, but each one ends with the same decision: keep the attribute, or drop it and leave the node as it was.

1. `Template.attrIf` evaluates its condition first. If the condition is false, the node is returned unchanged. If it is true, the attribute name and value are checked together. Only a pair that passes is written to the node.
2. `Directive.hostAttr` builds a directive. When the component renders, the directive runs against the node and applies the same check before it writes the attribute. A rejected pair leaves the node unchanged.
3. `spec.hostAttrs` is a list of pairs on the component's spec. When the component mounts, each pair is checked in turn, and only the safe pairs are written to the host element.

Because every path drops a rejected pair silently, a missing attribute is the only sign that a check failed. The validation in the component's spec reports the same unsafe pairs, so `Smf.validateComponent` is the place to look when a page must fail loudly.

## Worked example: an accessible region component

This example follows the web test suite. The component declares a safe `role` and a safe `aria-label`, plus an `onclick` pair that the policy denies. Mounting the component writes the first two and drops the third.

```pudu
import Std.Map as Map
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let panel = Component.define("app-panel", fn(ctx: &Component.Context) -> H.Node {
    H.section().holding([H.h2().says("Orders")])
  })
let spec = Component.Spec {
  ..panel,
  hostAttrs: [("role", "region"), ("aria-label", "Orders"), ("onclick", "run()")]
}

let env = Smf.createEnvironment("orders", [])
let mounted = Smf.mountComponent(&env, &spec, Map.empty())
let html = Component.html(&mounted)
// html contains role="region" and aria-label="Orders", and no onclick attribute
```

Assert the result in a test instead of trusting the render. Check for the attributes that must be present, and for the attributes that must be absent, so a later change to the policy fails the test.

## Worked example: a current link

A navigation link marks itself as the current page only while its route is active. An unsafe `href` is refused by the URL policy, and the link stays in the markup without it.

```pudu
import Std.Html.Build as H
import PuduLangSmf.Web.Template as Template

let link = H.a().href("/orders").says("Orders")
let current = Template.attrIf(link, true, "aria-current", "page")

let unsafe = Template.attrIf(H.a().says("Bad"), true, "href", "javascript:alert(1)")
// unsafe has no href attribute, because the URL policy rejects the value
```

The `aria-current` value is not checked against a policy, so the call is accepted as written. The `href` value is checked, so the `javascript:` scheme is removed.

## Images and icons

An image that carries information needs a text alternative, and an image that is decoration needs none. Set the alternative with the `at` method on the element. A decorative icon that sits beside visible text should be hidden from assistive technology with `aria-hidden`, so the name is read once and not twice.

```pudu
let chart = chartNode.at("alt", "Weekly orders rose from 40 to 65 over the month")
let icon = Directive.hostAttr("aria-hidden", "true")
```

Write the alternative for what the image tells the reader, not for what the image looks like. A chart's alternative states the trend, and a logo's alternative names the organization.

## Errors and status messages

A message that appears after the user acts must reach them without a search. Render a validation error next to the field it describes, and tie the two together with `aria-describedby`. For a message that appears on its own, such as a save confirmation, give the element the `status` or `alert` role so assistive technology announces it.

```pudu
let notice = Template.attrIf(message, true, "role", "status")
```

Keep the wording specific. "Enter an email address in the form name@example.com" tells the user what to change, and "Invalid input" does not.

## Colour and contrast

SMF does not measure colour contrast. The inspector stylesheet draws its colours from named tokens such as `smf-bg`, `smf-ink`, and `smf-surface`, which makes contrast a property of the token values rather than of each rule. Choose token values that meet the contrast ratios your audience needs, and check every pairing that carries text, including focus indicators and disabled states.

Do not convey meaning by colour alone. An error state needs an icon or a text label as well as a red border, so a user who cannot distinguish the colour still receives the message.

## Reduced motion

SMF's own components do not check the user's motion preference, so there is no framework switch to flip. Apply the preference in your own stylesheet. Wrap any transition or animation that you add in a `prefers-reduced-motion` media query, and remove or shorten it in that query. A page that moves content on load should also keep the final state readable without the motion.

## Behaviour details

- The check trims and lowercases the attribute name before it matches the pattern. The attribute is written under the name the caller gave.
- Only the sink names in the policy table have a value check. Other attributes, including every `aria-*` attribute, pass on the name check alone.
- The DOM identifier policy rejects reserved names such as `window`, `document`, `location`, `self`, and `__smf`, along with `constructor` and `prototype`.
- A rejected pair never raises an error. The node is returned as it was before the call.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| An `aria-current` attribute is missing | The condition was false when the node was built | Check the condition, and assert the output in a test |
| An `onclick` attribute is missing from the host | Host attribute names beginning with `on` are denied | Bind the action with `data-smf-action` on a native `button` |
| An `href` is missing from a link | The value failed the URL policy, such as a `javascript:` value | Use a relative path or an `https` URL |
| A control cannot be reached by keyboard | The control is a `div` or `span` with an action attribute | Use a `button` or an `a` element |
| Keyboard users never reveal a deferred block | The focusable control sits outside the block | Put the control inside the block, since the interaction trigger listens on the block |
| A focus ring is missing on one control | The outline was removed to match a design | Restyle the indicator, and keep it visible under `focus-visible` |
| Two controls on one page are hard to tell apart | Both have the same generic name, such as "Edit" | Name each control for its object, such as "Edit order 1042" |

## Common mistakes

- **Using a `div` as a button.** The element is not focusable and has no role. Use `button`.
- **Fixing a heading level inside a component.** The level should come from the caller, so the outline stays correct on every page.
- **Trusting `attrIf` to report a problem.** A rejected attribute disappears silently. Test the output.
- **Assuming an `aria-*` value is checked.** Only the listed sinks have a value policy. Validate ARIA values in your own code.
- **Hiding a focus indicator to match a design.** Restyle the indicator, but keep it visible under `focus-visible`.
- **Ignoring the motion preference.** Add the media query in your own stylesheet, since the framework will not do it for you.
- **Using the same label for different controls.** Two buttons named "Edit" on one page give no way to tell them apart. Name each control for its own object, such as "Edit order 1042".

## Testing accessibility

Test the rendered output, since that is what a browser receives. A test can render a component, read the HTML, and assert the landmark, the label, the heading level, and the attributes it expects. Use `Component.html` to read a mounted component's markup, and assert the names that must be present, as well as the attributes that must be absent.

Run an automated audit in a browser as well. Automated tools find missing names, contrast failures, and invalid ARIA, but they do not judge whether a label reads well or whether the focus order makes sense. Complete the check with a keyboard pass through each page.

A keyboard pass is short and direct. Start at the top of the page, press Tab until the last control, and confirm that each focused element shows its indicator and that the order follows the reading order. Then open each dialog or deferred block that the page offers, and confirm that focus moves into it and returns to the control that opened it.

## Next steps

- [Security](security.md) explains the attribute, URL, and identifier policies that ARIA attributes pass through.
- [Templates](templates.md) covers the control-flow helpers and `attrIf` in more detail.
- [Components](components.md) shows how host elements and content projection are declared.
- [Directives](components/directives.md) covers `Directive.hostAttr` and other host behaviour.
- [Testing](testing.md) describes the test bed for rendering a component and reading its markup.
