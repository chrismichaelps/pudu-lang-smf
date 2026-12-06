---
title: Service Layers
description: Compose services as an explicit dependency graph with topological validation and scoped cleanup.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>Service Layers</h1>
  <p class="smf-banner-lead">Structure application dependencies as composable ServiceLayer graphs with explicit requirements, cycle detection, and automatic scoped teardown.</p>
</div>

## Why Service Layers?

Flat provider arrays hide which services depend on one another until a runtime lookup fails. `PuduLangSmf.Di.Layer` models each service as a `ServiceLayer` blueprint that declares both what it provides and what upstream tokens it requires.

## Building Layers

- `Layer.succeed(&tok, value)` — wraps a static configuration value with no upstream requirements.
- `Layer.fromFactory(&tok, requires, factory)` — constructs a service from upstream tokens declared in `requires`.
- `Layer.scoped(&tok, requires, acquire, release)` — registers a `release` hook on the injector's `DestroyRef` so resources close automatically on teardown.

```pudu
let cfgLayer = Layer.succeed(&cfgTok, "postgres://local")
let dbLayer = Layer.scoped(&dbTok, [cfgTok], fn(inj: &Injector.Injector) -> Str {
  "pool(" + Result.unwrapOr(Injector.inject(inj, &cfgTok), "") + ")"
}, fn() -> () { closePool() })
let repoLayer = Layer.fromFactory(&repoTok, [dbTok], fn(inj: &Injector.Injector) -> Str {
  "repo->" + Result.unwrapOr(Injector.inject(inj, &dbTok), "")
})
```

## Composing the Graph

Combine layers horizontally or vertically without mutating inputs:

| Combinator | Behavior |
| --- | --- |
| `Layer.merge(&left, &right)` | Combines two independent layers and exposes outputs from both. |
| `Layer.provide(&target, &dep)` | Feeds `dep` into `target`'s requirements while exposing only `target`. |
| `Layer.provideMerge(&target, &dep)` | Feeds `dep` into `target` and exposes outputs from both layers. |

```pudu
let infra = Layer.provideMerge(&dbLayer, &cfgLayer)
let appLayer = Layer.provideMerge(&repoLayer, &infra)
```

## Validation & Construction

Calling `Layer.validate(&appLayer)` or `Layer.build("app", &appLayer)` topologically sorts the graph and reports `MissingRequirement` or `CyclicLayer` before constructing the environment. Use `Layer.buildChild` to mount feature layers under an existing parent injector.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="di.html">
    <span class="smf-card-title">Dependency Injection</span>
    <span class="smf-card-desc">Tokens, resolution modifiers, multi-providers, and host boundaries.</span>
  </a>
  <a class="smf-card" href="testing.html">
    <span class="smf-card-title">Testing with TestBed</span>
    <span class="smf-card-desc">Swap production layers with isolated test overrides.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Di/Layer.html">
    <span class="smf-card-title">API: Di.Layer</span>
    <span class="smf-card-desc">Full module reference for ServiceLayer and LayerError.</span>
  </a>
</div>
