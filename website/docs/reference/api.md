---
title: API Reference
description: Landing page for the generated Pudu SMF API reference, with one table per layer linking each module to its generated page.
---

The generated API reference documents every public module in the package. Each module has its own page, built from the doc comments in the source. This page lists the modules by layer, with a one-line purpose for each, so you can find the page you need.

The facade module `PuduLangSmf` re-exports the common entry points. It provides ergonomic functions such as `createEnvironment`, which creates a root injector that owns its own reactive runtime, and the layer helpers that build a service graph. Most applications can import the facade alone and reach for a specific module only when they need a lower-level function. Its page is linked from the first table below as well.

> [!TIP]
> Start with the facade for setup, then use the module pages for the primitives and components you use most often.

## Constants

| Module | Purpose |
|---|---|
| [PuduLangSmf.Constants.Limits](xref:PuduLangSmf.Constants.Limits) | Fixed runtime limits, hydration attributes, and inspector constants. |

## Core

| Module | Purpose |
|---|---|
| [PuduLangSmf.Core.Attributes](xref:PuduLangSmf.Core.Attributes) | Compile-time state attributes and the `StateSnapshot` derive. |
| [PuduLangSmf.Core.Background](xref:PuduLangSmf.Core.Background) | Starts work on its own thread and returns a future of its result. |
| [PuduLangSmf.Core.Callback](xref:PuduLangSmf.Core.Callback) | Shared function types for hooks, derivations, comparators, and keys. |
| [PuduLangSmf.Core.DestroyRef](xref:PuduLangSmf.Core.DestroyRef) | Scoped lifecycle teardown registry for injectors, effects, and resources. |
| [PuduLangSmf.Core.Epoch](xref:PuduLangSmf.Core.Epoch) | Isolated reactive runtime with set-backed dependency deduplication. |
| [PuduLangSmf.Core.Kind](xref:PuduLangSmf.Core.Kind) | Closed `Kind` sum types, the const factory tables that describe them, and `canonicalInt` for the one accepted integer form. |
| [PuduLangSmf.Core.Schedule](xref:PuduLangSmf.Core.Schedule) | Runs a runtime's effects after signal writes, with batching, holds, and a pass limit. |
| [PuduLangSmf.Core.Security](xref:PuduLangSmf.Core.Security) | Policy engine for URLs, route paths, HTTP targets, attributes, and identifiers. |
| [PuduLangSmf.Core.UrlShape](xref:PuduLangSmf.Core.UrlShape) | Pure URL shape checks: hidden characters, public outbound hosts, origins, and custom element names. |

## Di

| Module | Purpose |
|---|---|
| [PuduLangSmf.Di.Diagnostics](xref:PuduLangSmf.Di.Diagnostics) | Stable text for dependency resolution errors. |
| [PuduLangSmf.Di.Injector](xref:PuduLangSmf.Di.Injector) | Typed hierarchical dependency injection with multi-providers and isolated runtimes. |
| [PuduLangSmf.Di.Layer](xref:PuduLangSmf.Di.Layer) | Composable dependency graph layers for structured service wiring. |
| [PuduLangSmf.Di.Token](xref:PuduLangSmf.Di.Token) | Typed injection tokens, multi-tokens, and resolution options. |

## Signals

| Module | Purpose |
|---|---|
| [PuduLangSmf.Signals.Binding](xref:PuduLangSmf.Signals.Binding) | Reactive component inputs, outputs, and two-way model bindings. |
| [PuduLangSmf.Signals.Computed](xref:PuduLangSmf.Signals.Computed) | Lazy memoized derived signals with automatic dependency tracking. |
| [PuduLangSmf.Signals.Effect](xref:PuduLangSmf.Signals.Effect) | Reactive side-effect observer with cleanup hooks and teardown. |
| [PuduLangSmf.Signals.Linked](xref:PuduLangSmf.Signals.Linked) | Writable derived signal that resets when its source changes. |
| [PuduLangSmf.Signals.Pipe](xref:PuduLangSmf.Signals.Pipe) | Pure memoized value transforms for template formatting. |
| [PuduLangSmf.Signals.Signal](xref:PuduLangSmf.Signals.Signal) | Writable and read-only typed signal primitives. |
| [PuduLangSmf.Signals.Track](xref:PuduLangSmf.Signals.Track) | Keyed list reconciliation for minimal updates. |

## Store

| Module | Purpose |
|---|---|
| [PuduLangSmf.Store.Entities](xref:PuduLangSmf.Store.Entities) | Normalized entity collection that preserves insertion order. |
| [PuduLangSmf.Store.SignalStore](xref:PuduLangSmf.Store.SignalStore) | Composable signal-backed store with outcomes, logging, and time travel. |

## Forms

| Module | Purpose |
|---|---|
| [PuduLangSmf.Forms.FormFlow](xref:PuduLangSmf.Forms.FormFlow) | Async checks, server failures, and submission for a SignalForm. |
| [PuduLangSmf.Forms.SignalForm](xref:PuduLangSmf.Forms.SignalForm) | Schema-driven reactive forms backed by PuduLangValidator. |

## Resource

| Module | Purpose |
|---|---|
| [PuduLangSmf.Resource.HttpResource](xref:PuduLangSmf.Resource.HttpResource) | Declarative HTTP resource powered by PuduLangHttpClient. |
| [PuduLangSmf.Resource.Resource](xref:PuduLangSmf.Resource.Resource) | Declarative six-state reactive resource with cancellable loads. |

## Web

| Module | Purpose |
|---|---|
| [PuduLangSmf.Web.AppLayout](xref:PuduLangSmf.Web.AppLayout) | Reusable application layout shell. |
| [PuduLangSmf.Web.BridgeDefer](xref:PuduLangSmf.Web.BridgeDefer) | Browser-side deferred block reveal and incremental hydration scheduling. |
| [PuduLangSmf.Web.BridgeScript](xref:PuduLangSmf.Web.BridgeScript) | Zero-dependency browser reactive signal runtime. |
| [PuduLangSmf.Web.Component](xref:PuduLangSmf.Web.Component) | Declarative component model with scoped DI, lifecycle hooks, and content projection. |
| [PuduLangSmf.Web.Defer](xref:PuduLangSmf.Web.Defer) | Deferred view blocks and incremental hydration triggers. |
| [PuduLangSmf.Web.Directive](xref:PuduLangSmf.Web.Directive) | Composable host-behaviour directives for HTML nodes and components. |
| [PuduLangSmf.Web.Hydration](xref:PuduLangSmf.Web.Hydration) | Server-to-client JSON signal hydration and reactive DOM bindings. |
| [PuduLangSmf.Web.InspectorLayout](xref:PuduLangSmf.Web.InspectorLayout) | Document layout for the reactive state and DI inspector. |
| [PuduLangSmf.Web.InspectorStyles](xref:PuduLangSmf.Web.InspectorStyles) | Inspector stylesheet built with `Std.Web.Style`. |
| [PuduLangSmf.Web.Route](xref:PuduLangSmf.Web.Route) | Declarative route definitions, nested navigation context, and the `intParam` and `queryInt` typed readers. |
| [PuduLangSmf.Web.RouteCheck](xref:PuduLangSmf.Web.RouteCheck) | Declarative validation of a route tree before a router mounts it. |
| [PuduLangSmf.Web.RouteData](xref:PuduLangSmf.Web.RouteData) | Runs a route's text resolvers and typed loaders and reports the first failure. |
| [PuduLangSmf.Web.RoutePath](xref:PuduLangSmf.Web.RoutePath) | URL splitting, route pattern segments, and route tree matching. |
| [PuduLangSmf.Web.Router](xref:PuduLangSmf.Web.Router) | Signal-driven router with cancellable navigation and per-level DI. |
| [PuduLangSmf.Web.Template](xref:PuduLangSmf.Web.Template) | Declarative HTML control flow and attribute helpers. |

## Testing

| Module | Purpose |
|---|---|
| [PuduLangSmf.Testing.Fixtures](xref:PuduLangSmf.Testing.Fixtures) | Named callback fixtures for specs, including predicates, renderers, and guards. |
| [PuduLangSmf.Testing.TestBed](xref:PuduLangSmf.Testing.TestBed) | Isolated testing harness for DI overrides, components, and effect flushing. |

## Next steps

- [Signals and reactivity](../guide/signals.md) introduces the primitives in the Signals table.
- [Components](../guide/components.md) describes the modules in the Web table.
- [Dependency injection](../guide/di.md) covers the Di and Token modules.
- [Testing](../guide/testing.md) describes the Testing modules.
- [CLI](cli.md) lists the commands for checking and running a project.
