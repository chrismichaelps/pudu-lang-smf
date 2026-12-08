---
title: Hierarchical injectors
description: Root environments, child injectors, host boundaries, lookup modifiers, and the DestroyRef teardown registry.
---

> [!TIP]
> Read [Dependency injection](../di.md) first for the lookup walk and the lifetime table. This page explains how the layers that the walk visits are created and torn down.

## Why injectors form a tree

A flat container gives every part of an application the same bindings. A tree lets a feature, a page, or a component override some bindings while still reaching the shared ones above it. The tree also controls cleanup. When a feature is closed, its resources can be released without touching the rest of the application.

Each `Injector` holds an ancestor chain. The first entry is the injector itself, and the last entry is the root. A lookup walks that chain from local to root, and the first layer that binds the token answers.

## Creating injectors

| Function | Creates | Shares with its parent |
| --- | --- | --- |
| `Injector.createEnvironment(name, providers)` | A root environment with its own reactive runtime and `DestroyRef` | Nothing |
| `Injector.createChild(&parent, name, providers)` | A child layer | The parent's runtime, ancestor layers, and teardown |
| `Injector.createHost(&parent, name, providers)` | A child layer marked as a host boundary | The parent's runtime, ancestor layers, and teardown |

A child inherits everything above it and adds one layer of its own. A host is a child that also stops `host`-bounded lookups, described below.

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiTok = Token.create[Str]("api.url", "API URL")
let loggerTok = Token.create[Str]("sys.logger", "Logger")

let root = Injector.createEnvironment("root", [
  Injector.useValue(&apiTok, "https://api.pudu.local"),
  Injector.useValue(&loggerTok, "console")
])

let checkout = Injector.createHost(&root, "checkout-host", [
  Injector.useValue(&apiTok, "https://checkout.pudu.local")
])

let button = Injector.createChild(&checkout, "button-leaf", [])
```

## How it works

Creating a child does two things. First, it builds one new layer from its providers. Second, it joins that layer to the parent's chain: the child's ancestor list is the new layer followed by the parent's layers, and the child shares the parent's runtime. Its teardown is attached to the parent's `DestroyRef` through a hook that destroys the child. The child also registers a second hook on its own registry, which removes the first hook from the parent when the child is destroyed.

As a result, the parent does not keep a growing list of finished children. Destroying the parent runs the child's hooks, and destroying the child on its own detaches it from the parent.

## Shadowing

A child can bind a token its parent also binds. Lookups from the child return the child's value, and lookups from the parent are unchanged.

```pudu
let fromChild = Injector.inject(&checkout, &apiTok)
// fromChild == Ok("https://checkout.pudu.local")

let fromRoot = Injector.inject(&root, &apiTok)
// fromRoot == Ok("https://api.pudu.local")
```

## Lookup modifiers

Pass a `Token.InjectOptions` value to `Injector.injectWith` to change how the walk behaves. The helpers in `Di.Token` build the options.

| Helper | Walk | Stops at | Missing result |
| --- | --- | --- | --- |
| `Token.defaultOptions()` | Local, then each ancestor | Root | `Err(NotFound(id))` |
| `Token.optional()` | Same as default | Root | `Ok(None)` |
| `Token.selfOnly()` | Local layer only | Local layer | `Err(NotFound(id))` |
| `Token.skipSelf()` | Starts at the parent | Root | `Err(NotFound(id))` |
| `Token.hostOnly()` | Local, then ancestors | Nearest host boundary, inclusive | `Err(NotFound(id))` |

The host boundary is inclusive. A host's own bindings are found, and nothing above the host is searched. This keeps a component from reaching into application-wide services that it should receive through its host.

```pudu
let inside = Injector.injectWith(&button, &apiTok, Token.hostOnly())
// inside == Ok(Some("https://checkout.pudu.local"))

let outside = Injector.injectWith(&button, &loggerTok, Token.hostOnly())
// outside == Err(NotFound("sys.logger"))
```

The `self` flag answers only from the current layer, so a binding in an ancestor is not visible to it.

```pudu
let selfMiss = Injector.injectWith(&button, &apiTok, Token.selfOnly())
// selfMiss == Err(NotFound("api.url"))
```

`skipSelf` is useful when a child overrides a value and needs the parent's version.

```pudu
let parentValue = Injector.injectWith(&checkout, &apiTok, Token.skipSelf())
// parentValue == Ok(Some("https://api.pudu.local"))
```

Multi-value tokens ignore these modifiers. `Injector.injectMulti` always walks the full chain from root to local.

## Collecting from the whole chain

`Injector.injectMulti` returns the entries from every layer, with the root first. A leaf therefore sees the values contributed by its ancestors and by itself, in that order.

```pudu
let plugins = Token.multi[Str]("app.plugins", "Plugins")
let appRoot = Injector.createEnvironment("app", [Injector.useMultiValue(&plugins, "auth")])
let host = Injector.createHost(&appRoot, "panel", [Injector.useMultiValue(&plugins, "payments")])
let leaf = Injector.createChild(&host, "row", [Injector.useMultiValue(&plugins, "telemetry")])

let all = Injector.injectMulti(&leaf, &plugins)
// all == ["auth", "payments", "telemetry"]
```

## Teardown

Every injector owns a `DestroyRef`, which is a registry of cleanup callbacks. You reach it through `Injector.destroyRef(&inj)` and use the `DestroyRef` module to register and run hooks.

| Function | Description |
| --- | --- |
| `DestroyRef.create()` | Makes a new live registry with no hooks. |
| `DestroyRef.register(&ref, cleanup)` | Adds a hook and returns its id. If the registry is already destroyed, runs `cleanup` at once and returns `RAN_IMMEDIATELY`. |
| `DestroyRef.onDestroy(&ref, cleanup)` | Adds a hook without returning the id. Same immediate behavior after destruction. |
| `DestroyRef.unregister(&ref, id)` | Removes the hook with that id. Unknown ids are ignored. |
| `DestroyRef.hookCount(&ref)` | Counts hooks still waiting to run. Returns `0` after destruction. |
| `DestroyRef.destroy(&ref)` | Runs every waiting hook once, in reverse registration order. A second call does nothing. |
| `DestroyRef.isDestroyed(&ref)` | Reports whether `destroy` has run. |
| `DestroyRef.RAN_IMMEDIATELY` | The id value returned when a hook ran at registration. |
| `Injector.destroy(&inj)` | Destroys the injector's registry. Children and effects linked to it are destroyed too. |

Child layers are linked to their parent through the parent's registry. When the parent is destroyed, the child's registry is destroyed as well. When a child is destroyed on its own, it removes its link from the parent, so a long-lived parent does not keep a list of finished children.

```pudu
import Std.Sync as Sync
import PuduLangSmf.Core.DestroyRef as DestroyRef

let closed = Sync.counter(0)
let leafRef = Injector.destroyRef(&button)

DestroyRef.onDestroy(&leafRef, fn() -> () { let _ = Sync.increment(&closed, 1) })

Injector.destroy(&root)
// The root's cleanup cascades to checkout and button. The hook above has run once.
```

## Worked example: teardown from a root

This example follows the dependency injection test suite. A leaf registers a hook, and destroying the root cascades to the leaf. The hook runs once, and the leaf reports itself destroyed.

```pudu
import Std.Result as Result
import Std.Sync as Sync
import PuduLangSmf.Core.DestroyRef as DestroyRef
import PuduLangSmf.Di.Injector as Injector

let rootEnv = Injector.createEnvironment("teardown", [])
let leaf = Injector.createChild(&rootEnv, "leaf", [])
let runs = Sync.counter(0)
let leafRef = Injector.destroyRef(&leaf)

DestroyRef.onDestroy(&leafRef, fn() -> () { let _ = Sync.increment(&runs, 1) })
Injector.destroy(&rootEnv)

let hookRuns = Result.unwrapOr(Sync.count(&runs), 0) // 1
let leafGone = DestroyRef.isDestroyed(&leafRef) // true
let remaining = DestroyRef.hookCount(&leafRef) // 0
```

Hooks run in reverse registration order, so a teardown that depends on an earlier hook must register that hook later.

> [!NOTE]
> Destroying an injector runs its cleanup hooks, and lookups from it then return `Destroyed(name)`. Match on that variant, or check `DestroyRef.isDestroyed`, when code may run after teardown.

## Destroyed injectors and teardown

Resolving a token from an injector after `Injector.destroy` has run on it returns `Err(Destroyed(name))`, where `name` is the injector's name. The same applies to any injector below a destroyed one, since destruction cascades to children. `Injector.injectMulti` on a destroyed injector returns an empty array instead of an error.

A factory's `Injector.destroyRef(view)` returns the teardown handle of the layer that holds the provider, not of the child that asked for the value. A cleanup that a root service registers from its factory therefore runs when the root is destroyed, not when the first child that requested the service is destroyed. Register teardown for a shared service in the layer that owns it.

## Reactive runtime sharing

A child shares its parent's reactive runtime, so signals and effects created in any layer of one tree belong to the same runtime. A root environment creates a new, separate runtime. Two environments never share reactive state, which is what lets each test bed or application instance run in isolation.

`Injector.runtime(&inj)` returns the runtime. Most application code uses the facade helpers instead, such as `Smf.signal(&env, initial)`, which take the injector and use its runtime.

## Behaviour details

- A `DestroyRef.register` call on a destroyed registry runs the cleanup at once and returns `RAN_IMMEDIATELY`, so the hook is never lost.
- `DestroyRef.unregister` on a destroyed registry does nothing. Hooks already ran.
- A `skipSelf` lookup starts at layer 1 of the chain. A root has no layer 1, so the walk finds nothing and the token falls through to its default factory, if it has one.

## Errors

| Error | Where it appears | Cause |
| --- | --- | --- |
| `NotFound(id)` | `inject`, `injectWith` | No visible layer binds the token, or a modifier stopped the walk before it. |
| `Cycle(path)` | `inject`, `injectWith` | Resolution loops back on itself, through aliases or factories. |
| `Destroyed(name)` | `inject`, `injectWith` | The lookup was made from an injector that was destroyed, or whose ancestor was. |

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| A feature cannot see the application's services | It was created with `createEnvironment`, which starts a separate runtime and no ancestors | Use `createChild` so the feature inherits the parent's layers |
| A component receives `NotFound` for an application service | A host boundary stopped the walk above it | Pass the service through the host's providers |
| The parent's cleanup does not run when a child closes | Destroying a child runs only the child's hooks | Register the hook on the parent's registry if it must outlive the child |
| A cleanup hook runs at once instead of later | It was registered after the registry was destroyed | Register teardown while the owner is still live |
| The parent keeps growing | Children are not destroyed, so their links stay | Destroy each child when its feature closes |

## Common mistakes

- **Creating a root environment for a child feature.** A new environment gets its own runtime and cannot see the parent's bindings. Use `createChild` when the feature should inherit.
- **Expecting `host` to reach application services.** A host boundary stops the walk above it. Pass what the component needs through its host providers, or use a plain child without `hostOnly`.
- **Destroying a child and expecting the parent to keep running its hooks.** Only the child's hooks run. The parent's hooks are untouched.
- **Registering cleanup after destruction.** The hook runs immediately. That is correct, but it can surprise code that expected to run later.
- **Using `skipSelf` in a root.** A root has no parent, so a `skipSelf` lookup finds no binding above it and returns `NotFound`. A token with a default factory is still built from that factory instead.

## Next steps

- [Dependency injection](../di.md) covers the injector, lookup, and lifetime table.
- [Injection tokens](tokens.md) covers token types and resolution helpers.
- [Dependency providers](providers.md) covers how each provider binds a value in a layer.
- [Service layers](../layers.md) builds child layers from a validated graph.
- [Components](../components.md) covers component host injectors.
- [Signals](../signals.md) covers effects and the reactive runtime an injector owns.
