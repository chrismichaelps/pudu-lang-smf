---
title: Version Compatibility
description: Supported Pudu compiler versions and companion Pudu ecosystem package compatibility matrix.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Releases</span>
  <h1>Version Compatibility</h1>
  <p class="smf-banner-lead">Verified compatibility matrix between Pudu SMF, the Pudu compiler toolchain, and official Pudu ecosystem packages.</p>
</div>

## Toolchain Matrix

| SMF Version | Pudu Compiler | Status |
| --- | --- | --- |
| `0.1.x` | `>=0.1.4 <0.2.0` | Active |

## Ecosystem Package Dependencies

`pudu-lang-smf 0.1.0` is tested and verified against the following official Pudu packages:

| Package | Version Range | Used By |
| --- | --- | --- |
| `@chrismichaelps/pudu-lang-validator` | `^0.1.1` | `PuduLangSmf.Forms.SignalForm` |
| `@chrismichaelps/pudu-lang-log` | `^0.1.0` | `PuduLangSmf.Store.SignalStore` |
| `@chrismichaelps/pudu-lang-resilience` | `^0.1.0` | `PuduLangSmf.Resource.HttpResource` |
| `@chrismichaelps/pudu-lang-mediator` | `^0.1.0` | `PuduLangSmf.Store.SignalStore` |
| `@chrismichaelps/pudu-lang-httpclient` | `^0.1.1` | `PuduLangSmf.Resource.HttpResource` |
| `@chrismichaelps/pudu-lang-docgen` | `^0.1.1` | Documentation site build (`website/build.sh`) |
