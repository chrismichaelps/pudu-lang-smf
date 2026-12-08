---
type: module
path: "@root/tools/ErrorPagesTest.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [ErrorPagesTest]
---

# ErrorPagesTest

## Purpose

checks that the committed error reference matches the catalog, that every code has a page, and that `smf explain` describes every code

## Interface

### Signatures

```pudu
// this module exports no declarations
```

## Algorithm

The suite holds one test, and it runs three checks built with `Security.schema` and `Security.check`, the same way the other smf suites are built. The facts record has three lists of mismatches: `drift`, `coverage`, and `explain`. Each check passes when its list is empty, and each carries a message that names the fix.

`driftMisses` renders the pages with `ErrorPages.Render.pages` and compares each rendered page with the file already committed under the output folder. A page whose text differs is reported, and so is a committed Markdown page that no rendered page carries.

`coverageMisses` checks that every code in `ERROR_ORDER` has a rendered page, and that the index and the navigation file link to it.

`explainMisses` checks that the `smf explain` text of every code contains its printed code and title, its cause, its fix, its reference address, its phase, and each legacy name. Each missing part is reported by code.

Every mismatch is printed under its area name, and `main` reports the test result through `Test.report`.

## Negative Logic (Prohibited Paths)

- Never update a committed page to silence the drift check without reading the catalog change first.
- Never weaken a check so that a missing code, link, or explain part passes.
- Never test a copy of the rendering; the checks call the real renderer and the real explain text.

## Grill Log

- **Q:** Why does the suite compare committed files and not only the catalog?
  **A:** The site serves the committed files, so the drift that matters is between the catalog and what is published. Comparing the files catches a page that was edited by hand or not regenerated.
- **Q:** Why check the explain text for every part of a code, not only the title?
  **A:** A code whose cause or fix dropped out of the explain output would still print a title, so the reader would get no help. Checking each part names the part that is missing.

## Related

- [[src/tools/ErrorPages]] — the writer that regenerates the committed pages.
- [[src/tools/ErrorPages/Render]] — the rendered pages this suite compares against.
- [[src/tools/Smf/Explain]] — the explain text this suite checks.
- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the codes every check iterates.
- [[src/PuduLangSmf/Core/Fault]] — prints the printed codes and reference addresses the checks compare.
- [[src/PuduLangSmf/Core/Security]] — supplies `schema` and `check`.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/ErrorPages]]
[[src/tools/_MOC]]
[[src/tools/ErrorPages/Render]]
[[src/tools/Smf/Explain]]
