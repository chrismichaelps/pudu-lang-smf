---
title: Installation
description: Add Pudu State Management Foundation to your Pudu project and bootstrap your first reactive environment.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Introduction</span>
  <h1>Installation</h1>
  <p class="smf-banner-lead">Install @chrismichaelps/pudu-lang-smf, configure your toolchain, and create your first isolated reactive environment in minutes.</p>
</div>

## Requirements

- **Pudu:** `>=0.1.4 <0.2.0`
- **Package manager:** `pudu pkg`

## Add the dependency

Declare `@chrismichaelps/pudu-lang-smf` in your project's `pudu.toml`:

```toml
[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.0"
```

Then fetch and lock dependencies:

```bash
pudu pkg install
```

## Bootstrap an EnvironmentInjector

All reactive state in SMF lives inside an `Injector` that owns its own isolated `Epoch.Runtime` and `DestroyRef`. There is no global mutable runtime state.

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

## Opting into preview features

Four features are marked `@unstable` while their ergonomics stabilize (`inspector`, `time-travel`, `http-resource`, `signal-forms`). Enable any subset in `pudu.toml`:

```toml
[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]
```

## Next Steps

<div class="smf-grid">
  <a class="smf-card" href="signals.html">
    <span class="smf-card-title">Signals &amp; Reactivity</span>
    <span class="smf-card-desc">Learn WritableSignal, Computed, LinkedSignal, and Effects.</span>
  </a>
  <a class="smf-card" href="di.html">
    <span class="smf-card-title">Dependency Injection</span>
    <span class="smf-card-desc">Wire services through hierarchical injectors and tokens.</span>
  </a>
  <a class="smf-card" href="layers.html">
    <span class="smf-card-title">Service Layers</span>
    <span class="smf-card-desc">Structure multi-service dependency graphs with validation.</span>
  </a>
</div>
