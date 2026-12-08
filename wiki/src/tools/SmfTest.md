---
type: module
path: "@root/tools/SmfTest.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [SmfTest]
---

# SmfTest

## Purpose

name spellings, command and schematic resolution, generated file plans, and doctor findings of the smf command line

## Interface

### Signatures

```pudu
// this module exports no declarations
```

## Algorithm

The suite holds five tests. Each builds facts from the real modules, the same functions the command calls, and validates them against a schema of named checks built with `Security.schema` and `Security.check`. Every check carries a code and a message. Each test ends with `Validator.validate(&schema, facts).isValid`, so a failed expectation is named by its check.

The name test checks the kebab, Pascal, and camel spellings and four refusals. The resolve test checks labels, aliases, an unknown word, and that no word is shared. The draft test checks the drafted paths with and without tests, and the selector. It also checks the mirrored page with three facts: `mirrored` that a vault target drafts the page at its path, `grilled` that the page carries a resolved Grill Log, and `signed` that its Signatures block lists the module's exports. The plan test checks that existing files are kept unless forced. The doctor test checks healthy, broken, and outside packages. `main` runs the suite, prints each failure, and reports the result.

## Negative Logic (Prohibited Paths)

- Never update an expectation to match a changed output without reading the change first.
- Never write a check whose message does not state the expectation it tests.
- Never test a copy of a command's logic; the facts are built from the real modules.

## Grill Log

- **Q:** Why are facts records validated by schemas?
  **A:** Each expectation carries a code and a message, so a failure names the expectation that broke rather than reporting one boolean for the whole test.
- **Q:** Why does each test build its facts from the real modules?
  **A:** The suite then exercises the same functions the command calls. A copy of the logic could pass while the command fails.
- **Q:** Why does the schema check each field separately?
  **A:** A single failing field is named in the output, so the developer can see which of several facts changed.

## Related

- [[src/tools/Smf/Blueprint]] — tested for draft paths and selectors.
- [[src/tools/Smf/Command]] — tested for command and schematic resolution.
- [[src/tools/Smf/Doctor]] — tested for doctor findings.
- [[src/tools/Smf/Names]] — tested for name spellings and refusals.
- [[src/tools/Smf/Plan]] — tested for planned changes.
- [[src/PuduLangSmf/Core/Security]] — supplies `schema` and `check`.
- [[src/PuduLangSmf/Core/Version]] — parses the versions the doctor is tested with.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
