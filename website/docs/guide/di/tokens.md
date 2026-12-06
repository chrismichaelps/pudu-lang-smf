---
title: Injection Tokens
description: Defining typed InjectionTokens, default root factories, and multi-provider extension tokens.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Dependency Injection</span>
  <h1>Injection Tokens</h1>
  <p class="smf-banner-lead">Identify dependencies safely with typed InjectionToken handles, optional default factories, and multi-provider extension points.</p>
</div>

## Creating Tokens

Use `Token.create(id, label)` for required dependencies, `Token.withDefault(id, label, factory)` for self-providing defaults, and `Token.multi(id, label)` for extension points that accept multiple contributions:

```pudu
let apiTok = Token.create("api.url", "API Base URL")
let localeTok = Token.withDefault("app.locale", "Locale", fn() -> Str { "en-US" })
let pluginsTok = Token.multi("app.plugins", "Registered Plugins")
```

Attempting to resolve a `multi: true` token through single-value `Injector.inject` returns `Err(DiError.MultiMismatch(id))`, guiding callers to `Injector.injectMulti`.
