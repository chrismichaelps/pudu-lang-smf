---
type: module
path: "@root/tools/Smf/Doctor.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Doctor]
---

# Smf.Doctor

## Purpose

judges what was observed about the toolchain and the package into findings, each passing, warning, or failing

## Interface

### Signatures

```pudu
export type Severity = Pass | Warn | Fail
export type SeveritySpec = { label: Str, failing: Bool }
export type Finding = { severity: Severity, message: Str }
export type Facts = { compiler: Option[Version.Version], manifest: Bool, framework: Bool, sourceFolder: Bool }
export const SEVERITIES: Map[Severity, SeveritySpec]
export fn severitySpec(severity: Severity) -> SeveritySpec
export fn diagnose(facts: &Facts) -> Array[Finding]
export fn failed(findings: &Array[Finding]) -> Bool
export fn line(finding: &Finding) -> Str
```

## Algorithm

`Facts` records what was observed: the compiler version or `None`, whether a manifest was found, whether the framework is declared, and whether the source folder exists. `diagnose` judges the compiler first. The compiler passes when its version lies in the supported range, fails when it lies outside the range or no compiler answered, and warns when the version cannot be compared with the range.

Without a manifest, `diagnose` adds a warning that no manifest exists and stops there. With one, it adds a pass for the manifest, then judges the framework dependency and the source folder, each failing when missing. `failed` reports whether any finding has a failing severity, and `line` prints the severity tag and the message. The doctor exits with failure when `failed` is true.

## Negative Logic (Prohibited Paths)

- Never read the filesystem or run the compiler inside a judging function; probing lives in `Smf`, `Toolchain`, and `Workspace`.
- Never report a dependency or source folder as missing when no manifest was found.

## Grill Log

- **Q:** Why separate pure facts from findings?
  **A:** Judging can be tested without the filesystem. `SmfTest` passes facts for healthy, broken, and outside packages, and the probing stays in the modules that do the probing.
- **Q:** Why is the manifest-dependent check skipped outside a package?
  **A:** Without a manifest there is no dependency or source folder to judge. Reporting them would only repeat the missing manifest.
- **Q:** Why does a version that cannot be compared warn rather than fail?
  **A:** The compiler answered, so a failure would be wrong. The doctor says that it could not compare the version and leaves the decision to the developer.

## Related

- [[src/PuduLangSmf/Core/Version]] — parses the compiler version and tests the range.
- [[src/tools/Smf/Constants]] — the supported range and manifest name.
- [[src/tools/Smf]] — the command that gathers facts and prints findings.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Constants]]
[[src/PuduLangSmf/Core/Version]]
