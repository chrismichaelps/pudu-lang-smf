---
type: module
path: "@root/src/PuduLangSmf/Core/Version.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Version]
---

# PuduLangSmf.Core.Version

## Purpose

framework version and compiler range comparison: a semantic version parser, an ordering, and a half-open range test

## Interface

### Signatures

```pudu
export type Version = { full: Str, major: Int, minor: Int, patch: Int }
export const VERSION: Version
export fn parse(text: Str) -> Option[Version]
export fn compare(left: &Version, right: &Version) -> Int
export fn within(version: &Version, lowest: &Version, below: &Version) -> Bool
```

## Algorithm

`VERSION` is the release this package build carries, `0.1.2`. `parse` splits the text at a pre-release or build suffix introduced by a hyphen or a plus sign, reads the core as three numeric parts, and returns `None` unless the core is exactly three non-negative integers. The suffix is kept in the `full` text but ignored for ordering, so a pre-release build belongs to the range of its release.

`compare` orders two versions by major, then minor, then patch, returning a negative number, zero, or a positive number. `within` tests the half-open range from a lowest version up to, but excluding, a below version: it holds when the version is at least the lowest and less than the below bound.

## Negative Logic (Prohibited Paths)

- Never compare versions by their text; use `parse` and `compare` so that numeric parts order correctly.
- Never accept a version whose core is not exactly three non-negative integers.
- Never treat the upper bound of a range as supported; `within` excludes it.

## Grill Log

- **Q:** Why does the framework keep a Version module in Core?
  **A:** The doctor and the tests compare compiler versions with one parser, so a version judged supported in one place is judged supported in every place.
- **Q:** Why ignore a pre-release or build suffix for ordering?
  **A:** A pre-release build belongs to the range of its release, so `0.2.0-rc.1` is judged with `0.2.0` rather than before it.
- **Q:** Why is within half-open, with the lowest included and the below bound excluded?
  **A:** The next minor release is the first version the range no longer supports, so the bound itself must fall outside the range.

## Related

- [[src/tools/Smf/Doctor]] — judges the compiler version against the supported range with `within`.
- [[src/tools/Smf/Toolchain]] — reads the compiler's version and parses it with `parse`.
- [[src/PuduLangSmf/Core/_MOC]] — the Core layer catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/Smf]]
[[src/tools/Smf/Toolchain]]
[[src/tools/Smf/Doctor]]
[[src/PuduLangSmf/Core/_MOC]]
