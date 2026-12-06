---
title: Update Guide
description: Step-by-step workflow for upgrading Pudu SMF and verifying your project cleanly.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Releases</span>
  <h1>Update Guide</h1>
  <p class="smf-banner-lead">Follow this checklist whenever upgrading your Pudu compiler or bumping @chrismichaelps/pudu-lang-smf.</p>
</div>

## 1. Check Compiler Compatibility

Verify your installed Pudu version matches the [Version Compatibility](versions.md) table:

```bash
pudu version
```

## 2. Bump Dependencies in `pudu.toml`

Update the `@chrismichaelps/pudu-lang-smf` constraint in `pudu.toml` and refresh locked packages:

```bash
pudu pkg install
```

## 3. Run Static Checks & Tests

```bash
pudu check $(find src test -name '*.pudu')
pudu lint src test
pudu test test
```

## 4. Review `@deprecated` & `@unstable` Diagnostics

- Replace any symbol flagged by `@deprecated` using the replacement named in the compiler diagnostic.
- If a preview feature graduated to stable, remove its name from `[unstable] features` in `pudu.toml`.
