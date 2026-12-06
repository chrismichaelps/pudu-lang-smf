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

State management, dependency injection, and server-rendered web primitives for Pudu. Includes signals, hierarchical injectors, composable service layers, components, routing, stores, forms, and SSR hydration.

**Each injector owns its own runtime and cleanup lifecycle. No global mutable state, no reflection, and no hand-written HTML, CSS, or JavaScript strings.**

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

## How it works

- **Per-injector isolation.** Each `Injector` owns its own `Epoch.Runtime` and `DestroyRef`, so SSR requests do not share mutable state and tests stay repeatable.
- **Validated service graphs.** `Di.Layer` checks for missing dependencies and cycles before building services, and `Layer.provide` keeps internal dependencies private while running release hooks on teardown.
- **Compile-time state attributes.** `@state_key`, `@redact`, `@persist`, and `@transient` are checked at compile time and wired through `derives StateSnapshot`.
- **Typed web output.** Markup uses `Std.Html.Build`, styles use `Std.Web.Style`, and client scripts use `Std.Web.Script`.
- **Shared validation schemas.** Security checks, component specs, routes, shells, defer blocks, service layers, and forms all validate through `PuduLangValidator`.
- **Checked module boundaries.** All 33 modules are pure and verified against `tools/Layers/Catalog.pudu` with zero cycles.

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
