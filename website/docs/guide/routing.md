---
title: Signal Routing
description: Nested route trees, typed path parameters, query strings, guards, resolvers, async navigation with cancellation, and route validation.
---

## What the router does

`PuduLangSmf.Web.Router` maps a URL to a branch of a route tree and keeps the result in reactive signals. The active path, the active parameters, the resolved data, and the page title are all signals, so a page that reads them updates when a navigation succeeds. A navigation either activates a new branch, is rejected by a guard, is redirected, or is cancelled by a newer navigation. Nothing activates until the whole branch has passed.

The route tree is ordinary data. `PuduLangSmf.Web.Route` defines each route, `PuduLangSmf.Web.RoutePath` matches URLs against patterns, and `PuduLangSmf.Web.Router` runs navigations. A router is created from an environment injector, a route table, and a starting URL.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import Std.Map as Map
import PuduLangSmf as Smf
import PuduLangSmf.Web.Route as Route
import PuduLangSmf.Web.Router as Router

let env = Smf.createEnvironment("app", [])

let routes = [
  Route.route("/", "Home", fn(_ctx: &Route.RouteContext) -> H.Node { H.h1().says("Home") }),
  Route.route("/users/:id<int>", "User", fn(ctx: &Route.RouteContext) -> H.Node {
    H.h1().says("User " + Map.getOr(&ctx.params, "id", ""))
  })
]

let router = Smf.createRouter(&env, routes, "/")
let page = Html.render(&Router.outlet(&router).html())
```

## Route definitions

`Route.route(path, title, render)` builds a route with no children, guards, resolvers, providers, or redirect. Override any field with struct spread.

```pudu
let admin = Route.Route {
  ..Route.route("/admin", "Admin", fn(ctx: &Route.RouteContext) -> H.Node { H.h1().says("Admin") }),
  canActivate: [Route.allowIf(fn(_ctx: &Route.RouteContext) -> Bool { isSignedIn() })]
}
```

The `title` is the document title for the route. `Router.activeTitle` returns the title of the deepest matched route that sets one, so a parent route with a title is overridden by a child route with a title.

## Path patterns

A pattern is split on `/`. Each segment is one of the following.

| Segment | Example | Matches |
| --- | --- | --- |
| Static text | `users` | Exactly that text. |
| Text parameter | `:name` or `:name<text>` | Any non-empty segment. |
| Slug parameter | `:repo<slug>` | Lowercase letters, digits, and inner hyphens. |
| Integer parameter | `:id<int>` | A canonical decimal integer, as described under [Parameter and query edge cases](#parameter-and-query-edge-cases). |
| Rest | `**` as the last segment | Every remaining URL segment, joined with `/`. |

Parameters are stored by name in `ctx.params`, read with `Map.getOr(&ctx.params, "id", "")`. Parameter values are percent-decoded. The rest segment is stored under the key `"**"`, still percent-encoded. `Route.intParam(ctx, "id")` parses an integer parameter and returns `Option[Int]`, and it accepts only the canonical integer form.

```pudu
let docs = Route.route("/files/**", "Files", fn(ctx: &Route.RouteContext) -> H.Node {
  H.p().says("Path: " + Map.getOr(&ctx.params, "**", ""))
})
```

A segment with an unknown kind, such as `:id<uuid>`, is malformed. A malformed segment never matches, and `Smf.validateRoutes` rejects the table.

## Specificity ranking

Sibling routes are tried from most specific to least specific. `RoutePath.ordered` compares the segments of two patterns from the left. The first segment that differs decides, and routes that tie keep their declaration order.

| Segment kind | Rank |
| --- | --- |
| Static text | 4 |
| `:name<int>` | 3 |
| `:name<slug>` | 2 |
| `:name` or `:name<text>` | 1 |
| End of pattern | -1 |
| Trailing `**` | -2 |

Because the end of a pattern ranks above a trailing `**`, an exact route beats a rest route with the same prefix. Consider four siblings:

```pudu
let users = [
  Route.route("/users/**", "Rest", restPage),
  Route.route("/users/:name", "Named", namedPage),
  Route.route("/users/:id<int>", "Numbered", numberedPage),
  Route.route("/users/new", "Create", createPage)
]
```

The URL `/users/new` matches `Create`, since a static segment outranks every parameter. `/users/42` matches `Numbered`, since an integer outranks text. `/users/ada` matches `Named`. `/users/ada/settings` matches `Rest`, since only the rest pattern consumes two segments.

> [!NOTE]
> A static segment outranks a parameter even when the parameter is declared first. Declaration order only breaks ties between routes whose segments rank the same.

## Nested routes and outlets

A route with `children` matches its own pattern and then one of its children against the remaining segments. Child patterns are relative, so they do not repeat the parent's prefix.

```pudu
let orgShell = fn(ctx: &Route.RouteContext) -> H.Node {
  H.section().holding([
    H.h1().says("Org " + Map.getOr(&ctx.params, "org", "")),
    ctx.outlet
  ])
}

let org = Route.Route {
  ..Route.route("/orgs/:org", "Organization", orgShell),
  children: [
    Route.route("/", "Overview", overviewPage),
    Route.route("/repos/:repo<slug>", "Repository", repoPage)
  ]
}
```

A parent renders around `ctx.outlet`, which holds the rendered child. `Router.outlet` draws the active branch from the leaf upward, and each level is wrapped in `<div data-smf-outlet="<pattern>">`. A parent route that has no matching child does not match at all. In the example above, `/orgs/acme` matches the child whose pattern is `/`.

Parameters from parent levels are merged into the child's `params`, so a repository page can read both `org` and `repo`. Data from parent resolvers is merged into `ctx.data` the same way.

### Lazy children

`Route.lazy` defers building the child table until the first time the route matches. The builder runs once, and its result is cached for every later navigation.

```pudu
let docs = Route.lazy("/docs", "Docs", orgShell, fn() -> Array[Route.Route] {
  [Route.route("/:page", "Page", docPage)]
})
```

`Route.childrenOf` returns the eager or lazy children, and `Route.isParent` reports whether a route routes into children. Lazy children are not built by `Smf.validateRoutes`, so validate the eager part of a table separately if it matters.

## Guards

Guards are functions of type `Route.Guard = fn(&Route.RouteContext) -> Route.Verdict`. Each guard returns a verdict that decides the navigation.

- **`canActivate`** runs for every level that is entered, before its resolvers. It is an `Array[Route.Guard]`.
- **`canDeactivate`** runs only for levels that are being left. It is an `Array[Route.Guard]`.

A guard that only checks a condition can be wrapped in `Route.allowIf(check)`, which returns `Allow` when the check holds and `Deny` otherwise. A `Deny` rejects the navigation with `GuardRejected("canActivate:<pattern>")` or `GuardRejected("canDeactivate:<pattern>")`, depending on the array that holds the guard.

```pudu
let editor = Route.Route {
  ..Route.route("/edit", "Edit", editPage),
  canDeactivate: [Route.allowIf(fn(ctx: &Route.RouteContext) -> Bool { !hasUnsavedChanges(ctx) })]
}
```

### Guard verdicts

`Route.Verdict` has three cases.

| Verdict | Effect |
| --- | --- |
| `Allow` | The guard passes, and the next guard in the array runs. |
| `Deny` | The navigation is rejected with `GuardRejected("canActivate:<path>")` or `GuardRejected("canDeactivate:<path>")`. |
| `RedirectTo(target)` | The same navigation continues to `target`. |

Guards run in order, and the first verdict other than `Allow` decides the navigation. A guard that needs a different destination, such as a sign-in page, returns `RedirectTo` instead of `Deny`. `Route.redirectUnless(check, target)` is the shorter form of that pattern: it returns `Allow` when the check holds and `RedirectTo(target)` otherwise.

```pudu
let signedIn = fn(ctx: &Route.RouteContext) -> Bool { Result.isOk(Injector.inject(&ctx.injector, &sessionTok)) }

Route.Route {
  ..Route.route("/account", "Account", accountPage),
  canActivate: [Route.redirectUnless(signedIn, "/login")]
}
```

A redirect target follows the same rules as a redirect route. The target must pass the safe-path check, or the navigation is rejected with `GuardRejected("unsafe-url:<target>")`. Each guard redirect counts toward `Limits.MAX_REDIRECTS`, and exceeding it reports `GuardRejected("redirect-loop:<target>")`. When the target is reached, the outcome is `Redirected(finalUrl)`.

> [!WARNING]
> A `canDeactivate` guard that redirects runs again during the diverted navigation, because the route it guards is still active. A leave guard that always redirects therefore ends in `redirect-loop`. Redirect once, for example to a confirmation page, and let the confirmed navigation pass. Or return `Deny` when the navigation should not continue.

`canDeactivate` is checked against the levels that the navigation changes. Moving between two children of the same parent leaves only the child, so the parent's guard does not run. The initial navigation, which happens in `Smf.createRouter`, skips `canDeactivate` because nothing is being left.

A leave guard can see where the navigation is going. `ctx.destination` holds the URL the navigation is heading to, query included, while the guards run. It is empty in the context of an entered level and once the route is active. A guard that keeps unsaved work can compare the destination with the current path before it decides:

```pudu
let leavingToLogin = fn(ctx: &Route.RouteContext) -> Bool { ctx.destination == "/login" }
```

A leave guard that answers `RedirectTo` still counts toward `Limits.MAX_REDIRECTS`, as described above.

## Resolvers

A resolver loads one named value before its level activates. A resolver returns `Result[Str, Str]`. `Ok(value)` stores the value in `ctx.data` under its name, and it is visible to the level's render function and to the levels below it.

```pudu
let profile = Route.Route {
  ..Route.route("/users/:id<int>", "Profile", profilePage),
  resolvers: [
    ("bio", fn(ctx: &Route.RouteContext) -> Result[Str, Str] {
      Ok("bio-" + Map.getOr(&ctx.params, "id", ""))
    })
  ]
}
```

A resolver that cannot load its value returns `Err(reason)`. The navigation stops, and the outcome is `ResolveFailed(path, reason)`, where `path` is the pattern of the route whose resolver failed. Levels entered earlier in that navigation are torn down, and the active route and its data stay as they were.

```pudu
let loader = fn(ctx: &Route.RouteContext) -> Result[Str, Str] {
  match fetchBio(Map.getOr(&ctx.params, "id", "")) {
    case Some(text) => Ok(text)
    case None => Err("bio-unavailable")
  }
}
```

When a level has two or more resolvers, they run concurrently through `Concurrent.mapBounded`. Every resolver receives the same snapshot of the route context taken before the resolvers start. Once all of them finish, the first `Err` in declaration order is reported. A resolver thread that fails before returning reports `ResolveFailed(path, "resolver-failed")`.

## Typed route data

A resolver stores text only. A typed loader stores any value, such as a record, and the page reads it back with its type intact. A loader has the type `Route.Loader[T] = fn(&RouteContext) -> Result[T, Str]`, and `Route.Resolver` is the same as `Loader[Str]`. A route lists its loaders in `provides: Array[Route.DataBinding]`, one `Route.resolveTo(&token, loader)` entry for each value.

```pudu
type User = { id: Int, name: Str }

let userTok = Token.create[User]("route.user", "User")

fn loadUser(ctx: &Route.RouteContext) -> Result[User, Str] {
  match Route.intParam(ctx, "id") {
    case Some(id) => Ok(User{id: id, name: "ada"})
    case None => Err("no such user")
  }
}

Route.Route {
  ..Route.route("/users/:id<int>", "User", userShell),
  provides: [Route.resolveTo(&userTok, loadUser)],
  children: [Route.route("/profile", "Profile", fn(ctx: &Route.RouteContext) -> H.Node {
    match Injector.inject(&ctx.injector, &userTok) {
      case Ok(user) => H.p().says(user.name)
      case Err(err) => H.p().says(Diagnostics.describe(&err))
    }
  })]
}
```

The loaders run after the guards and the text resolvers have passed. When there are two or more, they run concurrently. Each value is bound to its `InjectionToken[T]` in a data injector named `route-data:<path>`, created under the route injector of that level. The page, the route's leave guards, and every child route read the value with `Injector.inject(&ctx.injector, &token)`, and the type is checked from the loader to the reader.

A failing loader stops the navigation with `ResolveFailed(path, reason)`. When several loaders fail, the reported reason is the first failure in declaration order. Leaving the level destroys its route injector, which releases the data. Reading through an injector that was held after the level was left returns `Destroyed`. A route without `provides` gets no extra injector.

Use text resolvers only for values that are text, and use typed data for records.

## Redirects

`Route.redirect(path, target)` creates a route that does not render. The navigation follows the target instead, and the outcome reports the final URL.

```pudu
let legacy = Route.redirect("/legacy", "/users/42?tab=billing")
```

A redirect target is checked by `Security.isSafeRoutePath`, and a route that redirects to itself is rejected by validation. A navigation follows at most `Limits.MAX_REDIRECTS` (10) redirects and then reports `GuardRejected("redirect-loop:<url>")`.

## Query strings

The query string is split off before matching. `RoutePath.splitQuery` reads at most `Limits.MAX_QUERY_PAIRS` (64) pairs. The query map is available as `ctx.query`, with percent-decoded values and the first value of each repeated key.

```pudu
let tab = Map.getOr(&ctx.query, "tab", "overview")
```

## Parameter and query edge cases

Matching compares the decoded text of each segment, so `/users/%37` reaches `/users/:id<int>` with `id` set to `7`. The rules below decide which spellings a route accepts.

- **Integers have one spelling.** `:id<int>` and `Route.intParam` accept only the canonical decimal form: an optional `-`, no leading zeros, no `+`, no `-0`, and a value within the 64-bit range. `/users/+7`, `/users/007`, `/users/-0`, and an out-of-range number do not match `:id<int>`. They fall through to a looser sibling such as `/users/:name`, or to no route. Each record then has one URL under the typed route, so caches and per-URL checks see one key for it.
- **Decoding works one segment at a time.** An encoded `%2F` decodes inside one segment and never splits it. In a path, `+` stays a literal plus sign. In a query value, `+` is read as a space.
- **The rest segment stays encoded.** A trailing `**` binds the remaining segments as written, joined with `/`, so a decoded slash in the tail never reads as a separator. Where you need the decoded text, pass the part to `Std.Url.decodeSegment`.
- **Fragments never reach matching.** Everything after `#` is dropped before the query is read.
- **The query starts at the first `?`.** A later `?` belongs to the value. Each pair splits at its first `=`, so `token=abc==` keeps `abc==`. A key with no `=` holds empty text, and an empty key is skipped.
- **The first value wins.** For `?tab=a&tab=b`, `ctx.query` holds `a`. A later duplicate cannot replace a value that a guard already checked. Repeats and empty keys count toward the 64-pair limit.
- **Parameter names are identifiers.** A name starts with a letter or `_` and continues with letters, digits, or `_`. `:**`, `::id`, `:2id`, and `:a-b` are malformed. A typed segment must have the exact shape `:name<kind>`, so `:id<int>>`, `:id<int>x`, and `:<int>` are malformed too.
- **A name cannot be bound twice on one path.** A pattern such as `/a/:id/:id`, or a child that reuses a name its parent binds, is rejected with `SMF_ROUTE_SHADOWED_PARAM` (`SMF0305`). Sibling routes may reuse a name, because only one of them can match a URL.

`Route.queryInt(ctx, name)` reads a query value under the same integer rule as `intParam`. It returns `None` when the key is absent or the value is not canonical.

Three more readers, all added in 0.1.2, check a value against a kind rather than converting it:

| Reader | Returns | Reads |
| --- | --- | --- |
| `Route.kindParam(ctx, name, kind)` | `Option[Str]` | A parameter, returned only when its value has the shape of `kind`, the same rule a typed `:name<kind>` segment uses. |
| `Route.kindQuery(ctx, name, kind)` | `Option[Str]` | A query value under the same shape rule. |
| `Route.queryFlag(ctx, name)` | `Option[Bool]` | A flag. `?name`, `name=1`, and `name=true` give `Some(true)`, and `name=0` and `name=false` give `Some(false)`. Any other value gives `None`. Spellings are case-sensitive. |

```pudu
let search = Route.route("/search", "Search", fn(ctx: &Route.RouteContext) -> H.Node {
  match Route.queryInt(ctx, "page") {
    case Some(_) => H.p().says("Showing the requested page")
    case None => H.p().says("Showing the first page")
  }
})
```

## Navigation outcomes

`Router.navigate` returns a `NavOutcome`. Each failed outcome has a numbered code, which `Web.NavFault.of(&outcome)` returns. Successful and cancelled outcomes have no code.

| Outcome | Code | Meaning |
| --- | --- | --- |
| `Navigated(url)` | none | The branch activated at `url`. |
| `Redirected(url)` | none | A redirect route or a guard `RedirectTo` sent the navigation to `url`, which activated. |
| `GuardRejected(reason)` | `SMF0310`, `SMF0311`, or `SMF0312` | A guard or safety check stopped the navigation. The reason names the cause, such as `canActivate:/admin`. A `redirect-loop:...` reason is `SMF0311`, and an `unsafe-url:...` reason is `SMF0312`. |
| `ResolveFailed(path, reason)` | `SMF0314` | A resolver returned `Err(reason)` for the route at `path`, or its thread failed with `resolver-failed`. |
| `NotFound(path)` | `SMF0313` | No route matched the path. |
| `Cancelled(url)` | none | The navigation was superseded or aborted before it activated. |

A `GuardRejected("navigation-failed")` outcome, which a failed navigation thread reports, has the code `SMF0315`. See the [error reference](../errors/index.md) for each code's cause and fix.

Rejected, failed, and cancelled navigations leave the current branch in place, so the page keeps showing what it showed before.

## Async navigation and cancellation

`Router.navigate` runs on the calling thread and returns when the outcome is known. Slow guards or resolvers then block the caller, so use `Router.navigateAsync` when the caller must stay responsive.

```pudu
let pending = Router.navigateAsync(&router, "/reports/q4")

let outcome = Router.awaitNavigation(&pending)
```

`navigateAsync` returns a `Navigation` handle with a `stop` token and an `outcome` future. `awaitNavigation` blocks until the outcome settles. If the navigation thread fails, the outcome is `GuardRejected("navigation-failed")`.

Only one navigation can activate at a time. Starting a new navigation fires the stop token of the one in flight with the reason `superseded`, and that older navigation settles as `Cancelled`. `Router.cancelNavigation` fires the token with the reason `aborted`. A navigation that has already activated is not affected by cancellation.

```pudu
let slow = Router.navigateAsync(&router, "/slow")
let fast = Router.navigate(&router, "/fast")

let slowOutcome = Router.awaitNavigation(&slow)
```

Inside a resolver or a render function, check `Cancel.stopped(&ctx.stop)` before doing expensive work. `ctx.stop` fires when the navigation is superseded or cancelled, or when the route is left.

## Route injectors and lifecycle

Each activated level gets a child injector under the level above it. Its providers come from `Route.providers`, and the injector is available as `ctx.injector`. The injector lives as long as the level is active, so a service registered by a route is reused by its render function, its guards, and its children.

```pudu
import PuduLangSmf.Di.Injector as Injector

let roleTok = Smf.token[Str]("route.role", "Route Role")

let account = Route.Route {
  ..Route.route("/account", "Account", accountPage),
  providers: [Injector.useValue(&roleTok, "member")]
}
```

When a level is left, its stop token fires with the reason `deactivated`, and its injector is destroyed. Shared levels, where the pattern and parameters match, are kept and not re-entered. `Router.dispose` releases every active level when the router is discarded.

## Reactive state

The router keeps `currentPath`, `activeParams`, and `activeData` as writable signals, and `Router.activeTitle(&router)` returns a computed title. A page that reads these updates when a navigation succeeds, and stays on the previous branch when one is rejected or cancelled.

## Validating a route table

`Smf.validateRoutes` checks the eager route tree before it is mounted. It reports six groups of failures, each with a stable mnemonic code and a numbered code.

| Check | Code | Number | Failure |
| --- | --- | --- | --- |
| Paths | `SMF_ROUTE_PATH` | `SMF0300` | A path is unsafe or is not a safe in-app route path. |
| Patterns | `SMF_ROUTE_PARAM` | `SMF0301` | A parameter kind is unknown, a parameter name is not an identifier, or `**` appears before the last segment. |
| Redirects | `SMF_ROUTE_REDIRECT` | `SMF0302` | A redirect target is unsafe or points at its own route. |
| Duplicates | `SMF_ROUTE_DUPLICATE` | `SMF0303` | Two siblings share the same pattern. |
| Depth | `SMF_ROUTE_DEPTH` | `SMF0304` | The tree nests deeper than `Limits.MAX_ROUTE_DEPTH` (16). |
| Shadowing | `SMF_ROUTE_SHADOWED_PARAM` | `SMF0305` | A parameter name is bound twice along one route path. |

```pudu
let check = Smf.validateRoutes(&routes)

if !check.isValid {
  // report the failures listed in check
}
```

## Worked example

This example builds a small application with a shell, an organization section with a typed repository parameter, a guarded editor, and a redirect from an old address.

```pudu
import Std.Html.Build as H
import Std.Html as Html
import Std.Map as Map
import PuduLangSmf as Smf
import PuduLangSmf.Web.Route as Route
import PuduLangSmf.Web.Router as Router

fn shell(ctx: &Route.RouteContext) -> H.Node {
  H.main().holding([H.nav().says("Menu"), ctx.outlet])
}

fn repoPage(ctx: &Route.RouteContext) -> H.Node {
  let org = Map.getOr(&ctx.params, "org", "")
  let repo = Map.getOr(&ctx.params, "repo", "")

  H.article().says(org + "/" + repo)
}

let routes = [
  Route.route("/", "Home", fn(_ctx: &Route.RouteContext) -> H.Node { H.h1().says("Home") }),
  Route.redirect("/legacy", "/orgs/acme/overview"),
  Route.Route {
    ..Route.route("/orgs/:org", "Organization", shell),
    children: [
      Route.route("/overview", "Overview", fn(_ctx: &Route.RouteContext) -> H.Node { H.p().says("Overview") }),
      Route.route("/repos/:repo<slug>", "Repository", repoPage)
    ]
  }
]

let env = Smf.createEnvironment("workspace", [])
let router = Smf.createRouter(&env, routes, "/orgs/acme/repos/core")
let legacy = Router.navigate(&router, "/legacy")
```

After the initial navigation, `legacy` is `Redirected("/orgs/acme/overview")`, and the outlet shows the overview page inside the organization shell.

## Common mistakes

- **Building child patterns with the parent prefix.** Children are matched after the parent. Write `/repos/:repo<slug>` under `/orgs/:org`, not `/orgs/:org/repos/...`.
- **Expecting a parent to match alone.** A parent with children matches only when one of its children also matches.
- **Reading an integer parameter as text.** Use `Route.intParam(ctx, "id")` to get an `Option[Int]`. The raw parameter is always a string.
- **Putting `**` before the end.** A rest segment must be last. `Smf.validateRoutes` rejects anything else.
- **Relying on `canDeactivate` for the first load.** It does not run on the initial navigation, because nothing is being left.
- **Mutating state in a guard.** Guards and resolvers should only read. A navigation can be superseded or rejected after they run.
- **Ignoring `Cancelled`.** A navigation superseded by a newer one returns `Cancelled`. Treat it as "a newer navigation won", not as an error.

## Functions and types

| Name | Module | Purpose |
| --- | --- | --- |
| `Route.route` | `Web.Route` | Creates a route with a path, title, and render function. |
| `Route.redirect` | `Web.Route` | Creates a route that sends the navigation to another URL. |
| `Route.lazy` | `Web.Route` | Creates a parent whose children are built on first match. |
| `Route.childrenOf` | `Web.Route` | Returns the eager or lazily built children. |
| `Route.isParent` | `Web.Route` | Reports whether a route has children. |
| `Route.intParam` | `Web.Route` | Reads an integer parameter as `Option[Int]`. |
| `Route.queryInt` | `Web.Route` | Reads a query value as `Option[Int]` under the same canonical rule. |
| `Kind.canonicalInt` | `Core.Kind` | Reads one canonical integer; the rule behind `:id<int>`, `intParam`, and `queryInt`. |
| `RoutePath.splitQuery` | `Web.RoutePath` | Separates the path from the query map. |
| `RoutePath.segmentsOf` | `Web.RoutePath` | Splits a path or pattern into its segments. |
| `RoutePath.parseSegment` | `Web.RoutePath` | Parses one pattern segment into static, parameter, rest, or malformed. |
| `RoutePath.ordered` | `Web.RoutePath` | Sorts sibling routes from most to least specific. |
| `RoutePath.matchTree` | `Web.RoutePath` | Matches a path against a route tree and returns the levels. |
| `Smf.createRouter` | root facade | Creates a router at a starting URL. |
| `Router.navigate` | `Web.Router` | Navigates on the calling thread. |
| `Router.navigateAsync` | `Web.Router` | Navigates on a background thread and returns a handle. |
| `Router.awaitNavigation` | `Web.Router` | Waits for a navigation handle to settle. |
| `Router.cancelNavigation` | `Web.Router` | Aborts a navigation that has not activated. |
| `Router.activeTitle` | `Web.Router` | Returns a computed title for the active branch. |
| `Router.outlet` | `Web.Router` | Renders the active branch, leaf first. |
| `Router.dispose` | `Web.Router` | Releases every active level. |
| `RouteCheck.validateRoutes` | `Web.RouteCheck` | Validates the eager route tree. |
| `Smf.validateRoutes` | root facade | Facade entry point for `RouteCheck.validateRoutes`. |

## Next steps

- [Components](components.md) for the host components that render route views.
- [Templates](templates.md) for the helpers used inside route render functions.
- [Security](security.md) for how route paths and redirects are checked.
- [Performance](performance.md) for the cost of route activation and reactive reads.
