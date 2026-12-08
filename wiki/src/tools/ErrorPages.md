---
type: module
path: "@root/tools/ErrorPages.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [ErrorPages]
---

# ErrorPages

## Purpose

the writer that renders the error reference pages from the catalog and removes pages for codes that no longer exist

## Interface

### Signatures

```pudu
// this module exports no declarations
```

## Algorithm

`main` asks `ErrorPages.Render.pages` for every page. It creates the output folder, then deletes each existing `.md` file in it whose name no rendered page carries, so a retired code leaves no stale page behind. Files that are not Markdown, such as the navigation file, are left to the rendered pages to replace. It then writes every rendered page under the output folder and prints how many it wrote. A page that cannot be written stops the run: the reason goes to the error stream and the program exits with status 1.

The writer is the only sanctioned way to refresh the committed reference. `ErrorPagesTest` compares the committed files with a fresh render, so a page edited by hand fails the drift check until this writer runs again.

## Negative Logic (Prohibited Paths)

- Never edit a generated reference page by hand; change the catalog and run the writer.
- Never delete a file that is not a Markdown page of the output folder.
- Never report success when a page was not written.

## Grill Log

- **Q:** Why does the writer delete stale pages instead of leaving them?
  **A:** A retired code that keeps its page would still be published and linked from the site's navigation. Removing only the Markdown pages the catalog no longer renders clears those out and leaves the rest of the site's folder alone.
- **Q:** Why render through a writer instead of checking the committed files only?
  **A:** One generator produces every page, so the text the drift check compares is the text the writer wrote. A check alone would report a mismatch without a way to fix it.

## Related

- [[src/tools/ErrorPages/Render]] — renders every page this writer writes.
- [[src/tools/ErrorPagesTest]] — checks that the committed pages match what this writer produces.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/ErrorPagesTest]]
[[src/tools/ErrorPages/Render]]
