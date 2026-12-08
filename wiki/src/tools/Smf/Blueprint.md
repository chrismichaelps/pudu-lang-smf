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
export type Target = { prefix: Str, source: Str, selectorPrefix: Str, vault: Bool }
export const SCHEMATICS: Map[Schematic, SchematicSpec]
export const SCHEMATIC_ORDER: Array[Schematic]
export fn schematicSpec(schematic: Schematic) -> SchematicSpec
export fn resolve(word: Str) -> Option[Schematic]
export fn unitOf(schematic: Schematic, target: &Target, names: &Names.Names) -> Unit
export fn mirrorPage(unit: &Unit, path: Str, source: Str, summary: Str) -> Draft
export fn drafts(schematic: Schematic, target: &Target, names: &Names.Names, withTests: Bool) -> Array[Draft]
```

## Algorithm

`Schematic` is a closed sum of six kinds: Component, Directive, Pipe, Service, Store, and Resource. `SCHEMATICS` gives each one a `SchematicSpec` with its label, short aliases, folder, one-line summary, and two renderers, `source` for its module and `test` for its suite. `SCHEMATIC_ORDER` fixes the order help lists them. `resolve` matches a typed word against labels and aliases.

`unitOf` builds the unit a named piece becomes in a target. Its module name is the target prefix, the schematic folder, and the Pascal name, joined by dots. Its test module adds the suffix Test. Its selector joins the selector prefix and the kebab name with a hyphen. `drafts` renders the module at its path under the source folder, and, when tests are wanted, the suite at its path under the test folder. When `target.vault` is true, it then appends the mirrored page. Paths are relative to the workspace root.

`mirrorPage` writes the vault page for a unit. The page sits at `wiki/<module path with .md>`: for the module `src/Shop/Components/UserCard.pudu` the page is `wiki/src/Shop/Components/UserCard.md`. It holds front matter with the type, the path, the fidelity, the tags, and the aliases, and no links. Under the module title it carries a Purpose line, `<summary>, created by \`smf generate\`.`, and a Signatures block that lists each `export` line of the module: functions without their body, constants without their value, and types whole. A resolved Grill Log follows the Signatures block. The page has no wiki links, so it needs no backlinks.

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
- **Q:** Why generate a vault page?
  **A:** a package that mirrors its sources in a vault checks that every source file has a page; without the page, generating a piece in such a package fails its own parity suite.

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
