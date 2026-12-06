---
title: Performance & SSR
description: Set-backed dependency capture, direct provider dispatch, SSR hydration payloads, and the built-in DevTools State Inspector.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Quality &amp; Runtime</span>
  <h1>Performance &amp; SSR</h1>
  <p class="smf-banner-lead">Built for predictable runtime behavior: set-backed read tracking, direct factory tables, isolated SSR runtimes, and typed hydration scripts.</p>
</div>

## Reactive Engine Efficiency

- **Set-Backed Read Capture:** `Epoch.recordRead` deduplicates signal reads via a `Set[Int]` per `CaptureFrame`, avoiding linear scans across wide computed graphs.
- **Lazy Memoization:** `Computed[T]` only re-evaluates on read when a tracked dependency's epoch has incremented, short-circuiting equal writes at the source.
- **Zero-Allocation DI Dispatch:** `Injector` resolves providers through a module-level `const DIRECT_EVAL` table instead of allocating per-lookup dispatch maps.

## Isolated SSR & Hydration

Because every `Epoch.Runtime` is owned by its `Injector`, concurrent server requests never share reactive state. `PuduLangSmf.Web.Hydration` serializes signal snapshots as JSON `<script type="application/json">` transfer payloads, paired with `PuduLangSmf.Web.BridgeScript` generated via `Std.Web.Script`.

## Built-in State Inspector

Render a self-contained reactive state and DI inspector page during development with `Smf.inspectorPage` (`@unstable("inspector")`), styled completely through `Std.Web.Style`.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="templates.html">
    <span class="smf-card-title">Templates &amp; Defer</span>
    <span class="smf-card-desc">Defer non-critical UI hydration with viewport and interaction triggers.</span>
  </a>
  <a class="smf-card" href="testing.html">
    <span class="smf-card-title">Testing with TestBed</span>
    <span class="smf-card-desc">Verify SSR isolation and effect flushing deterministically.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Web/Hydration.html">
    <span class="smf-card-title">API: Web.Hydration</span>
    <span class="smf-card-desc">Full reference for hydration serialization and client bridge scripts.</span>
  </a>
</div>
