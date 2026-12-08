---
type: module
path: "@root/website/Art/Pages.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Art.Pages]
---

# Art.Pages

## Purpose

The banner subject of every published page, mapped from its output path, and the subjects of the API lifecycle notices.

## Interface

### Signatures

```pudu
export const SHARED: Array[(Str, Art, Str)]
export const NOTICES: Array[(Str, Art)]
export const PAGES: Array[(Str, Art)]
```

## Algorithm

`PAGES` lists one pair of output path and `Art` subject for each written page. The home page (`index.html`) is not listed, because its banner is the landing layout's vector mark, and the module does not import or use `Overview`, which no drawing uses any more. The list covers the installation page, the essentials page, the signals section with its three children and tracking page, the components section, the dependency injection section, the layers, templates, routing, attributes, store, resources, forms, and rendering pages, the security, performance, testing, inspector, ecosystem, style guide, and accessibility pages, the reference section with its API landing page (`reference/api.html`, subject `Api`), and the donate page (`donate.html`, subject `Donate`). `SHARED` lists the page families that share one drawing as (prefix, art, file): `("api/", Api, "api.svg")` for the generated API pages and `("releases/", Notes, "releases.svg")` for the release-notes pages. `Banners` writes each family's file once and places it with a stylesheet rule keyed on the `data-page` prefix. `NOTICES` lists the two lifecycle drawings as (file, art): `notice-deprecated.svg` for `Deprecation` and `notice-unstable.svg` for `Gated`. `Banners` writes them into the banners folder, where the API stylesheet places them inside the notices. `Banners` then iterates `PAGES` to write one SVG per entry and one CSS rule keyed on `data-page`.

## Negative Logic (Prohibited Paths)

- Never give two `PAGES` entries the same `Art` subject; each page keeps its own drawing.
- Never add a page path here without a matching `Art` kind in `Props`.
- Never list a notice drawing in `PAGES`; notices are placed by the API stylesheet, not by a page rule.

## Grill Log

- **Q:** Why one drawing per page instead of one per section?
  **A:** Each page's hero stays distinct, and a page keeps its drawing when its siblings change. _Rejected:_ reusing one section drawing for every child page.
- **Q:** Why does the API landing page have its own subject when the generated API pages share one?
  **A:** The landing page is a written page with its own path, so it gets its own `Api` entry, while the generated pages reuse the shared drawing under `api/`. _Rejected:_ a separate subject for each generated API page.
- **Q:** Why is the home page missing from `PAGES` when every other page has a drawing?
  **A:** The home page's banner is the landing layout with the vector mark, so it has no drawing to place. Keeping an entry would generate a file and a rule that no page uses. _Rejected:_ a generated index drawing beside the landing banner. _Resolved._
- **Q:** Why are the notice drawings a separate table?
  **A:** A notice is not a page, so it has no path to map. Its file name is what the API stylesheet refers to. _Rejected:_ adding notice entries to `PAGES`, which would give them a page rule they never use.

## Referenced by

[[src/website/_MOC]]
