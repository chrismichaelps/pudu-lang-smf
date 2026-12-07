---
title: Installation
description: Add Pudu State Management Foundation to your project, run a first reactive program, and enable preview features.
---

> [!TIP]
> Start with the [documentation overview](../index.md) to see how these guides are organized, then return here to add the dependency to your project.

## What you get

Pudu State Management Foundation (SMF) is a package that gives Pudu programs a reactive state layer. It provides hierarchical dependency injection, generic signals, linked signals, declarative async resources, composable stores, schema-driven forms, and server-side hydration. Everything is imported from one facade module, `PuduLangSmf`, which this guide refers to as `Smf`:

```pudu
import PuduLangSmf as Smf
```

The facade re-exports the common constructors. Specialized types, such as `SignalStore` or `Resource`, live in their own modules and are imported by their full path.

## Requirements

| Requirement | Value |
| --- | --- |
| Pudu language | `>=0.1.4 <0.2.0` |
| Package name | `@chrismichaelps/pudu-lang-smf` |
| Package version | `0.1.0` |

The package declares its own dependencies in `pudu.toml`: the validator, log, resilience, mediator, and HTTP client packages. You do not need to add them yourself to use the core signals, injection, and store APIs.

## Add the dependency

Declare the package in the `[dependencies]` table of your project's `pudu.toml`:

```toml
[package]
name = "my-app"
version = "0.1.0"
language = ">=0.1.4 <0.2.0"
root = "MyApp"

[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.0"
```

Then fetch and lock the dependencies:

```bash
pudu install
```

`pudu install` resolves the version range, downloads the package and its own dependencies, and writes the resolved versions to `pudu.lock`. Commit `pudu.lock` with your project so that every machine builds against the same versions.

> [!NOTE]
> If `pudu install` reports that the language version is out of range, check that your toolchain is at least `0.1.4` and below `0.2.0`. The package refuses to build against other language versions.

## Project layout

The manifest tells the toolchain where your source lives. SMF's own `pudu.toml` uses two keys for this:

| Key | Meaning | SMF value |
| --- | --- | --- |
| `source` | Directory that holds the `.pudu` files. | `"src"` |
| `root` | Top-level module namespace under `source`. | `"PuduLangSmf"` |

A typical application follows the same shape. Keep runnable entry points and modules under `src/`, and keep test modules in a separate `test/` directory, the convention SMF's own repository follows:

```text
my-app/
  pudu.toml
  pudu.lock
  src/
    MyApp.pudu
  test/
    MyAppTest.pudu
```

Commit `pudu.lock`. Do not edit it by hand.

## Your first program

All reactive state in SMF lives inside an injector. An injector owns its own isolated reactive runtime and a `DestroyRef`, so there is no global mutable state. You create the injector with `Smf.createEnvironment`, create signals and derived values inside it, and destroy it when you are done.

Create `src/MyApp.pudu` with the following program:

```pudu
module MyApp

import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Signals.Signal as Signal

fn main() -> Int {
  let env = Smf.createEnvironment("app", [])
  let count = Smf.signal(&env, 1)
  let doubled = Smf.computed(&env, fn() -> Int { Signal.get(&count) * 2 })

  Signal.set(&count, 4)
  let result = Computed.get(&doubled) // 8
  Injector.destroy(&env)
  if result == 8 { 0 } else { 1 }
}
```

Walk through what happens:

1. `Smf.createEnvironment("app", [])` builds a root injector with no providers. The name appears in diagnostics.
2. `Smf.signal(&env, 1)` creates a writable signal holding `1`.
3. `Smf.computed(&env, ...)` creates a lazy derived value. It reads `count` through `Signal.get`, so it tracks that dependency.
4. `Signal.set(&count, 4)` writes a new value. The computed value is not recomputed yet.
5. `Computed.get(&doubled)` reads the derived value, which recomputes to `8`.
6. `Injector.destroy(&env)` tears down the injector and everything registered under its `DestroyRef`.

Run the program with the Pudu runner:

```bash
pudu run src/MyApp.pudu
```

The process exits with status `0` when the result is `8`.

> [!TIP]
> Read the reactive model in [Signals](signals.md) before building larger features. The rest of the SMF guide assumes you know how `Signal.get` tracks reads and how `Signal.set` triggers updates.

## How it works

Each step in the first program maps to a small piece of runtime state. The environment holds one isolated runtime, which stores the version clock and the set of reactive producers. The `DestroyRef` is the list of cleanup hooks that run when the environment is destroyed.

When `Signal.set` writes `4`, it advances the version of `count`. Nothing else runs at that point. When `Computed.get` reads `doubled`, the runtime sees that `count` has a newer version than the one the derived value saw, runs the derivation once, and returns `8`. Reading the same value again would return the cached result without running the derivation.

`Injector.destroy` runs the hooks in reverse order of registration. Here there are none, so the call only marks the environment as finished. Any signal created from the environment is then no longer tied to live work.

## A second program: a bound value

The first program creates no providers. The second adds a token and reads it through `Injector.inject`, which is the usual way a service reaches application code.

```pudu
module MyApp

import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

fn main() -> Int {
  let apiTok = Token.create[Str]("api.url", "API endpoint")
  let env = Smf.createEnvironment("app", [Injector.useValue(&apiTok, "https://api.pudu.org")])
  let endpoint = match Injector.inject(&env, &apiTok) {
    case Ok(u) => u
    case Err(_) => ""
  }
  Injector.destroy(&env)
  if endpoint == "https://api.pudu.org" { 0 } else { 1 }
}
```

The token is created once and bound once in the root environment. The lookup returns `Ok` with the bound string, and the `match` unwraps it. A lookup with no binding would return `Err(NotFound(...))`, which the `match` turns into an empty string here.

## Enable preview features

Four SMF features are marked `@unstable` while their ergonomics settle. Each one is gated by the feature list in your manifest, so enable it there before you depend on it. Enable any subset under the `[unstable]` table in `pudu.toml`:

```toml
[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]
```

| Feature | Unlocks |
| --- | --- |
| `inspector` | `Smf.inspectorPage`, the standalone reactive state and DI inspector document. |
| `time-travel` | `SignalStore.undo`, `SignalStore.redo`, and `SignalStore.historyDepth`. |
| `http-resource` | The `PuduLangSmf.Resource.HttpResource` module. |
| `signal-forms` | `Smf.form` and the `PuduLangSmf.Forms.SignalForm` module. |

Enable only what you use. A feature you list but do not call has no effect on your program.

## Behaviour details

- SMF's own `pudu.toml` sets the `language`, `source`, `root`, `[unstable]`, and `[dependencies]` entries described in this guide. Your project's manifest uses the same tables.
- The environment name is used only for diagnostics and layer labels. Two environments with the same name are still separate runtimes.
- `Injector.destroy` runs the registered hooks once. Calling it again on the same environment does nothing.
- An environment created by `Smf.createEnvironment` has no ancestors. Use `Injector.createChild` when a feature needs to inherit its parent's bindings.

## Verify the setup

Once the dependency resolves and your first program runs, check the rest of the toolchain against the package. Run the package's own checks from the project root:

```bash
pudu check src/MyApp.pudu
pudu test test
```

`pudu check` type-checks the files you name. `pudu test` runs each test module in the directory you pass. See [Testing](testing.md) for how to write test modules with the `Std.Test` API and the SMF fixtures.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `pudu install` reports the language version is out of range | The toolchain is older than `0.1.4` or at `0.2.0` or newer | Install a toolchain that satisfies `>=0.1.4 <0.2.0` |
| Edits to `pudu.toml` have no effect | The lock file was not refreshed | Run `pudu install` after each dependency or feature change |
| A call to `Smf.inspectorPage` is rejected | The `inspector` feature is not listed under `[unstable]` | Add the feature and run `pudu install` |
| A call to `Smf.form` is rejected | The `signal-forms` feature is not listed | Add the feature and run `pudu install` |
| The first program exits with a non-zero status | The computed value did not read `8` | Check that the signal was written before the read, and that the derivation reads `count` |
| A lookup returns `NotFound` | The token was not bound in the environment, or it was bound in a child | Bind it in the environment you query, or query the child that holds it |

## Common mistakes

- **Forgetting `pudu install` after editing `pudu.toml`.** The lock file is not updated by editing the manifest alone. Run `pudu install` after every dependency change.
- **Using an unstable function without enabling its feature.** Each unstable API is declared with `@unstable("<feature>")`. Add that feature to `[unstable]` rather than copying the function into your own code.
- **Creating an injector and never destroying it.** Scoped resources and effects registered under the injector stay alive until `Injector.destroy` runs.
- **Mixing injectors.** A signal created with one injector's runtime cannot be read through another injector. Create every signal from the injector that owns the code using it.

## Next steps

- [Signals](signals.md): the reactive primitives that the rest of SMF builds on.
- [Dependency injection](di.md): providers, tokens, and hierarchical injectors.
- [Service layers](layers.md): structuring multi-service dependency graphs.
