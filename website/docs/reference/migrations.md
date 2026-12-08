---
title: Migrations
description: Recipes for moving existing code to service layers, state attributes, typed multi tokens, and validated route trees.
---

> [!TIP]
> Each recipe below shows an older pattern, its replacement, and the reason for the change. Apply one recipe at a time, and run the checks in the [Update guide](update-guide.md) after each one. The [Error encyclopedia](errors.md) explains the codes that the recipes mention.

## Recipe summary

| Recipe | Replaces | Primary API |
| --- | --- | --- |
| Flat provider arrays to service layers | `Smf.createEnvironment` with a flat list | `Layer.succeed`, `Layer.fromFactory`, `Layer.scoped`, `Layer.provide`, `Smf.buildLayer` |
| Single providers to multi tokens | Shared token for several values | `Token.multi`, `Injector.useMultiValue`, `Injector.injectMulti` |
| Manual hydration entries to state attributes | Hand-written name and kind pairs | `@state_key`, `@redact`, `@transient`, `derives StateSnapshot`, `Hydration.stateScript` |
| Raw HTML strings to templates | String concatenation | `Std.Html.Build`, `Template.when`, `Template.showIf`, `Template.each`, `Component.define` |
| Hand-built route tables to validated trees | Unchecked route arrays | `Smf.validateRoutes`, `Smf.createRouter` |

## Flat provider arrays to service layers

A flat provider array creates each service in one list. The order of the list is not checked, and a missing dependency fails only when the environment is built.

**Before:**

```pudu
let env = Smf.createEnvironment("app", [
  Injector.useValue(&cfgTok, "postgres://local"),
  Injector.useFactory(&dbTok, makeDb),
  Injector.useFactory(&repoTok, makeRepo)
])
```

**After:** Compose one layer per service. Each layer lists the tokens it needs with `Token.ref`. `Smf.buildLayer` validates the whole graph before it builds anything, and `Layer.provide` keeps the internal dependency out of the final environment.

```pudu
let cfgLayer = Layer.succeed(&cfgTok, "postgres://local")
let dbLayer = Layer.scoped(&dbTok, [Token.ref(&cfgTok)], makeDb, closeDb)
let repoLayer = Layer.fromFactory(&repoTok, [Token.ref(&dbTok)], makeRepo)

let appLayer = Layer.provide(&repoLayer, &Layer.provide(&dbLayer, &cfgLayer))

match Smf.buildLayer("app", &appLayer) {
  case Err(_) => 1
  case Ok(env) => 0
}
```

`Layer.scoped` takes a release callback. The callback is registered on the built injector's destroy reference, so it runs when the environment is destroyed.

> [!TIP]
> Call `Smf.validateLayer(&appLayer)` in a test to see every missing requirement and cycle as a `ValidationResult`, without building the environment.

## Single providers to multi tokens

Multi-providers used to share a token with single providers. A multi token is a separate type, so the compiler keeps the two apart.

**Before:** A single token read with `Injector.inject` returned one value that was really an array.

**After:** Declare the token with `Token.multi`, which returns a `Token.MultiToken[T]`. Add entries with `Injector.useMultiValue` or `Injector.useMultiFactory` in the provider list, and read them all with `Injector.injectMulti`.

```pudu
let pluginsTok = Token.multi("app.plugins", "Plugins")

let env = Smf.createEnvironment("app", [
  Injector.useMultiValue(&pluginsTok, "audit"),
  Injector.useMultiFactory(&pluginsTok, makeMetrics)
])

let plugins = Injector.injectMulti(&env, &pluginsTok)
```

`DiError` no longer has a `MultiMismatch` variant. Code that matched on it must match on `NotFound` and `Cycle` instead (see the 0.1.2 note below).

**0.1.2:** `AliasCycle(id)` → `Cycle(path)`; match on the path or call `Diagnostics.describe`.

**0.1.2:** Guards return `Route.Verdict`; wrap an existing `fn(&RouteContext) -> Bool` guard in `Route.allowIf`.

**0.1.2:** Resolvers return `Result[Str, Str]`; wrap an existing value in `Ok(...)`. Match `ResolveFailed(path, reason)` where you matched `GuardRejected("resolver:...")`.

## Manual hydration entries to state attributes

Building hydration entries by hand risks serializing a private field or forgetting to rename one.

**Before:** A hand-written list of name and kind pairs, one per signal.

**After:** Mark the state record with `@state_key`, `@redact`, and `@transient`, and derive `StateSnapshot`. The attributes choose which fields the snapshot carries and under which key.

```pudu
type Session = {
  @state_key("user_id") id: Int,
  @redact apiToken: Str,
  @transient draftCount: Int
} derives StateSnapshot
```

Use `Hydration.fromPairs(&env.rt, kind, &pairs)` for the pairs that remain, and `Hydration.stateScript(&env.rt, &entries)` to write the payload into the page. The changelog records that `@redact` fields are excluded from the persisted field list.

| Attribute | Effect on `snapshot()` | Effect on `persistedFields()` |
| --- | --- | --- |
| `@state_key("name")` | The key is `name` instead of the field name. | No effect. |
| `@redact` | The value is the text `[redacted]`. The key stays. | The field is excluded. |
| `@transient` | The field is excluded. | The field is excluded. |
| `@persist("key")` | No effect. | The field is written under `key`. |

`snapshot()` and `persistedFields()` are the two methods the `StateSnapshot` derive produces, as defined in `src/PuduLangSmf/Core/Attributes.pudu`.

## Raw HTML strings to templates and components

Building markup with string concatenation requires every value to be escaped by hand. A missed escape is a cross-site scripting bug.

**Before:**

```pudu
let html = "<ul>" + items.map(|i: Str| "<li>" + i + "</li>").join("") + "</ul>"
```

**After:** Build nodes with `Std.Html.Build`. Use `Template.when` for a choice between two nodes and `Template.showIf` for an optional node. `Template.each` takes the items by reference, a key function, an item renderer, and an empty-state node. It returns an `Array[H.Node]`, and it returns the empty-state node alone when the items are empty. Text is escaped when the node is rendered.

Wrap a page's markup in `Component.define(selector, template)` so that its selector is checked by `Smf.validateComponent`. Styles belong in `Std.Web.Style` rules, not in inline strings.

## Hand-built route tables to validated route trees

A route table that is wrong, such as a duplicate sibling or an unsafe redirect, fails only when a user reaches it.

**After:** Call `Smf.validateRoutes` before you create the router. The result lists each failing rule with its code, such as `SMF_ROUTE_DUPLICATE` or `SMF_ROUTE_REDIRECT`. The [Error encyclopedia](errors.md) explains each code.

```pudu
let check = Smf.validateRoutes(&routes)

if !check.isValid {
  1
} else {
  let router = Smf.createRouter(&env, routes, "/")
  0
}
```

`Smf.validateRoutes` checks only the eagerly declared routes. A lazy child table is built when its parent matches, so test those routes directly.

## Verifying each recipe

After each recipe, run the checks that apply to the code it changed. The table maps each recipe to the test that exercises it in this repository, so you can read a working example.

| Recipe | Example test in this repository |
| --- | --- |
| Multi tokens | `test/PuduLangSmf/DiTest.pudu` and `test/PuduLangSmf/TypedDiTest.pudu` |
| State attributes | `test/PuduLangSmf/LayerAndAttributesTest.pudu` and `test/PuduLangSmf/EdgeCasesTest.pudu` |
| Hydration payloads | `test/PuduLangSmf/HydrationRoundTripTest.pudu` and `test/PuduLangSmf/WebTest.pudu` |
| Route trees | `test/PuduLangSmf/RouteTreeTest.pudu` |
| Templates | `test/PuduLangSmf/RoutingTemplateTest.pudu` |
| Components | `test/PuduLangSmf/SurfaceTest.pudu` |
| Security checks | `test/PuduLangSmf/SecurityTest.pudu` and `test/PuduLangSmf/SecurityFuzzTest.pudu` |

## Troubleshooting

### The build reports a missing requirement after the recipe

The service that needs a token has no layer that provides it. Read the `Token.ref` list for that service, then add the providing layer with `Layer.provide` or `Layer.provideMerge`. `MissingRequirement` names the service and the missing token.

### A multi token returns no entries

Check that each entry uses `Injector.useMultiValue` or `Injector.useMultiFactory`. A single provider on the same token is a different type and is not returned by `Injector.injectMulti`.

### A redirect is rejected after the route migration

The redirect target failed `SMF_ROUTE_REDIRECT`. Redirect to a different in-app path that starts with a single slash, and do not redirect a route to itself.

## Next steps

- Read the [Update guide](update-guide.md) to confirm each recorded breaking change.
- Read [Configurations](configurations.md) for the limits that bound layers and routes.
- Read the [Error encyclopedia](errors.md) for the full list of layer and route codes.
