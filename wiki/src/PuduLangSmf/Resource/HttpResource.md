---
type: module
path: "@root/src/PuduLangSmf/Resource/HttpResource.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Resource.HttpResource]
---

# PuduLangSmf.Resource.HttpResource

## Purpose

declarative HTTP resource powered by PuduLangHttpClient

## Interface

### Signatures

```pudu
export type HttpResource
export fn create(rt: &Epoch.Runtime, name: Str, client: HttpClientImpl.Client, url: Signal.Signal[Str]) -> HttpResource
export fn reload(httpRes: &HttpResource) -> ()
export fn asResource(httpRes: &HttpResource) -> Resource.ResourceRef[Str]
```

## Algorithm

Implements `PuduLangSmf.Resource.HttpResource` within its assigned pure dependency layer, preserving typed contracts, lifecycle attributes, and zero upward dependencies.

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Resource.HttpResource` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Resource.HttpResource` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.

## Referenced by

[[src/PuduLangSmf/Resource/_MOC]]

