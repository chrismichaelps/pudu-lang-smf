---
title: Performance & SSR
description: O(1) dependency capture, zero-allocation provider dispatch, SSR hydration payloads, and the built-in DevTools State Inspector.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Quality &amp; Runtime</span>
  <h1>Performance &amp; SSR</h1>
  <p class="smf-banner-lead">Engineered for predictable latency: O(1) read tracking, zero-allocation factory tables, isolated SSR runtimes, and typed hydration scripts.</p>
</div>

## Reactive Engine Efficiency

- **O(1) Read Capture:** `Epoch.recordRead` deduplicates signal reads via a `Set[Int]` per `CaptureFrame`, eliminating O(N) linear scans inside wide computed graphs.
- **Lazy Memoization:** `Computed[T]` only re-evaluates on read when a tracked dependency's epoch has incremented, short-circuiting equal writes at the source.
- **Zero-Allocation DI Dispatch:** `Injector` resolves providers through a module-level `const DIRECT_EVAL` table instead of allocating per-lookup dispatch maps.

## Isolated SSR & Hydration

Because every `Epoch.Runtime` is owned by its `Injector`, concurrent server requests never share reactive state. `PuduLangSmf.Web.Hydration` serializes signal snapshots as JSON `<script type="application/json">` transfer payloads, paired with `PuduLangSmf.Web.BridgeScript` generated via `Std.Web.Script`.

## Built-in State Inspector

Render a self-contained reactive state and DI inspector page during development with `Smf.inspectorPage` (`@unstable("inspector")`), styled completely through `Std.Web.Style`.
