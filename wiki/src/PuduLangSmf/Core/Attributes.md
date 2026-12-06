---
type: module
path: "@root/src/PuduLangSmf/Core/Attributes.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.Attributes]
---

# PuduLangSmf.Core.Attributes

## Purpose

Compile-time state management attributes (`@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, `@input_field`, `@model_field`) and the `StateSnapshot` derive trait.

## Interface

### Signatures

```pudu
export attribute injectable(Str)
export attribute state_key(Str)
export attribute persist(Str)
export attribute redact
export attribute transient
export attribute input_field(Str)
export attribute model_field(Str)
export trait StateSnapshot
export derive StateSnapshot for T: Record
```

## Algorithm

Attributes are checked by the compiler and read inside `derive StateSnapshot for T: Record` using `Meta.fields[T]()`. Generated implementations expand directly into ordinary Pudu code with no runtime reflection.

## Negative Logic (Prohibited Paths)

- Never read or emit `@redact` field values in snapshots or persisted entries.
- Never include `@transient` fields in snapshots or hydration output.

## Grill Log

- **Q:** Why use Pudu compile-time attributes and `derive` instead of runtime string registries?
  **A:** Compiler-checked attributes catch typos and argument type mismatches during type checking and expand into direct field accesses without runtime reflection overhead. _Rejected:_ runtime string-keyed field maps.

## Referenced by

[[src/PuduLangSmf/Core/_MOC]]
