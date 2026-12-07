---
title: Extended Diagnostics
description: The layer gate, package layout and vault tests, and the compiler and lint checks that guard SMF against drift.
---

> [!TIP]
> Use this page when the layer gate, the layout suite, or the vault suite fails. Start with the [CLI and tooling](cli.md) page to find which CI step failed, then read the matching section here. The [Error encyclopedia](errors.md) covers the runtime codes.

## Dependency layer gate

`pudu run tools/Layers.pudu` reads every module under the source root, builds an import graph, and judges each module against the catalog in `tools/Layers/Catalog.pudu`. The catalog declares three things: a rank for each folder, the folders each layer may import, and the set of pure layers.

### Layer ranks

Lower ranks are more basic. A layer may import only itself and the layers listed for it in the catalog.

| Folder | Rank | May import |
| --- | --- | --- |
| `Constants` | 0 | `Constants` |
| `Core` | 1 | `Constants`, `Core` |
| `Signals` | 2 | `Constants`, `Core`, `Signals` |
| `Di` | 3 | `Constants`, `Core`, `Signals`, `Di` |
| `Resource` | 4 | `Constants`, `Core`, `Signals`, `Di`, `Resource` |
| `Store` | 5 | `Constants`, `Core`, `Signals`, `Di`, `Resource`, `Store` |
| `Forms` | 5 | `Constants`, `Core`, `Signals`, `Di`, `Forms` |
| `Web` | 6 | `Constants`, `Core`, `Signals`, `Di`, `Resource`, `Store`, `Forms`, `Web` |
| `Testing` | 7 | every folder above `Testing`, and `Testing` |
| `Root` | 8 | every folder through `Testing` |

`Store` and `Forms` share rank 5 and do not import each other. `Forms` does not import `Resource`.

### What fails the gate

The gate exits with status `1` when any of these holds:

- A module imports a folder that its layer does not list, including any import that would create a cycle.
- A module imports a module that the source root does not contain, or it sits in a folder that the catalog does not list.
- A pure layer imports an effectful standard module. The list is `Std.Fs`, `Std.Io`, `Std.Net`, `Std.Http`, `Std.Process`, `Std.Env`, `Std.Db`, and `Std.Random`. Every layer from `Constants` through `Root` is pure.
- A file under the source root cannot be read or parsed as a module. The gate prints `unreadable module:` followed by the path on standard error.

The gate prints a report for each failure before it exits.

> [!TIP]
> Fix an upward import by moving the shared value into a lower layer. Do not add the folder to the allowed list in the catalog unless the layer structure has changed on purpose.

## Package layout and vault parity

Two suites under `test/Package/` run as part of `pudu test test`.

| Suite | What it checks |
| --- | --- |
| `LayoutTest.pudu` | Every shipped module lies under the package root. Each file's declared module name matches its path. Each file stays within 500 lines. `pudu.toml` declares the same root as the module. The root module declares the root name. |
| `VaultTest.pudu` | Every exported function has a mirrored page in the vault that names it. Each page links back to its module with a `[[...]]` backlink. |

These suites fail on drift between the source and its documentation. A new exported function without a vault page fails `VaultTest`. A file over 500 lines fails `LayoutTest`.

## Compile-time and lint checks

The Pudu compiler reports errors through `pudu check`, reports style findings through `pudu lint`, and rewrites or verifies formatting through `pudu fmt`. CI runs all three over `src`, `test`, `tools`, `examples`, and `bench`.

| Check | Command | What it reports |
| --- | --- | --- |
| Types and attributes | `pudu check` | Compile errors in the files it is given. Nothing is executed. |
| Lint | `pudu lint` | Compiler lint findings for the folders it is given. |
| Formatting | `pudu fmt --check` | Files that differ from canonical formatting. |

The `@unstable` attribute marks a preview API. A caller must list the feature name under `[unstable] features` in `pudu.toml` to use it. The feature names that SMF currently uses are listed in [Versioning and releases](releases.md).

## Attribute rules in `Core.Attributes`

The state attributes declared in `PuduLangSmf.Core.Attributes` are `@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, `@input_field`, and `@model_field`. The `derives StateSnapshot` clause applies the `snapshot` and `persistedFields` methods to a record.

| Attribute | Argument | Effect |
| --- | --- | --- |
| `@injectable` | A string | Declared in `Core.Attributes`. Read the source for its use. |
| `@state_key` | A string | Renames the field in `snapshot()`. |
| `@persist` | A string | Writes the field under the given key in `persistedFields()`. |
| `@redact` | None | Writes `[redacted]` in `snapshot()` and excludes the field from `persistedFields()`. |
| `@transient` | None | Excludes the field from `snapshot()` and `persistedFields()`. |
| `@input_field` | A string | Declared in `Core.Attributes`. Read the source for its use. |
| `@model_field` | A string | Declared in `Core.Attributes`. Read the source for its use. |

Keep each attribute on the type or field it describes, and derive `StateSnapshot` on any type whose fields you want in a hydration payload.

## Diagnostics you may see in a failed run

| Symptom | Likely source | Action |
| --- | --- | --- |
| The layer gate reports an import that a folder may not make | A module in a lower folder imports a higher one | Move the shared code down a layer |
| The gate prints `unreadable module:` | A file is missing, unreadable, or not a parseable module | Fix the file or remove it from the source root |
| `LayoutTest` reports a file over the limit | A module grew past 500 lines | Split it by responsibility |
| `LayoutTest` reports a module named after the wrong path | The `module` line and the file path disagree | Rename the module line or move the file |
| `VaultTest` reports an export without a page | A new exported function has no mirrored vault page that names it | Add the page and a backlink |

For the complete list of runtime error codes, see the [Error encyclopedia](errors.md).

## Adding a module

A new module under `src` passes the layer gate and the layout suite only when it meets each of the rules below. Check the list before you open a change that adds a file.

| Rule | Enforced by |
| --- | --- |
| The file lies under the package root `PuduLangSmf` | `LayoutTest` |
| The module name matches the file path, with dots for folders | `LayoutTest` |
| The file has at most 500 lines | `LayoutTest` |
| The folder is listed in `RANKS`, `ALLOWED`, and `PURE` in the catalog | The layer gate |
| The module imports only folders its layer lists | The layer gate |
| The module does not import an effectful standard module | The layer gate |
| Each exported function has a vault page that names it | `VaultTest` |

When you add a module, also add its mirrored page under `wiki/src/`, and link back to the module page with a `[[...]]` backlink. `VaultTest` reads those pages to confirm that the source and the vault agree.

## Checking one layer change

Run the gate against the `src` tree and the layer suite together. The suite tests the analyzer rules, so a failing suite points to the gate, and a failing gate points to the module.

```bash
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
```

Run the gate against a copy of the tree when you want to test a layer change without touching the repository. Pass the copy's root as the first argument.

```bash
pudu run tools/Layers.pudu /path/to/copy/src
```

## Reading the layer rules for a folder

To see what a folder may import, read its row in `ALLOWED` in `tools/Layers/Catalog.pudu`. A folder can import itself and every folder listed in its row. `Store` and `Forms` both sit at rank 5 and do not import each other, so a change that makes one import the other breaks the rank rule even though the names do not form a cycle.

## Keeping the checks honest

| Practice | Reason |
| --- | --- |
| Run `pudu test test` and the layer gate on every change | Layout and vault failures appear in the test suite, and layer failures appear in the gate. |
| Do not raise a file over 500 lines to pass a check | `LayoutTest` exists to force a split by responsibility. |
| Do not add a folder to the catalog to silence an import failure | The catalog records the design. A new import needs a design change first. |
| Keep the vault page in step with the export | `VaultTest` fails on a page that does not name an export. |

## Troubleshooting

### The gate passes but the suite fails

The gate and the suite test different things. The gate judges the real source tree, and the suite tests the analyzer rules. Run `pudu test tools/LayersTest.pudu` on its own to see which analyzer rule failed, then fix the rule or the gate input.

### `VaultTest` fails after a rename

A renamed export needs its mirrored vault page to name the new export, and the page's backlinks must still resolve. Update the source and the page in the same change so the suite sees the new name.

### `LayoutTest` fails on the root module

The root module is `src/PuduLangSmf.pudu`, and its module line must read `PuduLangSmf`. The manifest `root` key must read the same name.

## Next steps

- Read [CLI and tooling](cli.md) to see where each diagnostic runs in CI.
- Read [Configurations](configurations.md) for the layer catalog constants.
- Read the [Error encyclopedia](errors.md) for the runtime codes that the layers report.
