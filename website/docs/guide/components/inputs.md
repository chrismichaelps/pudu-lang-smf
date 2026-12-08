---
title: Accepting Data with Inputs
description: Pass reactive values into components using Binding.InputSignal.
---

> [!TIP]
> This guide assumes you have read [Essentials](../essentials.md) and [Signals](../signals.md).

## What an input is

An input is a value a parent passes down to a component. In Pudu SMF an input is a `Binding.InputSignal[T]`, a reactive cell that the parent writes and the component reads. Reading an input inside a computed or effect records it as a dependency, so the derived value updates when the parent writes a new value.

Inputs come in two forms:

| Form | Created by | Before the parent binds a value |
|------|------------|---------------------------------|
| Optional input | `Smf.input(&env, name, defaultValue)` | Reads return the default |
| Required input | `Binding.inputRequired(&env.rt, name)` | Reads return an error |

`Smf.input` is the facade function, and it creates an optional input with a default. `Binding.inputRequired` is not exposed on the facade, so import `PuduLangSmf.Signals.Binding` to use it.

## Declaring and reading an optional input

Create the input in an environment, then read it with `Binding.readInput`. The read returns a `Result[T, Str]`, which holds the bound value or an error message:

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Binding as Binding
import Std.Result as Result

let env = Smf.createEnvironment("cards", [])
let title = Smf.input(&env, "title", "Untitled")

let current = Result.unwrapOr(Binding.readInput(&title), "")
```

Until the parent binds a value, `readInput` returns the default, so `current` is `"Untitled"`.

## Binding a value from the parent

The parent holds the input handle and writes to it with `Binding.bindInput`. Writing replaces the stored value:

```pudu
Binding.bindInput(&title, "Dashboard")

let updated = Result.unwrapOr(Binding.readInput(&title), "")
```

`updated` is now `"Dashboard"`. Each write notifies anything that depends on the input.

## Deriving state from an input

To derive a value from an input, wrap the read in `Smf.computed`. The computed value is lazy and memoized, so it recomputes only after its input changes:

```pudu
import PuduLangSmf.Signals.Computed as Computed

let labelled = Smf.computed(&env, fn() -> Str {
  Result.unwrapOr(Binding.readInput(&title), "") + " (draft)"
})

Binding.bindInput(&title, "reports")
let label = Computed.get(&labelled) // "reports (draft)"
```

Writing an equal value does not recompute the derivation, because the signal runtime short-circuits equal writes.

## Required inputs

A required input has no default. Reading it before the parent binds a value returns `Err`, with a message naming the input. Use one when the component cannot render sensibly without the value:

```pudu
let userId: Binding.InputSignal[Int] = Binding.inputRequired(&env.rt, "id")

let before = Binding.readInput(&userId)
// before is Err("SMF0104: Required input read before binding: input 'id'. See https://www.pudu-lang-smf.dev/errors/SMF0104")

Binding.bindInput(&userId, 42)
let after = Binding.readInput(&userId)
// after is Ok(42)
```

> [!NOTE]
> A required input is checked at read time, not at mount time. A component that reads the input during rendering fails at that point if the parent never bound it, so bind required inputs before mounting.

## Why inputs are reactive

An input is a signal, so it takes part in the same dependency graph as every other signal in the environment:

- Computed values that read an input recompute lazily, only when the input's value actually changes.
- Equal writes are short-circuited, so binding the same value again does nothing.
- An effect that reads an input is destroyed with the injector that owns it, so it stops when the component is torn down.

## Choosing between default and required

Pick the input form from what the component can do without the value:

| The component can | Use |
|-------------------|-----|
| Render something sensible with a fallback, such as a title or a page size | `Smf.input` with a default |
| Do nothing useful until the parent provides data, such as a user ID | `Binding.inputRequired` |

A default keeps the component usable at mount time with no parent binding. A required input makes a missing binding visible as an error instead of a silently wrong value.

## Verifying an input in a test

The same `Result` shape makes inputs easy to assert on. This check mirrors the one in `PuduLangSmf.SignalsTest`, covering the default, the required error, and the bound value:

```pudu
let env = Smf.createEnvironment("input-test", [])
let title = Smf.input(&env, "title", "Default")
let req: Binding.InputSignal[Int] = Binding.inputRequired(&env.rt, "id")

let defaulted = Binding.readInput(&title)       // Ok("Default")
let unbound = Binding.readInput(&req)           // Err(...)
Binding.bindInput(&req, 42)
let bound = Binding.readInput(&req)             // Ok(42)
```

Assert the `Ok` and `Err` variants directly so a regression that reads an unbound input as a value fails the test.

## Functions used on this page

| Function | Purpose |
|----------|---------|
| `Smf.input(&env, name, defaultValue)` | Creates an optional input with a default |
| `Binding.input(&rt, name, defaultValue)` | Same as `Smf.input`, taking a runtime |
| `Binding.inputRequired(&rt, name)` | Creates a required input with no value |
| `Binding.bindInput(&input, value)` | Writes a value into an input |
| `Binding.readInput(&input)` | Reads the value as a `Result` with dependency tracking |
| `Smf.computed(&env, derive)` | Creates a lazy derived value from inputs |
| `Computed.get(&computed)` | Reads a computed value |

## How it works

An input is a `Signal` that holds an `Option[T]`. Creating an optional input with `Smf.input` (or `Binding.input`) stores the default as a bound value, so the first read returns it. Creating a required input with `Binding.inputRequired` stores `None`. The `readInput` function reads the signal, and maps `Some(v)` to `Ok(v)` and `None` to an error whose text names the input.

Binding writes go through `Binding.bindInput`, which sets the signal to `Some(value)`. The signal's equality check decides whether anything changes. Writing a value equal to the current one leaves the signal's version unchanged, so a computed value that depends on the input is not recalculated. Writing a different value increments the version, and the next read of a dependent computed value recomputes it.

Reads record dependencies. `readInput` is called inside a computed derivation or an effect, so the computed value or effect is subscribed to the input. When a bound value changes, the dependent computed value is marked stale and recomputes the next time it is read. Effects that read the input are scheduled by the same runtime. Effects are tied to the injector that created them, so an effect stops when that injector is destroyed.

The example below uses a computed value over an optional input. It shows that an equal write does not recompute the derivation, which is the behaviour the signal's equality check provides.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Binding as Binding
import PuduLangSmf.Signals.Computed as Computed
import Std.Result as Result

let env = Smf.createEnvironment("cards", [])
let title = Smf.input(&env, "title", "Untitled")

let heading = Smf.computed(&env, fn() -> Str {
  Result.unwrapOr(Binding.readInput(&title), "") + " panel"
})

Binding.bindInput(&title, "Reports")
let first = Computed.get(&heading)    // "Reports panel"

Binding.bindInput(&title, "Reports")
let second = Computed.get(&heading)   // "Reports panel", no new derivation
```

The second write sends the same value, so the signal short-circuits and the computed value keeps its cached result. A different value, such as `"Billing"`, would bump the version and recompute the heading on the next read.

## Behaviour details

- A default on an optional input is the starting value, and it is not the same as a required input. Once the parent binds a value, reads return that value, and the default is no longer visible.
- A required input that is never bound returns `Err` on every read. Binding it later makes the next read return `Ok` with no other change.
- `readInput` returns a `Result`, so the error branch must be handled. `Result.unwrapOr` is the shortest form when a fallback is acceptable.
- Inputs belong to the runtime of the environment that created them. Create and bind them through the same environment that the component uses.
- The input is read-only from the component's side. The component has no function that writes to the input, so writes come only from the parent that holds the handle.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `readInput` returns `Err` with `SMF0104` ("read before binding") | A required input was read before the parent called `bindInput` | Bind the value before mounting the component, or use `Smf.input` with a default |
| A computed value shows an old title | The computed value was created outside the reactive read, so no dependency was recorded | Read the input inside the computed derivation |
| An effect keeps running after the component is gone | The effect was created in a different injector than the component | Create the effect from the component's own injector so teardown reaches it |
| Two equal writes trigger no update | The signal short-circuits equal values | This is intended. Write a different value when a change is needed |
| The value type does not match | The input was declared with one type and read as another | Use the same type parameter on the declaration and every read |

## Common mistakes

- Expecting `readInput` to return the value directly. It returns a `Result`, so unwrap it with `Result.unwrapOr` or match on it.
- Reading a required input before the parent binds it. The read returns `Err`, and rendering code that assumes `Ok` will misbehave.
- Creating an input in one environment and binding it from another. Inputs belong to the runtime they were created in, so bind and read them through the same environment.
- Using an input to hold data the component changes itself. An input is read-only from the component's side. If the component needs to write a value back, use a model, see [Custom events and models](outputs.md).

## Next steps

- [Custom events and models](outputs.md) covers sending values back to the parent.
- [Anatomy of components](index.md) shows where inputs sit in the component.
- [Lifecycle and teardown](lifecycle.md) explains how effects reading inputs are cleaned up.
- [Components and directives](../components.md) returns to the section overview.
