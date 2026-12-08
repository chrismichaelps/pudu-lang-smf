---
type: module
path: "@root/tools/Smf/Sources.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Sources]
---

# Smf.Sources

## Purpose

the text of each generated source module and its test suite; every template type-checks against the framework it names

## Interface

### Signatures

```pudu
export fn componentSource(unit: &Unit) -> Str
export fn componentTest(unit: &Unit) -> Str
export fn directiveSource(unit: &Unit) -> Str
export fn directiveTest(unit: &Unit) -> Str
export fn pipeSource(unit: &Unit) -> Str
export fn pipeTest(unit: &Unit) -> Str
export fn serviceSource(unit: &Unit) -> Str
export fn serviceTest(unit: &Unit) -> Str
export fn storeSource(unit: &Unit) -> Str
export fn storeTest(unit: &Unit) -> Str
export fn resourceSource(unit: &Unit) -> Str
export fn resourceTest(unit: &Unit) -> Str
```

## Algorithm

Each template is a function from a `Unit` to the file text. Literal braces of the generated code are escaped in the template, so a bare brace is an interpolation. `file` joins rows with newlines and ends the text with a newline.

Test suites are built by a shared helper. It writes the standard imports and passes them through `Unit.imports`, which puts Std modules first and sorts each group, adds the unit's own module under its Pascal name, appends helper rows, and writes a `main` that runs `Test.suite` over the checks. The helper does not sort on its own, so the order rule lives in one place. Each piece has a source template and a test template. The component suite mounts the component in a fresh environment. The directive suite composes the directive into a host. The pipe suite applies the transform. The service suite resolves the service from its provider. The store suite runs two increments and an undo. The resource suite loads the resource and checks the value and the failure.

## Negative Logic (Prohibited Paths)

- Never write a generated line that is not canonical formatter output.
- Never emit an import that the generated module does not use.
- Never add a template without a matching test template.

## Grill Log

- **Q:** Why is every template a type-checked interpolated string built by a suite helper?
  **A:** Every generated file passes check, `fmt --check`, lint, and its own test suite. Imports are emitted with Std first and sorted, and `?` is written with a leading space, because that is the formatter's canonical form.
- **Q:** Why are imports sorted in the helper rather than by each template?
  **A:** The canonical order is the same for every piece, so one helper keeps every generated file in that order.
- **Q:** Why does the store test expect two and then one?
  **A:** The test exercises an action and an undo, so a regression in either one changes the count it sees.

## Related

- [[src/tools/Smf/Blueprint]] — selects the source and test template of each schematic.
- [[src/tools/Smf/Unit]] — the unit each template renders from.
- [[src/PuduLangSmf/Web/Component]] — the component API the generated component uses.
- [[src/PuduLangSmf/Di/Injector]] — the injector the generated service suite uses.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/_MOC]]
[[src/tools/Smf]]
[[src/tools/Smf/Unit]]
[[src/tools/Smf/Blueprint]]
