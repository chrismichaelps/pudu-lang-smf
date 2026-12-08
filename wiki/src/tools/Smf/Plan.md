---
type: module
path: "@root/tools/Smf/Plan.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Plan]
---

# Smf.Plan

## Purpose

what generating files would do to a workspace, decided before anything is written

## Interface

### Signatures

```pudu
export type Draft = { path: Str, content: Str }
export type Change = Create | Overwrite | Keep
export type ChangeSpec = { label: Str, writes: Bool }
export type FileChange = { path: Str, content: Str, change: Change }
export const CHANGES: Map[Change, ChangeSpec]
export fn changeSpec(change: Change) -> ChangeSpec
export fn plan(drafts: &Array[Draft], exists: Predicate[Str], force: Bool) -> Array[FileChange]
export fn writing(changes: &Array[FileChange]) -> Array[FileChange]
export fn keepsAny(changes: &Array[FileChange]) -> Bool
export fn line(change: &FileChange) -> Str
```

## Algorithm

`plan` pairs each draft with a change. A draft whose path does not exist becomes `Create`. A draft whose path exists becomes `Overwrite` when `force` is set, and `Keep` otherwise. `writing` keeps the changes that write a file, and `keepsAny` reports whether any existing file was kept.

`line` prints one report line: the change label, the path, and either the size in bytes for a write or the word exists for a kept file. The commands print every line before they apply the plan, so a dry run and a real run print the same lines from the same plan.

## Negative Logic (Prohibited Paths)

- Never write a file that the plan marks as `Keep`.
- Never print a report line that the plan did not decide.

## Grill Log

- **Q:** Why plan before writing?
  **A:** A dry run and a real run produce the same report from the same plan, and nothing is written until the whole plan has been decided.
- **Q:** Why is an existing file kept unless it is forced?
  **A:** A generated file may hold edits the developer made. The default never overwrites it, and `--force` makes the overwrite an explicit choice.
- **Q:** Why does the report show the size of each write?
  **A:** The developer can see how large each file is before applying the plan.

## Related

- [[src/tools/Smf]] — prints the plan and applies it.
- [[src/tools/Smf/Blueprint]] — the drafts a schematic produces.
- [[src/tools/Smf/Workspace]] — applies the writing changes.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Workspace]]
[[src/tools/Smf/Blueprint]]
