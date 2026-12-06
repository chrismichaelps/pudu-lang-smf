<p align="center">
  <img src="website/template/public/logo.png" alt="Pudu SMF" width="120">
</p>

<p align="center">
  <a href="https://www.pudu-lang.org/">Pudu</a> |
  <a href="website/docs/index.md">Documentation</a> |
  <a href="wiki/00-INDEX.md">Design vault</a> |
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

# Pudu Lang - State Management Foundation

A typed reactive architecture for Pudu. Isolated hierarchical dependency injection, composable service layers, signals, declarative components, routing, stores, schema-driven forms, and compile-time state attributes.

**Every runtime is isolated to its injector. No global mutable state, no reflection, and no raw CSS or JavaScript strings.**

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Layer as Layer
import PuduLangSmf.Di.Token as Token
import PuduLangSmf.Signals.Computed as Computed
import PuduLangSmf.Signals.Signal as Signal

fn main() -> Int {
  let apiTok = Token.create("api.url", "API URL")
  let appLayer = Layer.succeed(&apiTok, "https://api.example.com")

  match Smf.buildLayer("app", &appLayer) {
    case Err(_) => 1
    case Ok(env) => {
      let count = Smf.signal(&env, 2)
      let doubled = Smf.computed(&env, fn() -> Int { Signal.get(&count) * 2 })
      Signal.set(&count, 5)
      let ok = Computed.get(&doubled) == 10
      Injector.destroy(&env)
      if ok { 0 } else { 1 }
    }
  }
}
```

## Installing

Add `@chrismichaelps/pudu-lang-smf` to `pudu.toml` and install:

```bash
pudu pkg install
```

It needs [Pudu 0.1.4 or later](https://www.pudu-lang.org/download).

## What you get

| Area | Contents |
| --- | --- |
| Signals | `WritableSignal`, lazy `Computed`, `LinkedSignal`, `EffectRef` with cleanups, `untracked`, bindings, `Track.diff`, and `Pipe`. |
| Dependency Injection | Hierarchical `EnvironmentInjector` and host injectors, `InjectionToken`, multi-providers, modifiers, and cascading `DestroyRef`. |
| Service Layers | Composable DAG wiring (`succeed`, `fromFactory`, `scoped`, `merge`, `provide`, `provideMerge`) with topological validation. |
| State Attributes | Compile-time `@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, and `derives StateSnapshot`. |
| Web & Routing | Declarative `Component`, `Directive`, `Template`, `Defer`, `Router`, `AppLayout`, SSR `Hydration`, and `BridgeScript`. |
| Data, Store & Forms | Six-state `ResourceRef`, `HttpResource`, `SignalStore` with `Entities` and time-travel, and `SignalForm`. |
| Security & Testing | Fluent `PuduLangValidator` + `Std.Regex` security policies (`Core.Security`) and isolated `TestBed`. |

## How it differs

- **Isolated by construction.** Every `Injector` owns its own `Epoch.Runtime` and `DestroyRef`, preventing cross-request state bleeding during SSR and keeping tests deterministic.
- **Explicit dependency graphs.** `Di.Layer` validates missing requirements and cycles before constructing any service, and `Layer.provide` hides internal dependencies while still running scoped release hooks.
- **Compile-time attributes.** `@state_key`, `@redact`, `@persist`, and `@transient` are checked by the Pudu compiler and expanded via `derives StateSnapshot` with zero runtime reflection.
- **Typed web generation.** Markup is built with `Std.Html.Build`, styles with `Std.Web.Style`, and client bridge scripts with `Std.Web.Script`.
- **Fluent validation everywhere.** Security contexts, component specs, route tables, app shells, defer blocks, service layers, and forms all share `PuduLangValidator` schemas.
- **Pure acyclic layers.** All 33 shipped modules are pure and verified against `tools/Layers/Catalog.pudu`.

## Validating your app

| Surface | Validator |
| --- | --- |
| URLs, routes, selectors, styles, IDs | `Smf.inspectSecurity(Security.UrlContext, raw)` |
| Service layer graphs | `Smf.validateLayer(&appLayer)` |
| Component specs | `Smf.validateComponent(&spec)` |
| Route tables | `Smf.validateRoutes(&routes)` |
| Application shells | `Smf.validateShell(&shell)` |
| Deferred blocks | `Smf.validateDefer(&deferSpec)` |

See the [guides](website/docs/index.md) and full [reference](website/docs/reference/index.md) under [`website/docs`](website/docs).

## Developing

```bash
pudu test test
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
pudu run examples/ReactiveApp.pudu > /dev/null
./website/build.sh ../pudu-lang-docgen
```

Everything is designed in the vault at [`wiki/`](wiki/00-INDEX.md) before it is written.

## License

[Apache-2.0](LICENSE).
