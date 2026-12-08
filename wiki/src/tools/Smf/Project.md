---
type: module
path: "@root/tools/Smf/Project.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Project]
---

# Smf.Project

## Purpose

the files smf new writes: a package that depends on the framework, boots an application, and mounts a first component

## Interface

### Signatures

```pudu
export fn drafts(names: &Names.Names) -> Array[Draft]
```

## Algorithm

`drafts` returns the project's files with the manifest first. The manifest declares the package name, the language range, the source folder, and a dependency on the framework at the requirement from `Constants`. The other files are a readme, a gitignore, the entry `Main`, the configuration module `App.Config`, and the configuration suite `App.ConfigTest`, followed by the drafts of the welcome component. Import rows pass through `Unit.imports`, so the starter files use the same order as every generated file.

The entry `Main` boots the view with `View.bootstrap`, using the configuration from `App.Config` and the welcome component as the root. It then calls `View.renderToString` with a two-second settle limit and destroys the view. On success it prints the settled HTML and exits 0. When the view does not settle, it prints the reason to the error stream and exits 1. A boot that fails prints each report under its source and exits 1. The configuration module declares a ready initializer that succeeds. The welcome component is named by the constant `FIRST_COMPONENT`, and its names come from the same `Names` parser as any generated component.

## Negative Logic (Prohibited Paths)

- Never write a new project file that does not type-check against the framework it names.
- Never change the manifest without changing the dependency requirement it declares.

## Grill Log

- **Q:** Why does the starter project boot an application?
  **A:** A new project starts from the same lifecycle the framework documents: configure, boot, tick, and destroy.
- **Q:** Why does the starter boot a view and print a settled page?
  **A:** A starter that prints the markup of one mount shows a page before its loads finish. `View.renderToString` waits for pending work, so the printed page is the settled one, and a view that never settles fails the program with a reason instead of printing a partial page.
- **Q:** Why is the manifest the first draft?
  **A:** The manifest declares the framework dependency, which the source files import. Writing it first means the dependency is declared before any file that uses it.
- **Q:** Why does the welcome component take its names from the Names parser?
  **A:** Its selector and module name then follow the same rules as any component generated later.

## Related

- [[src/PuduLangSmf/App/Application]] — the lifecycle the starter configuration and suite use.
- [[src/PuduLangSmf/Web/View]] — boots the root view the starter entry prints.
- [[src/tools/Smf/Unit]] — orders the import rows of the starter files.
- [[src/tools/Smf/Blueprint]] — drafts the welcome component.
- [[src/tools/Smf/Constants]] — the package keys and language range.
- [[src/tools/Smf/Names]] — parses the project name.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Names]]
[[src/tools/Smf/Constants]]
