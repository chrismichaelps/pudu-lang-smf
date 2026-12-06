---
title: Configurations
description: Configuration reference for pudu.toml, unstable feature gates, layer catalogs, and docgen.json.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Project</span>
  <h1>Configurations</h1>
  <p class="smf-banner-lead">Reference for project manifests, unstable feature gates, and documentation generator configuration used with Pudu SMF.</p>
</div>

## `pudu.toml`

Your application's `pudu.toml` declares the Pudu toolchain constraint, package dependencies, and optional unstable feature gates:

```toml
[package]
name = "my-app"
version = "0.1.0"
pudu = ">=0.1.4 <0.2.0"

[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.0"

[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]
```

## Documentation Configuration (`website/docgen.json`)

Projects using `@chrismichaelps/pudu-lang-docgen` configure API extraction, markdown guides, search indexing, and branding in `website/docgen.json`:

- `metadata[].src` — source directories scanned for `/** @... */` and `///` doc comments.
- `build.content` — markdown guides and `toc.yml` navigation files.
- `build.globalMetadata` — `_appTitle`, `_themeColor`, `_appLogoPath`, `_enableSearch`, and `_footerLinks`.

## Dependency Layer Catalog (`tools/Layers/Catalog.pudu`)

Contributors adding new modules to SMF register each layer's rank and purity flag in `tools/Layers/Catalog.pudu` so `tools/Layers.pudu` can validate the entire package graph automatically.
