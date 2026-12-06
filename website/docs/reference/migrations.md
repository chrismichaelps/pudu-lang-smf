---
title: Migrations
description: Incremental guides for adopting ServiceLayer graphs, compile-time StateSnapshot derives, and declarative Component specs.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Project</span>
  <h1>Migrations</h1>
  <p class="smf-banner-lead">Practical, incremental recipes for modernizing existing Pudu codebases onto SMF's newest patterns.</p>
</div>

## Flat Provider Arrays to `Di.Layer`

**Before:** Flat arrays hide upstream dependencies and expose internal helpers to every caller.

```pudu
let env = Smf.createEnvironment("app", [
  Injector.useValue(&cfgTok, "postgres://local"),
  Injector.useFactory(&dbTok, makeDb),
  Injector.useFactory(&repoTok, makeRepo)
])
```

**After:** Compose explicit `ServiceLayer` values so missing requirements and cycles are caught before construction, and internal dependencies stay encapsulated via `Layer.provide`:

```pudu
let cfgLayer = Layer.succeed(&cfgTok, "postgres://local")
let dbLayer = Layer.scoped(&dbTok, [cfgTok], makeDb, closeDb)
let repoLayer = Layer.fromFactory(&repoTok, [dbTok], makeRepo)
let appLayer = Layer.provide(&repoLayer, &Layer.provide(&dbLayer, &cfgLayer))
let env = Layer.build("app", &appLayer)
```

## Manual Hydration Entries to `@state_key` / `@redact` + `StateSnapshot`

**Before:** Building `Hydration.entry` arrays manually risks accidentally serializing tokens or forgetting renamed fields.

**After:** Annotate your state record with `@state_key`, `@redact`, and `@transient`, derive `StateSnapshot`, and pass `&state.snapshot()` directly to `Hydration.fromPairs`:

```pudu
type Session = {
  @state_key("user_id") id: Int,
  @redact apiToken: Str,
  @transient draftCount: Int
} derives StateSnapshot

let entries = Hydration.fromPairs(&env.rt, "state", &session.snapshot())
```

## Raw HTML Concatenation to `Web.Template` & `Component`

Replace manual string concatenation with `Std.Html.Build`, `Template.when`, `Template.each`, and `Component.define` so all text content is escaped automatically and component styles are generated through `Std.Web.Style`.
