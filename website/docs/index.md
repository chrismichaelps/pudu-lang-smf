---
title: Pudu State Management Foundation
description: Signals, hierarchical dependency injection, components, routing, resources, stores, and typed forms for Pudu applications.
---

Pudu State Management Foundation (`@chrismichaelps/pudu-lang-smf`, version 0.1.2) gives a Pudu application one place to keep reactive state, one place to wire services, and one set of rules for rendering pages on the server and hydrating them in the browser. It requires Pudu `>=0.1.4 <0.2.0`. Its modules are pure Pudu and perform no I/O, so all effectful work happens in the application that calls them.

<div class="smf-start">
<p class="smf-start-title">New to SMF? Start here</p>
<div class="smf-start-links smf-reveal">
<a class="smf-start-link" href="guide/essentials.html"><strong>Essentials</strong><span>A guided tour that builds one feature end to end</span></a>
<a class="smf-start-link" href="guide/installation.html"><strong>Installation</strong><span>Add the package and create your first environment</span></a>
<a class="smf-start-link" href="reference/api.html"><strong>API reference</strong><span>Every module, type, and function in one place</span></a>
</div>
</div>

<section class="smf-features">
<h2 class="smf-features-title">Features that power your application</h2>
<div class="smf-feature-grid smf-reveal">
<a class="smf-feature" href="guide/signals.html"><strong>Signals</strong><span>Writable signals, computed values, and effects that rerun only when the values they read change.</span><em>Explore signals</em></a>
<a class="smf-feature" href="guide/components.html"><strong>Components</strong><span>Declarative components with host injectors, content slots, and lifecycle hooks.</span><em>Read about components</em></a>
<a class="smf-feature" href="guide/di.html"><strong>Dependency injection</strong><span>Hierarchical injectors with typed tokens and ordered teardown.</span><em>Read about dependency injection</em></a>
<a class="smf-feature" href="guide/routing.html"><strong>Routing</strong><span>Nested routes with typed path parameters, guards, resolvers, and cancellable navigation.</span><em>Read about routing</em></a>
<a class="smf-feature" href="guide/forms.html"><strong>Signal forms</strong><span>Bind a model signal to a validation schema and read per-field state. This is a preview feature.</span><em>Read about signal forms</em></a>
<a class="smf-feature" href="guide/rendering.html"><strong>Rendering and hydration</strong><span>Render pages on the server with a safe state snapshot, and defer blocks until they are needed.</span><em>Read about rendering</em></a>
</div>
</section>

<section class="smf-features">
<h2 class="smf-features-title">Build and ship with confidence</h2>
<div class="smf-feature-grid smf-reveal">
<a class="smf-feature" href="guide/testing.html"><strong>Testing with TestBed</strong><span>Isolated injectors, provider overrides, and deterministic effect flushing for each test.</span><em>Read about testing</em></a>
<a class="smf-feature" href="guide/security.html"><strong>Security</strong><span>Checks for URLs, route paths, HTTP targets, and attributes, plus escaped hydration output.</span><em>Read about security</em></a>
<a class="smf-feature" href="guide/performance.html"><strong>Performance</strong><span>How reads, writes, batching, and route activation affect cost, and how to measure them.</span><em>Read about performance</em></a>
<a class="smf-feature" href="guide/inspector.html"><strong>State inspector</strong><span>A standalone page that lists live signals and injector layers. This is a preview feature.</span><em>Read about the inspector</em></a>
</div>
</section>

<section class="smf-features">
<h2 class="smf-features-title">Grow with the ecosystem</h2>
<div class="smf-feature-grid smf-reveal">
<a class="smf-feature" href="guide/ecosystem.html"><strong>Ecosystem packages</strong><span>The five Pudu packages that SMF builds on for validation, logging, resilience, messaging, and HTTP.</span><em>Explore the packages</em></a>
<a class="smf-feature" href="guide/style-guide.html"><strong>Style guide</strong><span>Conventions for module layout, dependency layers, constants, comments, and where effects may run.</span><em>Read the style guide</em></a>
<a class="smf-feature" href="reference/releases.html"><strong>Releases</strong><span>The versioning scheme, lifecycle attributes, and preview feature gates.</span><em>Read about releases</em></a>
<a class="smf-feature" href="donate.html"><strong>Support the project</strong><span>Optional donations and other ways to help keep the project going.</span><em>Support the project</em></a>
</div>
</section>

## Who it is for

SMF is for teams building Pudu applications that need more than local variables and ad hoc HTML strings. Use it when you need any of the following:

- Reactive values that update only the parts of a page that depend on them.
- Services that depend on each other and must be built and torn down in a known order.
- Server-rendered pages where each request owns its own state and cannot leak it to another request.
- Tests that create and destroy an isolated environment without touching global state.

If your program is a single script with no shared state, you do not need SMF.

## A first example

This program builds a service layer, creates a signal and a derived total, updates the signal, and checks the result. It uses only exports shown in the package README.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Layer as Layer
import PuduLangSmf.Di.Token as Token
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Signals.Signal as Signal

fn main() -> Int {
  let priceTok = Token.create("cart.unitPrice", "Unit price")
  let priceLayer = Layer.succeed(&priceTok, 25)

  match Smf.buildLayer("cart", &priceLayer) {
    case Err(_) => 1
    case Ok(env) => {
      let quantity = Smf.signal(&env, 2)
      let total = Smf.computed(&env, fn() -> Int { Signal.get(&quantity) * 25 })

      Signal.set(&quantity, 4)
      let ok = Computed.get(&total) == 100

      Injector.destroy(&env)
      if ok { 0 } else { 1 }
    }
  }
}
```

The layer validates its dependency graph before the environment is built. `Injector.destroy` releases the environment's runtime and any effects registered on it.

## Validating input

Every security-sensitive value passes through a validator. You can call the same validators from your own code:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Core.Security as Security

fn isSafeLink(raw: Str) -> Bool {
  Smf.inspectSecurity(Security.UrlContext, raw).isValid
}
```

The [Security](guide/security.md) guide lists each context and the rules it enforces. The [Error Encyclopedia](reference/errors.md) lists every code a failed check reports.

## Next steps

- [Installation](guide/installation.md) adds the package to a project.
- [Essentials](guide/essentials.md) builds one feature end to end.
- [Signals](guide/signals.md) explains how reactive values update.
- [Dependency injection](guide/di.md) and [Service layers](guide/layers.md) wire services with tokens and providers.
- [Components](guide/components.md) and [Templates](guide/templates.md) build pages from components and templates.
- [Signal routing](guide/routing.md) maps URLs to pages.
- [Resources and HTTP](guide/resources.md) loads data over HTTP.
- [SignalStore and entities](guide/store.md) keeps domain state.
- [Testing with TestBed](guide/testing.md) tests an application in isolation.
- [API reference](reference/api.md) lists every exported module, type, and function.
- [Reference](reference/index.md) covers codes, commands, and versions.
- [Versioning and releases](reference/releases.md) explains how the package numbers its changes.
- [Version compatibility](reference/versions.md) names the Pudu compiler range for each release.

> [!NOTE]
> The examples on these pages describe the 0.1.2 API. Check [Version compatibility](reference/versions.md) before you copy them into a project that uses a different Pudu compiler.
