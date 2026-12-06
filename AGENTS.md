# Pudu SMF Agent Operating Contract

All work in this repository is governed by the wiki vault at `wiki/`. The local private governance input `fmcf.md` must remain ignored in `.gitignore` and must never be staged, committed, quoted into PRs, or exposed in generated artifacts.

## Required re-anchor

Before acting, read:

1. `wiki/00-INDEX.md` and relevant `_MOC.md` pages.
2. `wiki/grammar/pudu.md` before changing Pudu source files.
3. Every mirrored module page under `wiki/src/` corresponding to files in scope.

No implementation file under `src/` may be created or changed before its mirrored page exists under `wiki/src/` with a resolved `## Grill Log`.

## Architecture & Quality

- Enforce strict acyclic dependency layers via `pudu run tools/Layers.pudu` and `pudu test tools/LayersTest.pudu`.
- Dispatch every closed `Kind` sum type through a `const` factory table; never write condition ladders.
- Mark public APIs with Pudu 0.1.4 lifecycle attributes (`@since("0.1.0")`, `@unstable(...)`, `@deprecated(...)`).
- Render HTML using the `Layout` composition pattern (`Std.Html.Build`), CSS strictly via `Std.Web.Style`, and client scripts strictly via `Std.Web.Script`.
- Keep every source file under 500 lines and start every file and exported type with `/** @Smf.<Layer>.<Entity> — intent */`.
- Run `pudu fmt --check`, `pudu check`, `pudu lint`, `pudu test test`, `pudu run tools/Layers.pudu`, and `pudu test tools/LayersTest.pudu` before completion.

## Completion

Code and wiki must match in the same turn. Update `_MOC.md` files, `## Referenced by` backlinks, and `wiki/CHANGELOG.md`.
