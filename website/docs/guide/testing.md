---
title: Testing with TestBed
description: Isolated DI provider overrides, component mounting, and deterministic effect flushing with PuduLangSmf.Testing.TestBed.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Quality &amp; Runtime</span>
  <h1>Testing with TestBed</h1>
  <p class="smf-banner-lead">Write fast, deterministic tests with isolated injectors, non-mutating provider overrides, component mounting, and explicit effect flushing.</p>
</div>

## Isolated Environments & Overrides

`PuduLangSmf.Testing.TestBed` creates an isolated injector per test. Calling `TestBed.overrideValue` forks a child injector so base test configurations remain completely immutable across sibling tests.

```pudu
let apiTok = Token.create("api.url", "API URL")
let base = Smf.testBed("base", [Injector.useValue(&apiTok, "https://prod.example")])
let mocked = TestBed.overrideValue(&base, &apiTok, "https://mock.local")
```

## Deterministic Effect Flushing

Register effects with `TestBed.trackEffect` and call `TestBed.flush(&bed)` to synchronize all tracked effects deterministically and assert exact execution counts.

## Component Mounting & Teardown

Use `TestBed.mount(&bed, &spec, slots)` to render components against overridden providers, then call `TestBed.destroy(&bed)` to verify clean teardown across the entire `DestroyRef` tree.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="layers.html">
    <span class="smf-card-title">Service Layers</span>
    <span class="smf-card-desc">Validate dependency graphs and swap layers in tests.</span>
  </a>
  <a class="smf-card" href="di.html">
    <span class="smf-card-title">Dependency Injection</span>
    <span class="smf-card-desc">Understand child injectors and provider shadowing.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Testing/TestBed.html">
    <span class="smf-card-title">API: Testing.TestBed</span>
    <span class="smf-card-desc">Full reference for TestBed configuration, overrides, and flushing.</span>
  </a>
</div>
