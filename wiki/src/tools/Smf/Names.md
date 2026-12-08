---
type: module
path: "@root/tools/Smf/Names.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Names]
---

# Smf.Names

## Purpose

turns a name as typed into the spellings generated code needs: kebab for selectors and files, Pascal for modules and types, camel for values

## Interface

### Signatures

```pudu
export type Names = { words: Array[Str], kebab: Str, pascal: Str, camel: Str }
export fn parse(raw: Str) -> Result[Names, Str]
```

## Algorithm

`split` breaks typed text into lowercase words at the separators hyphen, underscore, space, and dot, and at each place where a lowercase letter or digit is followed by an uppercase letter. A character that is not a letter, a digit, or a separator refuses the name.

`parse` trims the text, requires at least one word, and requires the first word to start with a letter. It then builds the Pascal spelling by capitalizing each word, the camel spelling by keeping the first word lowercase, and the kebab spelling by joining the words with hyphens. A camel spelling that is a reserved Pudu word is refused before any file is drafted.

## Negative Logic (Prohibited Paths)

- Never generate a file from a name that `parse` refused.
- Never add a reserved word to the reserved set without checking that no generated name needs it.

## Grill Log

- **Q:** Why does one parse yield every spelling?
  **A:** Generated modules use Pascal, selectors use kebab, and values use camel. Deriving all three from one word list means they always agree.
- **Q:** Why are reserved words refused before drafting?
  **A:** A generated file named with a reserved word would not type-check. Refusing the name early means no plan is printed for it.
- **Q:** Why does a digit followed by an uppercase letter start a new word?
  **A:** `orderLine2Item` keeps the digit with its word and begins `Item` afresh, so its Pascal spelling round-trips to `OrderLine2Item`.

## Related

- [[src/tools/Smf]] — parses the name typed after a command.
- [[src/tools/Smf/Blueprint]] — builds units from the spellings.
- [[src/tools/Smf/Project]] — parses the project name and the welcome name.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Unit]]
[[src/tools/Smf/Project]]
[[src/tools/Smf/Blueprint]]
