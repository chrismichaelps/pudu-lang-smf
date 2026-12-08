---
type: module
path: "@root/website/build.sh"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [build]
---

# build

## Purpose

Builds the documentation site into `website/_site` using the pudu-lang-docgen generator.

## Interface

### Signatures

```sh
build.sh <path to pudu-lang-docgen>
```

## Algorithm

From the repository root, the script first copies the `release-notes/` folder into `website/release-notes/`, which is gitignored, because the generator reads content only inside `website/`. `docgen.json` publishes that copy under `/releases/`. It then regenerates the banners, the stylesheet, and the script with `pudu run`, and writes the API catalogue page `website/docs/reference/api.md` with the catalogue program, which runs before the docgen step so the generator reads the current page, then converts `social.svg` to `social.png` at 1200 by 630 with `rsvg-convert`. It copies the generator into a cache folder, patches one line in the copied `Serve.pudu`, clears `_site` and the docgen cache, and runs the generator's build command with the website folder as output.

## Negative Logic (Prohibited Paths)

- Never run without the generator path argument; the script stops on a missing argument.
- Never patch the generator checkout; only the cache copy is edited.

## Grill Log

- **Q:** Why copy the generator into a cache before patching it?
  **A:** The one-line fix stays out of the user's generator checkout. _Rejected:_ patching the source checkout directly.
- **Q:** Why copy the release notes into `website/` instead of pointing the generator at the root folder?
  **A:** The notes stay at the repository root as release history, readable on GitHub, and the site renders the same files from the gitignored copy. _Rejected:_ moving the notes under `website/`, which would hide them from the repository root.

## Referenced by

[[src/website/_MOC]]
