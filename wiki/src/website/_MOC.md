---
type: moc
tags: [moc]
---

# Website Generator

- [[src/website/Art/Ink]] — Mascot palette, part record, flat shape constructors.
- [[src/website/Art/Mascot]] — The two-tone pudu and its mood extras.
- [[src/website/Art/Logo]] — The Pudu P mark as vector parts, full colour and ghost watermark.
- [[src/website/Art/Props]] — Art kinds and the scene table of props and moods.
- [[src/website/Art/Things]]: Line-art objects: paper fill, thin ink outline, one flat accent.
- [[src/website/Art/Pages]] — Page path to banner subject mapping.
- [[src/website/Catalogue]] — Writes the generated API catalogue page from the source scan.
- [[src/website/Catalogue/Kind]] — Declaration kinds and stability statuses, each in a factory table.
- [[src/website/Catalogue/Scan]] — Pure line scanner that reads module and declaration summaries and kinds.
- [[src/website/Catalogue/Render]] — Builds the filterable catalogue markup with the layer sections and rows.
- [[src/website/Banners]] — Writes the page, API, and social SVGs and their stylesheet.
- [[src/website/Styles]] — Generates the site stylesheet from the theme modules.
- [[src/website/Scripts]] — Generates the navigation, search, anchor, and back-to-top script.
- [[src/website/Theme/Rule]] — Shared helper that builds one stylesheet rule.
- [[src/website/Theme/Tokens]] — Colour, type, and size tokens for both themes.
- [[src/website/Theme/Shell]] — Top bar, columns, progress bar, and transitions.
- [[src/website/Theme/Search]] — Top-bar search field, its floating dialog, and result rows.
- [[src/website/Theme/Api]] — Reference page headings, stability badges, and lifecycle notices with mascot drawings.
- [[src/website/Theme/Catalogue]] — Catalogue toolbar, chips, kind pills, status badges, and rows.
- [[src/website/Theme/Cards]]: Start panel, feature card grids, and the staggered load reveal.
- [[src/website/Theme/Home]] — Landing layout: full-width banner, principle columns, and guide shelves.
- [[src/website/Theme/Prose]] — Hero, reading type, code, tables, alerts, and footer.
- [[src/website/build]] — Builds the docs site with the docgen generator.
- [[src/website/vercel]] — Assembles the prebuilt Vercel output with headers and routes.

## Referenced by

[[src/_MOC]]
