---
type: module
path: "@root/tools/Smf/Constants.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Constants]
---

# Smf.Constants

## Purpose

exit statuses, folder names, and package facts the smf command reads

## Interface

### Signatures

```pudu
export const EXIT_OK: Int
export const EXIT_FAILURE: Int
export const EXIT_USAGE: Int
export const PROGRAM: Str
export const MANIFEST: Str
export const DEFAULT_SOURCE: Str
export const TEST_FOLDER: Str
export const VAULT_FOLDER: Str
export const CODE_FOLDERS: Array[Str]
export const SOURCE_EXTENSION: Str
export const PACKAGE: Str
export const PACKAGE_REQUIREMENT: Str
export const LANGUAGE_RANGE: Str
export const LANGUAGE_LOWEST: Str
export const LANGUAGE_BELOW: Str
export const DEFAULT_PREFIX: Str
export const MAX_MANIFEST_DEPTH: Int
export const COMPILER: Str
```

## Algorithm

Three exit statuses separate outcomes: `EXIT_OK` (0) for success, `EXIT_FAILURE` (1) for failed work such as a check, a write, or a probe, and `EXIT_USAGE` (2) for a command line that could not be understood.

Folder and file names: `MANIFEST` is the manifest file that marks a package root, `DEFAULT_SOURCE` is the source folder used when the manifest names none, `TEST_FOLDER` is where generated suites go, `VAULT_FOLDER` is the folder of a package's mirrored documentation vault (`wiki`), `CODE_FOLDERS` lists the folders the check, format, and lint commands read when they exist, and `SOURCE_EXTENSION` is the extension of Pudu source files. Package facts: `PACKAGE` is the framework's dependency key, `PACKAGE_REQUIREMENT` (`^0.1.2`) is the requirement a new project declares, `LANGUAGE_RANGE` is the compiler range, and `LANGUAGE_LOWEST` and `LANGUAGE_BELOW` are its bounds. `DEFAULT_PREFIX` names generated selectors, `MAX_MANIFEST_DEPTH` bounds the manifest search, and `COMPILER` is the program the toolchain runs.

## Negative Logic (Prohibited Paths)

- Never spell an exit status, folder name, or package key as a literal at a call site; use the named constant.
- Never change `LANGUAGE_RANGE` without changing `LANGUAGE_LOWEST` and `LANGUAGE_BELOW` to match.

## Grill Log

- **Q:** Why are there three exit statuses?
  **A:** A usage error (2) is distinct from failed work (1), so a script can tell a mistyped command from a failing check.
- **Q:** Why is the compiler range kept as two bounds as well as text?
  **A:** The doctor compares the compiler with the lowest and below bounds, while a new project's manifest states the range as text. Keeping both in one module means they cannot drift apart.
- **Q:** Why is the manifest search bounded?
  **A:** `Workspace.locate` climbs at most `MAX_MANIFEST_DEPTH` parent folders, so a command run far from any package ends with a clear message rather than walking to the filesystem root.

## Related

- [[src/tools/Smf]] — exit statuses and program name.
- [[src/tools/Smf/Doctor]] — the lowest and below compiler bounds.
- [[src/tools/Smf/Project]] — the manifest's package keys and language range.
- [[src/tools/Smf/Workspace]] — the manifest name and search depth.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Toolchain]]
[[src/tools/Smf/Doctor]]
[[src/tools/Smf/Project]]
[[src/tools/Smf/Workspace]]
