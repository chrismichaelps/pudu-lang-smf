---
title: Dependency providers
description: Binding constant values, memoized factories, token aliases, and multi-value contributions with the Injector use constructors.
---

> [!TIP]
> Read [Injection tokens](tokens.md) first. Every provider binds one token, and the constructors on this page take the tokens that tokens.md defines.

## What a provider is

A provider tells an injector how to answer one token. You never construct the answer yourself. You pass a provider to `Injector.createEnvironment`, `Injector.createChild`, or `Injector.createHost`, and the injector builds a binding for each provider in the layer it belongs to.

Every provider is built with one of five constructors. Each constructor fixes the kind of answer the token gives.

| Constructor | Token type | Answer |
| --- | --- | --- |
| `Injector.useValue(&tok, value)` | `InjectionToken[T]` | The same value on every lookup. |
| `Injector.useFactory(&tok, make)` | `InjectionToken[T]` | The result of `make`, built once per layer. |
| `Injector.useExisting(&alias, &target)` | `InjectionToken[T]` | Whatever `target` resolves to. |
| `Injector.useMultiValue(&tok, value)` | `MultiToken[T]` | Appends one entry to the collection. |
| `Injector.useMultiFactory(&tok, make)` | `MultiToken[T]` | Appends the result of `make` to the collection. |

## Constant values with `useValue`

`useValue` binds a value that is known when the injector is created. The value is returned unchanged on every lookup.

```pudu
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let apiTok = Token.create[Str]("api.url", "API URL")
let env = Injector.createEnvironment("app", [
  Injector.useValue(&apiTok, "https://api.pudu.local")
])
```

Use `useValue` for configuration that does not depend on other services. Anything that needs another token should use `useFactory`.

## Built values with `useFactory`

`useFactory` takes a factory of type `Injector.Factory[T]`, which is `fn(&Injector) -> T`. The factory receives the injector view of the layer that holds the provider, so any token it reads is resolved from that layer and its ancestors.

```pudu
let portTok = Token.create[Int]("app.port", "Port")
let urlTok = Token.create[Str]("app.url", "URL")

let env = Injector.createEnvironment("app", [
  Injector.useValue(&portTok, 8080),
  Injector.useFactory(&urlTok, fn(inj: &Injector.Injector) -> Str {
    "http://localhost:" + show(Result.unwrapOr(Injector.inject(inj, &portTok), 0))
  })
])
```

### Memoization

A factory provider builds its value once per layer that holds it, then serves the same value on later lookups. The memo is stored on the layer, so each layer that binds the provider keeps its own value.

The following test scenario from the source tree shows the rule. A factory bound in the root reads `name` from the root, even when a child shadows `name` with a different value.

```pudu
let nameTok = Token.create[Str]("svc.name", "Name")
let greetTok = Token.create[Str]("svc.greet", "Greeting")
let root = Injector.createEnvironment("root", [
  Injector.useValue(&nameTok, "root"),
  Injector.useFactory(&greetTok, fn(inj: &Injector.Injector) -> Str {
    "hi " + Result.unwrapOr(Injector.inject(inj, &nameTok), "?")
  })
])
let child = Injector.createChild(&root, "child", [
  Injector.useValue(&nameTok, "child")
])

let greeting = Injector.inject(&child, &greetTok)
// greeting == Ok("hi root")
// The factory read its own layer, not the requester's.
let name = Injector.inject(&child, &nameTok)
// name == Ok("child")
```

Because the factory is bound in the root, it sees the root's `name`. The child keeps its own value for direct lookups.

## Worked example: counting factory builds

The dependency injection test suite checks that a factory builds once, even when it is read twice. The factory counts its own calls, and both reads return the same value.

```pudu
import Std.Result as Result
import Std.Sync as Sync
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token

let factoryCalls = Sync.counter(0)
let logger = Token.create[Str]("sys.logger", "Logger")
let rootEnv = Injector.createEnvironment("root", [
  Injector.useFactory(&logger, fn(inj: &Injector.Injector) -> Str {
    let _ = Sync.increment(&factoryCalls, 1)

    "logger@" + inj.name
  })
])

let first = Injector.inject(&rootEnv, &logger) // Ok("logger@root")
let second = Injector.inject(&rootEnv, &logger) // Ok("logger@root"), from the memo
let builds = Result.unwrapOr(Sync.count(&factoryCalls), 0) // 1
```

## Aliases with `useExisting`

`useExisting` makes one token answer with the value of another token. Both tokens must carry the same value type. The target is resolved from the layer that holds the alias.

```pudu
let primaryTok = Token.create[Str]("api.primary", "Primary URL")

let env = Injector.createEnvironment("app", [
  Injector.useValue(&apiTok, "https://api.pudu.local"),
  Injector.useExisting(&primaryTok, &apiTok)
])

let primary = Injector.inject(&env, &primaryTok)
// primary == Ok("https://api.pudu.local")
```

An alias cycle is an error, not a loop. Two aliases that point at each other return `Err(Cycle(path))`, as the next section explains.

```pudu
let aTok = Token.create[Str]("cycle.a", "A")
let bTok = Token.create[Str]("cycle.b", "B")

let env = Injector.createEnvironment("cycle", [
  Injector.useExisting(&aTok, &bTok),
  Injector.useExisting(&bTok, &aTok)
])

let result = Injector.inject(&env, &aTok)
// result is Err(Cycle(["cycle.a", "cycle.b", "cycle.a"]))
```

## Cycles

`Injector.Cycle(path)` reports a loop in resolution. It covers alias loops and factory loops, where a factory injects a token that leads back to itself. The path lists the tokens in the order they were resolved and ends with the token that closes the loop. Nothing recurses forever. A cycle fails the whole top-level request: the factory that closes the loop receives `Err(Cycle(path))`, every factory in that request discards the value it built, and the caller receives `Err(Cycle(path))` with the full path. A fallback built inside a cycle never reaches the caller and is never cached, so a later request retries.

```pudu
import PuduLangSmf.Di.Diagnostics as Diagnostics

let result = Injector.inject(&env, &aTok)

match result {
  case Ok(value) => value
  case Err(Injector.Cycle(path)) => "loop of " + show(path.len()) + " tokens"
  case Err(other) => Diagnostics.describe(&other)
}
```

For a readable message, `Diagnostics.describe(&err)` renders the same loop as `SMF0200: Circular dependency in injection: cycle.a -> cycle.b -> cycle.a. See https://www.pudu-lang-smf.dev/errors/SMF0200`.

## Collections with `useMultiValue` and `useMultiFactory`

Multi providers append to a `MultiToken`. `useMultiValue` appends a fixed value. `useMultiFactory` appends the result of a factory, and the factory runs on every collection, so it is not memoized.

```pudu
let handlersTok = Token.multi[Str]("app.handlers", "Handlers")

let root = Injector.createEnvironment("root", [
  Injector.useMultiValue(&handlersTok, "audit"),
  Injector.useMultiFactory(&handlersTok, fn(_inj: &Injector.Injector) -> Str { "metrics" })
])
let feature = Injector.createChild(&root, "feature", [
  Injector.useMultiValue(&handlersTok, "cache")
])

let all = Injector.injectMulti(&feature, &handlersTok)
// all == ["audit", "metrics", "cache"]
```

Entries are returned root first, then each child in turn down to the local injector.

## How it works

When a layer is built, each provider is turned into a binding for that layer. A value binding stores its value at creation time, so a lookup only writes that value into the request's hand-off. A factory binding keeps an empty memo. The first lookup that reaches it runs the factory against the layer's view, stores the result in the memo, and every later lookup in the same layer reuses the stored value. An alias binding stores nothing: each lookup asks the layer's view to resolve the target again, so the target's own binding (and memo) decides the answer. A multi binding is appended to a list for its token, and the collection step runs every appender from the root down.

## Choosing a constructor

| Need | Use |
| --- | --- |
| A fixed configuration value | `useValue` |
| A service that reads other tokens, built once per layer | `useFactory` |
| A second name for an existing token | `useExisting` |
| A list that many layers add to | `useMultiValue`, or `useMultiFactory` for entries built on each read |

## Errors

| Situation | Result |
| --- | --- |
| The token is not bound in any visible layer and has no default factory | `Err(NotFound(id))` |
| An alias chain loops, or a factory injects a token that leads back to itself | `Err(Cycle(path))` |
| The injector was destroyed, or an ancestor was | `Err(Destroyed(name))` |
| A factory reads a token that is not bound in its layer or ancestors | The factory receives an `Err` from its own `Injector.inject` call and must handle it |

A factory returns a plain value, not a `Result`. If a factory needs a dependency that might be missing, call `Injector.inject` inside the factory and decide what to return, usually with `Result.unwrapOr`.

## Behaviour details

- `useValue` returns the value it was given on every lookup, with no transformation.
- A factory's memo is written only after the factory returns, so a factory that does not finish leaves the layer without a memo.
- Factory memos and `providedIn` defaults are first-writer-wins. Two first resolutions that run at the same time may both run the factory, but every caller gets the value stored first.
- `useMultiFactory` runs on every `injectMulti` call. Two collections of one token therefore run the factory twice.
- A multi factory that collects its own token sees an empty array.
- An alias to a token with no binding returns `NotFound` for the target id, not for the alias id.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| A factory returns a stale value | The memo is per layer, so the first lookup's result is kept | Use `Kind.Transient` on a `withFactory` token, or `useMultiFactory`, when each read must build a value |
| An alias returns `NotFound` for the target | The target token has no binding in any visible layer | Bind the target in the same layer or an ancestor |
| The error reports a cycle | Two aliases point at each other, or a factory injects a token that leads back to itself | Point one alias at a value binding, or remove the loop. A factory cannot keep a fallback during a cycle, because the whole request fails |
| A multi token has entries in the wrong order | Entries are collected root first, then down the chain | Put shared entries in the root, and feature entries in children |
| `useMultiValue` does not type-check | The token is a single-value `InjectionToken`, not a `MultiToken` | Declare the token with `Token.multi` |

## Common mistakes

- **Binding a dependency in a child and expecting a factory in the root to see it.** The factory reads its own layer, so bind the dependency in the same layer or an ancestor.
- **Using `useFactory` for a counter or a timestamp that should change on each read.** The result is memoized per layer. Use `Kind.Transient` on a `withFactory` token, or `useMultiFactory`, for values built on every read.
- **Mixing value types in an alias.** `useExisting` requires both tokens to share `T`. The type checker enforces it.
- **Using `useMultiValue` on a single-value token.** Multi providers take a `MultiToken`. Declare the token with `Token.multi`.

> [!NOTE]
> `useValue` stores its value at creation. `useExisting` and `useFactory` do their work at lookup time: an alias resolves its target on each read, and a factory runs on the first read in its layer.

## Next steps

- [Dependency injection](../di.md) explains lookup order and lifetimes.
- [Injection tokens](tokens.md) covers token shapes, resolution modifiers, and token ids.
- [Hierarchical injectors](hierarchical.md) explains how child layers shadow providers.
- [Service layers](../layers.md) builds providers into a validated dependency graph.
