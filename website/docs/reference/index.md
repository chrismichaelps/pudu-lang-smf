---
title: Reference
description: Reference for Pudu SMF: the API, CLI commands, error codes, diagnostics, versioning, configuration, and migration steps.
---

> [!TIP]
> Use this section to look up exact names, codes, and commands. For the exported API, start with the [API reference](api.md). The guides explain how to use the package, and the pages here list what each part does and what each failure means.

## Reference pages

| Page | What it covers |
| --- | --- |
| [API reference](api.md) | Every exported module, type, function, and attribute in `src`, with the generated module pages linked from it. |
| [CLI and tooling](cli.md) | Each command that CI and local work run, what it checks, and how to read its exit status. |
| [Error encyclopedia](errors.md) | Dependency injection and layer errors, validation codes, navigation outcomes, and runtime guards, each with its numbered code. |
| [Error reference](../errors/index.md) | Every numbered `SMF` error code, grouped by area, with its cause, fix, and message text on its own page. |
| [Extended diagnostics](diagnostics.md) | The layer gate, package layout and vault tests, and the compiler and lint checks. |
| [Versioning and releases](releases.md) | The version scheme, lifecycle attributes, preview feature names, and stability commitments. |
| [Version compatibility](versions.md) | The supported compiler range, the CI compiler pin, and the ecosystem package ranges. |
| [Update guide](update-guide.md) | Steps to move a project to a new release, and the changes recorded in the changelog. |
| [Configurations](configurations.md) | Keys in `pudu.toml`, the documentation generator config, the layer catalog, and the fixed runtime limits. |
| [Migrations](migrations.md) | Recipes for moving existing code to service layers, state attributes, multi tokens, and validated routes. |

## Which page to read

| Question | Start with |
| --- | --- |
| A validator returned a code you do not recognize | [Error encyclopedia](errors.md), then [Security](../guide/security.md) for the context that produced it |
| A CI step failed | [CLI and tooling](cli.md), then [Extended diagnostics](diagnostics.md) |
| The compiler rejects the package on your machine | [Version compatibility](versions.md) |
| A preview API does not compile | [Versioning and releases](releases.md), then the `[unstable]` section of [Configurations](configurations.md) |
| A route or layer fails after an upgrade | [Update guide](update-guide.md), then [Migrations](migrations.md) |
| A constant or attribute name is needed | [Configurations](configurations.md) for the runtime limits, and [Errors](errors.md) for codes |

## Verification sources

Every value on these pages comes from a file in the repository. The table names the file to check when a value changes.

| Topic | Source file |
| --- | --- |
| Runtime limits, cancel reasons, and DOM attribute names | `src/PuduLangSmf/Constants/Limits.pudu` |
| Security contexts, length caps, and validation codes | `src/PuduLangSmf/Core/Security.pudu` |
| Closed kinds such as route parameter kinds and resource statuses | `src/PuduLangSmf/Core/Kind.pudu` |
| Route tree validation codes | `src/PuduLangSmf/Web/RouteCheck.pudu` |
| Layer ranks, allowed imports, and effectful modules | `tools/Layers/Catalog.pudu` |
| Package manifest, compiler range, and dependency ranges | `pudu.toml` |
| CI steps and the compiler pin | `.github/workflows/ci.yml` |
| Dated change record | `wiki/CHANGELOG.md` |

## Version snapshot

| Item | Value | Source |
| --- | --- | --- |
| Package version | `0.1.2` | `pudu.toml` |
| Compiler range | `>=0.1.4 <0.2.0` | `pudu.toml` |
| CI compiler pin | `0.1.4` | `.github/workflows/ci.yml` |
| Declared preview features | `inspector`, `time-travel`, `http-resource`, `signal-forms` | `pudu.toml` |
| Source root and module root | `src`, `PuduLangSmf` | `pudu.toml` |

## Common names and where they are defined

| Name | Defined in | Reference page |
| --- | --- | --- |
| `Smf.createEnvironment`, `Smf.buildLayer`, `Smf.validateLayer` | `src/PuduLangSmf.pudu` | [API reference](api.md) |
| `Layer.succeed`, `Layer.scoped`, `Layer.provide` | `src/PuduLangSmf/Di/Layer.pudu` | [Migrations](migrations.md) |
| `Token.multi`, `Token.ref`, `Injector.injectMulti` | `src/PuduLangSmf/Di/Token.pudu` and `Injector.pudu` | [Migrations](migrations.md) |
| `Smf.validateRoutes` and `SMF_ROUTE_*` codes | `src/PuduLangSmf/Web/RouteCheck.pudu` | [Error encyclopedia](errors.md) |
| `SecurityContext` and `SMF_*` codes | `src/PuduLangSmf/Core/Security.pudu` | [Error encyclopedia](errors.md) |
| `Constants.Limits` values | `src/PuduLangSmf/Constants/Limits.pudu` | [Configurations](configurations.md) |
| `@since`, `@unstable`, `@deprecated` | `wiki/grammar/pudu.md` and the source attributes | [Versioning and releases](releases.md) |
| `RANKS`, `ALLOWED`, `PURE` | `tools/Layers/Catalog.pudu` | [Extended diagnostics](diagnostics.md) |
| `@state_key`, `@redact`, `@persist`, `@transient` | `src/PuduLangSmf/Core/Attributes.pudu` | [Extended diagnostics](diagnostics.md) |

## Terms used in this section

| Term | Meaning |
| --- | --- |
| Lifecycle attribute | An attribute such as `@since` that records the version of a public declaration. |
| Preview feature | A feature name that gates an `@unstable` API. A project lists it under `[unstable] features`. |
| Layer rank | The position of a folder in the dependency order, from `Constants` at 0 to `Root` at 8. |
| Pure layer | A layer that may not import an effectful standard module such as `Std.Fs` or `Std.Net`. |
| Multi token | A token type that holds several values, read with `Injector.injectMulti`. |
| Service layer | A node in a validated dependency graph that provides one token and lists the tokens it requires. |
| Validation code | A string such as `SMF_URL_INVALID` or `SMF_ROUTE_DUPLICATE` that identifies one failed rule. |

## Conventions in this section

- Commands run from the repository root unless a page says otherwise.
- Code blocks are labelled `pudu`, `toml`, `bash`, or `markdown` by the language they contain.
- Values in backticks are exact. A name in a table is the name to search for in the source.
- A table row that names a file uses a path relative to the repository root.
- Each limit and code is listed in the page that owns it, and no page repeats another page's table in full.
- A section that describes a failure names the step, code, or file that reports it, so the failure can be traced.
- Version numbers appear as they are written in `pudu.toml` and in the CI workflow, with no rounding or ranges added.

## Suggested reading order

Read the pages in this order when you adopt the package for the first time:

1. [Version compatibility](versions.md) to confirm that your compiler is inside the supported range.
2. [Configurations](configurations.md) to set the keys in your own `pudu.toml`.
3. [Versioning and releases](releases.md) to choose the preview features your code needs.
4. [API reference](api.md) to find the exported names your code calls.
5. [Error encyclopedia](errors.md) to learn the codes your validators and layers return.
6. [CLI and tooling](cli.md) to set up the checks that your project runs in CI.

When you upgrade later, start with the [Update guide](update-guide.md) instead, and use [Migrations](migrations.md) for each recorded change.

## Keeping a page current

A page in this section is correct only while the source it names is correct. When you change a value, check the page in the same change:

| Change | Pages to review |
| --- | --- |
| A new constant or limit | [Configurations](configurations.md) |
| A new validation code or security context | [Error encyclopedia](errors.md) and [Configurations](configurations.md) |
| A new layer folder or import rule | [Extended diagnostics](diagnostics.md) and [Configurations](configurations.md) |
| A new preview feature | [Versioning and releases](releases.md) and [Update guide](update-guide.md) |
| A new CI step | [CLI and tooling](cli.md) |
| A new compiler range or pin | [Version compatibility](versions.md) and [Configurations](configurations.md) |

## Frequently asked questions

### Where is the full API list

The API reference is generated from the doc comments in `src`. The [API reference](api.md) page explains which declarations are included, and each entry names its module. Use it when you need a signature, not a behaviour description.

### Which page owns a validation code

Codes that start with `SMF_URL`, `SMF_ROUTE`, `SMF_HTTP`, `SMF_SELECTOR`, `SMF_STYLE`, `SMF_ATTR`, and `SMF_DOM_ID` come from the security contexts. The `SMF_ROUTE_` codes come from route tree validation. The [Error encyclopedia](errors.md) lists each code with its cause and fix.

### Why does a page in this section disagree with the code

The source is the authority. Open the file named in the verification table, compare the value, and then open an issue or a change that updates the page and the changelog in the same commit. The layer catalog and the package tests catch some drift automatically, as described in [Extended diagnostics](diagnostics.md).

### Which page explains a CI failure

Each CI step has a row in the table on [CLI and tooling](cli.md). The table gives the command, what it checks, and where to look when it fails.

## Next steps

- Read [Versioning and releases](releases.md) to learn what each lifecycle attribute promises.
- Read the [Update guide](update-guide.md) before you change the SMF version in a project.
- Read the [Migrations](migrations.md) recipes when a change touches providers, state attributes, or routes.
