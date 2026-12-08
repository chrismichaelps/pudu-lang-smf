---
type: module
path: "@root/tools/Smf/Workspace.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Workspace]
---

# Smf.Workspace

## Purpose

the package the command runs in: found by its manifest, read for its source folder, root module, and dependencies, and written to by applied plans

## Interface

### Signatures

```pudu
export type Workspace = { root: Str, name: Str, source: Str, prefix: Str, dependencies: Array[Str] }
export fn read(root: Str) -> Result[Workspace, Str]
export fn locate() -> Result[Workspace, Str]
export fn usesFramework(ws: &Workspace) -> Bool
export fn target(ws: &Workspace, selectorPrefix: Str) -> Blueprint.Target
export fn existsIn(root: Str) -> Predicate[Str]
export fn apply(root: Str, changes: &Array[Plan.FileChange]) -> Result[Int, Str]
export fn folders(ws: &Workspace) -> Array[Str]
export fn sourceFiles(ws: &Workspace) -> Result[Array[Str], Str]
```

## Algorithm

`locate` tests the current folder for the manifest, then each parent folder, for at most `MAX_MANIFEST_DEPTH` steps, and reads the first manifest it finds. Without one it returns an error naming the manifest. `read` parses the manifest as TOML and reads the package name, the source folder with its default, the root module prefix, and the dependency keys.

`target` builds the Blueprint target for a generated piece. Its `vault` field is true when the folder `<root>/wiki/<source folder>` exists, so a package whose vault mirrors its source folder receives a page for each generated module. A package without that folder gets `vault` false and no page.

`usesFramework` is true when the package is the framework itself or declares it as a dependency. `existsIn` returns a predicate over paths relative to a root. `apply` creates the folder of each writing change and writes its file, returning the number of files written or the first failure. `folders` lists the code folders that exist, and `sourceFiles` lists every Pudu source file in them.

## Negative Logic (Prohibited Paths)

- Never write a file for a change the plan did not mark as writing.
- Never read a manifest that does not parse as TOML.

## Grill Log

- **Q:** Why climb parent folders, and why only a bounded number?
  **A:** Commands run from any subfolder of a package, and the climb is bounded by `MAX_MANIFEST_DEPTH`, so the search always ends.
- **Q:** Why read the manifest as TOML rather than match its text?
  **A:** The keys are read by path, so a manifest that is reordered or reformatted is still read correctly.
- **Q:** Why does apply write only the writing changes?
  **A:** Kept files are never touched, so a plan that skips a file cannot change it.

## Related

- [[src/tools/Smf]] — locates the package before each command.
- [[src/tools/Smf/Constants]] — the manifest name and search depth.
- [[src/tools/Smf/Plan]] — the changes applied to the workspace.
- [[src/tools/Smf/Blueprint]] — the target a generated piece lands in.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Plan]]
[[src/tools/Smf/Constants]]
