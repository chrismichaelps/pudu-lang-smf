---
title: Lifecycle & Teardown
description: Deterministic component lifecycle hooks (onInit, afterRender, onDestroy) and cascading DestroyRef cleanup.
---

A mounted component goes through a fixed sequence of steps. SMF creates its host injector, runs your initialization hook, renders the template, runs your post-render hook, and then holds the instance until it is destroyed. Destruction runs the cleanup you registered and tears down everything the instance owns. The order is fixed, so you can rely on it when you decide where to put work.

This page covers the three hooks on `Component.Spec`, the order they run in, and the `DestroyRef` registry that carries cleanup.

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Components](../components.md).

## The three hooks

Each component spec has three hooks. Every hook has a no-op default set by `Component.define`, so you only override the ones you need.

| Field | Signature | Runs |
| --- | --- | --- |
| `onInit` | `CallbackOf[&Context]` | once, before the template renders |
| `afterRender` | `CallbackOf[&Context]` | once, after the template and styles are built |
| `onDestroy` | `Callback` | once, when the component is destroyed |

`onInit` and `afterRender` receive the `&Component.Context`, which exposes the host injector, the `DestroyRef`, and the projected slots. `onDestroy` takes no arguments, because it runs after the component's context has stopped being used.

## Execution order

When `Smf.mountComponent` mounts a component, it runs these steps in order.

1. **Host injector creation.** `Injector.createHost` builds a scoped injector linked to the parent's `DestroyRef`.
2. **Destroy hook registration.** The spec's `onDestroy` is registered on the host's `DestroyRef`, so it is in place before any other code runs.
3. **`onInit(&ctx)`.** Runs before the template so you can start subscriptions or read services.
4. **Render.** The template produces the body node, and the styles, if any, are built next to it.
5. **Host element assembly.** SMF sets the custom element, the `data-smf-component` attribute, and any safe host attributes.
6. **`afterRender(&ctx)`.** Runs after the node tree is complete, and before `mountComponent` returns.
7. **Destroy.** Runs later, when `Component.destroy` or a parent's `Injector.destroy` fires.

```pudu
let spec = Component.Spec {
  ..Component.define("app-timer", renderTimer),
  onInit: fn(_ctx: &Component.Context) -> () { startTimer() },
  afterRender: fn(_ctx: &Component.Context) -> () { recordMetric() },
  onDestroy: fn() -> () { stopTimer() }
}
```

The test suite for the Web module uses counters to verify this order. Each hook adds a different weight to a shared counter, and the final total shows that each hook ran exactly once. A mounted component produces the expected total only if `onInit`, the template, `afterRender`, and `onDestroy` each execute one time.

## Building up a component with hooks

The timer above is short on purpose. A realistic component uses the hooks for the work that belongs to its lifetime. The example below starts a poll in `onInit`, records the render in `afterRender`, and cancels the poll in `onDestroy`.

```pudu
let pollSpec = Component.Spec {
  ..Component.define("app-status", fn(ctx: &Component.Context) -> H.Node {
      H.p().says("Checking status")
    }),
  onInit: fn(ctx: &Component.Context) -> () {
    let poller = startPolling(5000)

    let dRef = Injector.destroyRef(&ctx.injector)
    let _ = DestroyRef.register(&dRef, fn() -> () { poller.stop() })
  },
  afterRender: fn(_ctx: &Component.Context) -> () { metrics.record("status.render") },
  onDestroy: fn() -> () { metrics.record("status.destroyed") }
}
```

The poll is cleaned up through the component's `DestroyRef`, not through `onDestroy`. Both approaches work, and the difference matters when the cleanup is produced inside a hook. Use `onDestroy` for the one cleanup a spec always needs. Register on `DestroyRef` when the resource is created inside a hook or inside a service, because that keeps the cleanup next to the thing it cleans.

> [!NOTE]
> `onDestroy` is itself registered on the component's `DestroyRef` before `onInit` runs. Any hook you register from `onInit` or the template is torn down in the same reverse order as the rest.

## The `DestroyRef` registry

A `DestroyRef` is a teardown registry. It holds cleanup callbacks, runs them once when destroyed, and rejects new work after that. Every host injector has one, and you can create standalone registries for code that is not a component.

| Function | Purpose |
| --- | --- |
| `DestroyRef.create()` | Makes a live registry with no hooks |
| `DestroyRef.register(&ref, cleanup)` | Adds a cleanup and returns its ID, or `RAN_IMMEDIATELY` if already destroyed |
| `DestroyRef.onDestroy(&ref, cleanup)` | Adds a cleanup without returning an ID |
| `DestroyRef.unregister(&ref, id)` | Removes a cleanup so it never runs |
| `DestroyRef.hookCount(&ref)` | Counts the cleanups still waiting to run |
| `DestroyRef.destroy(&ref)` | Marks the registry destroyed and runs each cleanup once |
| `DestroyRef.isDestroyed(&ref)` | Reports whether `destroy` has already run |
| `Injector.destroyRef(&inj)` | Returns the `DestroyRef` owned by an injector |

Registration can fail in one useful way. If a registry is already destroyed, `register` and `onDestroy` run the cleanup immediately instead of storing it. `register` then returns `DestroyRef.RAN_IMMEDIATELY`, which is `-1`. This means code that registers late still gets cleaned up, and nothing is left behind.

```pudu
let ref = DestroyRef.create()
let id = DestroyRef.register(&ref, fn() -> () { closeSocket() })

DestroyRef.unregister(&ref, id)
DestroyRef.destroy(&ref)
```

The `unregister` call removes the socket cleanup before the registry is destroyed, so `closeSocket` never runs. Unregistering an unknown ID does nothing.

## Destroy order and cascades

`DestroyRef.destroy` runs the registered hooks in reverse registration order. A cleanup registered last runs first. That order matches the way resources are built, so a service that depends on another is torn down before the thing it depends on.

Destruction cascades down the injector tree. Destroying a parent destroys every child injector linked to it, and each child runs its own hooks. The cascade happens because a child registers a hook on its parent's `DestroyRef` when it is created, and removes that hook when the child is destroyed first.

```pudu
let mounted = Smf.mountComponent(&env, &spec, mapOf([]))

Component.destroy(&mounted)
```

`Component.destroy` runs the component's own `DestroyRef`, which fires `onDestroy` and cascades to any child injectors and effects the component created. Calling `Smf.createEnvironment` and then `Injector.destroy(&env)` tears down every component mounted under that environment in the same way.

## Destroy runs once

A `DestroyRef` can be destroyed only once. A second `destroy` call is a no-op, so an `onDestroy` hook never runs twice even when a parent and a child both try to tear it down. This makes it safe to call `Component.destroy` from a cleanup path without tracking whether it already ran.

```pudu
Component.destroy(&mounted)
Component.destroy(&mounted)
```

The second call does nothing. You can confirm the state with `DestroyRef.isDestroyed(&dRef)`, where `dRef` comes from `Injector.destroyRef(&mounted.injector)`.

## How it works

A `DestroyRef` holds a list of hooks and a destroyed flag, guarded by a lock. `register` takes the lock, checks the flag, and either appends the hook and returns its numeric ID, or, if the registry is already destroyed, runs the hook immediately and returns `DestroyRef.RAN_IMMEDIATELY`, which is `-1`. `unregister` takes the lock and removes the hook with the matching ID. An unknown ID is ignored.

`destroy` takes the lock once, marks the registry destroyed, and takes the full list of hooks out of it. A second call finds the flag set and returns without running anything, so each hook runs exactly once. The hooks run after the lock is released, in reverse registration order, which means the last cleanup registered is the first one to run. Resources are usually created in dependency order, so reverse order tears down the dependents before the things they depend on.

Component teardown uses this registry. The host injector owns one, and the spec's `onDestroy` is the first hook registered on it. Hooks added in `onInit` or later are placed after it in the list, so they run before `onDestroy` in the reverse order. Nested component hosts register a hook on their parent's registry, and that hook destroys the child when the parent is destroyed.

The example below uses only the registry, with no component, so the behaviour can be read directly. It registers two cleanups, removes one, destroys the registry, and then registers a third cleanup after destruction.

```pudu
import PuduLangSmf.Core.DestroyRef as DestroyRef
import PuduLangSmf.Testing.Fixtures as Fixtures
import Std.Sync as Sync

let runs = Sync.counter(0)
let parent = DestroyRef.create()

let first = DestroyRef.register(&parent, Fixtures.bump(runs, 1))
let _ = DestroyRef.register(&parent, Fixtures.bump(runs, 10))

DestroyRef.unregister(&parent, first)
DestroyRef.unregister(&parent, 999)
DestroyRef.destroy(&parent)

let late = DestroyRef.register(&parent, Fixtures.bump(runs, 100))
```

After `destroy`, the counter holds 10. The `first` hook was removed, so it never ran. The unknown ID 999 did nothing. The late registration returns `RAN_IMMEDIATELY` and its cleanup runs at once, so the counter is 110 at the end. This matches the routing and template test that checks unregistration and late registration together.

## Behaviour details

- `DestroyRef.onDestroy` is `register` without the returned ID. Use it when the hook will never be removed, and keep the ID from `register` when removal is possible.
- `DestroyRef.hookCount` counts the hooks still waiting to run. It is useful in tests that check a component has registered the cleanup it needs.
- A hook that registers another hook while the registry is being destroyed runs that new hook at once, because the registry is already marked destroyed. Work that must run during teardown should be part of an existing hook.
- `Component.destroy` on an already destroyed component runs nothing, so calling it from several cleanup paths is safe.
- The lock protects the list and flag only. Hooks run outside the lock, so a hook that calls back into the same registry does not deadlock.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A cleanup runs at the wrong time | The hook was registered in the template, which runs on every render | Register cleanup in `onInit` or in a service, not in the template |
| A cleanup never runs | The component was never destroyed, or the cleanup was registered after destruction and was expected to wait | Call `Component.destroy` when the component leaves the page, and expect late hooks to run immediately |
| `unregister` does not stop a cleanup | The wrong ID was kept, or the hook was added with `onDestroy`, which returns no ID | Keep the value returned by `register` and pass it back to `unregister` |
| A resource closes before its dependents | Cleanups were registered in the opposite order to the dependency | Register the dependency first, so it is torn down last |
| A cleanup runs immediately when it is registered | The registry was already destroyed, so `register` runs late hooks at once | Expected for late registration. Register earlier, while the component is still alive, if teardown should be the trigger |

## Common mistakes

| Mistake | Effect | Fix |
| --- | --- | --- |
| Starting a timer in the template | Each render starts another timer | Start work in `onInit` and stop it in `onDestroy` |
| Never destroying a mounted component | Its hooks and effects keep running | Call `Component.destroy` when the component leaves the page |
| Doing heavy work in `afterRender` | Delays `mountComponent` from returning | Keep `afterRender` for measurements and small bookkeeping |
| Registering cleanup in `onDestroy` | `onDestroy` runs once, so the late cleanup is skipped | Register it in `onInit` with `DestroyRef.register` |
| Discarding the `register` ID for a cleanup you may remove | No way to stop the cleanup later | Keep the ID and call `DestroyRef.unregister` |
| Checking `DestroyRef.isDestroyed` before registering | The check is racy, and `register` already handles the destroyed case | Call `register` directly and let it run the cleanup immediately |

> [!TIP]
> Put the cleanup next to the code that creates the resource. A subscription created in `onInit` should be released by a `DestroyRef.register` call in the same block, so a reader sees both halves together.

## Functions used in this guide

| Function | Purpose |
| --- | --- |
| `Component.define(selector, template)` | Creates a spec with no-op hooks |
| `Smf.mountComponent(&parent, &spec, slots)` | Runs the mount sequence and returns the instance |
| `Component.destroy(&mounted)` | Destroys a mounted component and its subtree |
| `Injector.destroy(&inj)` | Destroys an injector and cascades to its children |
| `Injector.destroyRef(&inj)` | Returns the injector's `DestroyRef` |
| `DestroyRef.register`, `onDestroy`, `unregister` | Adds and removes cleanup hooks |
| `DestroyRef.destroy`, `isDestroyed`, `hookCount` | Runs cleanup and inspects the registry |

## Next steps

- [Host elements and scoped injectors](host-elements.md) explains the host injector whose `DestroyRef` the hooks use.
- [Content projection](content-projection.md) covers the slots available inside the hooks.
- [Directives](directives.md) adds reusable behaviour to the nodes produced after render.
- [AppLayout and programmatic rendering](layout.md) shows how mounted components are placed in pages.
- [Components](../components.md) gives the overview of the component model.
