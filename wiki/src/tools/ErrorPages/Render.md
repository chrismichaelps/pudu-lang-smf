---
type: module
path: "@root/tools/ErrorPages/Render.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [ErrorPages.Render]
---

# ErrorPages.Render

## Purpose

the error reference pages, rendered from the catalog so the site cannot drift from the code

## Interface

### Signatures

```pudu
export type Page = { path: Str, body: Str }
export const OUTPUT: Str
export fn pages() -> Array[Page]
```

## Algorithm

`Page` is one generated file: its path under `OUTPUT` and its full text. `OUTPUT` is the folder of the site's content that holds the error reference.

`pages` answers every page in order. The index comes first, then the navigation file `toc.yml`, then one page per code in `ERROR_ORDER`. Every page is built from `Constants.ErrorCatalog` through `Core.Fault`, so the numbers, titles, and prose are the catalogue's.

Each code page has front matter with its title and cause, a table of the printed code, its area, and when it is reported, and the sections What happened, How to fix it, and a recognition section. A runtime error shows the message text with a `<detail>` placeholder. A validation error lists the legacy codes a validator carries, and names `Fault.ofFailure` as the way to map them. A related section links the other codes of the same area, and a footer points at `smf explain` and the index.

The index explains how codes are built and how to look one up. Its sections follow `AREA_ORDER`, each with the area's summary and a table of its codes. The navigation file groups the same codes under the area headings.

## Negative Logic (Prohibited Paths)

- Never write a title, cause, or fix in this module; they come from the catalog.
- Never render a code outside `ERROR_ORDER`.
- Never change the front matter layout without changing the site's reader; the pages are read as they are written.

## Grill Log

- **Q:** Why render the pages from the catalog instead of writing them by hand?
  **A:** The catalog is the one source of every message, explain text, and page. Rendering from it means a fix to a cause or a fix changes the reference the same day, and the drift check fails when a page was edited by hand. _Rejected:_ hand-written pages, which would repeat each cause and fix and drift from the code.
- **Q:** Why does a validation page name the legacy codes and not only the numbered code?
  **A:** A reader who meets `SMF_URL_DENIED` in a validation result needs to find its page. Naming the mnemonic on the page is the link between the two forms.

## Related

- [[src/PuduLangSmf/Constants/ErrorCatalog]] — the single source of every page's text.
- [[src/PuduLangSmf/Core/Fault]] — prints codes and looks them up for the pages.
- [[src/tools/ErrorPages]] — writes the pages this module renders.
- [[src/tools/ErrorPagesTest]] — compares the committed pages with this module's output.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/ErrorPages]]
[[src/tools/_MOC]]
[[src/tools/ErrorPagesTest]]
[[src/PuduLangSmf/Constants/ErrorCatalog]]
