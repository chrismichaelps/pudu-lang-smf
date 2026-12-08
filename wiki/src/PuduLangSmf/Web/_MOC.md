---
type: moc
tags: [moc]
---

# Web

- [[src/PuduLangSmf/Web/AppLayout]] — reusable application layout shell following the Layout.pudu composition pattern
- [[src/PuduLangSmf/Web/BridgeScript]] — zero-dependency browser reactive signal runtime built via Std.Web.Script
- [[src/PuduLangSmf/Web/BridgeDefer]] — deferred block reveal and incremental hydration scheduling
- [[src/PuduLangSmf/Web/Component]] — declarative component model with scoped DI, lifecycle hooks, host bindings, and content projection
- [[src/PuduLangSmf/Web/Flow]] — template control-flow blocks: guarded branches, keyed repeats with slot context, keyed choices, and key diagnostics
- [[src/PuduLangSmf/Web/Defer]] — deferred view blocks and incremental hydration triggers
- [[src/PuduLangSmf/Web/Directive]] — composable host-behavior directives applied to HTML nodes and components
- [[src/PuduLangSmf/Web/Hydration]] — SSR-to-client JSON signal hydration and reactive DOM bindings
- [[src/PuduLangSmf/Web/InspectorLayout]] — HTML document layout for the SMF Reactive State & DI Inspector
- [[src/PuduLangSmf/Web/InspectorStyles]] — DevTools inspector stylesheet built strictly via Std.Web.Style
- [[src/PuduLangSmf/Web/Route]] — declarative route definitions, nested and lazily built children, and the `RouteContext` each level receives
- [[src/PuduLangSmf/Web/RouteCheck]] — declarative validation of an eager route tree before mounting
- [[src/PuduLangSmf/Web/RouteData]] — runs route resolvers and typed loaders
- [[src/PuduLangSmf/Web/RoutePath]] — pure URL splitting, typed pattern segments, specificity ranking, and route tree matching
- [[src/PuduLangSmf/Web/Router]] — signal-driven router with cancellable, supersedable navigation, concurrent resolvers, and route DI
- [[src/PuduLangSmf/Web/Template]] — template helpers: scoped bindings, class maps, guarded attributes, and the eager helpers `Flow` replaces (deprecated in 0.1.1)
- [[src/PuduLangSmf/Web/View]] — a root component mounted into an application, re-rendered by ticks only when the signals it read changed
- [[src/PuduLangSmf/Web/NavFault]] — the numbered fault behind a navigation that did not commit

## Referenced by

[[src/_MOC]]
[[src/PuduLangSmf/Web/NavFault]]
