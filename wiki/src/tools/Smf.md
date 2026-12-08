---
type: module
path: "@root/tools/Smf.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf]
---

# Smf

## Purpose

the smf command: scaffolds projects, generates framework pieces, and runs the package's checks

## Interface

### Signatures

```pudu
// this module exports no declarations
```

## Algorithm

`main` reads the arguments with `Env.all`. With none it prints the help overview. Otherwise `Command.resolve` maps the first word to a `Command`, and the `HANDLERS` map, keyed by the command, gives its handler. An unknown word is refused with the usage status. Every handler receives the remaining arguments and returns an exit status: `EXIT_OK` for success, `EXIT_FAILURE` for failed work, or `EXIT_USAGE` for a command line that cannot be understood.

`new` and `generate` build a plan from their drafts with `Plan.plan`, print every planned line, and report kept files. `new` prints its `next:` hint only when the plan wrote at least one file, so a rerun that keeps every file stays quiet. A dry run prints that nothing was written and stops. Otherwise `Workspace.apply` writes the planned files. `check`, `fmt`, `lint`, and `test` build a `Toolchain.Step` from the package and run it through the compiler. `verify` runs check, `fmt --check`, lint, and test in that order, and it stops at the first failing step. `doctor` observes the compiler version, the manifest, the framework dependency, and the source folder, then judges them with `Doctor.diagnose`. `explain <code>` maps the typed code through `Fault.lookup` and prints `Smf.Explain.text`, exiting with `EXIT_OK`; a word that names no code exits with `EXIT_USAGE`.

## Negative Logic (Prohibited Paths)

- Never write files from a writing command without printing its plan first.
- Never map a command word to a handler by string comparison; dispatch goes through the `HANDLERS` map.
- Never run a toolchain step outside a located package; the package is found first.
- Never report success for a `verify` run in which any step failed.

## Grill Log

- **Q:** Why is smf a program run by path rather than an installed binary?
  **A:** Packages cannot declare binaries, so the command line is `pudu run tools/Smf.pudu <command>`. _Rejected:_ an installed binary, which a package has no way to declare.
- **Q:** Why does dispatch go through a const table keyed by the command?
  **A:** Help, resolution, and dispatch read the same command record, and `HANDLERS` is keyed by the command, so every command has exactly one handler and a missing handler is reported. _Rejected:_ an if ladder over strings, which would repeat the command list in each reader.
- **Q:** Why does verify stop at the first failure?
  **A:** A later step runs only when every earlier step passed, so the reported failure is the first one the developer must fix.

## Related

- [[src/tools/Smf/Blueprint]] — the schematics `generate` creates.
- [[src/tools/Smf/Command]] — the commands and their help text.
- [[src/tools/Smf/Constants]] — exit statuses, folder names, and package facts.
- [[src/tools/Smf/Doctor]] — judges the toolchain and the package.
- [[src/tools/Smf/Explain]] — the text `explain` prints for one code.
- [[src/PuduLangSmf/Core/Fault]] — looks up the code the user typed.
- [[src/tools/Smf/Names]] — turns typed names into spellings.
- [[src/tools/Smf/Plan]] — decides what each draft does to the workspace.
- [[src/tools/Smf/Project]] — the files `smf new` writes.
- [[src/tools/Smf/Sources]] — the text of each generated module and suite.
- [[src/tools/Smf/Toolchain]] — runs the compiler's commands.
- [[src/tools/Smf/Unit]] — the identity a template renders from.
- [[src/tools/Smf/Workspace]] — finds and writes the package.
- [[src/PuduLangSmf/Core/Version]] — the framework version reported by `version`.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf/Toolchain]]
[[src/tools/Smf/Names]]
[[src/tools/Smf/Doctor]]
[[src/tools/Smf/Workspace]]
[[src/tools/Smf/Command]]
[[src/tools/Smf/Plan]]
[[src/tools/Smf/Blueprint]]
[[src/tools/Smf/Constants]]
[[src/tools/Smf/Explain]]
