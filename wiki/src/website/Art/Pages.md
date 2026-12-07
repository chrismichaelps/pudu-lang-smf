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

The banner subject of every published page, mapped from its output path.

## Interface

### Signatures

```pudu
export const SHARED: Array[(Str, Art, Str)]
export const PAGES: Array[(Str, Art)]
```

## Algorithm

`PAGES` lists 49 pairs of output path and `Art` subject, one drawing per written page. The list covers the overview, the installation page, the essentials page, the signals section with its three children and tracking page, the components section, the dependency injection section, the layers, templates, routing, attributes, store, resources, forms, and rendering pages, the security, performance, testing, inspector, ecosystem, style guide, and accessibility pages, the reference section with its API landing page (`reference/api.html`, subject `Api`), and the donate page (`donate.html`, subject `Donate`). `SHARED` lists the page families that share one drawing as (prefix, art, file): `("api/", Api, "api.svg")` for the generated API pages and `("releases/", Notes, "releases.svg")` for the release-notes pages. `Banners` writes each family's file once and places it with a stylesheet rule keyed on the `data-page` prefix. `Banners` then iterates `PAGES` to write one SVG per entry and one CSS rule keyed on `data-page`.

## Negative Logic (Prohibited Paths)

- Never give two `PAGES` entries the same `Art` subject; each page keeps its own drawing.
- Never add a page path here without a matching `Art` kind in `Props`.

## Grill Log

- **Q:** Why one drawing per page instead of one per section?
  **A:** Each page's hero stays distinct, and a page keeps its drawing when its siblings change. _Rejected:_ reusing one section drawing for every child page.
- **Q:** Why does the API landing page have its own subject when the generated API pages share one?
  **A:** The landing page is a written page with its own path, so it gets its own `Api` entry, while the generated pages reuse the shared drawing under `api/`. _Rejected:_ a separate subject for each generated API page.

## Referenced by

[[src/website/_MOC]]
