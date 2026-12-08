---
title: Injection tokens
description: Defining typed injection tokens, default factories, multi-value tokens, and the lookup modifiers that control resolution.
---

> [!TIP]
> Read [Dependency injection](../di.md) first for the lookup walk and the lifetime table. The token types on this page are the keys that the walk searches for.

## What a token is

A token is a typed key. It names a dependency without carrying the value. The type parameter decides what the injector returns, so `Token.create[Config]("app.config", "Config")` can only resolve to a `Config`. Code that asks for the token receives that type, with no cast.

The `Di.Token` module defines three shapes:

| Type | Holds | Created with |
|---|---|---|
| `InjectionToken[T]` | One value of type `T` | `Token.create` or `Token.withFactory` |
| `MultiToken[T]` | Every value contributed by providers | `Token.multi` |
| `TokenRef` | An erased identity for dependency lists | `Token.ref` |

Each token has an `id` and a `label`. The `id` is the key the injector matches on, so it must be stable and unique across the application. The `label` is used for diagnostics and does not affect resolution.

## Creating tokens

Use `Token.create` for a dependency that some provider must bind. Use `Token.withFactory` when the token can build its own default. Use `Token.multi` for an extension point that many providers contribute to.

```pudu
import PuduLangSmf.Core.Kind as Kind
import PuduLangSmf.Di.Token as Token

let apiTok = Token.create[Str]("api.url", "API base URL")
let themeTok = Token.withFactory[Str]("ui.theme", "Theme", Kind.Root, fn() -> Str { "system" })
let pluginsTok = Token.multi[Str]("app.plugins", "Plugins")
```

The `providedIn` argument to `withFactory` is a `Kind.ProvidedIn` value: `Kind.Root`, `Kind.Environment`, `Kind.Feature`, or `Kind.Transient`. The [Dependency injection](../di.md#lifetimes) overview lists what each scope means.

## Token functions

| Function | Signature | Description |
|---|---|---|
| `Token.create` | `create[T](id, label)` | Defines a single-value token with no default factory. |
| `Token.withFactory` | `withFactory[T](id, label, providedIn, factory)` | Defines a single-value token that builds itself when unbound. |
| `Token.multi` | `multi[T](id, label)` | Defines a token that collects every contributed value. |
| `Token.ref` | `ref[T](tok)` | Returns the erased `TokenRef` for a token, for use in `requires` lists. |
| `Token.defaultOptions` | `defaultOptions()` | Returns options with every modifier off: required, full upward traversal. |
| `Token.optional` | `optional()` | Options that return `None` instead of an error when unbound. |
| `Token.selfOnly` | `selfOnly()` | Options that restrict lookup to the current injector. |
| `Token.skipSelf` | `skipSelf()` | Options that start lookup at the parent injector. |
| `Token.hostOnly` | `hostOnly()` | Options that stop lookup at the nearest host boundary. |

The `InjectOptions` record has four flags, `optional`, `self`, `skipSelf`, and `host`. The helper functions above set one flag each on top of the defaults.

## Resolution modifiers

Modifiers change how far the lookup walks. Pass the options to `Injector.injectWith`.

```pudu
import PuduLangSmf.Di.Injector as Injector

let maybeApi = Injector.injectWith(&child, &apiTok, Token.optional())
// Ok(Some(url)) when a layer binds the token, Ok(None) when none does
```

| Modifier | Effect on lookup | Result when the token is not in scope |
| --- | --- | --- |
| `optional` | Lookup behaves normally. | `Ok(None)` instead of `Err(NotFound)`. |
| `self` | Only the current injector is checked. | `NotFound`, even if an ancestor binds the token. |
| `skipSelf` | The current injector is skipped. | Checks only ancestors. |
| `host` | Lookup stops at the first host boundary. | `NotFound` for bindings above the host. |

Modifiers affect bindings only. A token with a default factory and `self` or `host` set returns `NotFound`, because the default factory is not consulted when the lookup is restricted.

The `optional` flag and a default factory interact. A token created with `Token.withFactory` and no binding in any layer resolves to the factory's value, so `Token.optional()` returns `Ok(Some(value))` for it, not `Ok(None)`. Only a token without a factory produces `Ok(None)` when unbound.

## Reading a token

`Injector.inject` requires a single-value token and returns a `Result`.

```pudu
match Injector.inject(&env, &apiTok) {
  case Ok(url) => connect(url)
  case Err(Injector.NotFound(id)) => reportMissing(id)
  case Err(Injector.Cycle(path)) => reportCycle(path)
  case Err(Injector.Destroyed(name)) => reportTornDown(name)
}
```

Multi-value tokens use `Injector.injectMulti` instead. The two functions take different token types, so passing a `MultiToken` to `inject` does not type-check.

## How it works

A token carries no value. Its runtime behaviour comes from the bindings that match its id, and the steps below run for each single-value lookup.

1. The injector receives the token and the options.
2. It searches each layer's bindings for the token's id, starting at the requesting layer and moving toward the root. The token value itself is never compared, so two token values with the same id share bindings.
3. When a binding is found, the injector creates a fresh request key and asks that binding to deliver its value under the key, in the layer that holds it. The typed hand-off stored on the token (its slots) receives the value, and the injector reads it back immediately and removes it, so the typed result never travels through a shared variable.
4. When no binding is found, a default factory answers if the token has one and the options do not include `self` or `host`. Otherwise the result is `NotFound` for the id, or `Ok(None)` when the options include `optional`.

Because lookups are matched by string id, changing an id changes which bindings a token finds, and that is why ids are part of the public contract.

## Multi-value tokens

A multi-value token gathers one entry from each provider that contributes to it. Entries are collected from the root down to the local injector, so the root's contributions come first.

```pudu
let plugins = Token.multi[Str]("app.plugins", "Plugins")
let root = Injector.createEnvironment("root", [
  Injector.useMultiValue(&plugins, "auth")
])
let leaf = Injector.createChild(&root, "feature", [
  Injector.useMultiValue(&plugins, "telemetry")
])

let all = Injector.injectMulti(&leaf, &plugins)
// all == ["auth", "telemetry"]
```

## Worked example: a default factory and a multi token

The dependency injection test suite uses a token with a factory and a multi token side by side. The factory supplies a value when nothing binds the token, and the multi token collects a single contribution from the root.

```pudu
import PuduLangSmf.Core.Kind as Kind
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let theme = Token.withFactory[Str]("ui.theme", "Theme", Kind.Root, fn() -> Str { "system" })
let plugins = Token.multi[Str]("app.plugins", "Plugins")
let rootEnv = Injector.createEnvironment("root", [
  Injector.useMultiValue(&plugins, "auth")
])

let themeNow = Injector.inject(&rootEnv, &theme) // Ok("system"), from the factory
let allPlugins = Injector.injectMulti(&rootEnv, &plugins) // ["auth"]
```

A binding added in any layer would override the factory for that layer's lookups. The factory is only the answer when no layer binds the token.

## Record-typed tokens

A token can carry any type, including a record. The compiler checks each lookup against the token's type, so a consumer reads `host` and `port` directly from the record, with no conversion step.

```pudu
type Config = { host: Str, port: Int }

let cfgTok = Token.create[Config]("app.config", "Config")
let env = Injector.createEnvironment("typed", [
  Injector.useValue(&cfgTok, Config{host: "localhost", port: 8080})
])

let portOf = Option.map(Injector.injectOptional(&env, &cfgTok), |cfg: Config| cfg.port)
// portOf == Some(8080)
```

Prefer one token per service, typed as the service's public record or handle, over several string tokens that hold related values. The type then documents what a consumer receives.

## Choosing a token kind

| Need | Token kind | Declared with |
| --- | --- | --- |
| A value that some provider must bind | Single value, no default | `Token.create` |
| A value that works without a provider | Single value, default factory | `Token.withFactory` |
| Many contributions from many layers | Multi value | `Token.multi` |
| A reference inside a `requires` list | Erased reference | `Token.ref` |

A token with a default factory resolves without any provider. A provider bound in a layer still overrides that default, and the lookup uses the provider's value.

## Behaviour details

- The `label` never affects resolution. Two tokens that differ only in label still match by id.
- `Token.ref` keeps only the id and label. A `TokenRef` is for dependency lists, such as the `requires` argument of a service layer, and cannot be resolved by itself.
- Modifiers are applied to single-value tokens only. A multi-value lookup always collects from every layer, root first.
- A token with a factory and `skipSelf` in a root injector skips nothing and falls through to the factory, because a root has no parent to search.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Two services resolve to the same value | Their token ids are equal, so their bindings collide | Give each token a unique, namespaced id |
| `inject` returns `NotFound` for a token with a factory | A `self` or `host` option was passed, which disables the factory | Use `Token.defaultOptions()`, or bind the value in the layer that needs it |
| `optional` returns a value instead of `None` | The token has a default factory, which answers when nothing else binds it | Remove the factory if the absence must be visible |
| The compiler rejects `inject` on a multi token | `inject` takes an `InjectionToken`, not a `MultiToken` | Call `Injector.injectMulti` instead |
| A per-request value is reused | The token was created with `Kind.Root` or `Kind.Environment` | Use `Kind.Transient` to build on every lookup |

## Common mistakes

- **Reusing an id for a different purpose.** Two services with the same id will collide silently. Keep ids unique across the whole application.
- **Passing a token by value instead of by reference.** The injector functions take `&tok`. Write `Injector.inject(&env, &apiTok)`.
- **Calling `inject` on a multi-value token.** Use `injectMulti`. The type checker rejects the mismatch.
- **Expecting `withFactory` to memoize everywhere.** The `providedIn` scope decides how long a built value lives. A `Kind.Transient` token builds again on every lookup.
- **Reading `tok.slots` directly.** The slots are an internal hand-off between a provider and the injector. Use `inject` or `injectMulti`.

## Next steps

- [Dependency injection](../di.md) introduces the injector, the lookup walk, and the lifetime table.
- [Dependency providers](providers.md) shows how each `use*` constructor binds a token.
- [Hierarchical injectors](hierarchical.md) covers child layers, host boundaries, and teardown.
- [Service layers](../layers.md) groups tokens into a graph with declared requirements.
