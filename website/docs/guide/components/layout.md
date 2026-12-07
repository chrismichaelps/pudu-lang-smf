---
title: AppLayout & Programmatic Rendering
description: Rendering full documents and workspace shells with PuduLangSmf.Web.AppLayout and programmatic component mounting.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Rendering](../rendering.md).

An application has chrome that every page shares, such as the brand, the navigation, a skip link, and a footer. `AppLayout` holds that chrome in one configuration value, so you define it once and reuse it across every page. This page covers the shell configuration, the two page modes that render it, and how mounted components are placed inside those pages.

Layout code is the last step in a render. You mount components, build the page content from their nodes, and hand the result to a page function that returns a full HTML document as text.

## The shell configuration

An `AppShell` describes the application-wide chrome. It is built with `AppLayout.shell`, which takes the brand text, the brand link, the navigation list, and the footer text.

```pudu
let shell = AppLayout.shell(
  "SMF App",
  "/",
  [
    AppLayout.NavItem{href: "/", label: "Overview"},
    AppLayout.NavItem{href: "/state", label: "State"}
  ],
  "Built with Pudu"
)
```

Each `AppLayout.NavItem` is a record with an `href` and a `label`. The `href` is sanitized before it is rendered, so an unsafe URL is replaced with a safe one rather than emitted as is. The `label` is visible text and must not be empty.

`shell` returns a shell with no extra stylesheet. To add styles, set the `extraStyles` field to `Some(sheet)` where `sheet` is a `Std.Web.Style` sheet. The extra sheet is rendered after the base styles, so its rules can override them.

| Field | Type | Purpose |
| --- | --- | --- |
| `appName` | `Str` | Brand text in the masthead |
| `brandHref` | `Str` | Brand link target, sanitized |
| `nav` | `Array[NavItem]` | Masthead links |
| `extraStyles` | `Option[S.Sheet]` | Optional stylesheet appended after the base styles |
| `footerText` | `Str` | Small text in the footer, document mode only |

## Validating the shell

Validate a shell before using it. `Smf.validateShell` runs the shell through `PuduLangValidator` and returns a result that lists every violation, not just the first one.

```pudu
let result = Smf.validateShell(&shell)
```

The checks cover three rules. The `appName` must not be empty after trimming. The `brandHref` must be a safe URL. Every nav item must have a non-empty label and a safe `href`. A shell that fails any rule is reported with the matching code, such as `SMF_SHELL_NAME` or `SMF_SHELL_NAV`.

> [!TIP]
> Validate the shell once at startup and fail fast when it is invalid. A bad navigation link is easier to find at boot than on a rendered page.

## Document and workspace pages

Two page functions render the shell. They share the same head, styles, hydration payload, and bridge script. They differ in their chrome and in the class on the main region.

| Function | Body class | Main region | Footer |
| --- | --- | --- | --- |
| `Smf.appPage(...)` | none | `<main id="content" class="shell">` | included |
| `Smf.appWorkspace(...)` | `workspace-page` | `<main id="content" class="workspace-shell">` | omitted |

`Smf.appPage` renders a standard scrollable document. It includes the masthead, a skip link, the main content, and the footer. The current navigation item carries `aria-current="page"`, which is set by comparing each item's `href` with the active path.

`Smf.appWorkspace` renders a full-viewport application. It keeps the masthead and the skip link, but it has no footer, so the workspace can use the full window height for an editor, a dashboard, or an inspector.

```pudu
let page = Smf.appPage(
  &shell,
  "Home",
  "SMF app page",
  "/",
  &env,
  &[],
  H.p().says("Welcome")
)

let workspace = Smf.appWorkspace(
  &shell,
  "Workspace",
  "Tool",
  "/state",
  &env,
  &[],
  H.p().says("Tool")
)
```

Both functions return the complete HTML document as a `Str`. The `title` and `description` arguments become the document's `<title>` and its meta description. The `activePath` argument selects the navigation item that is marked current.

The `env` argument is the injector that owns the hydration runtime. The `&[]` argument is the list of signals to serialize into the page's hydration payload. Pass signals there when the browser needs their starting values. An empty list is valid for a page with no reactive state.

## Mounting components into a page

A page's content is an `H.Node`. To place a component in it, mount the component and use its `node` field. The mounted component is created under the environment, so it has its own host injector and its own `DestroyRef`.

```pudu
let mounted = Smf.mountComponent(&env, &panelSpec, mapOf([
  ("header", H.h2().says("Billing Summary")),
  ("default", H.p().says("All invoices are paid."))
]))

let page = Smf.appPage(&shell, "Billing", "Invoices", "/billing", &env, &[], mounted.node)
```

The page does not need to know anything about the component. It receives a node and places it inside the `<main>` region. When the page is no longer needed, destroy the component so its hooks run.

```pudu
Component.destroy(&mounted)
```

## Choosing components at runtime

A `Component.Spec` is a value, so you can choose and mount a component at runtime. This is useful for a route outlet or a modal host that decides what to show from application state.

```pudu
fn outletSpec(route: Str) -> Component.Spec {
  if route == "/state" {
    stateSpec
  } else {
    overviewSpec
  }
}

let spec = outletSpec(currentPath)
let mounted = Smf.mountComponent(&env, &spec, mapOf([]))
```

Each call to `Smf.mountComponent` creates a fresh instance with its own injector and `DestroyRef`. When the route changes, destroy the previous instance before mounting the next one, so the old component's hooks run and its providers are released.

> [!NOTE]
> `Smf.mountComponent` does not destroy the previous instance for you. A route outlet should keep the last `ComponentRef` and call `Component.destroy` on it before mounting the replacement.

## Banners inside a page

`AppLayout.banner` renders a page header with a label, a heading, and an optional lead paragraph. The lead is omitted when the string is empty. The `variant` argument adds a modifier class to the banner, and `extra` holds any nodes to append after the lead.

```pudu
let header = AppLayout.banner("", "Billing", "Invoices", "Every invoice for this account.", [])
```

Use the banner as the first node of the page content. It fits both page modes, so the same header works in a document and in a workspace.

## How it works

`AppLayout.shell` stores the chrome as plain data. It records the brand text, the brand link, the navigation items, the footer text, and an optional stylesheet. Nothing is rendered when the shell is built. Each page function receives the shell by reference and renders it on demand.

A page function builds the masthead first. For each navigation item it sanitizes the `href` with `Security.sanitizeUrl`, so an unsafe value is replaced before it reaches the markup. It compares the sanitized item's `href` with `activePath`, and the matching item receives `aria-current="page"`. The brand link is sanitized the same way. The main content node is then placed in the `main` region. For a document page the footer is added after it, and for a workspace page the footer is omitted.

The head comes next. The page sets the `title` and the meta description from its arguments, adds the base styles, and then appends the shell's `extraStyles` sheet when one is set, so those rules come after the base rules. The hydration payload is written from the `entries` list, which holds the signals the browser needs. An empty list produces a payload with no signal entries. Finally the document tree is rendered to text, and the page function returns that string.

The example below builds a shell, validates it, renders a document page with a mounted component, and renders a workspace page. The validation example uses an intentionally invalid shell, which is the case the layout validator is designed to report.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.AppLayout as AppLayout
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let shell = AppLayout.shell("SMF App", "/", [
  AppLayout.NavItem{href: "/", label: "Home"},
  AppLayout.NavItem{href: "/state", label: "State"}
], "Built with Pudu")

let cardSpec = Component.define("app-card", fn(_ctx: &Component.Context) -> H.Node { H.p().says("Card") })
let env = Smf.createEnvironment("site", [])
let card = Smf.mountComponent(&env, &cardSpec, mapOf([
  ("default", H.p().says("Projected body"))
]))

let pageHtml = Smf.appPage(&shell, "Home", "SMF app page", "/", &env, &[], card.node)
let wsHtml = Smf.appWorkspace(&shell, "Workspace", "Tool", "/state", &env, &[], H.p().says("Tool"))
Component.destroy(&card)

let badShell = AppLayout.shell("", "javascript:alert(1)", [AppLayout.NavItem{href: "/", label: ""}], "Footer")
let report = Smf.validateShell(&badShell)
```

`pageHtml` has the footer and marks the `/` link as current. `wsHtml` marks the `/state` link as current, but it has no footer and its main region carries the `workspace-shell` class. `report` is not valid, and it names three problems: the empty app name, the unsafe brand link, and the nav item with an empty label. The validator reports each failing rule with its code, so one run shows every problem.

## Behaviour details

- `AppLayout.shell` starts with no extra stylesheet. Set `extraStyles` to `Some(sheet)` after building the shell when a page needs more rules.
- The `activePath` argument is compared with the sanitized `href`, so both must use the same path string. A trailing slash that differs from the nav entry leaves no item marked current.
- `Smf.appPage` and `Smf.appWorkspace` both emit the hydration payload. Only the chrome differs between them.
- `AppLayout.banner` adds the variant as a second class on the header, after the `hero-banner` class. An empty variant leaves only `hero-banner`.
- The banner's `lead` paragraph is omitted when the string is empty, and the `extra` nodes are always appended after it.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| No navigation item is marked current | `activePath` does not equal the nav item's `href` | Pass the same path string the nav item uses |
| The brand link points to `/` when another target was set | The brand `href` failed the URL policy and was replaced | Use a relative path or an `https` URL, and run `Smf.validateShell` |
| A nav link goes to an unexpected place | The item's `href` failed the URL policy and was replaced by the sanitizer | Use a relative path or an `https` URL, and read the `SMF_SHELL_NAV` failure |
| The page has no footer | The page was rendered with `Smf.appWorkspace`, which omits the footer by design | Use `Smf.appPage` when the footer must appear |
| Extra styles do not override base styles | The sheet was not set on `extraStyles`, or the rules have less specificity than the base rules | Set `extraStyles` to `Some(sheet)` and use layers or stronger selectors |
| Validation reports `SMF_SHELL_NAME` | The app name is empty or whitespace | Pass a non-empty name to `AppLayout.shell` |

## Common mistakes

| Mistake | Effect | Fix |
| --- | --- | --- |
| Passing an unsafe URL as `brandHref` or `href` | The link is sanitized, so it may not point where you expect | Validate the shell and use safe URLs |
| Leaving `activePath` out of step with the nav `href` | No item is marked `aria-current` | Pass the same path string the nav item uses |
| Expecting a footer in a workspace | The footer is omitted by design | Use `appPage` when the footer matters |
| Mounting a new component without destroying the old one | Old hooks keep running | Keep the `ComponentRef` and destroy it before replacing it |
| Putting full page markup inside `content` | The page is wrapped twice | Pass only the main content node |
| Forgetting the hydration list | Browser-side signals start without their server values | Pass each signal in the `entries` array |

## Functions used in this guide

| Function | Purpose |
| --- | --- |
| `AppLayout.shell(name, brandHref, nav, footerText)` | Builds the application shell configuration |
| `AppLayout.NavItem{href, label}` | Describes one masthead link |
| `Smf.validateShell(&shell)` | Validates the shell and lists every violation |
| `Smf.appPage(&shell, title, description, activePath, &env, &entries, content)` | Renders a document page with footer |
| `Smf.appWorkspace(&shell, title, description, activePath, &env, &entries, content)` | Renders a workspace page without footer |
| `Smf.mountComponent(&env, &spec, slots)` | Mounts a component for placement in a page |
| `Component.destroy(&mounted)` | Destroys a mounted component |
| `AppLayout.banner(variant, label, title, lead, extra)` | Renders a page header |

## Next steps

- [Lifecycle and teardown](lifecycle.md) explains the hooks that run when a page's components mount and unmount.
- [Host elements and scoped injectors](host-elements.md) covers the injector each mounted component receives.
- [Content projection](content-projection.md) shows how to pass content into a component before it is placed in a page.
- [Routing](../routing.md) describes the router that decides which page to render.
- [Components](../components.md) gives the overview of the component model.
