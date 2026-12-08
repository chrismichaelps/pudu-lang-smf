---
title: Update Guide
description: How to move a project to a new SMF release, the changes recorded in the changelog, and the checks that confirm the upgrade.
---

> [!TIP]
> Follow these steps in order when you move a project to a new SMF release. The [Version compatibility](versions.md) page lists the compiler range, and the [Migrations](migrations.md) page has a recipe for each breaking change.

## Before you start

Read the changelog entries for every release between your version and the target. The changes that break callers are listed in the table in [Changes recorded in the changelog](#changes-recorded-in-the-changelog) below. Check the compiler range in [Version compatibility](versions.md) before you change anything else.

Every entry in the changelog is dated, and the package is still on the `0.1.x` line, so the changelog has one release line to read. Upgrading from `0.1.1` to `0.1.2` needs the dependency bump in step 2, plus the two notes below about messages. Upgrading from `0.1.0` to `0.1.1` needs only the dependency bump in step 2.

Two changes in `0.1.2` affect text that code or tests may match:

- `Diagnostics.describe(&err)` no longer renders the mnemonic `SMF_DI_*` codes. Each line now starts with a numbered code and a link, such as `SMF0200: Circular dependency in injection: a -> b -> a. See https://www.pudu-lang-smf.dev/errors/SMF0200`. The `SMF_DI_NOT_FOUND`, `SMF_DI_CYCLE`, and `SMF_DI_DESTROYED` constants and the `Codes.DI_*` names were removed before release, so update any match on them to the numbered codes.
- Runtime messages from the router, signals, bindings, views, and HTTP resources now begin with a numbered code, and end with the address of its page. Code that matches the old wording, such as `Unsafe HTTP URL rejected:` or `Required input 'id' was read before being bound`, must match the new text or the code. Use `Fault.ofFailure(&failure)` or `Fault.lookup(text)` to classify a message by its code.

Run `smf explain <code>` on any code that appears in your logs to read its cause and fix.

## 1. Check the compiler

Confirm that the installed compiler falls inside `>=0.1.4 <0.2.0`.

```bash
pudu version
```

If the version is outside the range, install a compiler that matches it before you continue.

## 2. Update the dependency

Change the SMF constraint in `pudu.toml` to the new version, then fetch the dependencies.

```toml
[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.2"
```

```bash
pudu install
```

Use `pudu install --locked` in CI so the resolved versions match the lock file.

## 3. Update code for recorded breaking changes

Search your code for the old names listed below. Each replacement is the one recorded in the changelog.

| Old usage | New usage | Notes |
| --- | --- | --- |
| A bare token in a `requires` list | `Token.ref(&tok)` | Requirement lists take `TokenRef` values. |
| `multi` on an injector provider | `Token.MultiToken[T]` with `Injector.useMultiValue` or `Injector.useMultiFactory` | Multi tokens are a separate type. The `multi` field is gone. |
| `Injector.inject` on a multi token | `Injector.injectMulti` | The `MultiMismatch` variant is removed from `DiError`. |
| `Router.matchPattern` and `Router.findRoute` | `RoutePath.segmentsOf`, `RoutePath.parseSegment`, `RoutePath.ordered`, and `RoutePath.matchTree` | Route definitions moved to `Web.Route`. |
| Route validation inside `Web.Route` | `Smf.validateRoutes` | `Web.Route` no longer validates. |
| Inline function types in signatures | Named aliases such as `Thunk[T]`, `Mapper[I, O]`, `Projection[S, R]`, and `Linked.Compute[S, T]` | Callback aliases replace inline function types. |
| Router guards as plain function lists | `Array[Route.Guard]` for guards (0.1.2) and `Array[(Str, Resolver)]` for resolvers, where a resolver returns `Result[Str, Str]` (0.1.2) | Guard and resolver types are named. |
| `linkedSignal` with a bare function | `Linked.Compute[S, T]` | The facade takes the named alias. |

> [!NOTE]
> `Signal.set` and `Signal.update` are atomic per signal. A read-then-write sequence that is split across two calls is still two steps, so move it into `Signal.update` when the new value depends on the old one.

```pudu
let count = Signal.create(&env.rt, 0)

Signal.update(&count, fn(n: Int) -> Int { n + 1 })
```

## 4. Review preview features

Every `@unstable` feature you use must be listed under `[unstable] features` in `pudu.toml`. When the release makes a feature stable, its name is no longer needed. Check the feature list against the current names in [Versioning and releases](releases.md).

```toml
[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]
```

The four names and the APIs each one gates are:

| Feature | Gated APIs |
| --- | --- |
| `inspector` | `Smf.inspectorPage` and the inspector layout |
| `time-travel` | `SignalStore.undo`, `SignalStore.redo`, and `SignalStore.historyDepth` |
| `http-resource` | `HttpResource` and its reload API |
| `signal-forms` | `Smf.form` and `SignalForm` |

A gated API that is called without its feature listed in `[unstable] features` is rejected, so list each feature that your code calls.

## 5. Run the checks

Run the same checks that CI runs. Use your own source folders in place of the SMF folder list.

```bash
pudu check $(find src test -name '*.pudu')
pudu fmt --check src test
pudu lint src test
pudu test test
```

If your project also has `examples` or `bench` folders, add them to each command in the same way CI does. The [CLI and tooling](cli.md) page lists the full CI sequence.

## 6. Confirm behaviour

A clean compile does not prove that a page or a route still behaves the same. Check these areas by hand:

- Each route that uses a guard still reaches the page you expect, and each guard that rejects still reports `GuardRejected`.
- Each form still reports the same validation codes for the inputs you use in tests.
- Each server-rendered page hydrates in the browser, and the state payload contains the signals the bridge binds to.

## Changes recorded in the changelog

These entries from `wiki/CHANGELOG.md` change code that compiled against an earlier state. Each row names the entry that records the change.

| Change | Changelog entry | What to do |
| --- | --- | --- |
| Token requirement lists take `Token.ref` | 2026-12-07, Router Route Injector Lifecycle | Wrap each requirement in `Token.ref(&tok)`. |
| `MultiMismatch` removed | 2026-12-07, Router Route Injector Lifecycle | Replace multi-token reads with `Injector.injectMulti`. |
| `Provider` lost its `multi` field | 2026-12-07, Router Route Injector Lifecycle | Use the multi provider constructors. |
| `createRouter` takes `Array[Route.Route]` | 2026-12-07, Router Route Injector Lifecycle | Pass the array of `Route` values. |
| Route definitions moved to `Web.Route` | 2026-12-07, Router Route Injector Lifecycle | Update imports to `PuduLangSmf.Web.Route` and `PuduLangSmf.Web.RoutePath`. |
| `linkedSignal` takes `Linked.Compute` | 2026-12-07, Router Route Injector Lifecycle | Pass a `Linked.Compute[S, T]` function. |
| `Router.navigateAsync` and `Navigation` added | 2026-12-07, Router Route Injector Lifecycle | Use the async handle to cancel superseded navigations. |
| `NavOutcome.Cancelled` added | 2026-12-07, Router Route Injector Lifecycle | Handle the new variant in each `match` on `NavOutcome`. |
| Signal writes are atomic per signal | 2026-12-07, Router Route Injector Lifecycle | Use `Signal.update` for read-modify-write sequences. |
| Unused `ScopeSpec` and provider label helpers removed | 2026-12-07, Router Route Injector Lifecycle | Remove any calls to them. |

## Worked example: a route table upgrade

After the upgrade, validate the route table before you build the router. The constructors `Route.route` and `Route.redirect` live in `PuduLangSmf.Web.Route`, and `Smf.createRouter` takes the array of routes directly.

```pudu
let routes = [
  Route.route("/", "Home", homePage),
  Route.redirect("/home", "/")
]

let check = Smf.validateRoutes(&routes)

if !check.isValid {
  1
} else {
  let router = Smf.createRouter(&env, routes, "/")
  0
}
```

`homePage` stands for a renderer function in your project. The signatures are the ones in `src/PuduLangSmf/Web/Route.pudu`.

## Troubleshooting

### The compiler reports an unknown name after the upgrade

The name probably moved. Search the changelog for the old name, then use the replacement in the table in step 3. Names that were removed have no replacement, so remove the call.

### A `match` on a navigation outcome no longer compiles

`NavOutcome` gained `Cancelled(Str)`. The variant is returned when a navigation is stopped before it commits, for example when a newer navigation supersedes it. Add a case that handles it in each `match`.

### The checks pass but a route renders the wrong page

Check the specificity ranks. A static segment outranks a typed parameter, and a trailing `**` ranks below an exact end of pattern. The ranks are listed in the [Configurations](configurations.md) limits table, and the ordering rules are described in [Routing](../guide/routing.md).

## Checking the upgrade

Run the checks from step 5 and the behaviour checks from step 6 on a clean build. Keep the changelog entry open while you review, and note any change that your project depends on and that the table above does not cover.

## Next steps

- Read the [Migrations](migrations.md) recipes for each breaking change in more detail.
- Read the [Error encyclopedia](errors.md) to learn the codes you may see after the upgrade.
- Read [Versioning and releases](releases.md) to check which preview names are still in use.
