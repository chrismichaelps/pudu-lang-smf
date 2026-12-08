---
title: Service layers
description: Compose services into a validated dependency graph with declared requirements, cycle detection, and scoped teardown.
---

## Why service layers exist

A flat list of providers hides how services depend on each other. A missing dependency only shows up when something asks for it at runtime. A `ServiceLayer` moves that check earlier. Each service is a node that states what it provides and which upstream tokens it needs. Before any value is built, the graph is ordered and checked for missing requirements and cycles.

The `PuduLangSmf.Di.Layer` module provides the builders, the combinators that wire graphs together, and the validation and build functions. A layer is a value, not a running object. Nothing is created until you call `Layer.build` or `Layer.buildChild`.

## The shape of a layer

| Type | Holds |
| --- | --- |
| `ServiceLayer` | A list of `LayerNode` values and the set of token ids that the built injector will expose. |
| `LayerNode` | One service: its `tokenId`, the ids it `requires`, the `provider` that builds it, an optional release hook, and a re-export step used at build time. |
| `LayerError` | `MissingRequirement(node, requirement)` or `CyclicLayer(node)`. |

A node's `requires` list holds token ids, not tokens. You create each entry with `Token.ref(&tok)`.

## Building single-node layers

Every builder takes a token and returns a one-node layer that exposes that token.

| Function | Signature | Use it for |
| --- | --- | --- |
| `Layer.succeed` | `succeed[T](tok, value)` | A static value with no upstream requirements. |
| `Layer.fromFactory` | `fromFactory[T](tok, requires, factory)` | A service built from the tokens listed in `requires`. |
| `Layer.scoped` | `scoped[T](tok, requires, acquire, release)` | A service that needs cleanup when the built injector is destroyed. |

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Layer as Layer
import PuduLangSmf.Di.Token as Token

let cfgTok = Token.create[Str]("cfg.url", "Config URL")
let dbTok = Token.create[Str]("db.pool", "DB Pool")
let repoTok = Token.create[Str]("user.repo", "User repo")

let cfgLayer = Layer.succeed(&cfgTok, "postgres://local")

let dbLayer = Layer.scoped(&dbTok, [Token.ref(&cfgTok)], fn(inj: &Injector.Injector) -> Str {
  "pool(" + Result.unwrapOr(Injector.inject(inj, &cfgTok), "missing") + ")"
}, fn() -> () { closePool() })

let repoLayer = Layer.fromFactory(&repoTok, [Token.ref(&dbTok)], fn(inj: &Injector.Injector) -> Str {
  "repo->" + Result.unwrapOr(Injector.inject(inj, &dbTok), "missing")
})
```

The factory passed to `fromFactory` and `scoped` is an `Injector.Factory[T]`, which is `fn(&Injector) -> T`. Inside it, read dependencies with `Injector.inject` against the injector the layer builds. The `requires` list is the contract that makes those reads safe: a token listed there is guaranteed to exist in the built graph before the factory runs.

## Composing layers

Combinators take two layers and return a new one. The inputs are not changed.

| Function | Result |
| --- | --- |
| `Layer.merge(&left, &right)` | Both layers side by side. The exposed set is the union of both. When two nodes share a token id, the node from `right` replaces the one from `left`. |
| `Layer.provide(&target, &dep)` | `dep` satisfies the requirements of `target`. Only the tokens exposed by `target` remain visible. |
| `Layer.provideMerge(&target, &dep)` | `dep` satisfies the requirements of `target`. Tokens exposed by both layers remain visible. When ids collide, the node from `target` wins. |

Use `provideMerge` to build up a graph in stages. Each stage adds the providers it needs and keeps their tokens visible for the next stage.

```pudu
let infra = Layer.provideMerge(&dbLayer, &cfgLayer)
let appLayer = Layer.provideMerge(&repoLayer, &infra)
```

Use `provide` when a stage is an internal detail. The configuration token below stays hidden from the built injector.

```pudu
let sealed = Layer.provide(&dbLayer, &cfgLayer)
```

## Inspecting a graph

| Function | Returns | Description |
| --- | --- | --- |
| `Layer.requirements(&layer)` | `Array[Str]` | Token ids the graph needs but does not provide, in first-encounter order. |
| `Layer.validate(&layer)` | `Result[Array[Str], LayerError]` | On success, the token ids in build order. Otherwise the first problem found. |
| `Layer.isExposed(&layer, &tok)` | `Bool` | Whether the token is part of the layer's public surface. |
| `Layer.inspect(&layer)` | `ValidationResult` | A full `PuduLangValidator` report listing every violation. |

`validate` returns the build order, so dependencies come before the nodes that use them.

```pudu
match Layer.validate(&appLayer) {
  case Ok(order) => order
  case Err(e) => reportLayerError(e)
}
// order == ["cfg.url", "db.pool", "user.repo"]
```

`inspect` returns every violation in one result, which is better for a report or a test. `validate` stops at the first problem, which is better for a startup check that must fail fast.

## Building an injector

`Layer.build` validates the graph, creates an injector, and returns it inside `Ok`. The function takes a name for the injector, used in diagnostics.

```pudu
match Layer.build("app", &appLayer) {
  case Ok(env) => {
    let repo = Injector.inject(&env, &repoTok)
    // repo == Ok("repo->pool(postgres://local)")
    Injector.destroy(&env)
  }
  case Err(e) => reportLayerError(e)
}
```

The build runs in two parts:

1. Every node is bound in a hidden internal injector, so requirements resolve in the right order.
2. Each exposed token is read once from the internal injector and re-bound in the public injector as a value. If that read fails, the node's original provider is kept and runs on its first lookup.

This means exposed values are usually built when `build` returns, not on first use. Non-exposed nodes exist only in the hidden injector and are destroyed when the public one is destroyed.

### Release hooks

A scoped node's release callback is registered on the built injector's `DestroyRef`. It runs once when the injector is destroyed. This applies to every scoped node in the graph, whether or not its token is exposed.

```pudu
match Layer.build("app", &appLayer) {
  case Ok(env) => {
    // dbLayer's release has not run yet.
    Injector.destroy(&env)
    // dbLayer's release has now run once.
  }
  case Err(_) => ()
}
```

## Mounting a feature under an existing injector

`Layer.buildChild` builds a child injector under a parent. The `parentTokens` argument lists the tokens the parent already provides. Requirements matching those ids are not checked inside the child, and they resolve through the parent at lookup time.

```pudu
let featureLayer = Layer.fromFactory(&featureTok, [Token.ref(&cfgTok)], fn(inj: &Injector.Injector) -> Str {
  "feature@" + Result.unwrapOr(Injector.inject(inj, &cfgTok), "?")
})

match Layer.buildChild(&parentEnv, "feature", &featureLayer, [Token.ref(&cfgTok)]) {
  case Ok(child) => Injector.inject(&child, &featureTok)
  case Err(e) => reportLayerError(e)
}
```

`buildChild` binds every node of the layer into the child, not only the exposed ones. Release hooks are registered on the child's `DestroyRef`, so destroying the child, or the parent that cascades into it, runs them.

## Errors

`Layer.validate`, `Layer.build`, and `Layer.buildChild` return a `LayerError` on failure.

| Error | Code | Fields | Meaning |
| --- | --- | --- | --- |
| `MissingRequirement(node, requirement)` | `SMF0210` | The node that needs the token, and the missing token id | A node lists a requirement that no node in the graph provides and the parent does not supply. |
| `CyclicLayer(node)` | `SMF0211` | A node id that could not be ordered | Two or more nodes depend on each other, directly or through a chain. |

```pudu
let aTok = Token.create[Str]("svc.a", "Service A")
let bTok = Token.create[Str]("svc.b", "Service B")
let missing = Layer.fromFactory(&aTok, [Token.ref(&bTok)], fn(_inj: &Injector.Injector) -> Str { "a" })

let result = Layer.validate(&missing)
// result == Err(Layer.MissingRequirement("svc.a", "svc.b"))
```

A cycle is reported by the first node that cannot be placed in the order. Break the cycle by moving the shared dependency into its own node, or by passing one side through `buildChild` with `parentTokens`.

## Validation from the facade

The `Smf` facade exposes the same operations under short names.

| Facade function | Module function |
| --- | --- |
| `Smf.layerSucceed(&tok, value)` | `Layer.succeed` |
| `Smf.layerFrom(&tok, requires, factory)` | `Layer.fromFactory` |
| `Smf.layerScoped(&tok, requires, acquire, release)` | `Layer.scoped` |
| `Smf.layerMerge(&left, &right)` | `Layer.merge` |
| `Smf.layerProvide(&target, &dep)` | `Layer.provide` |
| `Smf.layerProvideMerge(&target, &dep)` | `Layer.provideMerge` |
| `Smf.buildLayer(name, &layer)` | `Layer.build` |
| `Smf.validateLayer(&layer)` | `Layer.inspect` |

## Common mistakes

- **Passing tokens to `requires` instead of references.** The list takes `Token.ref(&tok)`. Passing the token itself does not compile.
- **Listing a requirement that is not provided.** Add the upstream layer with `provideMerge`, or check `Layer.requirements` before building.
- **Assuming a factory is memoized across builds.** Each call to `Layer.build` creates new values. Keep a built injector if you need to reuse its values.
- **Destroying the injector too late.** Scoped resources stay open until `Injector.destroy` runs. Destroy the injector when its owner ends, not at the end of the program.
- **Expecting `provide` to keep dependencies visible.** `provide` hides the dependency's tokens from the built injector. Use `provideMerge` when the caller must read them.
- **Using `buildChild` without the parent tokens.** A requirement the parent supplies must appear in `parentTokens`, or the build reports `MissingRequirement`.

> [!TIP]
> Call `Layer.validate` in a test before building the graph. It runs the same ordering check as `build` without creating any values, so a broken graph fails in the test run, not at startup.

## Next steps

- [Dependency injection](di.md) covers the injector, lookup order, and lifetimes that a built layer uses.
- [Injection tokens](di/tokens.md) covers the token types referenced by `requires`.
- [Dependency providers](di/providers.md) covers the provider constructors that each layer node wraps.
- [Hierarchical injectors](di/hierarchical.md) covers child injectors, host boundaries, and the `DestroyRef` registry.
- [Testing](testing.md) covers replacing layers with test overrides in a test bed.
