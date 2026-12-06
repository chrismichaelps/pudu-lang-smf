---
title: Resources & HTTP
description: Six-state async ResourceRef and resilient HttpResource built on pudu-lang-httpclient and pudu-lang-resilience.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Application Architecture</span>
  <h1>Resources &amp; HTTP</h1>
  <p class="smf-banner-lead">Model asynchronous data lifecycles with a 6-state ResourceRef and resilient HttpResource backed by official Pudu ecosystem packages.</p>
</div>

## Six-State Resource Lifecycle

`PuduLangSmf.Resource.Resource` tracks every async operation through an explicit `ResourceStatus` sum type:

1. `Idle` — no request started yet
2. `Loading` — initial fetch in progress
3. `Reloading` — refreshing while preserving previous data
4. `Resolved` — fresh data available
5. `Error` — failed with a structured error message
6. `Local` — optimistically updated on the client

```pudu
let users = Smf.resource(&env, "users")
Resource.beginLoad(&users)
Resource.resolve(&users, ["Ada", "Grace"])
```

## Resilient HttpResource

`PuduLangSmf.Resource.HttpResource` (`@unstable("http-resource")`) connects `ResourceRef` directly to `@chrismichaelps/pudu-lang-httpclient` and `@chrismichaelps/pudu-lang-resilience`, combining typed HTTP requests with retry, timeout, circuit breaker, and fallback policies.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="store.html">
    <span class="smf-card-title">SignalStore &amp; Entities</span>
    <span class="smf-card-desc">Normalize fetched records into EntityCollection stores.</span>
  </a>
  <a class="smf-card" href="layers.html">
    <span class="smf-card-title">Service Layers</span>
    <span class="smf-card-desc">Provide HTTP clients and base URLs through ServiceLayer graphs.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Resource/Resource.html">
    <span class="smf-card-title">API: Resource.Resource</span>
    <span class="smf-card-desc">Full reference for ResourceRef and HttpResource.</span>
  </a>
</div>
