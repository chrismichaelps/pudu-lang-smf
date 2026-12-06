---
title: CLI & Tooling Reference
description: Everyday Pudu CLI and SMF repository commands for building, checking, testing, auditing dependency layers, and generating documentation.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Reference &rsaquo; Tooling</span>
  <h1>CLI &amp; Tooling Reference</h1>
  <p class="smf-banner-lead">Standard commands for dependency management, static analysis, test execution, architectural layer auditing, and documentation site builds.</p>
</div>

## Package & Compilation Commands

| Command | Purpose |
| --- | --- |
| `pudu pkg install` | Resolves and installs all dependencies declared in `pudu.toml`. |
| `pudu check <files...>` | Type-checks modules, attributes, derives, and trait bounds without executing code. |
| `pudu fmt --check <dirs...>` | Verifies canonical formatting across source, test, tool, and example files. |
| `pudu lint <dirs...>` | Runs compiler lint checks including unused bindings, dropped values, and unstable feature usage. |
| `pudu test test` | Compiles and executes every test suite under `test/`. |
| `pudu run examples/ReactiveApp.pudu` | Executes the end-to-end sample application. |

## SMF Architectural Audit Tools

SMF ships dedicated Pudu scripts under `tools/` to enforce module boundaries:

```bash
# Audit all 32 shipped modules against the acyclic layer catalog
pudu run tools/Layers.pudu

# Run the unit test suite for the layer graph analyzer itself
pudu test tools/LayersTest.pudu
```

## Documentation Site Generation

Generate typed CSS (`website/Styles.pudu`), typed client scripts (`website/Scripts.pudu`), and static HTML + search index into `website/_site/`:

```bash
./website/build.sh ../pudu-lang-docgen
```
