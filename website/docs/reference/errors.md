---
title: Error Encyclopedia
description: Every structured error variant, validation code, and runtime guard that SMF reports, with its cause and fix.
---

## Dependency injection (`DiError`)

`Injector.inject` returns `Result[T, DiError]`. `Injector.injectOptional` returns `Option[T]` and never reports a `DiError`.

| Variant | Cause | Fix |
| --- | --- | --- |
| `NotFound(tokenId)` | No provider for the token exists in the injector or any ancestor. | Add a provider to the environment or to an ancestor layer, or read the token with `Injector.injectOptional` when absence is expected. |
| `Cycle(path)` | Resolution loops back on itself. The path lists the tokens in order, such as `["a", "b", "a"]`. This covers `Injector.useExisting` alias loops and factories that inject a token leading back to themselves. The whole top-level request fails, and no factory in it keeps the value it built. | Point each alias at a token that has a value or factory provider, and break any factory loop. A fallback inside the loop never reaches the caller. |
| `Destroyed(injectorName)` | A lookup was made from an injector after `Injector.destroy` ran on it or on an ancestor. | Stop resolving from torn-down injectors, or check `DestroyRef.isDestroyed` before reuse. |

`Diagnostics.describe(&err)`, from `PuduLangSmf.Di.Diagnostics`, renders a `DiError` as text. The codes below are constants in `PuduLangSmf.Constants.Codes`.

| Code | Variant | Rendered text |
| --- | --- | --- |
| `SMF_DI_NOT_FOUND` (`Codes.DI_NOT_FOUND`) | `NotFound(tokenId)` | `SMF_DI_NOT_FOUND: <id>` |
| `SMF_DI_CYCLE` (`Codes.DI_CYCLE`) | `Cycle(path)` | `SMF_DI_CYCLE: a -> b -> a` |
| `SMF_DI_DESTROYED` (`Codes.DI_DESTROYED`) | `Destroyed(injectorName)` | `SMF_DI_DESTROYED: <injector name>` |

## Service layers (`LayerError`)

`Layer.build`, `Smf.buildLayer`, and `Smf.validateLayer` report these variants.

| Variant | Cause | Fix |
| --- | --- | --- |
| `MissingRequirement(serviceId, missingId)` | `serviceId` lists `missingId` in its requirements, but no layer in the graph provides it. | Combine the provider layer with `Layer.provide` or `Layer.provideMerge`, or add the missing layer to the graph. |
| `CyclicLayer(tokenId)` | Two or more layers depend on each other, so no build order exists. | Move the shared value into a lower layer that both depend on. |

## Validation codes

The validators in `PuduLangSmf` return a `ValidationResult`. Each failed rule carries one of the codes below. Check `isValid` first, then read the failures to find the code.

### URL, route, and attribute checks (`Core.Security`)

`Smf.inspectSecurity` and `Security.inspect` run one of seven policy contexts. Each context has two rules. The `_DENIED` rule rejects a raw value that is too long or matches the denylist. The `_INVALID` rule rejects a trimmed value that is empty or that fails the allowlist. The pipeline stops at the first failure.

| Context | Code prefix | Accepts | Fix |
| --- | --- | --- | --- |
| `UrlContext` | `SMF_URL` | Same-app paths, fragments, queries, `mailto:`, `tel:`, and `http` or `https` URLs without userinfo. | Use an allowed scheme and remove control characters and backslashes. |
| `RouteContext` | `SMF_ROUTE` | A path that starts with one slash and contains no `..` segment or encoded slash. | Use an in-app path such as `/cart`. |
| `HttpTargetContext` | `SMF_HTTP` | An `http` or `https` URL or an in-app path. Metadata hosts and loopback IPv6 are denied. | Point the request at a public host, or at an in-app path. |
| `SelectorContext` | `SMF_SELECTOR` | A lowercase tag name that starts with a letter and is not a denied element. | Use a custom element name such as `app-cart`. |
| `StyleContext` | `SMF_STYLE` | An inline style with no tabs, newlines, `expression(`, `@import`, `behavior:`, `-moz-binding`, or script schemes. | Move styles into a stylesheet or a `Std.Web.Style` rule. |
| `AttrNameContext` | `SMF_ATTR` | A lowercase attribute name. `on*`, `srcdoc`, `formaction`, `xmlns`, and similar names are denied. | Use a `data-` or standard attribute name that does not run code. |
| `DomIdContext` | `SMF_DOM_ID` | Letters, digits, `_`, `:`, and `-`. Names such as `window`, `document`, `__proto__`, and `constructor` are denied. | Choose an identifier with a prefix, such as `app-cart`. |

### Route tree checks (`Web.RouteCheck`)

`Smf.validateRoutes` checks only the eagerly declared routes. Lazy children are not built during validation, so they are not checked.

| Code | Cause | Fix |
| --- | --- | --- |
| `SMF_ROUTE_PATH` | A route path is neither `**` nor a safe in-app route path. | Use a path that passes `SMF_ROUTE`. |
| `SMF_ROUTE_PARAM` | A segment uses an unknown parameter kind, or a `**` segment is not the last segment. | Use `:name`, `:name<int>`, `:name<slug>`, or `:name<text>`, and put `**` last. |
| `SMF_ROUTE_REDIRECT` | A redirect target is not a safe route path, or it points at its own route. | Redirect to a different in-app path. |
| `SMF_ROUTE_DUPLICATE` | Two routes under the same parent share one path pattern. | Rename one pattern or merge the two routes. |
| `SMF_ROUTE_DEPTH` | Eager nesting is deeper than `Limits.MAX_ROUTE_DEPTH` (16). | Flatten the tree or make the deepest level lazy. |

### Service layer checks (`Di.Layer`)

`Smf.validateLayer` reports these codes. They mirror the `LayerError` variants.

| Code | Cause | Fix |
| --- | --- | --- |
| `SMF_LAYER_TOKEN` | A node has an empty token ID. | Create each token with a non-empty `id`. |
| `SMF_LAYER_REQUIREMENTS` | A requirement has no provider in the graph. | Provide the missing token. |
| `SMF_LAYER_ACYCLIC` | The dependency graph contains a cycle. | Break the cycle as described for `CyclicLayer`. |

### Component, shell, and deferred block checks

| Code | Validator | Cause | Fix |
| --- | --- | --- | --- |
| `SMF_COMP_SELECTOR` | `Smf.validateComponent` | The selector is disallowed or malformed. | Use a lowercase custom element name that does not match a denied tag. |
| `SMF_COMP_HOST_ATTR` | `Smf.validateComponent` | A host attribute is unsafe or carries an unsafe URL. | Remove the attribute or use a safe value. |
| `SMF_SHELL_NAME` | `Smf.validateShell` | `appName` is empty after trimming. | Set a non-empty application name. |
| `SMF_SHELL_BRAND_HREF` | `Smf.validateShell` | `brandHref` is not a safe URL. | Use an in-app path or an `http` or `https` URL. |
| `SMF_SHELL_NAV` | `Smf.validateShell` | A navigation item has an empty label or an unsafe URL. | Give every item a label and a safe URL. |
| `SMF_DEFER_ID` | `Smf.validateDefer` | The block identifier fails the `DomIdContext` rule. | Use a `DomIdContext`-safe identifier. |

## Runtime guards

These guards report through panics or through a `NavOutcome`, not through a `ValidationResult`.

| Guard | Trigger | Fix |
| --- | --- | --- |
| Cyclic computed panic | A `Computed` reads itself while it is computing. The message is `cyclic dependency detected in computed signal`. | Derive from a writable signal or a computed that does not depend on this one. |
| Disposed cell panics | A signal, linked signal, or computed is read after its injector is destroyed. The messages name the disposed cell. | Keep reads inside the injector's lifetime. Tie observers to the injector with `Smf.effect`. |

## Navigation outcomes (`NavOutcome`)

`Router.navigate` returns one of these outcomes. `Router.navigateAsync` returns a `Navigation` whose `outcome` future resolves to one of them.

| Outcome | Cause | Fix |
| --- | --- | --- |
| `Navigated(url)` | The navigation committed to `url`. | None. This is the success case. |
| `Redirected(url)` | A redirect moved the navigation to `url`. A guard that returns `RedirectTo` lands the same way. | Update links that point at the old path. |
| `GuardRejected("canActivate:<path>")` | An activation guard returned `Deny` for `<path>`. | Satisfy the guard, or return `RedirectTo` to a route the guard allows. |
| `GuardRejected("canDeactivate:<path>")` | A deactivation guard returned `Deny` while the router was leaving `<path>`. | Save or discard the pending change before navigating. |
| `GuardRejected("redirect-loop:<url>")` | Redirects, including guard `RedirectTo` redirects, exceeded `Limits.MAX_REDIRECTS` (10). A leave guard that always redirects causes this. | Remove the circular redirect so every chain ends at a route. Redirect a leave guard once, or return `Deny`. |
| `GuardRejected("unsafe-url:<url>")` | A redirect target, including a guard `RedirectTo` target, failed the safe-path check. | Redirect only to an in-app path that starts with a single slash. |
| `NotFound(path)` | No route matched `path`. | Add a route for the path, or add a `**` fallback route. |
| `ResolveFailed(path, reason)` | A resolver on the route at `path` returned `Err(reason)`. A resolver thread that fails reports `ResolveFailed(path, "resolver-failed")` (`Limits.RESOLVER_FAILED`). Levels entered earlier in the navigation are torn down, and the active route stays. | Fix the loader behind the named resolver, or show an error state for the route. Do not treat the active page as the result of this navigation. |
| `Cancelled(url)` | A newer navigation, `Router.cancelNavigation`, or a route left during resolution stopped this navigation. | Await the newer navigation instead of this one. |

## Limits that end an operation

These limits end an operation without a separate error variant.

| Limit | Value | Effect |
| --- | --- | --- |
| `Limits.MAX_QUERY_PAIRS` | 64 | Pairs after the 64th in one URL query are ignored. |
| `Limits.MAX_REDIRECTS` | 10 | The 11th redirect in one navigation is rejected as `redirect-loop`. |
| `Limits.MAX_EFFECT_PASSES` | 100 | One settle runs at most 100 passes. An effect that keeps writing what it reads stops until the next write. |

## Handling errors in code

Each error type is a closed set of variants. From another module, a variant is matched with its module prefix, such as `Injector.NotFound` or `Router.GuardRejected`. Handle each variant explicitly rather than with a wildcard, so that a new variant in a later release shows up as a gap in the match instead of passing silently.

Resolve a token, and fall back when it is missing:

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

fn readPrice(inj: &Injector.Injector, priceTok: &Token.InjectionToken[Int]) -> Int {
  match Injector.inject(inj, priceTok) {
    case Ok(price) => price
    case Err(Injector.NotFound(_)) => 0
    case Err(Injector.Cycle(_)) => 0
    case Err(Injector.Destroyed(_)) => 0
  }
}
```

Read an optional token where absence is expected, and skip the error type entirely:

```pudu
let discount = match Injector.injectOptional(&inj, &discountTok) {
  case Some(rate) => rate
  case None => 0
}
```

Handle every navigation outcome, so that a guard rejection or a cancelled navigation has a defined effect:

```pudu
import PuduLangSmf.Web.Router as Router

fn describe(outcome: Router.NavOutcome) -> Str {
  match outcome {
    case Router.Navigated(url) => "ok: " + url
    case Router.Redirected(url) => "redirected: " + url
    case Router.GuardRejected(reason) => "blocked: " + reason
    case Router.ResolveFailed(path, reason) => "failed: " + path + " (" + reason + ")"
    case Router.NotFound(path) => "missing: " + path
    case Router.Cancelled(url) => "cancelled: " + url
  }
}
```

Check a validation result before you use its input. Call the validator, read `isValid`, and only then read the value:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Core.Security as Security

fn acceptLink(raw: Str) -> Result[Str, Str] {
  if Smf.inspectSecurity(Security.UrlContext, raw).isValid {
    Ok(raw.trim())
  } else {
    Err("unsafe link")
  }
}
```

## Choosing a fallback

A fallback should match the cause of the failure:

| Failure | Reasonable fallback | Avoid |
| --- | --- | --- |
| `NotFound` on an optional service | The documented default value | Panicking on a missing optional service |
| `MissingRequirement` at build time | Fixing the layer graph, then rebuilding | Building with a partial graph |
| `GuardRejected` for a sign-in guard | Redirecting to the sign-in route | Showing the protected page anyway |
| `NotFound` for a route | A `**` fallback route that shows a not-found page | Redirecting every unknown path to the home page |
| `Cancelled` after a newer navigation | Waiting for the newer navigation to finish | Reporting the cancelled navigation as an error to the user |
