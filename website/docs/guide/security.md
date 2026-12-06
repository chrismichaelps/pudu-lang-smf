---
title: Security
description: Built-in defenses against XSS, open redirects, protocol-relative token leakage, hydration breakout, prototype pollution, and secret exposure.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Quality &amp; Runtime</span>
  <h1>Security</h1>
  <p class="smf-banner-lead">Defense-in-depth built into every layer of Pudu SMF: URL and host-attribute sanitization, isolated SSR runtimes, null-prototype client hydration, and compile-time secret redaction.</p>
</div>

## URL, Route & HTTP Target Validation (`Core.Security`)

- **`Security.sanitizeUrl`:** Applied automatically in `AppLayout` masthead links and brand URLs; blocks `javascript:`, `vbscript:`, `data:`, and protocol-relative `//` URLs, falling back to `about:blank`.
- **`Security.isSafeRoutePath`:** Enforced on every `Router.navigate` and `Router.redirect`, blocking open redirects (`//evil.example`, `https://...`) and `..` path traversal segments.
- **`Security.isSafeHttpUrl`:** Enforced in `HttpResource.reload` before dispatching requests, rejecting protocol-relative URLs (`//attacker.example/api`) and non-HTTP schemes (`file://`, `javascript:`) so cookies and tokens are never leaked cross-origin.

## Component Host Attribute Hardening

`Component.mount` validates every entry in `spec.hostAttrs` through `Security.isSafeHostAttr`:
- Blocks all inline event handler attributes (`on*` such as `onclick`, `onerror`, `onload`).
- Blocks `srcdoc` and `formaction`.
- Validates URL-bearing attributes (`href`, `src`, `xlink:href`, `action`) against `Security.isSafeUrl`.

## SSR Hydration & Client Bridge Safety

- **Isolated Server Runtimes:** Every `Injector` owns its own `Epoch.Runtime` with zero shared global mutable state, preventing cross-request state bleeding during concurrent SSR.
- **Script Breakout Escaping:** `Hydration.stateScript` escapes all `<` and `>` characters (`\u003c` / `\u003e`) inside `<script type="application/json">` payloads.
- **Prototype Pollution Defense:** `BridgeScript` stores hydrated signals in `Object.create(null)` and rejects `__proto__`, `constructor`, and `prototype` keys in both hydration and `setSignal`.

## Compile-Time Secret Redaction (`@redact`)

Fields annotated with `@redact` on a record deriving `StateSnapshot` are masked as `[redacted]` in `snapshot()` and completely excluded from `persistedFields()` — even if `@persist` is also present.
