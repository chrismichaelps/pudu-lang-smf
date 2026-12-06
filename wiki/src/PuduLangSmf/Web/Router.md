---
type: module
path: "@root/src/PuduLangSmf/Web/Router.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.Router]
---

# PuduLangSmf.Web.Router

## Purpose

signal-driven declarative router with parameterized routes, guards, resolvers, and route DI

## Interface

### Signatures

```pudu
export type RouteContext
export type Route
export type NavOutcome
export type Router
export fn route(path: Str, title: Str, render: fn(&RouteContext) -> H.Node) -> Route
export fn redirect(path: Str, target: Str) -> Route
export fn create(env: &Injector.Injector, routes: Array[Route], initialPath: Str) -> Router
export fn navigate(router: &Router, targetUrl: Str) -> NavOutcome
export fn activeTitle(router: &Router) -> Computed.Computed[Str]
export fn validateRoutes(routes: &Array[Route]) -> Validation.ValidationResult
export fn outlet(router: &Router) -> H.Node
```

## Algorithm

Implements `PuduLangSmf.Web.Router` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.Router` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.Router` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
