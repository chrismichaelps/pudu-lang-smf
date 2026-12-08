---
title: CLI & Tooling Reference
description: "The smf command line: creating projects, generating pieces, checking, testing, and diagnosing a package, plus the commands the repository runs in CI."
---

smf is the framework's command line. It is a Pudu program shipped in the repository at `tools/Smf.pudu`, and it runs with `pudu run tools/Smf.pudu <command> [options]`. Packages cannot declare binaries, so the program is run by path. A shell alias keeps the commands short:

```bash
alias smf='pudu run /path/to/pudu-lang-smf/tools/Smf.pudu'
```

> [!TIP]
> Add the alias to your shell profile. The rest of this page writes `smf`.

## Commands

| Command | Alias | Usage | What it does |
| --- | --- | --- | --- |
| new | n | `smf new <name> [--dry-run] [--force]` | create a project that boots an application and mounts a first component |
| generate | g | `smf generate <schematic> <name> [--dry-run] [--force] [--skip-tests] [--prefix <prefix>]` | add a piece and its test suite to the current package |
| check | — | `smf check` | type-check every source file of the package |
| fmt | format | `smf fmt [--check]` | rewrite the package's files in canonical form, or only report differences |
| lint | — | `smf lint` | run the compiler's lint checks over the package |
| test | t | `smf test [<path>...]` | run the package's test suites, or the given ones |
| verify | — | `smf verify` | run check, fmt --check, lint, and test in order, stopping at the first failure |
| explain | e | `smf explain <code>` | print one error code's title, area, cause, fix, legacy codes, and page URL |
| version | v | `smf version` | print the framework and compiler versions |
| doctor | — | `smf doctor` | check the compiler, the manifest, and the framework dependency |
| help | h | `smf help [<command>]` | show every command, or one command's usage |

The commands check, fmt, lint, and test operate on the package's code folders that exist among `src`, `test`, `tools`, `examples`, and `bench`. Commands that need a package find `pudu.toml` in the current folder or in up to 16 parent folders.

## Options

| Option | Commands | What it does |
| --- | --- | --- |
| `--dry-run` / `-d` | new, generate | Report what would be written without writing anything. |
| `--force` / `-f` | new, generate | Overwrite files that already exist. |
| `--skip-tests` | generate | Write the piece without its test suite. |
| `--prefix <prefix>` / `-p` | generate | Selector prefix of a generated component. The default is `app`. |
| `--check` / `-c` | fmt | Report files that differ without rewriting them. |

Unknown options are refused with a usage message and exit code 2.

## Creating a project

`smf new shop` creates a folder named `shop/` with these files:

| Path | Contents |
| --- | --- |
| `pudu.toml` | Depends on `@chrismichaelps/pudu-lang-smf` `^0.1.2`, with compiler range `>=0.1.4 <0.2.0`. |
| `README.md` | Project overview. |
| `.gitignore` | Ignore rules for build output. |
| `src/Main.pudu` | Bootstraps the application from its config, mounts the welcome component, prints the page, ticks once, and destroys the application. |
| `src/App/Config.pudu` | `appConfig()` with providers and a `ready` initializer. |
| `test/App/ConfigTest.pudu` | Test suite for the configuration. |
| `Welcome` component | The first component, with its own test suite. |

Then start the project:

```bash
cd shop
pudu install
pudu run src/Main.pudu
smf verify
```

## Generating pieces

`smf generate <schematic> <name>` writes a piece and its test suite into the current package.

| Schematic | Alias | Folder | What it writes |
| --- | --- | --- | --- |
| component | c | Components | a component with its selector, view, and spec |
| directive | d | Directives | a directive that enhances its host node |
| pipe | p | Pipes | a memoized pure transform |
| service | s | Services | an injectable service with its token and provider |
| store | st | Stores | a signal store with its state and one action |
| resource | r | Resources | an async resource loaded from a loader |

Names may be typed in kebab, snake, camel, or Pascal case. The names `user-card`, `user_card`, `userCard`, and `UserCard` all name the same piece. The module uses the Pascal spelling, and the selector joins the prefix and the kebab spelling, so `user-card` produces `app-user-card`. Names that are empty, start with a digit, contain punctuation other than `-`, `_`, `.`, or spaces, or are reserved Pudu words are refused.

The module path is `<source>/<Prefix>/<Folder>/<Pascal>.pudu`, and the test path is `test/<Prefix>/<Folder>/<Pascal>Test.pudu`. The source folder and the prefix come from the package manifest. Every generated file passes `pudu check`, `pudu fmt --check`, and `pudu lint`, and every generated test suite passes as written.

When the package keeps a vault that mirrors its source folder (a `wiki/src` folder beside the source), generate also writes the module's page there, so the vault has a page for every generated module. `smf new` prints its next-step hint only when it wrote at least one file, so a rerun that keeps every file prints nothing extra.

```
$ smf generate component user-card --dry-run
CREATE src/Shop/Components/UserCard.pudu (511 bytes)
CREATE test/Shop/Components/UserCardTest.pudu (1003 bytes)
dry run: nothing was written
```

Each output line starts with a label:

| Label | Meaning |
| --- | --- |
| CREATE | The file is new and is written. |
| UPDATE | The file existed and was overwritten because `--force` was given. |
| SKIP path (exists) | The file existed and was kept. When any file was kept, smf prints `existing files were kept; pass --force to overwrite them` and exits with code 0. |

## Diagnosing a setup

`smf doctor` prints one line per check, tagged `[ok  ]`, `[warn]`, or `[fail]`:

```
[ok  ] pudu 0.1.4 is in the supported range >=0.1.4 <0.2.0
[ok  ] found pudu.toml
[ok  ] the package depends on @chrismichaelps/pudu-lang-smf
[ok  ] the source folder exists
```

The checks run in this order: the compiler is on the path and in range, the manifest is found, the framework dependency is declared, and the source folder exists. Outside a package, only the compiler is checked, and a warning reports the missing manifest. Any `[fail]` line makes the command exit with code 1.

`smf version` prints the command line version and the compiler version:

```
smf 0.1.2
pudu <version>
```

## Explaining an error code

`smf explain <code>` (alias `smf e`) prints one error's title, area, when it is reported, cause, fix, legacy codes, and the address of its page. The code can be written as `SMF0201`, in lowercase as `smf0201`, or as a legacy validator name such as `SMF_URL_SHAPE`:

```text
$ smf explain SMF0201
SMF0201: No provider found

Dependency injection, reported at runtime.

What happened
  No injector on the path from the requesting one to the root provides the token, and the token has no default factory.

How to fix it
  Provide the token in the environment or an ancestor layer, or read it with `Injector.injectOptional` when absence is expected.

Reference: https://www.pudu-lang-smf.dev/errors/SMF0201
```

An unknown code prints a message and exits with status 2. The full list of codes is in the [error reference](../errors/index.md).

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success. |
| 1 | A check, test, or step failed, or a doctor check failed. |
| 2 | Usage error: an unknown command, an unknown option, or a missing argument. |

## Repository commands

The sections below describe the commands that the repository runs for its own CI and for local work. They apply to the framework repository, not to a project created with `smf new`.

### Toolchain setup

The CI workflow pins the compiler with `PUDU_VERSION: "0.1.4"`. Its install step does four things in order: it downloads the published Linux archive for that version and the matching `.sha256` file from the compiler's GitHub release, verifies the archive with `sha256sum -c`, extracts it into the runner's temporary folder, and adds the archive's `bin` directory to the path. A download that fails the checksum stops the job before any Pudu command runs.

Run `pudu version` first to confirm which compiler is on your path. Install the package's dependencies before any other command. CI uses the locked form so that the resolved versions match the lock file.

```bash
pudu version
pudu install
pudu install --locked
```

### Commands run by CI

The CI workflow runs on pushes and pull requests to `main` and `dev`. It runs the steps below in order. A failing step fails the job, and the later steps do not run.

| Step | Command | What it checks |
| --- | --- | --- |
| Version | `pudu version` | Prints the compiler version that the job installed. |
| Install | `pudu install --locked` | Resolves the dependencies from the lock file. |
| Check | `pudu check $(find src test tools examples bench -name '*.pudu')` | Every `.pudu` file in the source, test, tool, example, and benchmark folders type-checks. Nothing is executed. |
| Format | `pudu fmt --check src test tools examples bench` | Every file matches canonical formatting. The step fails when a file differs. |
| Lint | `pudu lint src test tools examples bench` | Compiler lint checks over the same folders. |
| Dependency layers | `pudu run tools/Layers.pudu` | Each module under `src` respects the layer catalog. See [Extended diagnostics](diagnostics.md). |
| Dependency layers suite | `pudu test tools/LayersTest.pudu` | Unit tests for the layer analyzer. |
| Command line suite | `pudu test tools/SmfTest.pudu` | Unit tests for name spelling, command and schematic resolution, file plans, and doctor findings. |
| Command line smoke | `pudu run tools/Smf.pudu help > /dev/null`, `pudu run tools/Smf.pudu version`, and `pudu run tools/Smf.pudu generate component smoke-card --dry-run` | The help, version, and dry-run generation paths of the command line run to completion. |
| Test | `pudu test test` | Every suite under `test/`, including the package layout, vault parity, security fuzz, route fuzz, and hydration round-trip suites. |
| Examples | `pudu run examples/<name>.pudu > /dev/null` | Each file in `examples/` runs to completion. Output is discarded. |
| Browser bridge | `node tools/bridge/harness.mjs` | The browser bridge runs against a server-rendered fixture. This step uses Node 22. |

The `check`, `fmt`, and `lint` steps read the same five folders. Add a new folder to all three commands together, or a file in that folder can pass one check and fail another.

> [!WARNING]
> A passing test run does not prove that the format and lint checks pass. CI fails on each step separately, so run every command in the table.

### Running the CI sequence locally

This script runs the steps in CI order and stops at the first failure. Run it from the repository root with the same compiler version CI uses.

```bash
#!/usr/bin/env bash
set -euo pipefail

pudu version
pudu install --locked
pudu check $(find src test tools examples bench -name '*.pudu')
pudu fmt --check src test tools examples bench
pudu lint src test tools examples bench
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
pudu test tools/SmfTest.pudu
pudu run tools/Smf.pudu help > /dev/null
pudu run tools/Smf.pudu version
pudu run tools/Smf.pudu generate component smoke-card --dry-run
pudu test test

for example in examples/*.pudu; do
  pudu run "$example" > /dev/null
done

node tools/bridge/harness.mjs
```

The script does not install Node 22 or check the compiler version against the CI pin. Confirm both before you rely on the result.

### Commands for everyday work

```bash
pudu test test
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
pudu run examples/ReactiveApp.pudu > /dev/null
pudu fmt src test tools examples bench
```

`pudu fmt` without `--check` rewrites files to canonical formatting. Run it, then run `pudu fmt --check` to confirm that the rewritten files pass.

`pudu run examples/ReactiveApp.pudu` runs the end-to-end sample application. Its exit code is the signal to check. The output is discarded because the sample prints a large page.

### Layer gate arguments

`tools/Layers.pudu` reads a source root from its first argument. When no argument is given, it reads `src`. Pass a different root to check a copy of the tree.

```bash
pudu run tools/Layers.pudu src
```

The gate exits with status `0` only when every module passes the catalog and every file in the root could be read. Any failure exits with status `1`.

### Reading a failure

| Step that failed | Where to look |
| --- | --- |
| `check` | The file and line the compiler reports. Fix the type or attribute error in that file. |
| `fmt --check` | Run `pudu fmt` on the listed folders, then commit the rewritten files. |
| `lint` | The lint message gives the location of the finding. Fix the code at that location. |
| `run tools/Layers.pudu` | The report names the module and the import that broke the catalog. See [Extended diagnostics](diagnostics.md). |
| `test tools/LayersTest.pudu` | The failing check names the analyzer behaviour it tests. |
| `test tools/SmfTest.pudu` | The failing check names the command line behaviour it tests, such as name spelling, schematic resolution, a file plan, or a doctor finding. |
| `test test` | The failing suite name tells you whether it is a layout, vault, security, route, or hydration failure. |
| `run examples/...` | The example that failed prints its error to standard error, because only standard output is discarded. |
| Browser bridge | The harness output names the bridge behaviour that failed. |

### Troubleshooting

#### The checksum step fails in CI

The archive or its `.sha256` file did not match. Do not edit the checksum step to skip it. Confirm the `PUDU_VERSION` value, then rerun the job so the download is repeated.

#### `fmt --check` fails only on one folder

The folder is in the list for `fmt` but its files differ from canonical formatting. Run `pudu fmt` on that folder, review the diff, and commit the result with the change that caused it.

#### The examples step fails with no output

The example's error is written to standard error, and the step discards only standard output. Run the failing example directly with `pudu run examples/<name>.pudu` to see the message.

#### The checks pass locally but CI fails

Compare `pudu version` on your machine with the `PUDU_VERSION` value. A newer local compiler can accept syntax that the pinned compiler rejects. See [Version compatibility](versions.md).

### Documentation site

The documentation site is built with `pudu-lang-docgen`, which is a separate checkout. Pass its path to `build.sh`.

```bash
./website/build.sh ../pudu-lang-docgen
```

The script runs these steps in order:

| Step | What it does |
| --- | --- |
| `pudu run website/Banners.pudu` | Writes the banner images under `website/template/public/banners`. |
| `pudu run website/Styles.pudu` | Generates the site CSS from typed Pudu values. |
| `pudu run website/Scripts.pudu` | Generates the site client scripts. |
| `rsvg-convert` | Renders `social.svg` to the 1200 by 630 `social.png`. This needs `rsvg-convert` on the path. |
| Docgen build | Copies the generator into `website/.cache`, applies a one-line patch to its server module, and writes the site to `website/_site`. |

The build deletes `website/_site` and `website/.docgen/cache` before it runs. Do not keep manual edits in those folders.

Build the site after any change to `website/docs`, because the docs pages are the content the generator publishes from `website/docs`.

### Commands that CI does not run

| Command | Purpose |
| --- | --- |
| `pudu fmt src test tools examples bench` | Rewrites files to canonical formatting. Run it before you commit. |
| `pudu lint <dir>` on a single folder | Narrows lint output while you fix one area. |
| `pudu test <file>` | Runs one suite, such as `pudu test test/PuduLangSmf/SecurityTest.pudu`, for a focused check. |
| `pudu run tools/Layers.pudu <root>` | Checks a copy of the source tree, as described in the layer gate section. |

## Next steps

- Read [Extended diagnostics](diagnostics.md) for the layer and layout rules.
- Read [Version compatibility](versions.md) for the compiler range and the CI pin.
- Read the [Update guide](update-guide.md) for the checks to run when you upgrade a project.
