---
type: module
path: "@root/tools/Smf/Toolchain.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Toolchain]
---

# Smf.Toolchain

## Purpose

runs the compiler's own commands for the package and reads the compiler's version

## Interface

### Signatures

```pudu
export type Step = { label: Str, arguments: Array[Str] }
export fn run(step: &Step) -> Bool
export fn runAll(steps: &Array[Step]) -> Option[Str]
export fn compilerVersion() -> Option[Version.Version]
```

## Algorithm

`run` prints the step label, runs the compiler with the step's arguments through `Process.run`, and passes the captured output and errors through, skipping blank text. A non-zero status is reported under the step label, and a step that cannot start is reported separately. `runAll` runs steps in order and returns the label of the first failing step, or `None` when every step passed.

`compilerVersion` runs the compiler's version command and parses the last word of its answer as a version. A missing compiler, or an answer that does not parse, gives `None`.

## Negative Logic (Prohibited Paths)

- Never swallow compiler output on a failing step.
- Never continue a `runAll` sequence after a step has failed.

## Grill Log

- **Q:** Why pass the compiler's output through?
  **A:** The developer sees the compiler's own diagnostics in their original form.
- **Q:** Why does runAll return the label of the first failing step?
  **A:** `verify` names the step that stopped, so the developer knows which check to fix first.
- **Q:** Why parse the last word of the version answer?
  **A:** The version is the final word of the compiler's answer, and the parser rejects anything that is not three numbers.

## Related

- [[src/PuduLangSmf/Core/Version]] — parses the compiler version.
- [[src/tools/Smf/Constants]] — the compiler program name.
- [[src/tools/Smf]] — builds and runs the steps.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/PuduLangSmf/Core/Version]]
