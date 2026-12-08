---
title: Versioning and Releases
description: The versioning scheme, lifecycle attributes, preview feature gates, and change record for Pudu State Management Foundation.
---

> [!NOTE]
> This page explains how SMF numbers its releases, which lifecycle attributes mark a stable or preview API, and which preview feature names a project must list. The [Update guide](update-guide.md) turns these rules into upgrade steps.

For the notes of each pre-release and release, see the [Release notes](../../release-notes/index.md).

## Current version

The package version is `0.1.2`, declared in `pudu.toml`. It requires Pudu `>=0.1.4 <0.2.0`. There are two earlier pre-releases, `0.1.0` and `0.1.1`, and the [Release notes](../../release-notes/index.md) describe all three. The changelog at `wiki/CHANGELOG.md` records changes by date.

```toml
[package]
name = "@chrismichaelps/pudu-lang-smf"
version = "0.1.2"
language = ">=0.1.4 <0.2.0"
```

## Semantic versioning

The package follows Semantic Versioning, `MAJOR.MINOR.PATCH`:

| Part | Increments when | Example |
| --- | --- | --- |
| Patch | A fix changes no public signature and adds no behaviour a caller must opt into. | `0.1.0` to `0.1.1` |
| Minor | A new backward-compatible API is added, or a preview feature becomes stable. | `0.1.0` to `0.2.0` |
| Major | A public API changes in a way that breaks existing callers. | `0.x` to `1.0.0` |

While the major version is `0`, a minor release can contain breaking changes. The changelog records each one under its date, and the [Update guide](update-guide.md) lists the ones that change existing code.

> [!NOTE]
> The `language` constraint in `pudu.toml` is separate from the package version. A package release can require a newer compiler without changing the package's own major or minor version.

## Choosing the increment

Use this sequence when you prepare a change:

1. Decide whether any exported name, parameter, or return type changes. If one does, the change is at least a minor release while the major version is `0`.
2. Decide whether any error code, validation code, or navigation outcome changes its name or meaning. Treat either as breaking.
3. Decide whether a preview API moves to stable. That is a minor release, and its `@unstable` attribute is removed in the same change.
4. Decide whether a validation policy changes which inputs pass. A policy change is recorded in the changelog with the codes it affects, even when the API is unchanged.
5. Record the change under a dated heading in `wiki/CHANGELOG.md` before you tag the release.

## Lifecycle attributes

Every exported module, type, and function carries lifecycle metadata. The attributes are checked by the compiler.

| Attribute | Meaning |
| --- | --- |
| `@since("0.1.0")` | The version in which a stable public declaration was introduced. |
| `@unstable("feature")` | A preview API. A caller must list `feature` under `[unstable] features` in `pudu.toml`. |
| `@deprecated("since", "replacement")` | The API still works but is scheduled for removal. The attribute names the replacement. |

In `0.1.1`, four eager `Template` helpers carry `@deprecated("0.1.1", ...)`: `when`, `showIf`, `each`, and `switchOn`. Each still works, and its attribute names the `Web.Flow` block that replaces it.

Each attribute sits directly above the declaration it describes. The examples below are taken from the sources.

```pudu
@since("0.1.0")
export const MAX_EFFECT_PASSES: Int = 100

@unstable("signal-forms")
export fn form[T](modelSignal: Signal.WritableSignal[T], validator: Validator.Validator[T]) -> SignalForm.SignalForm[T] {
  SignalForm.create(modelSignal, validator)
}
```

## Preview features

Four feature names gate preview APIs in version `0.1.1`:

| Feature | Gated APIs |
| --- | --- |
| `inspector` | `Smf.inspectorPage` and the inspector layout |
| `time-travel` | `SignalStore.undo`, `SignalStore.redo`, and `SignalStore.historyDepth` |
| `http-resource` | `HttpResource` and its reload API |
| `signal-forms` | `Smf.form` and `SignalForm` |

To use a preview API, list its feature in your project's manifest. A project that uses `SignalForm` needs this entry:

```toml
[unstable]
features = ["signal-forms"]
```

A preview API can change in a minor release until its feature is stable. When a feature becomes stable, its `@unstable` attribute is removed from the source, and its name is removed from `[unstable] features` in the projects that listed it.

The source files that carry each gate are listed below, so a reader can check the table against the code.

| Feature | Source files that carry the attribute |
| --- | --- |
| `inspector` | `src/PuduLangSmf.pudu`, `src/PuduLangSmf/Web/InspectorLayout.pudu` |
| `time-travel` | `src/PuduLangSmf/Store/SignalStore.pudu` |
| `http-resource` | `src/PuduLangSmf/Resource/HttpResource.pudu` |
| `signal-forms` | `src/PuduLangSmf.pudu`, `src/PuduLangSmf/Forms/SignalForm.pudu` |

## Stability commitments

For a stable declaration, the project aims to keep these points across patch releases:

- A declaration with `@since` keeps its name, parameter order, and meaning.
- Error variants and validation codes listed in the [Error encyclopedia](errors.md) keep their names. A new code is added in a minor release. An old code is removed only in a major release.
- A change to a validation policy is recorded in the changelog with the codes it affects, because a policy change can turn a passing input into a failing one.

## Changelog format

Each entry in `wiki/CHANGELOG.md` has a level-two heading with the date and a short title, followed by bullets. A bullet names each export it changes in backticks, so a reader can search for a name and find the entry.

```markdown
## 2026-12-07 Router route injector lifecycle

- Nested routes: `Route.children` match under a parent route.
```

Entries are listed newest first. A bullet that changes a public name also says what replaces it, so a project can find its own changes from the list alone.

## Release checklist

Before a release is tagged, check each item:

| Item | How to confirm |
| --- | --- |
| CI passes on the release commit | Every step in [CLI and tooling](cli.md) succeeds on the release commit. |
| The version matches | `pudu.toml` declares the release version. |
| The changelog is complete | Each changed export has a bullet in a dated entry. |
| Preview features are current | Each `@unstable` name is still listed in the package's manifest and in the [Preview features](#preview-features) table. |
| Upgrade notes exist | The [Update guide](update-guide.md) covers every change that breaks existing code. |
| Compatibility is current | The [Version compatibility](versions.md) table names the compiler range for the release. |
| Layer and layout checks pass | `pudu run tools/Layers.pudu` and `pudu test test` both exit with success, as described in [Extended diagnostics](diagnostics.md). |

## Troubleshooting

### A preview API is not found

The gated name is listed in the table above, but the project's `pudu.toml` does not list its feature. Add the feature under `[unstable] features` and run `pudu install` again.

### A feature name is rejected

Only the four names in the preview table exist in `0.1.1`. A name that is not in that table is not a feature of this release, so check the spelling against the table.

### A stable API changed in a patch release

The stability commitments say this should not happen. Open an issue that names the declaration, the old and new behaviour, and the release where the change appeared. Record the change in the changelog so the entry explains the difference.

## Next steps

- Read the [Update guide](update-guide.md) for the upgrade steps that follow a version change.
- Read [Configurations](configurations.md) for the keys in `[unstable]` and `[package]`.
- Read [Version compatibility](versions.md) for the compiler range each release supports.
