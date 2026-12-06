---
title: Signal Routing
description: Nested route trees, parameterized paths, query strings, activation and deactivation guards, resolvers, and reactive navigation.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Application Architecture</span>
  <h1>Signal Routing</h1>
  <p class="smf-banner-lead">Drive navigation with reactive signals, nested route trees, typed path parameters, route guards, and pre-render data resolvers.</p>
</div>

## Route Trees & Parameters

`PuduLangSmf.Web.Router` models routes as pure data with support for static segments, `:param` captures, wildcard `**` fallbacks, redirects, and nested child routes.

```pudu
let router = Smf.createRouter(&env, [
  Router.route("/", "Home", fn(_snap: &Router.Snapshot) -> H.Node { H.h1().says("Home") }),
  Router.route("/users/:id", "User", fn(snap: &Router.Snapshot) -> H.Node {
    let id = Option.unwrapOr(Map.get(&snap.params, "id"), "unknown")
    H.h1().says("User " + id)
  })
], "/")
```

## Guards & Resolvers

- **Activation guards (`canActivate`)** intercept navigation before entering a route and may allow, block, or redirect.
- **Deactivation guards (`canDeactivate`)** prevent leaving routes with unsaved changes.
- **Resolvers** populate `snap.resolved` before the route view renders.

## Reactive Navigation State

The active `Router.Snapshot` is stored in a `WritableSignal`, so computed derivations, active link indicators (`Router.isActive`), and layouts automatically update whenever `Router.navigate` succeeds.
