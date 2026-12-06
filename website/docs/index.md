---
title: Pudu State Management Foundation
description: Fine-grained signals, hierarchical dependency injection, declarative components, templates, routing, resources, signal stores, and typed forms for Pudu.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Overview</span>
  <h1>Pudu State Management Foundation</h1>
  <p class="smf-banner-lead">A typed reactive architecture for Pudu combining fine-grained signals, hierarchical dependency injection, declarative components, routing, resilient async resources, composable stores, and schema-driven forms.</p>
</div>

## What is SMF?

**Pudu State Management Foundation (`@chrismichaelps/pudu-lang-smf`)** is a pure, modular application architecture built natively for Pudu `>=0.1.4 <0.2.0`. Every reactive runtime lives inside a scoped `Injector`, ensuring strict request-level isolation during Server-Side Rendering (SSR) and deterministic unit testing with zero global mutable state.

<div class="smf-grid">
  <a class="smf-card" href="guide/installation.html">
    <span class="smf-card-title">Installation &amp; Setup</span>
    <span class="smf-card-desc">Add the package in pudu.toml and bootstrap your first EnvironmentInjector.</span>
  </a>
  <a class="smf-card" href="guide/signals.html">
    <span class="smf-card-title">Signals &amp; Reactivity</span>
    <span class="smf-card-desc">Glitch-free WritableSignal, lazy Computed, LinkedSignal, Effects, and keyed Track.</span>
  </a>
  <a class="smf-card" href="guide/di.html">
    <span class="smf-card-title">Dependency Injection</span>
    <span class="smf-card-desc">Hierarchical Environment and Node injectors with typed InjectionTokens and modifiers.</span>
  </a>
  <a class="smf-card" href="guide/layers.html">
    <span class="smf-card-title">Service Layers</span>
    <span class="smf-card-desc">Composable dependency graphs with topological validation and scoped resource cleanup.</span>
  </a>
  <a class="smf-card" href="guide/attributes.html">
    <span class="smf-card-title">State Attributes &amp; Derives</span>
    <span class="smf-card-desc">Compiler-checked state annotations and StateSnapshot derivation with zero reflection.</span>
  </a>
  <a class="smf-card" href="guide/components.html">
    <span class="smf-card-title">Components &amp; Layout</span>
    <span class="smf-card-desc">Scoped host injectors, content projection slots, directives, pipes, and AppLayout shells.</span>
  </a>
  <a class="smf-card" href="guide/templates.html">
    <span class="smf-card-title">Templates &amp; Defer</span>
    <span class="smf-card-desc">Declarative control flow (when, each, switchOn) and progressive Defer hydration blocks.</span>
  </a>
  <a class="smf-card" href="guide/routing.html">
    <span class="smf-card-title">Signal Routing</span>
    <span class="smf-card-desc">Nested route trees, parameterized paths, guards, resolvers, and reactive navigation.</span>
  </a>
  <a class="smf-card" href="guide/resources.html">
    <span class="smf-card-title">Resources &amp; HTTP</span>
    <span class="smf-card-desc">Six-state async ResourceRef and resilient HttpResource powered by Pudu ecosystem packages.</span>
  </a>
  <a class="smf-card" href="guide/store.html">
    <span class="smf-card-title">SignalStore &amp; Entities</span>
    <span class="smf-card-desc">Composable stores with time-travel history, structured logging, and normalized entity collections.</span>
  </a>
  <a class="smf-card" href="guide/forms.html">
    <span class="smf-card-title">Signal Forms</span>
    <span class="smf-card-desc">Reactive field state and schema validation backed by PuduLangValidator.</span>
  </a>
  <a class="smf-card" href="guide/performance.html">
    <span class="smf-card-title">Performance &amp; SSR</span>
    <span class="smf-card-desc">Set-backed read tracking, direct provider dispatch, hydration payloads, and inspector tools.</span>
  </a>
  <a class="smf-card" href="guide/testing.html">
    <span class="smf-card-title">Testing with TestBed</span>
    <span class="smf-card-desc">Isolated DI provider overrides, component mounting, and deterministic effect flushing.</span>
  </a>
</div>

## Ecosystem Integration

SMF builds directly on top of the Pudu standard library (`Std.Html.Build`, `Std.Web.Style`, `Std.Web.Script`, `Std.Sync`, `Std.Json`) and integrates five official Pudu ecosystem packages:

| Package | Role inside SMF |
| --- | --- |
| `@chrismichaelps/pudu-lang-validator` | Schema-driven validation rules inside `SignalForm` |
| `@chrismichaelps/pudu-lang-log` | Structured event logging for `SignalStore` transitions |
| `@chrismichaelps/pudu-lang-resilience` | Retry, timeout, and fallback pipelines for `HttpResource` |
| `@chrismichaelps/pudu-lang-mediator` | In-process request/notification dispatch for store actions |
| `@chrismichaelps/pudu-lang-httpclient` | Named HTTP clients and typed requests for `HttpResource` |
