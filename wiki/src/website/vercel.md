---
type: module
path: "@root/website/vercel.sh"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [vercel]
---

# vercel

## Purpose

Assembles the built site into Vercel's prebuilt output layout for `vercel deploy --prebuilt`.

## Interface

### Signatures

```sh
vercel.sh
```

## Algorithm

The script requires `website/_site/index.html` and exits 1 when it is missing. It copies `_site` into `.vercel/output/static` and writes `config.json` with version 3 routes: security headers on every path, a one-day cache with stale revalidation for `/public/banners`, revalidation for `/public` and `/_assets`, filesystem handling, clean-URL rewrites to `.html` and then `index.html`, and a 404 fallback to `404.html` for every path outside `/api`.

## Negative Logic (Prohibited Paths)

- Never assemble output without a successful `build.sh` run; the script refuses a missing build.
- Never remove the `x-frame-options`, `strict-transport-security`, or `x-content-type-options` headers from the global route.

## Grill Log

- **Q:** Why ship prebuilt output instead of letting the host build the site?
  **A:** The output is the local build, so the deployed files are the files that were checked. _Rejected:_ building on the Vercel host.

## Referenced by

[[src/website/_MOC]]
