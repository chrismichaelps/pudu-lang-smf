---
type: module
path: "@root/website/Catalogue/Render.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Catalogue.Render]
---

# Catalogue.Render

## Purpose

Builds the catalogue markup from the scanned units. It exports `LAYERS`, the layer order with an introduction for each, and `catalogue`, which returns the whole page section as one line. The markup holds an empty toolbar, kind and status chips, a count, an empty-state line, then one section per layer, one article per module, and one list item per declaration. The page script fills the toolbar and turns the chips into toggles; the rows are filtered by their classes and text.

## Interface

### Signatures

```pudu
const ROOT: Str
const API_DIR: Str
export const LAYERS: Array[(Str, Str)]
const EMPTY_NOTE: Str
fn sentence(text: Str) -> Str { text.slice(0, 1).toUpper() + text.slice(1, text.length()) }
fn prose(text: Str) -> Array[H.Node]
fn glyph(kind: K.Kind) -> H.Node
fn badge(status: K.Status) -> H.Node
fn entryLink(owner: Str, entry: &Scan.Entry) -> Str
fn row(owner: Str, entry: &Scan.Entry) -> H.Node
fn modulePath(name: Str) -> Array[H.Node]
fn moduleBlock(unit: &Scan.Unit) -> H.Node
fn layerBlock(layer: (Str, Str), units: &Array[Scan.Unit]) -> H.Node
fn chip(slug: Str, mark: H.Node, label: Str) -> H.Node
fn facet(label: Str, chips: Array[H.Node]) -> H.Node
fn tools() -> H.Node { H.div().class("smf-api-tools") }
fn facets(total: Int) -> H.Node
export fn catalogue(units: &Array[Scan.Unit]) -> Str
```

## Algorithm

`LAYERS` lists the eleven layers in dependency order, from Facade through Testing, each with its introduction line. `layerBlock` takes the units whose layer matches the entry, so a layer with no modules still renders its heading. A section carries no data attributes; its layer is read from its `h2` heading by the script.

`catalogue` sums the declarations across the units for the initial count, builds one `layerBlock` per layer, and builds the toolbar and facets. It places the empty-state paragraph at the end. The root is a div with class `smf-api`. `Html.render` turns it into one line of markup, so the docs generator keeps it as a single raw block.

`tools` is an empty `div.smf-api-tools`. The page generator escapes form controls in authored markup and drops `data-*`, `hidden`, and `aria-live`, so the search field and the layer select are built by the page script at load, not here.

`facets` builds two rows of chips and the count. The kind row has one chip per kind in `KIND_ORDER`, showing the coloured token from `glyph`. The status row has one chip per status in `STATUS_ORDER`, showing a status dot. `chip` builds a `span.smf-api-chip` whose second class is `is-<slug>`, the value the filter reads; `facet` wraps its chips in a labelled group. The count is a plain paragraph reading "N declarations"; the script adds the live region.

`layerBlock` writes a section with an `h2` with id `layer-<name in lower case>`, its introduction, and its module blocks. `moduleBlock` writes an article holding a header with the module's link to `API_DIR` plus `<module>.html`, the module's status badge, its summary through `prose`, and a list of rows. `modulePath` fades the `PuduLangSmf.` prefix; the root module shows its name alone.

`row` writes a list item classed `smf-api-item`, then `is-<kind>` and `is-<status>`. Its head is a link: the kind token from `glyph` (titled with the kind's label), the name in code, and the status badge, which is empty for a stable declaration. Under the head, the description goes through `prose`. `entryLink` gives a type or trait the page `API_DIR<module>.<name>.html`, and a function or constant the anchor `API_DIR<module>.html#<name>`.

`prose` capitalises the first letter through `sentence`, then splits on backticks. Odd segments become code elements and even segments become words. `glyph` and `badge` read their labels and slugs from `Catalogue.Kind`.

The markup uses no tables. Each row is a list item.

## Negative Logic (Prohibited Paths)

- Never build the markup from concatenated strings; every node goes through `Std.Html.Build` so escaping is applied.
- Never emit a table for the catalogue; rows are list items.
- Never put a `data-*`, `hidden`, or `aria-live` attribute or a form control in this markup; the generator drops them, so the page script adds them at load.
- Never drop a row's `is-<kind>` or `is-<status>` class; the filter reads them from the second and third class names.
- Never link a function or constant to its own page; those anchor on the module page.
- Never write the markup across several lines; the docs generator keeps only single-line raw blocks.

## Grill Log

- **Q:** Why build the markup through the HTML builder rather than a template string?
  **A:** The description and the summaries come from source comments, and the builder escapes them, so a stray angle bracket in a comment cannot break the page. _Rejected:_ a template string with manual escaping at each insertion. _Resolved._
- **Q:** Why use list items rather than a table for the rows?
  **A:** A table cannot place the description under the name at narrow widths without changing its structure, while list rows reflow. _Rejected:_ a table with one column per field. _Resolved._
- **Q:** Why put the filter data on each row rather than look it up from the module?
  **A:** The filter reads only the page, so each row must describe itself; a lookup into another structure would need the script to know the catalogue's shape. _Rejected:_ a separate JSON index read by the script. _Resolved._

## Referenced by

[[src/website/Catalogue]]
[[src/website/Catalogue/Kind]]
[[src/website/Scripts]]
[[src/website/_MOC]]
- **Q:** Why carry the kind and status as classes instead of data attributes?
  **A:** The docs generator's sanitiser keeps only `class`, `id`, `title`, `role`, `aria-label`, and `href` on authored HTML and drops `data-*`. Classes survive, so the filter reads the second and third class of each row. _Rejected:_ `data-kind` and `data-status`, which the generator removed, leaving the filter with nothing to read. _Resolved._
- **Q:** Why build the search field, layer menu, and toggle buttons at load instead of in the markup?
  **A:** The sanitiser escapes `label`, `input`, `select`, and `button` in authored HTML, so the controls cannot be written in the page. The page script creates them when the catalogue loads, and the markup keeps only the empty toolbar and the chip spans to upgrade. _Rejected:_ server-rendered controls, which the generator escapes to text. _Resolved._
