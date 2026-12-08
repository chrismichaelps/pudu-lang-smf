---
type: module
path: "@root/tools/Smf/Blueprint.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Blueprint]
---

# Smf.Blueprint

## Purpose

the pieces `smf generate` can create, where each lands in a workspace, and the drafts it writes

## Interface

### Signatures

```pudu
export type Schematic = Component | Directive | Pipe | Service | Store | Resource
export type Render = Projection[Unit, Str]
export type SchematicSpec = { label: Str, aliases: Array[Str], folder: Str, summary: Str, source: Render, test: Render }
export type Target = { prefix: Str, source: Str, selectorPrefix: Str }
export const SCHEMATICS: Map[Schematic, SchematicSpec]
export const SCHEMATIC_ORDER: Array[Schematic]
export fn schematicSpec(schematic: Schematic) -> SchematicSpec
export fn resolve(word: Str) -> Option[Schematic]
export fn unitOf(schematic: Schematic, target: &Target, names: &Names.Names) -> Unit
export fn drafts(schematic: Schematic, target: &Target, names: &Names.Names, withTests: Bool) -> Array[Draft]
```

## Algorithm

`Schematic` is a closed sum of six kinds: Component, Directive, Pipe, Service, Store, and Resource. `SCHEMATICS` gives each one a `SchematicSpec` with its label, short aliases, folder, one-line summary, and two renderers, `source` for its module and `test` for its suite. `SCHEMATIC_ORDER` fixes the order help lists them. `resolve` matches a typed word against labels and aliases.

`unitOf` builds the unit a named piece becomes in a target. Its module name is the target prefix, the schematic folder, and the Pascal name, joined by dots. Its test module adds the suffix Test. Its selector joins the selector prefix and the kebab name with a hyphen. `drafts` renders the module at its path under the source folder, and, when tests are wanted, the suite at its path under the test folder. Paths are relative to the workspace root.

## Negative Logic (Prohibited Paths)

- Never add a schematic without a spec row in `SCHEMATICS`.
- Never give two schematics or commands the same label or alias.
- Never write a generated file outside the source or test folder.

## Grill Log

- **Q:** Why is a schematic a closed sum with a spec table?
  **A:** Help, resolution, and drafting read one record, so the label, aliases, folder, and renderers of a kind cannot disagree. _Rejected:_ a string switch repeated in each command.
- **Q:** Why are drafts returned with paths relative to the workspace?
  **A:** `Workspace.apply` joins each path to the root, and the plan checks existence under the same root. Relative paths keep the plan and the write on one reference point.
- **Q:** Why can a piece be drafted without its test suite?
  **A:** `--skip-tests` writes only the module, so the plan holds one draft and no test file is created.

## Related

- [[src/tools/Smf]] — the command that calls `resolve` and `drafts`.
- [[src/tools/Smf/Names]] — supplies the spellings a unit is named with.
- [[src/tools/Smf/Sources]] — renders each module and suite.
- [[src/tools/Smf/Unit]] — the unit type and path helpers.
- [[src/tools/Smf/Plan]] — the draft type.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Unit]]
[[src/tools/Smf/Names]]
[[src/tools/Smf/Sources]]
[[src/tools/Smf/Project]]
[[src/tools/Smf/Workspace]]
[[src/tools/Smf/Command]]
[[src/tools/Smf/Plan]]
