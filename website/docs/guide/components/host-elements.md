---
title: Host Elements & Scoped Injectors
description: How every mounted component receives its own host Injector boundary for service isolation.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Dependency injection](../di.md).

Every component that SMF mounts gets a host element and a host injector. The host element is the custom tag that wraps the component's output, and the host injector is a child of the injector the component was mounted under. Together they give each component instance its own service scope. Providers declared on one component shadow the environment for that component and its descendants, and no other part of the tree sees them.

This page explains how the host boundary is built, how to bind services to it, and how resolution behaves at that boundary.

## What a host element is

A component's template produces its body, and SMF wraps the body in a custom element named after the spec's selector. For a component with the selector `"smf-card"`, the rendered output is a `<smf-card>` element with a `data-smf-component` attribute set to the selector. Tests and tooling use that attribute to find the component's root in the output.

```pudu
let cardSpec = Component.define("smf-card", fn(ctx: &Component.Context) -> H.Node {
  H.section().holding([H.h2().says("Card")])
})
```

Mounting this spec produces markup of the form `<smf-card data-smf-component="smf-card">` around the section. The selector is checked before mounting. `Smf.validateComponent` rejects selectors that are unsafe or malformed, so a selector such as `script` fails validation while a custom element name such as `app-ok` passes.

## What a host injector is

When `Smf.mountComponent` runs, SMF calls `Injector.createHost(parent, spec.selector, spec.providers)`. That call builds a new injector layer with three properties.

1. The layer holds the spec's `providers`, so those bindings exist only inside this component.
2. The layer is marked as a host boundary. Resolution that asks for a host-only binding stops here instead of climbing further up the tree.
3. The layer is linked to the parent's `DestroyRef`. Destroying the parent cascades to the host, and destroying the host unregisters its own cascade hook, so destroyed children do not pile up in the parent.

The host injector is available to the template as `ctx.injector` and to the hooks as `ctx.injector`. It is also returned in the mounted instance as `mounted.injector`.

## Component-scoped providers

Attach `providers` to `Component.Spec` to bind services that live only for that component instance and its descendants. Each provider is built with a function from `Injector`, such as `Injector.useValue`.

```pudu
let accentTok = Token.create[Str]("card.accent", "Card Accent")

let cardSpec = Component.Spec {
  ..Component.define("app-card", renderCard),
  providers: [Injector.useValue(&accentTok, "surface-elevated")]
}
```

When `Smf.mountComponent` runs, SMF calls `Injector.createHost(parent, spec.selector, spec.providers)`. Inside `renderCard`, the component resolves its own binding.

```pudu
fn renderCard(ctx: &Component.Context) -> H.Node {
  let accent = match Injector.inject(&ctx.injector, &accentTok) {
    case Ok(v) => v
    case Err(_) => "default"
  }

  H.section().class("card").at("data-accent", accent).holding([
    Component.project(ctx, "default", H.p().says("No content"))
  ])
}
```

The result is that `renderCard` sees `"surface-elevated"`. Parent and sibling components that resolve the same token continue to see the root value, because the host layer shadows the environment only for its own subtree.

## Shadowing the environment

A root value and a scoped value can share one token. The test suite for the Web module covers exactly this case. The environment binds `labelTok` to `"Root"`, and the component binds the same token to `"Scoped Card"`.

```pudu
let labelTok = Token.create[Str]("card.label", "Card Label")
let env = Smf.createEnvironment("app", [Injector.useValue(&labelTok, "Root")])

let spec = Component.Spec {
  ..Component.define("smf-card", renderLabel),
  providers: [Injector.useValue(&labelTok, "Scoped Card")]
}
let mounted = Smf.mountComponent(&env, &spec, mapOf([]))
```

Inside the component, `Injector.inject(&ctx.injector, &labelTok)` returns `"Scoped Card"`. The environment's own injector still returns `"Root"`. Shadowing is one-way. It affects the component and its descendants, and it never writes back to the parent.

## Resolution at the host boundary

Resolution walks from the requesting injector up toward the root. A host layer is a boundary that resolution can be told not to cross. Pass `Token.hostOnly()` through `Injector.injectWith` to restrict a lookup to the component's own boundary.

```pudu
let own = Injector.injectWith(&ctx.injector, &accentTok, Token.hostOnly())
```

`injectWith` returns `Result[Option[T], DiError]`. A host-only lookup that finds nothing inside the boundary returns `Err(NotFound)`, because the search is not allowed to continue above the host. To treat a missing binding as `Ok(None)` instead, set `optional` as well, for example with `InjectOptions{..Token.hostOnly(), optional: true}`. Use `Injector.injectOptional` when you want an optional lookup without the host restriction.

| Lookup | Resolves from | Stops at host boundary | Unbound result |
| --- | --- | --- | --- |
| `Injector.inject` | the component and its ancestors | no | `Err(NotFound)` |
| `Injector.injectOptional` | the component and its ancestors | no | `None` |
| `Injector.injectWith` with `Token.hostOnly()` | the component's host layer only | yes | `Err(NotFound)` |

## Nesting components

Components can mount other components. A child mounted from inside a parent's template uses the parent's injector as its parent, so the child sees the parent's providers and the environment's providers below them. The child's host layer is then its own boundary, and a provider bound on the child does not leak back up.

```pudu
let outer = Component.define("app-outer", fn(ctx: &Component.Context) -> H.Node {
  let inner = Smf.mountComponent(&ctx.injector, &innerSpec, mapOf([]))

  H.div().holding([inner.node])
})
```

Destroying `outer` destroys the injector it created for its own template, and that cascades to `inner` because `inner` is linked to `outer`'s `DestroyRef`. Destroying `inner` alone leaves `outer` running.

## Accessing the destroy registry

The host injector owns a `DestroyRef`. Read it with `Injector.destroyRef(&ctx.injector)` to register teardown work that belongs to this instance, such as a subscription or a timer.

```pudu
let dRef = Injector.destroyRef(&ctx.injector)
DestroyRef.onDestroy(&dRef, fn() -> () { stopPolling() })
```

The [lifecycle page](lifecycle.md) covers the hook order and the `DestroyRef` API in detail.

## How it works

Mounting creates the host injector before the template runs. `Injector.createHost` takes the parent injector, the selector as a name, and the spec's providers. It builds a child injector that holds those providers, marks itself as a host boundary, and registers a cascade hook on the parent's teardown registry. The child is therefore reachable from the parent for teardown, and it is excluded from lookups that ask to stop at the host.

Resolution then walks from the requesting injector upward. A plain `Injector.inject` checks the local layer, then each ancestor, and returns the first binding it finds. A lookup with `Token.hostOnly()` checks the local layer and stops at the host boundary, so it never reaches the environment. A lookup with `Token.selfOnly()` checks only the requesting layer. A lookup with `Token.skipSelf()` starts at the parent. When the lookup finds nothing, the result depends on the options. Without `optional`, the error is `NotFound` with the token's identifier. With `optional: true`, `injectWith` returns `Ok(None)`.

Destroying the host follows the same tree. The host runs its own teardown hooks and removes its cascade hook from the parent, so a destroyed child does not accumulate in the parent's registry. A parent destroy runs the child's teardown because the child's hook is still registered.

The example below follows the DI test for host lookups. A host layer provides `apiUrl`, a child layer provides a second token, and the same lookups are run against both layers.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiUrl = Token.create[Str]("api.url", "API URL")
let rootEnv = Smf.createEnvironment("root", [])
let hostInj = Injector.createHost(&rootEnv, "checkout-host", [
  Injector.useValue(&apiUrl, "https://checkout.pudu.local")
])
let leafInj = Injector.createChild(&hostInj, "button-leaf", [])

let fromHost = Injector.injectWith(&leafInj, &apiUrl, Token.hostOnly())
let selfMiss = Injector.injectWith(&leafInj, &apiUrl, Token.selfOnly())
let skipHit = Injector.injectWith(&leafInj, &apiUrl, Token.skipSelf())
```

`fromHost` is `Ok(Some("https://checkout.pudu.local"))`, because the host layer is above the leaf and inside the boundary. `selfMiss` is `Err(NotFound("api.url"))`, because the leaf layer holds no binding. `skipHit` is also `Ok(Some(...))`: `skipSelf` skips the leaf and starts at its parent, the host, which holds the value. A token bound only on the root environment would give `Err(NotFound("api.url"))` through `hostOnly`, which is the case the DI test checks for its logger token.

## Behaviour details

- `Injector.inject` resolves through ancestors, so a root value is visible inside every host. `hostOnly` is stricter and will not see a root value unless the host itself rebinds it.
- `Token.optional()` and `InjectOptions{..Token.hostOnly(), optional: true}` both turn a miss into `Ok(None)`. Use the combined form when a host-only lookup may legitimately find nothing.
- A child created with `Injector.createChild` has no host boundary, so `hostOnly` lookups inside it pass through it. Only `createHost` creates the boundary that `hostOnly` respects.
- The host's `DestroyRef` is the one that `Injector.destroyRef(&ctx.injector)` returns, so cleanup registered there runs when the component is destroyed.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A host-only lookup returns `Err(NotFound)` for a root value | The root value sits above the host boundary, which `hostOnly` does not cross | Use `Injector.inject`, or bind the value on the host |
| A component reads a sibling's value | The value was bound on the parent, not in the component's own providers | Move the binding into the component's `providers` |
| A lookup from a child reads the parent's value and not the child's | The child did not bind the token, and the lookup climbs to the parent | Bind the token on the child, or use `selfOnly` to fail fast |
| A child remains after the parent was destroyed | The child was created outside the parent's `DestroyRef` | Create the child with `createHost` or `createChild` from the parent so the cascade hook is registered |
| `injectWith` returns `Err` but the token is optional | The `optional` flag was not set | Use `Token.optional()` or set `optional: true` in the options record |

## Common mistakes

| Mistake | Effect | Fix |
| --- | --- | --- |
| Resolving with `Injector.inject(&env, ...)` inside a component | Reads the environment, not the component's own binding | Resolve against `&ctx.injector` |
| Binding a provider on the environment and expecting one component to differ | Every component sees the same value | Put the binding in the spec's `providers` |
| Using `Token.hostOnly()` for a value bound at the root | Returns `Err(NotFound)` because the root is above the boundary | Use `Injector.inject` for root values |
| Forgetting that a child host is linked to its parent | Assuming a child survives a parent's destroy | Treat the parent's `Component.destroy` as the end of its subtree |
| Treating a host-only miss as optional | A required lookup fails with `NotFound` | Set `optional: true` when a missing binding is valid |

> [!WARNING]
> A destroyed component runs its hooks once and does not come back. Once `Component.destroy` runs, the registry is marked destroyed, and any cleanup registered afterwards runs immediately. Stop using `mounted.injector` for new work after destroying the component.

> [!TIP]
> Put a value in `providers` when only one component needs it. Put it in the environment when every component needs the same instance. Scoping by host keeps each component's state from leaking into its siblings.

## Functions used in this guide

| Function | Purpose |
| --- | --- |
| `Injector.createHost(parent, name, providers)` | Builds the host-boundary child injector for a component |
| `Injector.useValue(tok, value)` | Binds a constant value to a token |
| `Injector.inject(&inj, &tok)` | Resolves a required token |
| `Injector.injectOptional(&inj, &tok)` | Resolves a token, returning `None` when unbound |
| `Injector.injectWith(&inj, &tok, opts)` | Resolves a token with options such as `Token.hostOnly()` |
| `Injector.destroyRef(&inj)` | Returns the injector's `DestroyRef` for registering teardown |
| `Smf.mountComponent(&parent, &spec, slots)` | Mounts a component under a parent injector |
| `Smf.validateComponent(&spec)` | Validates the selector and host attributes before mounting |

## Next steps

- [Lifecycle and teardown](lifecycle.md) explains when the host's teardown hooks run.
- [Content projection](content-projection.md) covers the slots a host component receives.
- [Dependency injection](../di.md) describes tokens, providers, and layers in full.
- [Layers](../layers.md) shows how injector layers are composed.
- [Components](../components.md) gives the overview of the component model.
