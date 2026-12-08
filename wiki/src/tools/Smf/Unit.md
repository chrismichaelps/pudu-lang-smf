---
type: module
path: "@root/tools/Smf/Unit.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Unit]
---

# Smf.Unit

## Purpose

where one generated piece of code lives: its module, its test module, its names, and its selector

## Interface

### Signatures

```pudu
export type Unit = { moduleName: Str, testModule: Str, names: Names.Names, selector: Str }
export fn dotted(parts: Array[Str]) -> Str
export fn pathOf(folder: Str, dottedName: Str) -> Str
export fn file(rows: Array[Str]) -> Str
```

## Algorithm

`Unit` is the identity a template renders from. `dotted` joins the non-empty parts of a module name with dots, so an empty root prefix adds nothing. `pathOf` maps a dotted module name to its file path under a folder by replacing dots with slashes and adding the source extension. `file` joins rows as lines and ends the text with a newline.

## Negative Logic (Prohibited Paths)

- Never derive a file path by hand; use `pathOf` so the path and the module name match.

## Grill Log

- **Q:** Why are empty prefixes dropped?
  **A:** A project with no root module names its modules from the folder alone, and `dotted` skips the empty prefix so no leading dot is written.
- **Q:** Why is the file path derived from the module name?
  **A:** The module name and the file path must agree, and the suite checks that a generated module is named after its path.
- **Q:** Why is there one file helper?
  **A:** Every template shares one line-ending rule, so every draft ends the same way.

## Related

- [[src/tools/Smf/Blueprint]] — builds the unit of each schematic.
- [[src/tools/Smf/Sources]] — renders templates from units.
- [[src/tools/Smf/Names]] — supplies the names a unit carries.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Sources]]
[[src/tools/Smf/Blueprint]]
