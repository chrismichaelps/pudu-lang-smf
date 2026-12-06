---
title: Hierarchical Injectors
description: Scoping services across root environments, child injectors, and component host boundaries with resolution modifiers.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Dependency Injection</span>
  <h1>Hierarchical Injectors</h1>
  <p class="smf-banner-lead">Control service visibility and teardown lifetime across root environments, feature children, and component host boundaries.</p>
</div>

## Injector Trees

- **`Injector.createEnvironment(name, providers)`** — creates a root environment owning its own isolated `Epoch.Runtime` and `DestroyRef`.
- **`Injector.createChild(&parent, name, providers)`** — inherits the parent's reactive runtime and ancestor layers while shadowing local providers.
- **`Injector.createHost(&parent, name, providers)`** — marks a component host boundary that stops `host` resolution.

## Resolution Modifiers (`Token.InjectOptions`)

Pass `Token.optional()`, `Token.selfOnly()`, `Token.skipSelf()`, or `Token.hostOnly()` to `Injector.injectWith(&inj, &tok, opts)` to control how lookup walks the ancestor chain.
