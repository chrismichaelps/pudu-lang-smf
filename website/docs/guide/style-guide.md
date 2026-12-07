---
title: Style Guide
description: Conventions for writing Pudu SMF code, covering module layout, dependency layers, kind tables, constants, comments, and where effects may run.
---

This page describes how the Pudu SMF source is written. The rules come from the repository's own code, from `CONTRIBUTING.md`, and from the layer catalog in `tools/Layers/Catalog.pudu`. Follow them when you add a module, and use them when you read the source and want to know why a file looks the way it does.

> [!NOTE]
> Several rules are checked by tooling. `pudu check`, `pudu fmt --check`, `pudu lint`, and the layer test fail when a module breaks a rule the tools can see. The sections below also cover the rules that need a reviewer's judgement.

## One module, one responsibility

Every file opens with a header comment that names the module and its purpose, followed by the module declaration. The header uses the `@Smf.<Layer>.<Entity>` form, so a reader can find the layer from the first line:

```pudu
/** @Smf.Signals.Pipe pure memoized value transform pipes for template formatting */
@since("0.1.0")
module PuduLangSmf.Signals.Pipe
```

A module should answer one question. `Signals.Signal` owns the writable and read-only signal primitives. `Signals.Computed` owns lazy derived values. A module that starts to answer a second question should be split, and the split should follow the existing folders.

Keep every source file below 500 lines. The largest modules in the package, `Di.Injector` and `Web.Router`, are both under that limit, and they are still the places a reader should look first when a file grows. When a file approaches the limit, split out a responsibility rather than trimming the comments.

## Dependency layers

Each folder under `src/PuduLangSmf/` is a dependency layer. The catalog assigns each folder a rank, and a module may import only the folders its layer allows, plus its own.

| Folder | Rank | May import |
|---|---|---|
| `Constants` | 0 | `Constants` |
| `Core` | 1 | `Constants`, `Core` |
| `Signals` | 2 | `Constants`, `Core`, `Signals` |
| `Di` | 3 | `Constants`, `Core`, `Signals`, `Di` |
| `Resource` | 4 | the rank 3 folders and `Resource` |
| `Store` | 5 | the rank 4 folders and `Store` |
| `Forms` | 5 | `Constants`, `Core`, `Signals`, `Di`, `Forms` |
| `Web` | 6 | every folder below it and `Web` |
| `Testing` | 7 | every folder below it and `Testing` |

The layers form a directed graph with no cycles. A module that needs a type from a higher layer is a sign that the type belongs lower down, in `Core` or `Constants`. Move the type rather than adding an import that points up the stack.

Two sibling folders share a rank. `Store` and `Forms` both sit at rank 5, and neither imports the other. Shared logic that both need moves down to a lower layer.

## Pure layers and effects at the edges

Every shipped layer is pure. A module in `Constants`, `Core`, `Signals`, `Di`, `Resource`, `Store`, `Forms`, `Web`, `Testing`, or the root must not import an effectful standard module. The catalog lists the refused prefixes: `Std.Fs`, `Std.Io`, `Std.Net`, `Std.Http`, `Std.Process`, `Std.Env`, `Std.Db`, and `Std.Random`.

Effects belong at the edge of the program, where the caller supplies the values. A pure module takes a time, a random number, or a response as an argument. It returns a value and does no reading itself. The package's HTTP path is the one place where an ecosystem package such as `PuduLangHttpClient` is allowed, and the catalog names those packages explicitly.

```pudu
// Good: the caller reads the clock and passes the value in.
export fn isExpired(deadline: Int, now: Int) -> Bool { now >= deadline }
```

```pudu
// Avoid: a pure layer reading the environment on its own.
import Std.Env as Env
export fn isExpired(deadline: Int) -> Bool { Env.now() >= deadline }
```

## Kinds dispatch through const tables

A closed sum type such as `ResourceStatus` or `ParamKind` is never dispatched with an `if` ladder or a `match` that repeats the same answers in many places. Each kind has one entry in a `const` table keyed by the enum value, and a single function reads that table. `Core.Kind` defines the pattern for the whole package.

```pudu
/// Factory table describing every `ResourceStatus`.
@since("0.1.0")
export const RESOURCE_SPECS: Map[ResourceStatus, ResourceSpec] = mapOf([
    (Idle, ResourceSpec{label: "idle", busy: false, hasValue: false, hasError: false, isLocal: false}),
    (Loading, ResourceSpec{label: "loading", busy: true, hasValue: false, hasError: false, isLocal: false}),
    (Resolved, ResourceSpec{label: "resolved", busy: false, hasValue: true, hasError: false, isLocal: false})
  ])

/// Returns the factory descriptor for a `ResourceStatus`.
@since("0.1.0")
export fn resourceSpec(status: ResourceStatus) -> ResourceSpec {
  Option.unwrapOr(RESOURCE_SPECS.get(status), ResourceSpec{label: "idle", busy: false, hasValue: false, hasError: false, isLocal: false})
}
```

The table is built once, and each lookup returns a prebuilt value. Adding a status means adding one row. A new branch in a function would have to be found and kept in step with every other branch that tests the same status.

```pudu
// Avoid: the same answers repeated as a ladder that grows with every status.
fn label(status: ResourceStatus) -> Str {
  if status == Idle { return "idle" }
  if status == Loading { return "loading" }
  "resolved"
}
```

## Named constants for limits and codes

A limit, a fixed capacity, or a protocol string gets a named constant in `PuduLangSmf.Constants.Limits`, with a `///` comment that says what it bounds. Code reads the name, never the bare number or string.

```pudu
/// Maximum alias resolution depth inside an injector before aborting.
@since("0.1.0")
export const MAX_ALIAS_DEPTH: Int = 16

/// HTML data attribute carrying the serialized hydration state script tag.
@since("0.1.0")
export const ATTR_STATE_SCRIPT: Str = "data-smf-state"
```

Protocol strings such as data attribute names live in the same module, so the server renderer and the browser bridge read one definition. Diagnostic codes follow the same rule and are kept in a `Constants` module as documented consts.

## Lookup tables are const maps

A lookup from a name to a value, such as the security policy for each attribute name, is a `const` `Map`. The policy table `ATTR_SINK_CONTEXTS` in `Core.Security` is a map from attribute name to its sink context. The function that checks an attribute looks the name up once and applies the result. It does not carry its own list of names.

## Doc comments

Every module and exported type opens with a `/** */` header. Every function and every constant has a `///` comment that states what it returns or enforces. Public API also carries a lifecycle attribute, `@since`, `@unstable`, or `@deprecated`, so a reader can see how long a name has been stable.

A comment states the design and the invariant it keeps. It does not narrate the change that produced the code, and it does not record an issue number. The reasoning behind a decision belongs in the wiki, where the review trail is kept, and the source comment states the result.

```pudu
/// Checks that every host attribute in `attrs` passes `Security.isSafeHostAttr`.
```

The comment above says what the function enforces. A comment such as "this used to allow raw values" describes history, which the code does not need.

## Naming

| Kind of name | Convention | Examples |
|---|---|---|
| Modules | `PuduLangSmf.<Folder>.<Entity>`, matching the file path | `PuduLangSmf.Web.Router` |
| Signal operations | `get` and `peek` to read, `set` and `update` to write | `Signal.get`, `Signal.update` |
| Security contexts | `<Sink>Context` | `UrlContext`, `RouteContext`, `AttrNameContext` |
| Kind variants | Nouns in PascalCase, one per case | `Idle`, `Loading`, `Resolved` |
| Factory tables | `UPPER_SNAKE` names ending in `_SPECS` or `_CONTEXTS` | `RESOURCE_SPECS`, `ATTR_SINK_CONTEXTS` |
| Data attributes | `ATTR_` prefix, value starts with `data-smf-` | `ATTR_BIND_TEXT` |
| Limits | Name the bound, with `MAX_` or `DEFAULT_` | `MAX_ALIAS_DEPTH`, `DEFAULT_HISTORY_LIMIT` |

A signal is named for the value it holds, not for the action that changes it. A signal that stores a count is `count`, and `Signal.set(&count, 4)` reads correctly. Components name their outputs for the event that happened, such as `saved`, and their inputs for the value they accept, such as `title`.

## Tests come with every feature

Each feature needs tests for its success path, its failure path, and the regression that motivated it, and for the diagnostic output where the feature reports one. Security checks follow the same rule. `SecurityTest` covers each context with named expectations, and `SecurityFuzzTest` runs seeded hostile inputs through the same properties. A new sink should add its context to that fuzz list.

Do not change a snapshot without reading the difference. A snapshot that changes because a value changed is evidence of a regression, not a reason to accept the new output.

## Checklist before a change

- The module header names the correct layer, and the module imports only what its layer allows.
- No pure layer imports an effectful `Std` module.
- Each new kind has one row in a const table, and each function reads the table.
- Each limit and protocol string is a named constant with a `///` comment.
- Each function and constant has a `///` comment, and public API has a lifecycle attribute.
- The file is below 500 lines.
- Tests cover the success path, the failure path, and the regression.

## Next steps

- [Layers](layers.md) explains how service layers compose a dependency graph at runtime.
- [Security](security.md) describes the policy engine that the naming and context conventions support.
- [Signals and reactivity](signals.md) introduces the primitives that the signal naming rules describe.
- [Testing](testing.md) covers the test bed and the expectations each feature needs.
- [Components](components.md) shows how the module layers appear in a component's source.
