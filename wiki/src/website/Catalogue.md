---
type: module
path: "@root/website/Catalogue.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Catalogue]
---

# Catalogue

## Purpose

Generates the API reference page, `website/docs/reference/api.md`. It walks every `.pudu` file under `src/`, scans each one into a module unit with `Catalogue.Scan`, renders the filterable catalogue with `Catalogue.Render`, and writes the page between a fixed head and a fixed tail. The catalogue replaces the per-layer tables, so one page lists every exported declaration with its kind, status, and description.

## Interface

### Signatures

```pudu
const SOURCES: Str
const OUT: Str
const HEAD: Str
const TAIL: Str
fn units() -> Result[Array[Scan.Unit], Str]
fn main() -> Int
```

## Algorithm

`units` walks `SOURCES` (`src`) with `Std.Fs.walkDir` at unlimited depth. It keeps each entry that is not a directory and ends in `.pudu`, reads it, and passes its text to `Scan.scan`, which returns the module's unit. The units are kept in walk order; `Catalogue.Render` groups them by layer, so this program does not sort them. A read failure returns an error that names the path, and a walk failure returns "cannot walk src".

`HEAD` holds the front matter (title "API Reference" and a one-line description), then the introduction: the list is generated from the doc comments, and the filter narrows it by name, layer, kind, and status. It also names the facade module `PuduLangSmf` and the entry points it re-exports. `TAIL` holds a "Next steps" list linking to the signals, components, dependency injection, testing, and CLI guides.

`main` writes `HEAD`, then `Render.catalogue(&found)`, then `TAIL` to `OUT`, and returns 0. On a scan or write error it prints "website/Catalogue.pudu: " with the message to stderr and returns 1. `website/build.sh` runs this program before the docgen step, so the page is current before the generator reads the docs folder.

## Negative Logic (Prohibited Paths)

- Never hand-edit `website/docs/reference/api.md`; it is regenerated on every build.
- Never skip a module the scan cannot read silently; a read failure stops the program with a message.
- Never render a declaration the scan did not return; the page is a function of the scanned units only.
- Never run this program after docgen; the page must exist before the generator reads the docs folder.

## Grill Log

- **Q:** Why generate the catalogue from source instead of keeping the per-layer tables?
  **A:** The tables were written by hand and drifted from the modules; a scan of the source keeps the kind, status, and summary of every declaration in step with the code. _Rejected:_ keeping the per-layer tables and checking them in review. _Resolved._
- **Q:** Why run the program in the build script rather than in CI?
  **A:** The site is built from the same script on every deploy, so one step covers local builds and published builds alike. _Rejected:_ a separate CI job that commits the generated page. _Resolved._
- **Q:** Why render one raw HTML block instead of Markdown?
  **A:** The filter needs data attributes on every row, and the docs generator keeps a single-line raw block intact. _Rejected:_ a Markdown table, which cannot carry the row attributes and wraps poorly at narrow widths. _Resolved._

## Referenced by

[[src/website/_MOC]]
[[src/website/Catalogue/Scan]]
[[src/website/Catalogue/Render]]
[[src/website/Catalogue/Kind]]
[[src/website/build]]
