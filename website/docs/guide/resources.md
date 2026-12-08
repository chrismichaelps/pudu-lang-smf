---
title: Resources & HTTP
description: Track async loads with a six-state ResourceRef, run loads on background threads, and bind HTTP GET requests to a reactive URL.
---

## What a resource models

Most screens depend on data that arrives later. A value may be loading, may have arrived, may have failed, may be refreshing while the old value stays visible, or may have been changed optimistically on the client. Tracking those states with separate booleans and nullable fields leads to impossible combinations, such as a value that is both loading and failed.

A `ResourceRef[T]` makes the state explicit. It holds one snapshot at a time: a lifecycle status, a value if one is available, and an error message if the last load failed. Readers see one consistent snapshot, and the status is a closed sum type, so every case must be handled.

Resources live in `PuduLangSmf.Resource.Resource`. Create one from an injector with `Smf.resource`:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Resource.Resource as Resource

let env = Smf.createEnvironment("app", [])
let users: Resource.ResourceRef[Str] = Smf.resource(&env, "users")
```

## The six states

The status is a `Kind.ResourceStatus` value:

| Status | Meaning | Value available |
| --- | --- | --- |
| `Idle` | No load has started, or the last load was aborted before any value arrived. | No |
| `Loading` | The first load is in flight. | No |
| `Reloading` | A later load is in flight. The previous value stays readable. | Yes |
| `Resolved` | The most recent load succeeded. | Yes |
| `Failed` | The most recent load failed. The error message is available. | No |
| `Local` | A value was set on the client with `Resource.setLocal`, without a load. | Yes |

Each transition is explicit. The first load moves from `Idle` to `Loading`. A load started while a value already exists moves to `Reloading` and keeps the value. A failure moves to `Failed` and clears the value. An optimistic change moves to `Local`.

## Synchronous loads

Use `Resource.load` when the work is cheap or already in memory. It takes a thunk returning `Result[T, Str]`, runs it immediately, and commits the outcome:

```pudu
Resource.load(&users, fn() -> Result[Str, Str] { Ok("Ada") })

let status = Resource.status(&users)   // Resolved
let name = Resource.value(&users)      // Some("Ada")
```

Under the hood, `load` is three steps: `beginLoad` claims a generation, the loader runs, and `resolve` or `fail` commits the result under that generation. You can call those steps yourself when the loader runs elsewhere:

```pudu
let g = Resource.beginLoad(&users)          // status is Loading
let accepted = Resource.resolve(&users, g, "Grace")
```

`resolve` and `fail` return `true` when they commit. They return `false` and change nothing when the generation is stale, which means a newer load has started since `beginLoad` returned that token.

## Background loads with fetch

`Resource.fetch` starts a loader on its own thread and returns a `Resource.Pending` handle immediately. The loader receives a `Std.Concurrent.Cancel` token, and should check it so that superseded work can stop early:

```pudu
import Std.Concurrent.Cancel as Cancel

let pending = Resource.fetch(&users, fn(stop: Cancel.Token) -> Result[Str, Str] {
    let _ = Cancel.pause(&stop, 500)

    Ok("pudu")
  })

let settled = Resource.wait(&pending)   // true once the loader returned
```

`Resource.wait` blocks until the load has settled and returns `true` when the loader returned normally. Use `Resource.Pending` fields to inspect the load: `generation` is the token it commits under, `stop` is its cancellation token, and `done` settles when the result has been committed or discarded.

Supersession is the core guarantee. When a second load starts, or `Resource.abort` is called, the first load's token fires and its result is discarded even if it arrives later:

```pudu
// slowLoader pauses on its token before answering, the way a long request would.
let slow = Resource.fetch(&users, fn(stop: Cancel.Token) -> Result[Str, Str] {
    let _ = Cancel.pause(&stop, 2000)

    Ok("slow")
  })
let fast = Resource.fetch(&users, fn(_stop: Cancel.Token) -> Result[Str, Str] { Ok("fast") })

let _ = Resource.wait(&fast)
let _ = Resource.wait(&slow)
// value is Some("fast"), and Cancel.stopped(&slow.stop) is true
```

## Aborting a load

`Resource.abort` stops the load in flight and reports whether there was one:

```pudu
let aborted = Resource.abort(&users)    // true when a load was in progress
```

An aborted load settles the resource back to a stable state. A `Loading` resource returns to `Idle`. A `Reloading` resource returns to `Resolved` with its previous value. Calling `abort` again with nothing in flight returns `false`.

## Optimistic local values

`Resource.setLocal` exposes a value immediately and moves the resource to `Local`. Any load in flight is superseded, so its late result cannot overwrite the local value:

```pudu
Resource.setLocal(&users, "optimistic")
let status = Resource.status(&users)    // Local
```

Use this for an edit the user sees right away, before the server confirms it. Follow it with a real load when the server's answer should replace the local value.

## Retries and timeouts with resilience

`Resource.loadResilient` runs a loader through a `PuduLangResilience.Pipeline`, which adds retry, timeout, fallback, and circuit-breaker policies. Build the pipeline once, then pass it in:

```pudu
import PuduLangResilience.Context as ResilienceContext
import PuduLangResilience.Pipeline as ResiliencePipeline
import PuduLangResilience.Retry as Retry

let built = ResiliencePipeline.build([Retry.strategy(Retry.Options{..Retry.defaults(), maxRetryAttempts: 2, delay: 1})])

match built {
  case Ok(pipe) => Resource.loadResilient(&users, &pipe, fn(_ctx: ResilienceContext.Context) -> Result[Str, Str] {
      Ok("recovered")
    })
  case Err(_) => ()
}
```

If every attempt fails, the resource moves to `Failed` with the message that the resilience layer reports.

## Reading the resource

Read the resource with the same functions in reactive and non-reactive code. Each read tracks the state:

| Function | Returns |
| --- | --- |
| `Resource.value(&res)` | `Option[T]`, the value if one is available. |
| `Resource.status(&res)` | The current `ResourceStatus`. |
| `Resource.error(&res)` | `Option[Str]`, the message when the status is `Failed`. |
| `Resource.hasValue(&res)` | `true` for `Resolved`, `Reloading`, and `Local`. |
| `Resource.isLoading(&res)` | `true` for `Loading` and `Reloading`. |

Show a spinner from `isLoading` and a value from `value`. That way a `Reloading` resource keeps its content on screen while a refresh runs.

## Counting loads as pending work

A resource can report its loads to an application, so the application does not count as stable while a load is in flight. Wrap the resource with `Resource.trackedBy` and pass an opener, such as `PendingTasks.opener` over the component's services:

```pudu
import PuduLangSmf.App.PendingTasks as PendingTasks

let tracked = Resource.trackedBy(&users, PendingTasks.opener(&ctx.services.tasks))
```

Each load opens one pending task. A load that supersedes an earlier one keeps exactly one task open, so the count does not dip between the two. The task closes when the active load resolves or fails, when `Resource.abort` stops it, or when `Resource.setLocal` replaces it. A stale result, from a load that has been superseded, closes nothing. A resource that is not tracked opens no work at all.

This is what lets `View.renderToString` wait for data before it captures the page. See [Application Lifecycle](application.md) for how pending work and stability fit together.

## HTTP resources

`PuduLangSmf.Resource.HttpResource` connects a resource to a `GET` request against a reactive URL. It is gated behind the `http-resource` feature, so enable it in `pudu.toml` before use:

```toml
[unstable]
features = ["http-resource"]
```

The module is not re-exported by the facade. Import it directly:

```pudu
import PuduLangSmf.Resource.HttpResource as HttpResource
import PuduLangSmf.Signals.Signal as Signal
```

Create the resource with a runtime, a name, an HTTP client, and a `Signal[Str]` holding the URL. The client is a value from `PuduLangHttpClient` that your service layer provides; this guide does not cover building one. Each call to `HttpResource.reload` reads the current URL and starts a background `GET`:

```pudu
let url = Smf.signal(&env, "https://api.pudu.org/users")
let httpRes = HttpResource.create(&env.rt, "users", client, Signal.asReadonly(&url))

let pending = HttpResource.reload(&httpRes)   // Option[Resource.Pending]
```

`reload` returns `None` when the URL is empty and does not start a request. Before it sends anything, it checks the URL with `Security.isSafeHttpUrl`, and an unsafe URL fails the resource with a message beginning `SMF0510: HTTP request URL rejected:` without making a request. Read the body through the underlying resource:

```pudu
let body = Resource.value(&HttpResource.asResource(&httpRes))
```

Because the URL is a signal, changing it and calling `reload` again supersedes the previous request, just like any other background load.

> [!WARNING]
> HTTP non-success responses are reported as failures, not as values. A `404` or `500` moves the resource to `Failed`. Check `Resource.error` rather than expecting an empty value.

## Common mistakes

- **Reading the value of a `Failed` resource.** A failed resource has no value. Check `Resource.status` or `Resource.error` before using `Resource.value`.
- **Resolving with an old generation.** `resolve` and `fail` ignore stale tokens by design. A `false` return is the signal that a newer load superseded yours, so do not retry it blindly.
- **Ignoring the cancellation token.** A loader that never checks `stop` runs to completion, and its result is then discarded. Check `Cancel.stopped` in long loops.
- **Assuming `wait` means success.** `wait` returns `true` when the loader returned, not when it succeeded. Read `Resource.status` to learn the outcome.
- **Building the pipeline on every call.** Build a resilience pipeline once and reuse it across loads.

## Next steps

- [SignalStore and Entities](store.md): storing fetched records in a composable store.
- [Service layers](layers.md): providing HTTP clients and base URLs through dependency graphs.
- [Testing](testing.md): asserting resource states in a test suite.
- [State attributes and derives](attributes.md): annotating the records a resource returns.
