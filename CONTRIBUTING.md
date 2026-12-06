# Contributing to pudu-lang-smf

The wiki vault under `wiki/` is the source of truth. Read `wiki/00-INDEX.md` and `wiki/grammar/pudu.md` before changing code, and create or update a module's mirrored page under `wiki/src/` before editing its code.

## Branches

- `main` holds released versions only. It updates through a pull request from `dev`.
- `dev` is the integration branch.
- Work happens on `feature/<issue>-<slug>`, `fix/<issue>-<slug>`, `refactor/<issue>-<slug>`, or `docs/<issue>-<slug>`, branched from `dev`.

## Code

- Folders are dependency layers catalogued in `tools/Layers/Catalog.pudu`. A module imports only what its layer allows.
- Every shipped module under `src/` is pure (no effectful `Std.*` imports).
- Every closed `Kind` sum type dispatches through a `const` factory table.
- Every public API carries Pudu 0.1.4 lifecycle attributes (`@since`, `@unstable`, `@deprecated`).
- Every file and exported type starts with `/** @Smf.<Layer>.<Entity> — intent */`, and every function and constant carries a `///` comment.
- Keep every source file below 500 lines.

## Checks

```bash
pudu check $(find src test tools examples -name '*.pudu')
pudu fmt --check src test tools examples
pudu lint src test tools examples
pudu test test
pudu run tools/Layers.pudu
pudu test tools/LayersTest.pudu
```
