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

`reload` reads the current URL. An empty URL returns `None` without starting a load, so no generation is consumed. Otherwise it calls `Resource.fetch` with a loader that receives the load's stop token. The loader rejects unsafe URLs with `Security.isSafeHttpUrl` before any request, and the rejected URL is reported as `SMF0510` (`HttpUrlRejected`) through `Fault.message`. When the client has default headers, `headersStayHome` then checks the origin: a relative target resolves against the base address and passes; an absolute target passes only when `UrlShape.originOf` gives the same origin as the base address, and it is refused when the client has no base address. A refusal returns `Err` with the `SMF0511` (`HeadersLeaveOrigin`) message before any request. The loader then performs a `GET` through `bodyText`, which passes the stop token to the HTTP client so an in-flight request ends when the load is superseded or aborted. Client failures are mapped to strings with `HttpClient.describe`. The returned `Pending` handle is the same one `Resource.fetch` produces, so callers wait, abort, or ignore it the same way as any other resource load.

## Negative Logic (Prohibited Paths)

- Never issue a request for a URL that fails `Security.isSafeHttpUrl`.
- Never send the client's default headers to an absolute target whose origin differs from the base address, or to any absolute target when there is no base address.
- Never block the caller inside `reload`.
- Never start a load for an empty URL.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why return the pending load instead of blocking until the body arrives?
  **A:** A non-blocking reload lets the caller cancel a request that is no longer wanted, and it keeps the resource's `Loading` state observable while the request runs. Returning `None` for an empty URL means nothing starts and nothing needs cancelling. _Rejected:_ a blocking `reload` that returns the body.
- **Q:** Why check the URL inside the loader rather than before `fetch`?
  **A:** The loader runs on the load's own thread, so the rejection becomes a normal `Err` that reaches the resource's error state. A check before `fetch` would have to report through a separate path.
- **Q:** Why do default headers stay at the base origin?
  **A:** Default headers commonly carry credentials, such as an authorization token. The URL that `reload` reads comes from a reactive signal, which user input can influence, so an absolute URL to another host would receive the credentials. Refusing the request keeps the credentials at the origin the application configured, and a relative target still works because it resolves there. _Rejected:_ stripping the default headers for foreign origins, which would send the request anyway and hide that the caller asked for a cross-origin call with credentials.

## Related

- [[src/PuduLangSmf/Resource/Resource]] — the generic load mechanism `reload` delegates to.
- [[src/PuduLangSmf/Core/Security]] — `isSafeHttpUrl`, checked before every request.
- [[src/PuduLangSmf/Core/UrlShape]] — `originOf`, used to compare origins.

## Referenced by

[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Core/UrlShape]]
[[src/PuduLangSmf/Resource/Resource]]
[[src/PuduLangSmf/Resource/_MOC]]
