---
title: Ecosystem Packages
description: The five Pudu packages that SMF builds on for validation, logging, resilience, messaging, and HTTP, and the modules that import each one.
---

> [!TIP]
> This page lists the packages that SMF depends on. If you are new to the library, start with [Installation](installation.md) to see how dependencies are declared, and [Essentials](essentials.md) for the core API these packages support.

SMF is built from a small core and a set of companion packages. Each companion package handles one concern, so SMF does not carry its own copies of those features. You do not import these packages to use SMF, but their types appear in some SMF signatures, and their error and result values reach your code through SMF functions.

## The dependency block

These five entries are declared under `[dependencies]` in the SMF manifest, `pudu.toml`. Each name is a scoped package, and each value is a version range:

```toml
[dependencies]
"@chrismichaelps/pudu-lang-validator" = "^0.1.1"
"@chrismichaelps/pudu-lang-log" = "^0.1.0"
"@chrismichaelps/pudu-lang-resilience" = "^0.1.0"
"@chrismichaelps/pudu-lang-mediator" = "^0.1.0"
"@chrismichaelps/pudu-lang-httpclient" = "^0.1.1"
```

Run `pudu install` after you change any range, so the lock file records the resolved versions.

## Summary

| Package | Import prefix in SMF | Used for | Modules that import it |
|---------|----------------------|----------|------------------------|
| `pudu-lang-validator` | `PuduLangValidator` | Schemas and results for security checks, forms, layers, components, routes, and defer blocks | `PuduLangSmf`, `Core/Security`, `Di/Layer`, `Forms/SignalForm`, `Web/Component`, `Web/Defer`, `Web/AppLayout`, `Web/RouteCheck` |
| `pudu-lang-log` | `PuduLangLog` | Structured log messages written by a store | `Store/SignalStore` |
| `pudu-lang-resilience` | `PuduLangResilience` | Running a resource loader with retry, timeout, fallback, and circuit breaker policies | `Resource/Resource` |
| `pudu-lang-mediator` | `PuduLangMediator` | Typed command outcomes and their text description | `Store/SignalStore` |
| `pudu-lang-httpclient` | `PuduLangHttpClient` | Sending HTTP requests from an HTTP-backed resource | `Resource/HttpResource` (unstable) |

The sections below describe each package in turn, with the SMF function that depends on it.

## Validation: pudu-lang-validator

Validation is the package with the widest reach. SMF uses it wherever data must pass a rule set before the library accepts it. The main entry points are the security schema builder and the validators that check specific specs.

| SMF function | What the validator checks |
|--------------|---------------------------|
| `Security.validate` and the `SecurityContext` policies | A raw string against length, allowlist, and denylist rules for its context |
| `Security.schema` and `Security.check` | A composed rule list over any record type, with named failure codes |
| `Smf.validateComponent` and `Component.validateSpec` | A component selector and its host attributes |
| `Smf.validateDefer` and `Defer.validateSpec` | A defer block's identifier, which must be a safe DOM name |
| `Smf.validateLayer` | A composed service layer's dependency graph |
| `Smf.validateRoutes` and `Smf.validateShell` | A route table and an application shell |
| `Smf.form` and `SignalForm.isValid` | A signal form's model against its schema |

Each validator returns a `ValidationResult`. Check `isValid` for a pass or fail, and read the failure entries for the codes and messages. The SMF failure codes, such as `SMF_COMP_SELECTOR` and `SMF_DEFER_ID`, are listed on the [errors](../reference/errors.md) reference page.

> [!NOTE]
> The `Smf.form` function is gated by the `signal-forms` unstable feature, so enable that feature in `pudu.toml` before you call it.

## How it works

Each companion package is reached through one or two SMF functions, and the SMF function turns the package's result into a value the rest of the library can use. The four paths below cover every package on this page.

1. A validator path takes a value, a schema, or a spec, and returns a `ValidationResult`. Each failed check adds one entry with its code and message. Nothing is thrown, so the caller decides what to do with the result.
2. A logging path runs only when a store has a logger attached. Each store change writes one message with placeholders filled from typed `LogValue.text` values, and each rejected command writes one warning with the failure text.
3. A resilience path runs only through `Resource.loadResilient`. The pipeline runs the loader under its policies. A success stores the value, and a failure stores the text from `Resilience.describe` as the resource's error.
4. An HTTP path runs only inside an `HttpResource`. A reload reads the current URL from its signal, sends a `GET` through the client, and checks the response with the client's success test before it stores the body.

## Logging: pudu-lang-log

The logging package provides a `Logger` and typed log values. SMF's signal store accepts a logger, so a store can record its own changes without knowing where the messages go.

`SignalStore.withLogger` attaches a logger to a store and returns the new store. The store then writes two kinds of message:

| Message | Level | When |
|---------|-------|------|
| Patch applied | debug | A state patch changed the store, with the store name and the action label |
| Patch rejected | warning | A command returned a failure, with the reason text |

Messages use placeholder text such as the store name, and each value is passed as a typed `LogValue.text`. The logger decides where the output goes, so the store code never writes to a console directly.

```pudu
import PuduLangSmf.Store.SignalStore as SignalStore
import PuduLangLog.Logger as Logger

let logged = SignalStore.withLogger(&store, logger)
```

The `logger` value is built with the logging package's own constructors. See that package's documentation for the sinks and levels it supports.

A patch that does not change the state writes no message, because the store returns before it logs. Only a state change, or a rejected command, produces output.

## Resilience: pudu-lang-resilience

The resilience package runs an operation through a pipeline of policies. SMF uses it for resources, so a loader that fails or stalls can be retried or replaced by a fallback without changing the calling code.

`Resource.loadResilient` runs the loader through a `Resilience` pipeline. The pipeline can apply retry, timeout, fallback, and circuit breaker policies. When every attempt fails, the resource moves to its error state, and the message is built with `Resilience.describe`. The plain `Resource.load` does not use a pipeline: it runs the loader once and stores its `Ok` value or its `Err` text.

| Step | Role in SMF |
|------|-------------|
| Context | The per-run context that the pipeline receives with the loader |
| Pipeline | Applies the configured policies to the loader |
| `Resilience.describe` | Turns a failure into the text stored in the resource's error state |

When the loader fails after the policies give up, the resource records the failure text in its state. The [resources](resources.md) page covers the loader contract and the state values.

## Messaging: pudu-lang-mediator

The mediator package models a command and its outcome as typed values. SMF uses the outcome type for store commands, so a command either succeeds with the new state or fails with a typed error that the store can describe.

| Name | Role in SMF |
|------|-------------|
| `Messaging.Outcome[S, E]` | The result type of a store command |
| `Messaging.describe` | Converts a failure into text for logs and messages |

The store's command functions take a projection that returns an outcome. When a command fails and a logger is attached, the store logs the description as a warning. The [stores](store.md) page shows the command forms.

## HTTP: pudu-lang-httpclient

The HTTP client package sends requests and returns typed responses. SMF uses it in one place: the `HttpResource` module, which loads data from a URL that lives in a signal.

`HttpResource.create` takes a runtime, a name, an HTTP client value, and a URL signal. The resource sends a `GET` request to the address the signal holds. The response is checked with `HttpResponse.ensureSuccess`, and the failure text comes from `HttpClient.describe`.

The `HttpResource` module is unstable, so enable the `http-resource` feature in `pudu.toml` before you import it. See the [state inspector](inspector.md) page for the full table of unstable features.

> [!WARNING]
> The resource sends a request to whatever address its URL signal holds. Check untrusted addresses with the rules in the `Security` module before you pass them in. `Security.isSafeHttpUrl` rejects, among other things, the cloud metadata address and userinfo in the URL.

## Worked example: validating a component spec

A validator returns a value you can inspect, so a test or a startup check can fail with the code that matters. A selector named `script` is on the denylist, so this spec fails the selector check.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Web.Component as Component
import Std.Html.Build as H

let render = fn(ctx: &Component.Context) -> H.Node { H.p().says("Hi") }
let bad = Component.define("script", render)
let result = Smf.validateComponent(&bad)

let ok = result.isValid // false, the selector is reserved
```

Read the failure entries from the result to find the `SMF_COMP_SELECTOR` code and its message, and rename the selector to fix it.

## Worked example: a resource failure

A loader that returns `Err` moves the resource to its failed state, and the message is kept for display. The same path handles a loader that fails inside a resilience pipeline, except that the message there comes from `Resilience.describe`.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Resource.Resource as Resource

let env = Smf.createEnvironment("catalog", [])
let res: Resource.ResourceRef[Str] = Smf.resource(&env, "catalog")

Resource.load(&res, fn() -> Result[Str, Str] { Err("timeout") })
let message = Resource.error(&res) // Some("timeout")
let state = Resource.status(&res) // the failed state
```

## Behaviour details

- A validator never raises an error. A failed check appears in the result, so code must read `isValid` or the failure list.
- A store writes no log message when no logger is attached. Attaching one with `withLogger` affects only later changes.
- Resilience policies apply only through `Resource.loadResilient`. The plain `Resource.load` runs a single attempt.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| A call to `Smf.form` is rejected | The `signal-forms` feature is not enabled | Add the feature under `[unstable]` and run `pudu install` |
| `validateComponent` reports `SMF_COMP_SELECTOR` | The selector uses a reserved element name or characters outside lowercase letters, digits, and hyphens | Rename the selector |
| `validateDefer` reports `SMF_DEFER_ID` | The defer identifier is not a safe DOM name | Use letters, digits, `_`, `:`, or `-` |
| The store logs nothing | No logger was attached, or the patch did not change the state | Attach a logger with `SignalStore.withLogger`, and check that the state changed |
| A resource fails with an unexpected message | The stored text is the loader's `Err` value, or the text from `Resilience.describe` on the resilient path | Check which load path ran, and read the message from `Resource.error` |
| An HTTP resource requests an unexpected address | The URL signal holds an address that was never checked | Validate the URL with `Security.isSafeHttpUrl` before passing the signal |

## Finding the import sites

When you change one of these packages, search the library source for its import prefix to find every module that depends on it. Run the search from the repository root:

```sh
grep -rn "PuduLangResilience" src
```

The search lists `Resource/Resource.pudu`, which is the only module that imports the resilience package. Keep the summary table up to date when the set of import sites changes, because the table is the quick reference that readers use first.

## Which package to read next

| If you want to | Read |
|----------------|------|
| Change a schema or add a rule | The validator package documentation |
| Control log output | The logging package documentation |
| Tune retry or timeout behaviour | The resilience package documentation |
| Model store commands with typed failures | The mediator package documentation and the [stores](store.md) page |
| Send requests from a resource | The HTTP client package documentation and the [resources](resources.md) page |

## Next steps

- [Installation](installation.md) explains how to declare dependencies and run `pudu install`.
- [Security](security.md) describes the rules that the validator enforces.
- [Forms](forms.md) explains schema-driven signal forms.
- [Stores](store.md) explains commands, logging, and undo support.
- [Resources](resources.md) explains loaders, resilience policies, and HTTP resources.
- [Diagnostics](../reference/diagnostics.md) lists the failure codes that validators report.
- [Configurations](../reference/configurations.md) lists every key in `pudu.toml`.
