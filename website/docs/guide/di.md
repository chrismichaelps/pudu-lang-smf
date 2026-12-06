---
title: Dependency Injection
description: Hierarchical Environment and Node injectors with typed InjectionTokens, multi-providers, resolution modifiers, and cascading teardown.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Essentials</span>
  <h1>Dependency Injection</h1>
  <p class="smf-banner-lead">Enforce clean architecture with hierarchical injectors, typed InjectionTokens, four provider strategies, and deterministic lifecycle cleanup.</p>
</div>

## Typed InjectionTokens

Tokens identify injectable values without string collisions and can declare default root factories via `Token.withDefault`.

```pudu
let apiTok = Token.create("api.baseUrl", "API Base URL")
let env = Smf.createEnvironment("app", [
  Injector.useValue(&apiTok, "https://api.example.com")
])
```

## Provider Strategies

SMF supports four provider kinds dispatched through a zero-allocation `const` factory table:

| Constructor | Behavior |
| --- | --- |
| `Injector.useValue(&tok, val)` | Binds a static value |
| `Injector.useFactory(&tok, fn)` | Evaluates a factory with access to the active injector |
| `Injector.useExisting(&tok, &target)` | Aliases one token to another |
| `Injector.useMultiValue(&tok, val)` | Appends into a multi-provider collection (`Injector.injectMulti`) |

## Hierarchical Resolution & Modifiers

Create scoped child environments or component host boundaries using `Injector.createChild` and `Injector.createHost`. Control lookup traversal with `Token.InjectOptions`:

- **`optional`:** returns `Ok(None)` instead of `Err(NotFound)` when missing.
- **`self`:** restricts lookup strictly to the current injector.
- **`skipSelf`:** begins lookup at the immediate parent injector.
- **`host`:** stops resolution at the nearest component host boundary.

## Cascading DestroyRef

Every `Injector` owns a `DestroyRef` linked to its parent. Calling `Injector.destroy(&env)` tears down all registered callbacks, effects, and child injectors in reverse registration order.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="layers.html">
    <span class="smf-card-title">Service Layers</span>
    <span class="smf-card-desc">Compose multi-service dependency graphs with topological validation.</span>
  </a>
  <a class="smf-card" href="components.html">
    <span class="smf-card-title">Components &amp; Directives</span>
    <span class="smf-card-desc">Scope providers to component host injectors.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Di/Injector.html">
    <span class="smf-card-title">API: Di.Injector</span>
    <span class="smf-card-desc">Full reference for Injector, providers, and resolution modifiers.</span>
  </a>
</div>
