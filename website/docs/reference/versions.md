---
title: Version Compatibility
description: The Pudu compiler range SMF supports, the CI compiler pin, and the ecosystem package ranges declared in pudu.toml.
---

> [!NOTE]
> This page lists which Pudu compiler and which ecosystem package versions SMF accepts. Check it first when the compiler rejects the package, then follow the [Update guide](update-guide.md) to change a version.

## Compiler compatibility

| SMF version | Pudu compiler | Status |
| --- | --- | --- |
| `0.1.2` | `>=0.1.4 <0.2.0` | Current |
| `0.1.1` | `>=0.1.4 <0.2.0` | Previous pre-release |
| `0.1.0` | `>=0.1.4 <0.2.0` | Earlier pre-release |

The range is declared in `pudu.toml` under the `language` key. It is the range the package supports.

```toml
language = ">=0.1.4 <0.2.0"
```

Read the range as two bounds. `>=0.1.4` accepts the compiler at `0.1.4` and every later version. `<0.2.0` rejects `0.2.0` and every version above it.

| Compiler version | Inside `>=0.1.4 <0.2.0` | Reason |
| --- | --- | --- |
| `0.1.3` | No | Below the lower bound |
| `0.1.4` | Yes | The lower bound is included |
| `0.1.9` | Yes | Same minor line, above the lower bound |
| `0.2.0` | No | The upper bound is excluded |

## CI compiler pin

CI runs the checks and tests with the compiler pinned to `0.1.4`. The pin is the `PUDU_VERSION` value in `.github/workflows/ci.yml`. A newer local compiler can accept syntax that the pinned compiler rejects, so run the CI checks with the pinned version before you publish a change.

```bash
pudu version
```

When you upgrade the pin, update the lower bound in `pudu.toml` to match, and run the full CI sequence on the new pin before you merge. The sequence is listed on the [CLI and tooling](cli.md) page.

## Ecosystem packages

The package depends on five Pudu ecosystem packages. The ranges below are the ones declared in `pudu.toml`.

| Package | Range | Used for |
| --- | --- | --- |
| `@chrismichaelps/pudu-lang-validator` | `^0.1.1` | Every validation schema, including `SignalForm` and the `Core.Security` policies |
| `@chrismichaelps/pudu-lang-log` | `^0.1.0` | Structured logging for `SignalStore` transitions |
| `@chrismichaelps/pudu-lang-resilience` | `^0.1.0` | Retry, timeout, and fallback pipelines for resources |
| `@chrismichaelps/pudu-lang-mediator` | `^0.1.0` | In-process action dispatch for `SignalStore` |
| `@chrismichaelps/pudu-lang-httpclient` | `^0.1.1` | Named HTTP clients for `HttpResource` |

A caret range accepts any release that does not change the leftmost non-zero digit. For a `0.1` line, the caret range stays inside that line.

| Range | Accepts | Rejects |
| --- | --- | --- |
| `^0.1.1` | `0.1.1`, `0.1.9` | `0.1.0`, `0.2.0` |
| `^0.1.0` | `0.1.0`, `0.1.5` | `0.2.0` |

## Which SMF module uses which package

The changelog records each integration in these terms. The table lists the module that owns each integration.

| Integration | SMF module |
| --- | --- |
| Validation schemas and rules | `PuduLangSmf.Core.Security`, `PuduLangSmf.Forms.SignalForm` |
| Resilience and HTTP client | `PuduLangSmf.Resource.Resource` and `PuduLangSmf.Resource.HttpResource` |
| Mediator and logging | `PuduLangSmf.Store.SignalStore` |

Keep these ranges in step with the modules. A change to a validation rule can affect every module that validates, so run the security and form suites after you bump the validator range. Those suites are `test/PuduLangSmf/SecurityTest.pudu`, `test/PuduLangSmf/SecurityFuzzTest.pudu`, and the form tests in `test/PuduLangSmf/`.

## Documentation build

The documentation site uses `pudu-lang-docgen`. `pudu.toml` does not declare it. `website/build.sh` takes the path to a separate checkout of the generator. Use the checkout that matches the compiler you are using.

```bash
./website/build.sh ../pudu-lang-docgen
```

## Checking your own project

Pin the SMF version and the compiler range in your own `pudu.toml`, then run the commands in the [Update guide](update-guide.md). Check the compiler version before each step, because the compiler range decides whether the rest of the checks mean anything.

```bash
pudu version
pudu install --locked
```

Record the compiler version you tested with in your project's changelog, so a later failure can be traced to a compiler change or a package change.

## Reading a compatibility failure

A compatibility failure has one of three causes. Identify the cause before you change a version constraint.

| Symptom | Likely cause | What to check |
| --- | --- | --- |
| The compiler refuses the package on install | The installed compiler is outside `>=0.1.4 <0.2.0` | `pudu version`, then install a compiler inside the range |
| The checks pass locally and fail in CI | The local compiler is newer than the CI pin | `pudu version` locally, and the `PUDU_VERSION` value in CI |
| A `^` dependency installs a version you did not expect | The caret range allows a newer patch or minor release in the same series | The lock file, and the release notes for the package |

## Pinning in your own project

Declare the ecosystem packages you use in your own `pudu.toml` only when your code imports them directly. The SMF package brings in the rest. The ranges in your manifest should match the ranges in the tables above, so that your project and SMF resolve the same versions.

```toml
[dependencies]
"@chrismichaelps/pudu-lang-smf" = "^0.1.2"
"@chrismichaelps/pudu-lang-validator" = "^0.1.1"
```

If your project and SMF need different ranges for the same package, resolve the conflict in your manifest before you run the checks in the [Update guide](update-guide.md).

## Troubleshooting

### The package installs but the checks fail on one module

Run `pudu check` on the failing file alone. A compiler that is inside the range can still reject syntax that the CI pin does not accept, so compare the local `pudu version` with the `PUDU_VERSION` value before you change the code.

### A validator package changed behaviour

Read the changelog entry for the validator release, then run the security and form suites. The validator range `^0.1.1` allows every later `0.1` release, so a change in that line reaches SMF on the next install unless the lock file pins it. Use `pudu install --locked` to keep the resolved version.

### The documentation build fails

The build needs a checkout of `pudu-lang-docgen` and the `rsvg-convert` command on the path. The docgen checkout must match the compiler you are using. The [CLI and tooling](cli.md) page lists each build step.

## Frequently asked questions

### Does a patch release of the compiler change the range

The range is `>=0.1.4 <0.2.0`, so every patch release on the `0.1` line is inside it. A compiler at `0.2.0` is outside the range until the SMF manifest declares a new range. Check the pin in CI before you accept a newer compiler.

### Why does the CI pin matter when the range is wider

The range says which compilers the package claims to support. The pin says which compiler CI actually tested. Only the pin has been run against every check in the [CLI and tooling](cli.md) sequence, so a compiler inside the range but newer than the pin is supported by declaration only.

### Do I need to declare the ecosystem packages myself

Declare a package only when your code imports it directly. Otherwise the SMF dependency brings it in. Declaring the same package with a different range can make the two resolve different versions, so keep the ranges in step with the tables above.

### Which version of the compiler should a new project use

Use the compiler at the `PUDU_VERSION` pin, or the newest compiler inside the range after you have run the full check sequence on it. Record the choice in your project's changelog.

## Next steps

- Read the [Update guide](update-guide.md) to move a project to a new release.
- Read [Versioning and releases](releases.md) to see which versions promise stability.
- Read [Configurations](configurations.md) for each key in `pudu.toml`.
