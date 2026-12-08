---
title: Dependency Injection
description: Hierarchical injectors with typed tokens, four provider kinds, lookup modifiers, and ordered teardown for Pudu applications.
---

> [!TIP]
> Read [Installation](installation.md) first to create a project and its first environment. The signal examples on this page assume the reactive primitives from [Signals](signals.md).

## What dependency injection means here

Dependency injection separates the code that uses a service from the code that builds it. A component asks for a token, such as an API client or a logger. The injector decides which value answers that request, based on where the request is made and which providers are bound along the way.

In PuduLangSmf this is the `PuduLangSmf.Di.Injector` module. It gives you four things:

- Typed tokens, so a request for a `Str` cannot silently return an `Int`.
- Hierarchy, so a child injector can shadow a value that its parent provides.
- Lifetimes, so a value is built once per injector layer, once per environment, or on every request.
- Teardown, so cleanup callbacks, effects, and child injectors are released in a fixed order when their owner is destroyed.

The injector also owns an isolated reactive runtime. Every signal, computed value, and effect created through an injector belongs to that tree and is cleaned up with it. The reactive side is covered in [Signals](signals.md).

## Core concepts

| Concept | Module | What it is |
| --- | --- | --- |
| `Injector` | `Di.Injector` | A node in an ancestor chain. Owns a runtime and a `DestroyRef`. |
| `InjectionToken[T]` | `Di.Token` | A typed key for one value. Created with `Token.create`. |
| `MultiToken[T]` | `Di.Token` | A key that collects many values, such as plugins. Created with `Token.multi`. |
| `Provider` | `Di.Injector` | A binding recipe, built with a `use*` constructor and passed to an injector. |
| `ServiceLayer` | `Di.Layer` | A graph of providers with declared requirements. See [Service layers](layers.md). |

## A first injector

Declare a token, bind a value in a root environment, and resolve the token.

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiTok = Token.create[Str]("api.baseUrl", "API base URL")
let env = Injector.createEnvironment("app", [
  Injector.useValue(&apiTok, "https://api.example.com")
])

let url = Injector.inject(&env, &apiTok)
// url == Ok("https://api.example.com")
```

The facade offers the same entry points under the `Smf` name. `Smf.createEnvironment` and `Smf.token` construct the same values as the module functions.

```pudu
import PuduLangSmf as Smf

let apiTok = Smf.token[Str]("api.baseUrl", "API base URL")
let env = Smf.createEnvironment("app", [
  Injector.useValue(&apiTok, "https://api.example.com")
])
```

## Resolving a token

Four functions read a token. Pick the one that matches the answer you need.

| Function | Returns | Use it when |
| --- | --- | --- |
| `Injector.inject(&inj, &tok)` | `Result[T, DiError]` | The value is required and you want to handle the error. |
| `Injector.injectOptional(&inj, &tok)` | `Option[T]` | The value may be absent and you do not need the reason. |
| `Injector.injectWith(&inj, &tok, opts)` | `Result[Option[T], DiError]` | You need `optional`, `self`, `skipSelf`, or `host` lookup. |
| `Injector.injectMulti(&inj, &multi)` | `Array[T]` | The token is a `MultiToken` and you want every contribution. |

`inject` and `injectWith` return a `Result`, so you can tell a missing binding apart from a broken alias. `injectOptional` collapses every error into `None`, so prefer `inject` or `injectWith` when a cycle would be a bug you need to see.

## How a lookup walks the layers

A single-value lookup starts at the injector you ask and moves toward the root. For each layer it checks the bindings held there. The first layer that holds the token answers the request.

1. Check the requesting injector's own bindings. Skip this step when `skipSelf` is set.
2. If the token is not found, stop when `self` is set, or when `host` is set and the current layer is a host boundary.
3. Otherwise move to the parent layer and repeat.
4. If no layer holds the token, use the token's default factory when it has one. Otherwise return `NotFound`.

A value supplied by a factory is built from the layer that holds the factory, not from the layer that asked. The [Providers](di/providers.md) page shows this with a worked example.

## How it works

Creating an environment builds one layer from its provider list. Each provider is turned into a binding for that layer, and a factory binding keeps its own memo, so each layer that holds a factory builds its own value. The environment also gets an isolated runtime and a `DestroyRef`.

When you call `Injector.inject`, the runtime does the following:

1. It records the tokens it is resolving, so a loop returns `Cycle(path)` instead of recursing.
2. It searches the layers from the requester toward the root for a binding with the token's id.
3. When a binding is found, the runtime creates a fresh request key and runs the binding against the view of the layer that holds it. A factory therefore sees its own layer and its ancestors.
4. The binding writes its value into the token's hand-off under the request key. The runtime takes the value back out under the same key and returns it. Each lookup has its own key, so two lookups in flight do not mix values.
5. If no binding is found, the default factory runs, memoized in the layer named by the token's scope, or rebuilt on every lookup for a transient token.

## Lifetimes

A token created with `Token.withFactory` gets a default factory. The `providedIn` scope decides how often that factory runs.

| Scope | Built once per | Shared by |
| --- | --- | --- |
| `Kind.Root` | Root layer of the injector chain | Every injector under that root |
| `Kind.Environment` | Nearest environment layer | Injectors under that environment |
| `Kind.Feature` | Injector that asks | Only that injector |
| `Kind.Transient` | Request | Nothing. Built again on every lookup |

Providers created with `Injector.useFactory` follow a simpler rule: the factory runs once per injector layer that holds the provider. A child that binds the same provider builds its own value.

## Teardown

Every injector owns a `DestroyRef`. Destroying an injector runs its registered cleanup callbacks in reverse order of registration. Children are linked to their parent, so destroying a parent destroys its children first, through the same mechanism. A child that is destroyed on its own removes its link, so the parent does not accumulate stale hooks.

```pudu
import PuduLangSmf.Core.DestroyRef as DestroyRef

let ref = Injector.destroyRef(&env)

DestroyRef.onDestroy(&ref, fn() -> () { closeConnections() })
Injector.destroy(&env)
```

Effects created with `Smf.effect(&env, runner)` register with the same `DestroyRef`, so destroying the injector also stops them. See [Lifetimes and teardown](di/hierarchical.md#teardown) for the full registry API.

## Choosing where to bind a service

Where you bind a provider decides who can see it. Bind a service at the widest layer that every consumer can reach, and narrow the scope only when a consumer must see a different value.

| Situation | Bind it in |
| --- | --- |
| Configuration shared by the whole application | The root environment |
| A service that each feature should own and release separately | A child created for that feature |
| A component that needs an isolated value for its own subtree | A host created under the component's parent |
| A value that should be built on demand and never shared | A `Token.withFactory` token with `Kind.Transient` |
| A list that many features contribute to | A `Token.multi` token, with each feature adding its entries |

A common pattern is one root environment for shared services, a child per feature for feature-scoped services, and a host per mounted component that needs local overrides. Each layer then answers only the requests that reach it, and teardown follows the same tree.

## Worked example: a host, a leaf, and teardown

This example follows the dependency injection test suite. A host overrides the API URL, a leaf below it inherits that override, and a multi token collects contributions from every layer. Destroying the root runs the leaf's cleanup once.

```pudu
import Std.Sync as Sync
import PuduLangSmf.Core.DestroyRef as DestroyRef
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiUrl = Token.create[Str]("api.url", "API URL")
let plugins = Token.multi[Str]("app.plugins", "Plugins")
let rootEnv = Injector.createEnvironment("root", [
  Injector.useValue(&apiUrl, "https://api.pudu.local"),
  Injector.useMultiValue(&plugins, "auth")
])
let hostInj = Injector.createHost(&rootEnv, "checkout-host", [
  Injector.useValue(&apiUrl, "https://checkout.pudu.local"),
  Injector.useMultiValue(&plugins, "payments")
])
let leafInj = Injector.createChild(&hostInj, "button-leaf", [
  Injector.useMultiValue(&plugins, "telemetry")
])

let fromLeaf = Injector.inject(&leafInj, &apiUrl) // Ok("https://checkout.pudu.local")
let allPlugins = Injector.injectMulti(&leafInj, &plugins) // ["auth", "payments", "telemetry"]

let tornDown = Sync.counter(0)
let leafRef = Injector.destroyRef(&leafInj)
DestroyRef.onDestroy(&leafRef, fn() -> () { let _ = Sync.increment(&tornDown, 1) })
Injector.destroy(&rootEnv)
// The leaf hook ran once, and DestroyRef.isDestroyed(&leafRef) is true.
```

## Behaviour details

- `injectOptional` returns `None` for any error. That includes `NotFound`, `Cycle`, and `Destroyed`, so it cannot tell a loop or a torn-down injector from a missing binding. A cycle still fails the enclosing top-level request, so an `injectOptional` call inside a factory does not rescue the outer result.
- `injectWith` with `optional` turns only `NotFound` into `Ok(None)`. A `Cycle` or `Destroyed` error is still returned as an error.
- `injectMulti` ignores the `self`, `skipSelf`, and `host` modifiers. It always collects from every layer, root first.
- A token with a default factory resolves to that factory's value when nothing binds it. A binding in any visible layer overrides the default.
- Resolving from a destroyed injector returns `Destroyed(name)`, and `injectMulti` returns an empty array.

## Errors

Resolution returns `DiError` values. Two cases exist.

| Error | Meaning | Typical cause |
| --- | --- | --- |
| `NotFound(id)` | No layer binds the token, and it has no default factory, or a `self`/`host` restriction stopped the search. | A missing provider, or a provider bound in a child that the caller cannot see. |
| `Cycle(path)` | Resolution loops back on itself. The path lists the tokens in order, such as `["a", "b", "a"]`. Reported for alias loops and for factories that inject a token leading back to themselves. The whole top-level request fails, and no value built during it is cached. | Two `useExisting` providers that point at each other, or a factory that injects its own token through a chain. |
| `Destroyed(name)` | A lookup was made from an injector after `Injector.destroy` ran on it or on an ancestor. The name is the injector's name. | Stop resolving from torn-down injectors, or check `DestroyRef.isDestroyed` before reuse. |

Use `Diagnostics.describe(&err)`, from `PuduLangSmf.Di.Diagnostics`, to render an error as text. Each line starts with the numbered code of its error and links to that code's page in the [error reference](../errors/index.md). `NotFound` renders as `SMF0201: No provider found: <id>`, `Cycle` as `SMF0200: Circular dependency in injection: a -> b -> a. See https://www.pudu-lang-smf.dev/errors/SMF0200`, and `Destroyed` as `SMF0202: Injector already destroyed: <injector name>`.

Layer construction reports its own errors. See [Service layers](layers.md#errors).

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `inject` returns `NotFound` for a token bound in a child | Lookup only walks toward the root, so a child's binding is invisible above it | Resolve from the child, or bind the value in an ancestor |
| `injectWith` with a host option returns `NotFound` | The host boundary stopped the walk above the host | Bind the value inside the host, or pass it through the host's providers |
| `injectOptional` returns `None` unexpectedly | Any error, including an alias cycle, becomes `None` | Use `inject` or `injectWith` to see the error |
| A factory reads an unexpected value | The factory sees its own layer, not the requester's | Bind the dependency in the same layer or an ancestor |
| A cleanup hook never runs | The injector was never destroyed | Call `Injector.destroy` at shutdown or when the feature closes |

## Common mistakes

- **Binding a token in a child and resolving it from the parent.** Lookup only moves toward the root. A value bound in a child is invisible to its parent.
- **Expecting a factory to see the caller's bindings.** A factory sees the layer that holds it. Bind the dependency in the same layer, or in an ancestor.
- **Reusing a token id.** Bindings are matched by the token `id` string. Give every token a unique id.
- **Using `injectOptional` to hide bugs.** It returns `None` for cycles as well as for missing values. Use `inject` or `injectWith` when the difference matters.
- **Holding a value past teardown.** Destroying an injector runs cleanup hooks, and later lookups from it return `Destroyed(name)`. Do not cache a scoped resource after its cleanup has run.

> [!WARNING]
> A lookup from a destroyed injector returns `Destroyed(name)`, not a value. Match on that variant when code may run after teardown.

## Next steps

- [Injection tokens](di/tokens.md) covers the token types, the `Token` functions, and resolution options.
- [Dependency providers](di/providers.md) covers the five `use*` constructors and how each one memoizes.
- [Hierarchical injectors](di/hierarchical.md) covers child, host, and environment layers and the `DestroyRef` registry.
- [Service layers](layers.md) covers composing services into a validated graph.
- [Components](components.md) covers scoping providers to component host injectors.
- [Testing](testing.md) covers swapping providers with an isolated test bed.
