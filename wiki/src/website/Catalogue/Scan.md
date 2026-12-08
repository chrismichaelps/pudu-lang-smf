---
type: module
path: "@root/website/Catalogue/Scan.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Catalogue.Scan]
---

# Catalogue.Scan

## Purpose

A pure line scanner for one module's source text. It reads the module's name, layer, summary, and status from its leading doc block and `module` line, and collects each exported declaration with its name, kind, one-line summary, and status. It takes a string and returns a `Unit`; it reads no files, so the catalogue build can run it on any source text.

## Interface

### Signatures

```pudu
export type Entry = { name: Str, kind: K.Kind, summary: Str, status: K.Status }
export type Unit = { name: Str, layer: Str, summary: Str, status: K.Status, entries: Array[Entry] }
const FACADE: Str
const NAME_ENDS: Array[Str] = ["[", "(", ":", "=", " ", "\{", "<"]
const KEYWORDS: Map[Str, K.Kind]
fn cut(text: Str, stops: &Array[Str]) -> Str
fn drop(text: Str, prefix: Str) -> Str
fn blockSummary(lines: &Array[Str], line: Int) -> Str
fn blockEnd(lines: &Array[Str], line: Int) -> Int
fn isLineDoc(line: Str) -> Bool { line.trim().startsWith("///") }
fn lineSummary(lines: &Array[Str], line: Int) -> Str
fn lineDocEnd(lines: &Array[Str], line: Int) -> Int
fn attributeStatus(line: Str, held: K.Status) -> K.Status
fn nextTrimmed(lines: &Array[Str], line: Int) -> Str
fn typeKind(lines: &Array[Str], line: Int) -> K.Kind
fn declaration(lines: &Array[Str], line: Int, summary: Str, status: K.Status) -> Option[Entry]
export fn layerOf(name: Str) -> Str
export fn scan(text: Str) -> Unit
```

## Algorithm

`scan` splits the text into lines and walks them once, keeping a pending summary and a pending status. A `/**` block takes its summary from `blockSummary`: the text after the tag's dash on the block's first line, or on the line after it, up to `*/`. The walk then skips to the line that closes the block (`blockEnd`). A run of `///` lines takes its summary from `lineSummary`, which joins the first paragraph into one line and stops at the first blank `///` line or the first line that starts with `@`. The walk then moves past the run (`lineDocEnd`).

An attribute line (a trimmed line that starts with `@`) sets the pending status through `attributeStatus`. `@deprecated` gives `Deprecated`. `@unstable` gives the stricter of the held status and `Preview`. Other attributes leave the status unchanged.

A `module` line closes the header. Its name is the rest of the line, its layer comes from `layerOf` (the second dotted segment, or `Facade` for the root module), and its summary and status are the pending values. The pending values then reset. Every later `export` declaration is a unit entry.

Carry-forward rule: a doc comment and its attributes stay pending over blank lines and reach the next declaration. Any other non-blank line drops them. This means a comment separated from its declaration by a line of code describes nothing.

An export line is a line at column zero that starts with `export `. `declaration` reads its keyword with `KEYWORDS`, a const table from `fn`, `const`, `trait`, and `type` to a kind. A `type` is first read as an alias and then resolved by `typeKind`. The name is the text after the keyword, cut at the first of `NAME_ENDS`. The entry's status is `K.stricter(unit.status, status)`, so a declaration takes the more restricted of its module's status and its own.

`typeKind` reads the body after `=` on the same line, or on the next line when the `=` is on its own line. A body that starts with `{` is a `Record`. A body that starts with `fn` is an `Alias`. A body with ` | ` on the line, or a continuation line that starts with `|`, is a `Union`. Any other body is an `Alias`.

`declaration` returns `Option`; every export line that matches a keyword is `Some`, and the `None` arm is kept for the caller. `layerOf` is exported so that the renderer and the tests can name a layer without scanning.

## Negative Logic (Prohibited Paths)

- Never read a file in this module; the scanner takes a string and returns a value.
- Never count an indented or private declaration as part of the public API.
- Never report a declaration less restricted than its module; each entry takes `K.stricter(unit.status, status)`.
- Never let a doc comment or attribute survive a line of code; only blank lines carry it forward.
- Never classify a type from its name; only the body decides its kind.

## Grill Log

- **Q:** Why scan the text instead of using the compiler's own documentation output?
  **A:** The catalogue needs the summary and the status of each declaration in one pass, and the scanner runs without building the project. A line scan is enough because the source follows fixed conventions that the project's own rules enforce. _Rejected:_ parsing the full tree, which needs the compiler built first. _Resolved._
- **Q:** Why are only column-zero declarations counted?
  **A:** Exported declarations sit at column zero, and nested or indented lines are implementation detail. Counting only the column-zero form keeps the catalogue to the public surface. _Rejected:_ counting every `fn` line, which would list helpers. _Resolved._
- **Q:** Why classify a type from its body rather than a marker?
  **A:** The body already states the shape of the type, so a second marker would only repeat it and could fall out of step. _Rejected:_ a `@kind` attribute on every type. _Resolved._

## Referenced by

[[src/website/Catalogue]]
[[src/website/Catalogue/Kind]]
[[src/website/_MOC]]
