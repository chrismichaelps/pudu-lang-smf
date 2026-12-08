---
title: Configurations
description: Keys in pudu.toml, the unstable feature list, the documentation generator config, the layer catalog, and the fixed runtime limits that the SMF repository uses.
---

> [!NOTE]
> This page lists every key in `pudu.toml`, the documentation generator settings, the layer catalog, and the fixed limits and closed kind values in `src`. Use the [Versioning and releases](releases.md) page for the meaning of the preview feature names.

## `pudu.toml`

A project that uses SMF declares the compiler range, its own package metadata, and the SMF dependency in `pudu.toml`. The SMF package's own manifest uses the same keys.

```toml
[package]
name = "my-app"
version = "0.1.0"
language = ">=0.1.4 <0.2.0"

[unstable]
features = ["inspector", "time-travel", "http-resource", "signal-forms"]

[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.0"
```

### `[package]`

| Key | Meaning |
| --- | --- |
| `name` | Package name. The SMF manifest uses the scoped form `@chrismichaelps/pudu-lang-smf`. |
| `version` | Package version. |
| `language` | The Pudu compiler range the package supports. |
| `source` | The folder that holds the source modules. The SMF manifest sets it to `src`. |
| `root` | The root module name. The SMF manifest sets it to `PuduLangSmf`, which matches the module line in `src/PuduLangSmf.pudu`. |
| `description`, `license`, `keywords` | Metadata for the package. The SMF manifest sets all three. |

### `[unstable]`

| Key | Meaning |
| --- | --- |
| `features` | Feature names that enable `@unstable` APIs. Only the names in [Versioning and releases](releases.md) are valid for SMF `0.1.0`. |

Add a feature name only when your code calls an API that is gated by it. An unlisted feature leaves the gated API unavailable.

### `[dependencies]`

Each entry is a scoped package name and a version range. The SMF manifest declares these packages:

| Package | Range |
| --- | --- |
| `@chrismichaelps/pudu-lang-validator` | `^0.1.1` |
| `@chrismichaelps/pudu-lang-log` | `^0.1.0` |
| `@chrismichaelps/pudu-lang-resilience` | `^0.1.0` |
| `@chrismichaelps/pudu-lang-mediator` | `^0.1.0` |
| `@chrismichaelps/pudu-lang-httpclient` | `^0.1.1` |

An application declares `@chrismichaelps/pudu-lang-smf`. The ecosystem packages are declared by SMF itself, so an application lists them only when its own code imports them.

## Documentation generator (`website/docgen.json`)

The documentation site reads its configuration from `website/docgen.json`. The file has two sections.

### `metadata`

Each entry under `metadata` scans source files for doc comments and writes API pages.

| Key | Meaning |
| --- | --- |
| `metadata[].src[].files` | Glob patterns for files to scan. SMF uses `**/*.pudu`. |
| `metadata[].src[].src` | Folder the patterns are relative to. SMF uses `../src`. |
| `metadata[].dest` | Output folder for the API pages. SMF uses `api`. |
| `metadata[].namespaceLayout` | How namespaces map to folders. SMF uses `nested`. |
| `metadata[].categoryLayout` | How categories map to folders. SMF uses `nested`. |
| `metadata[].sourceUrl` | Template for links from an API page to its source line. SMF links to the `dev` branch. |

### `build`

| Key | Meaning |
| --- | --- |
| `build.content` | Markdown and YAML files to publish. SMF publishes `**/*.md` and `**/*.yml` from `docs`. |
| `build.resource` | Static files copied as-is from `template/public`: `favicon.png`, `logo.png`, `site.webmanifest`, and `social.png`. |
| `build.output` | Output folder. SMF writes to `_site`. |
| `build.template` | Template folders for the page layout: `default` and `template`. |
| `build.gitContribute` | The repository, branch, and path that the site uses to link contributions. SMF uses the `dev` branch and `website/docs`. |
| `build.globalMetadata` | Site-wide values such as the application name, theme color, and search switch. |

## Layer catalog (`tools/Layers/Catalog.pudu`)

The layer gate reads the catalog constants below. Each one is a constant, so changing one changes what the gate accepts.

| Constant | Meaning |
| --- | --- |
| `ROOT` | The root module name, `PuduLangSmf`. |
| `ROOT_FOLDER` | The folder that holds the root module, `Root`. |
| `ECOSYSTEM` | The Pudu ecosystem roots that integration layers may import. |
| `RANKS` | The rank of each folder, lowest first. |
| `ALLOWED` | The folders each layer may import, including itself. |
| `PURE` | The layers that may not import an effectful standard module. |
| `EFFECTFUL` | The standard module prefixes that pure layers may not import. |

Keep `RANKS`, `ALLOWED`, and `PURE` in step when you add a folder, so that each new folder appears in all three. The [Extended diagnostics](diagnostics.md) page lists the current ranks.

## Fixed runtime limits (`Constants.Limits`)

`src/PuduLangSmf/Constants/Limits.pudu` exports every fixed limit, cancel reason, and DOM attribute name. The table lists each one with its value.

| Constant | Type | Value | Meaning |
| --- | --- | --- | --- |
| `DEFAULT_HISTORY_LIMIT` | `Int` | `64` | Capacity of a time-travel history buffer. |
| `MAX_ALIAS_DEPTH` | `Int` | `16` | Deprecated since 0.1.2. Nothing reads it. Alias loops are reported as `Cycle(path)` instead. |
| `MAX_QUERY_PAIRS` | `Int` | `64` | Most `key=value` query pairs read from one URL. |
| `MAX_REDIRECTS` | `Int` | `10` | Most redirects one navigation follows before it is rejected as a loop. |
| `MAX_ROUTE_DEPTH` | `Int` | `16` | Deepest eager route nesting. |
| `MAX_EFFECT_PASSES` | `Int` | `100` | Most effect passes one settle runs. |
| `REST_SEGMENT` | `Str` | `"**"` | Pattern segment that matches every remaining URL segment. |
| `RANK_STATIC` | `Int` | `4` | Specificity of a static segment, above every typed parameter kind. |
| `RANK_END` | `Int` | `-1` | Specificity of a pattern with no more segments. |
| `RANK_REST` | `Int` | `-2` | Specificity of a trailing `**` segment. |
| `CANCEL_SUPERSEDED` | `Str` | `"superseded"` | Reason for work replaced by a newer load or navigation. |
| `CANCEL_ABORTED` | `Str` | `"aborted"` | Reason for work stopped by an explicit abort. |
| `CANCEL_DEACTIVATED` | `Str` | `"deactivated"` | Reason for a route's work when the route is left. |
| `RESOLVER_FAILED` | `Str` | `"resolver-failed"` | Reason reported as `ResolveFailed(path, reason)` when a resolver thread fails before returning a `Result`. |
| `INSPECTOR_TITLE` | `Str` | `"SMF Reactive State Inspector"` | Default title of the inspector workspace. |
| `ATTR_STATE_SCRIPT` | `Str` | `"data-smf-state"` | Attribute on the hydration state script tag. |
| `ATTR_BIND_TEXT` | `Str` | `"data-smf-text"` | Binds text content to a signal key. |
| `ATTR_BIND_VALUE` | `Str` | `"data-smf-value"` | Binds an input value to a signal key. |
| `ATTR_BIND_ACTION` | `Str` | `"data-smf-action"` | Binds a click to a bridge action name. |
| `ATTR_INSPECTOR` | `Str` | `"data-smf-inspector"` | Marks the root container of the inspector. |
| `ATTR_DEFER` | `Str` | `"data-smf-defer"` | Carries a deferred block's identifier. |
| `ATTR_DEFER_TRIGGER` | `Str` | `"data-smf-trigger"` | Names the trigger that reveals a deferred block. |
| `ATTR_DEFER_HYDRATE` | `Str` | `"data-smf-hydrate"` | Names the trigger that hydrates a revealed block. |
| `ATTR_DEFER_READY` | `Str` | `"data-smf-ready"` | Set to `"true"` once a deferred block shows its content. |
| `ATTR_DEFER_HYDRATED` | `Str` | `"data-smf-hydrated"` | Set to `"true"` once a deferred block accepts input. |
| `ATTR_DEFER_CONTENT` | `Str` | `"data-smf-defer-content"` | Marks the template that holds deferred content. |
| `ATTR_COMPONENT` | `Str` | `"data-smf-component"` | Names a mounted component's host element. |
| `ATTR_OUTLET` | `Str` | `"data-smf-outlet"` | Marks the router outlet. |
| `ATTR_KEY` | `Str` | `"data-smf-key"` | Carries a keyed list item's identity. |
| `ATTR_SIGNAL_ROW` | `Str` | `"data-smf-signal-row"` | Marks a filterable inspector row. |
| `ATTR_FILTER` | `Str` | `"data-smf-filter"` | Marks the inspector search input. |

### Limits in `Core.Security`

The length caps for the security contexts are private constants in `src/PuduLangSmf/Core/Security.pudu`.

| Constant | Value | Used by |
| --- | --- | --- |
| `MAX_URL_LEN` | `2048` | `SMF_URL`, `SMF_ROUTE`, and `SMF_HTTP` |
| `MAX_IDENT_LEN` | `64` | `SMF_SELECTOR`, `SMF_ATTR`, and `SMF_DOM_ID` |
| `MAX_STYLE_LEN` | `1024` | `SMF_STYLE` |

## Closed kind values (`Core.Kind`)

`src/PuduLangSmf/Core/Kind.pudu` declares each closed set below. Each value dispatches through a const factory table.

| Type | Values | Labels or ranks |
| --- | --- | --- |
| `ProvidedIn` | `Root`, `Environment`, `Feature`, `Transient` | Where a default factory is memoized. |
| `ProviderKind` | `UseValue`, `UseFactory`, `UseExisting`, `Multi` | Instantiation strategy for a provider. |
| `ResourceStatus` | `Idle`, `Loading`, `Reloading`, `Resolved`, `Failed`, `Local` | Labels `idle`, `loading`, `reloading`, `resolved`, `error`, and `local`. |
| `ParamKind` | `TextParam`, `SlugParam`, `IntParam` | Labels `text`, `slug`, and `int` with ranks 1, 2, and 3. |

The parameter ranks sit below `RANK_STATIC` (4) in the limits table, so a static segment always outranks a typed parameter.

## Keys in a project manifest

The table below lists the keys that a project manifest uses, in addition to the sections shown above.

| Section and key | Type | Meaning |
| --- | --- | --- |
| `[package] name` | String | The package name. |
| `[package] version` | String | The package version. |
| `[package] language` | String | The compiler range. |
| `[package] source` | String | The source folder. |
| `[package] root` | String | The root module name. |
| `[unstable] features` | Array of strings | Feature names that enable `@unstable` APIs. |
| `[dependencies]` | Table | Scoped package names mapped to version ranges. |

Keep the compiler range in `[package] language` the same as the range in the [Version compatibility](versions.md) table. A mismatch between the two makes the table wrong for anyone who reads only the manifest.

## Documentation build inputs

The documentation build reads three inputs. A change to any one of them changes the site, so review each input when you change the docs.

| Input | Changed by | Effect on the site |
| --- | --- | --- |
| `website/docs/**/*.md` and `toc.yml` | Writers | Page content and sidebar navigation |
| `website/template/public` | Designers | Icons, logo, social image, and manifest |
| `website/docgen.json` | Maintainers | API pages, source links, and the output folder |

The API pages come from the doc comments in `src`. A missing doc comment on an exported declaration leaves that declaration without a page entry, so keep the comments in step with the exports.

## Troubleshooting

### A limit is hit and the navigation stops

`MAX_REDIRECTS` (10) and `MAX_QUERY_PAIRS` (64) are fixed. A redirect chain longer than 10 is reported as a `redirect-loop` guard rejection, and query pairs past 64 are ignored. Shorten the chain or split the query.

### An attribute name in the page does not match the code

The `ATTR_*` values are the source of truth. Search `src/PuduLangSmf/Constants/Limits.pudu` for the name, and use the string it returns in the markup and in the bridge script.

### The manifest and the layer catalog disagree

The manifest sets `root` and `source`, and the catalog sets `ROOT` and `ROOT_FOLDER`. The layout suite checks that the manifest root and the root module agree, so run `pudu test test` after you change either one.

## Next steps

- Read [Versioning and releases](releases.md) for the preview feature names used in `[unstable]`.
- Read [Extended diagnostics](diagnostics.md) for how the layer catalog is enforced.
- Read [Migrations](migrations.md) when a configuration change requires code changes.
