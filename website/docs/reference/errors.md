---
title: Error Encyclopedia
description: Structured errors and runtime diagnostics across Dependency Injection, Service Layers, Signals, Routing, and Resources.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Diagnostics</span>
  <h1>Error Encyclopedia</h1>
  <p class="smf-banner-lead">Every structured error variant and runtime guard raised by Pudu SMF, along with its root cause and recommended fix.</p>
</div>

## Dependency Injection (`DiError`)

| Variant | Cause | Fix |
| --- | --- | --- |
| `DiError.NotFound(tokenId)` | No provider was registered for `tokenId` in the searched injector chain, or resolution was restricted by `self` / `host` / `skipSelf`. | Register a provider via `Injector.useValue` / `useFactory`, supply a default via `Token.withDefault`, or use `Injector.injectOptional`. |
| `DiError.AliasCycle(tokenId)` | A chain of `Injector.useExisting` aliases exceeded `Limits.MAX_ALIAS_DEPTH` due to a circular reference. | Break the cycle so aliases resolve to a concrete value or factory provider. |
| `DiError.MultiMismatch(tokenId)` | `Injector.inject` was called on a token declared with `multi: true`. | Use `Injector.injectMulti(&inj, &tok)` to collect all multi-provider entries. |

## Service Layers (`LayerError`)

| Variant | Cause | Fix |
| --- | --- | --- |
| `LayerError.MissingRequirement(serviceId, missingId)` | `serviceId` declared `missingId` in its `requires` list, but no layer in the graph provides `missingId`. | Provide the missing layer using `Layer.provide(&target, &dep)` or `Layer.provideMerge(&target, &dep)`. |
| `LayerError.CyclicLayer(tokenId)` | Two or more service layers form a dependency cycle so no valid topological build order exists. | Extract shared configuration or state into a lower-level layer that both services depend on. |

## Routing (`NavOutcome`)

| Variant | Cause | Fix |
| --- | --- | --- |
| `NavOutcome.GuardRejected("canActivate:<path>")` | An activation guard returned `false` before entering `<path>`. | Ensure authentication/authorization state satisfies the guard or redirect to a login route. |
| `NavOutcome.GuardRejected("canDeactivate:<path>")` | A deactivation guard returned `false` while leaving `<path>`. | Save or discard dirty form state before retrying navigation. |
| `NavOutcome.GuardRejected("redirect-loop:<url>")` | Chained route redirects exceeded the maximum redirect depth (10). | Remove circular `Router.redirect` rules so every redirect terminates at a concrete route. |
| `NavOutcome.NotFound(path)` | No route pattern matched `path`. | Register a matching route or add a trailing wildcard fallback route (`"**"`). |

## Reactive Runtime Guards

- **Cyclic `Computed` panic:** Reading a `Computed[T]` directly or indirectly inside its own derivation closure triggers an immediate panic instead of infinite recursion. Break the cycle by deriving from an upstream `WritableSignal`.
- **Disposed signal/cache panic:** Reading a signal or computed value whose backing `Sync.Cell` was disposed indicates use-after-destroy. Tie observers to the injector's `DestroyRef` via `Smf.effect`.
