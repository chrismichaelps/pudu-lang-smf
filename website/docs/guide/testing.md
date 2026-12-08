---
title: Testing with TestBed
description: Write deterministic SMF tests with isolated injectors, non-mutating provider overrides, component mounting, effect flushing, and shared fixtures.
---

## Why a test bed exists

SMF state is reactive, so a test that reads a value right after a write can see a result that depends on when effects run. Global state makes the problem worse, because one test can leave a signal or injector behind for the next. A `TestBed` solves both problems. It gives each test its own isolated injector, holds effects until you ask for them, and lets you override providers in a child scope without touching the base configuration.

The bed lives in `PuduLangSmf.Testing.TestBed`. Create one with `Smf.testBed`:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiTok = Token.create[Str]("api.url", "API URL")
let bed = Smf.testBed("widget", [Injector.useValue(&apiTok, "https://prod.example")])
```

The bed owns a fresh injector labelled `test:<name>`. Effects you register with it wait until you call `TestBed.flush`.

## Isolated overrides

`TestBed.overrideValue` creates a child injector that replaces one token's value. The parent is not changed, so a sibling test that uses the base bed sees the original value:

```pudu
let mocked = TestBed.overrideValue(&bed, &apiTok, "https://mock.local")

let baseUrl = Result.unwrapOr(TestBed.inject(&bed, &apiTok), "")     // "https://prod.example"
let mockUrl = Result.unwrapOr(TestBed.inject(&mocked, &apiTok), "")  // "https://mock.local"
```

`TestBed.inject` resolves a token and returns a `Result` with `DiError` on failure. Use `Result.unwrapOr` in tests where a missing value should produce a default that the assertion then rejects.

Destroy the override and the base bed when the test finishes. Destruction cascades to every component and effect the bed owns:

```pudu
TestBed.destroy(&mocked)
TestBed.destroy(&bed)
```

## Deterministic effect flushing

An effect runs when it is created and again each time a signal it read is written. Inside a test bed, the rerun is deferred until you flush. That lets a test count exactly how many times an effect ran.

Create the effect in the bed's injector, then track it:

```pudu
import PuduLangSmf.Core.Callback {Callback, CallbackOf}
import PuduLangSmf.Signals.Signal as Signal
import Std.Sync as Sync

var bed = Smf.testBed("counter", [])
let count = Smf.signal(&bed.env, 1)
let runs = Sync.counter(0)

let eff = Smf.effect(&bed.env, fn(_onCleanup: CallbackOf[Callback]) -> () {
    let _v = Signal.get(&count)
    let _n = Sync.increment(&runs, 1)
  })

bed = TestBed.trackEffect(&bed, eff)
```

`TestBed.trackEffect` returns a copy of the bed with the effect added, so rebind the result. Then flush:

```pudu
let initialFlush = TestBed.flush(&bed)  // 0, the effect already ran once on creation
Signal.set(&count, 2)
let dirtyFlush = TestBed.flush(&bed)    // 1, the effect re-ran
```

`TestBed.flush` returns the number of effects that re-ran. A clean flush returns `0`, and a flush after one write returns `1`. Assert these counts to catch effects that run too often or not at all.

## Mounting components

`TestBed.mount` renders a component inside the bed's injector, so the component reads the bed's providers. Define the component with `Component.define`, mount it, then read its HTML with `Component.html`:

```pudu
import Std.Html.Build as H
import Std.Map as Map
import PuduLangSmf.Web.Component as Component

let labelTok = Token.create[Str]("widget.label", "Widget Label")
let bed = Smf.testBed("widget", [Injector.useValue(&labelTok, "Ready")])

let spec = Component.define("smf-badge", fn(ctx: &Component.Context) -> H.Node {
    let lbl = Result.unwrapOr(Injector.inject(&ctx.injector, &labelTok), "missing")

    H.span().says(lbl)
  })

let mounted = TestBed.mount(&bed, &spec, Map.empty())
let html = Component.html(&mounted)   // contains "Ready"

TestBed.destroy(&bed)
```

Pass a `Map[Str, H.Node]` as the third argument to fill content slots. `Map.empty()` is correct for a component without projected content.

## Writing a test suite

Each test module has a `main` that builds a suite from named checks, runs it, and reports failures. The `Std.Test` module provides the structure:

```pudu
import Std.Io as Io
import Std.Test as Test

fn main() -> Int {
  let checks = Test.suite("Widget", &[
      Test.that("mounts with the bed provider", mountsWithProvider()),
      Test.that("flushes only dirty effects", flushesDirtyOnly())
    ])
  let ran = Test.run(&checks)

  for failure in Test.failuresOf(&ran) {
    let _reported = Io.writeErrorLine(failure)
  }

  Test.report(&ran)
}
```

Each check is a function returning `Bool`. Keep the bed and the setup inside the check, so that no state leaks between checks. Destroy the bed before returning.

### Asserting with schemas

The repo's tests assert facts with `PuduLangValidator` rather than comparing values one by one. Collect the observed values in a record, then describe the expected values with `Security.check`:

```pudu
import PuduLangSmf.Core.Security as Security
import PuduLangSmf.Testing.Fixtures as Fixtures
import PuduLangValidator.Validator as Validator

type MountFacts = { initialRuns: Int, dirtyFlush: Int, html: Str }

fn mountSchema() -> Validator.Validator[MountFacts] {
  Security.schema([
      Security.check("initialRuns", |f: MountFacts| f.initialRuns, |n: Int| n == 1, "EffectInitial", "An effect must run once on creation."),
      Security.check("dirtyFlush", |f: MountFacts| f.dirtyFlush, |n: Int| n == 1, "DirtyFlush", "A dirty flush must run the changed effect."),
      Security.check("html", |f: MountFacts| f.html, |h: Str| h.contains("Ready"), "MountedLabel", "A mounted component must read bed providers.")
    ])
}
```

Build the facts record from the observed values, then return the validation result as the check:

```pudu
fn checkMountAndFlush() -> Bool {
  let facts = MountFacts{initialRuns: 1, dirtyFlush: 1, html: "<span>Ready</span>"}
  let schema = mountSchema()

  Validator.validate(&schema, facts).isValid
}
```

When a check fails, the failing rule's message is the one that identifies the broken behaviour, so write messages that state the expected behaviour rather than the symptom.

## Fixtures

`PuduLangSmf.Testing.Fixtures` provides small, named callbacks that the specs reuse. Import the module and use the helpers directly:

| Fixture | Signature | Use |
| --- | --- | --- |
| `Fixtures.holds` | `Bool -> Bool` | Accepts a fact that must hold, as a rule predicate. |
| `Fixtures.fails` | `Bool -> Bool` | Accepts a fact that must not hold. |
| `Fixtures.refuse` | `&Route.RouteContext -> Route.Verdict` | A route guard that always returns `Deny`. |
| `Fixtures.page(label)` | `Str -> Route.Renderer` | A route renderer showing a fixed paragraph. |
| `Fixtures.view(label)` | `Str -> Component.Renderer` | A component renderer showing a fixed paragraph. |
| `Fixtures.text(label)` | `Str -> Thunk[H.Node]` | A node thunk showing a fixed span. |
| `Fixtures.constant(value)` | `Str -> Injector.Factory[Str]` | A factory that always returns the same string. |
| `Fixtures.bump(counter, amount)` | `Sync.Counter, Int -> Callback` | A callback that adds to a shared counter, useful for counting releases. |

Use `Fixtures.holds` and `Fixtures.fails` directly as predicates in a `Security.check` when the observed value is already a `Bool`, as the shipped tests do for teardown and cancellation checks.

## Running the tests

Run a test module with `pudu test`, passing the path to the file or directory. The repository runs its own suites this way:

```bash
pudu test test
```

Run the type checker over the source and test files before running tests, so that a type error is not reported as a test failure:

```bash
pudu check $(find src test examples -name '*.pudu')
```

> [!TIP]
> While you work on one area, pass a single test module's path to `pudu test`, the same way the repository runs its layer suite with `pudu test tools/LayersTest.pudu`. A narrow run is faster than the full directory.

## Common mistakes

- **Expecting effects to run without a flush.** Inside a test bed, effects wait for `TestBed.flush`. A count of zero before a flush is correct.
- **Dropping the rebound bed.** `TestBed.trackEffect` returns a new bed. Use `bed = TestBed.trackEffect(&bed, eff)` so the effect is tracked.
- **Forgetting to destroy the bed.** Each bed owns an injector. Leaving it undestroyed leaks components and effects into later checks.
- **Overriding the base bed instead of a child.** Use `TestBed.overrideValue`, which returns a child bed, rather than mutating the base. Assert the base value is unchanged.
- **Assuming a missing token fails the check.** `TestBed.inject` returns a `Result`. Handle the `Err` case explicitly so that a missing provider fails the assertion rather than passing silently.

## Next steps

- [Signals](signals.md): the reactive behaviour that effects and flushing depend on.
- [Dependency injection](di.md): providers, tokens, and the overrides a test bed builds on.
- [Service layers](layers.md): validating dependency graphs and swapping layers in tests.
- [Resources and HTTP](resources.md): asserting resource states and cancellation.
