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

declarative HTTP resource powered by PuduLangHttpClient, with cancellable non-blocking requests

## Interface

### Signatures

```pudu
export type HttpResource
export fn create(rt: &Epoch.Runtime, name: Str, client: HttpClientImpl.Client, url: Signal.Signal[Str]) -> HttpResource
export fn reload(httpRes: &HttpResource) -> Option[Resource.Pending]
export fn asResource(httpRes: &HttpResource) -> Resource.ResourceRef[Str]
```

## Algorithm

`reload` reads the current URL. An empty URL returns `None` without starting a load, so no generation is consumed. Otherwise it calls `Resource.fetch` with a loader that receives the load's stop token. The loader rejects unsafe URLs with `Security.isSafeHttpUrl` before any request, then performs a `GET` through `bodyText`, which passes the stop token to the HTTP client so an in-flight request ends when the load is superseded or aborted. Client failures are mapped to strings with `HttpClient.describe`. The returned `Pending` handle is the same one `Resource.fetch` produces, so callers wait, abort, or ignore it the same way as any other resource load.

## Negative Logic (Prohibited Paths)

- Never issue a request for a URL that fails `Security.isSafeHttpUrl`.
- Never block the caller inside `reload`.
- Never start a load for an empty URL.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why return the pending load instead of blocking until the body arrives?
  **A:** A non-blocking reload lets the caller cancel a request that is no longer wanted, and it keeps the resource's `Loading` state observable while the request runs. Returning `None` for an empty URL means nothing starts and nothing needs cancelling. _Rejected:_ a blocking `reload` that returns the body.
- **Q:** Why check the URL inside the loader rather than before `fetch`?
  **A:** The loader runs on the load's own thread, so the rejection becomes a normal `Err` that reaches the resource's error state. A check before `fetch` would have to report through a separate path.

## Related

- [[src/PuduLangSmf/Resource/Resource]] — the generic load mechanism `reload` delegates to.

## Referenced by

[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Resource/_MOC]]
