---
type: module
path: "@root/tools/Smf/Explain.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Explain]
---

# Smf.Explain

## Purpose

the text `smf explain` prints for one numbered error

## Interface

### Signatures

```pudu
export fn text(code: Catalog.ErrorCode) -> Str
```

## Algorithm

`text` describes one catalogued error for a terminal. The text starts with the printed code and the title. Then it gives the area and when the error is reported, the cause under What happened, the fix under How to fix it, and the reference address. A code reported under legacy names adds one line that lists them, `Validation failures carry:`, before the reference.

The text is built from `Core.Fault` and `Constants.ErrorCatalog`, so it carries the same title, cause, and fix as the reference page. `ErrorPagesTest` checks that each part of the text is present for every code.

The `explain` command in `tools/Smf.pudu` maps a typed word through `Fault.lookup`, then prints this text and exits with status 0. A word that names no code exits with status 2.

## Negative Logic (Prohibited Paths)

- Never write a cause or fix in this module; they come from the catalog.
- Never print the text of a code that `Fault.lookup` did not resolve.

## Grill Log

- **Q:** Why does `smf explain` print the catalog text instead of linking to the website?
  **A:** A developer reads the error in the terminal where it appeared, often with no network. The reference address is still printed, so the full page is one click away when there is a connection.

## Related

- [[src/PuduLangSmf/Core/Fault]] — looks up the code the user typed, and prints its identifier and address.
- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the title, cause, fix, and legacy names this text prints.
- [[src/tools/ErrorPagesTest]] — checks that every code's explain text contains each part.
- [[src/tools/Smf]] — dispatches the `explain` command.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/ErrorPagesTest]]
[[src/tools/Smf]]
[[src/tools/Smf/Command]]
[[src/PuduLangSmf/Core/Fault]]
[[src/PuduLangSmf/Constants/ErrorCatalog]]
