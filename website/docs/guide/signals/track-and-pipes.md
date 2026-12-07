---
title: Keyed Tracking & Pure Pipes
description: Compute minimal keyed list diffs with Track.diff, and memoize pure value transforms with pipes and their built-in formatters.
---

> [!TIP]
> Read [Lazy computed signals](computed.md) first. `Pipe.overSignal` returns a computed value, so the reading rules on that page apply to it.

Two small helpers handle common rendering work. `Track.diff` compares an old list with a new one and reports what changed, keyed by a stable identity for each item. `Pipe` wraps a pure transform, such as formatting a number, and caches its last result. Both keep work proportional to what actually changed.

## Why keys matter

A list of rows is usually rebuilt from data whenever something changes. Without a key, a renderer cannot tell whether row three is the same row as before or a different one. It has to rebuild everything. With a stable key per item, the renderer can keep the nodes it already has, insert the new ones, remove the missing ones, and move the rest.

The key is a function that takes a borrowed item and returns a `Str`. It must return the same key for the same logical item every time, and different keys for different items. An id is a good key. A position in the list is not, because positions change whenever items are inserted or removed.

## Diffing a keyed list

`Track.diff` takes the previous list, the next list, and a key function. It returns a `TrackDiff[T]` with four fields:

| Field | Contents |
|---|---|
| `added` | Items whose keys were not in the previous list, in the order of the next list |
| `removed` | Keys that were in the previous list but are missing from the next list |
| `retained` | Items whose keys existed before, in the order of the next list |
| `moved` | Keys of retained items whose index changed |

```pudu
import PuduLangSmf.Signals.Track as Track

let diff = Track.diff(&["a", "b", "c"], &["b", "d", "a"], |s: &Str| *s)

// diff.added    == ["d"]
// diff.removed  == ["c"]
// diff.retained == ["b", "a"]
// diff.moved    == ["b", "a"]
```

In the example, `d` is new and `c` is gone. `b` and `a` are kept, but their positions changed: `b` moved from index 1 to index 0 and `a` moved from index 0 to index 2. The `moved` field lists those two keys. The retained items are listed in the new order, so a renderer can reorder its existing nodes to match.

Items are matched by their keys only. An item whose other fields changed but whose key stayed the same is reported as retained, not added. Use `Track.diff` to decide which nodes to create, remove, or reorder, and read the item data from the next list.

## How it works

`Track.diff` works in three passes over the two lists.

1. It walks the previous list and records, for each key, the index where that key sits. If a key appears twice, the later index replaces the earlier one.
2. It walks the next list. For each item it reads the key and adds the key to a set of next keys. If the key was in the previous index, the item goes to `retained`, and its key goes to `moved` when the old index differs from the new index. If the key was not in the previous index, the item goes to `added`.
3. It walks the previous list again and reports every key that is absent from the set of next keys as `removed`.

Because positions are compared across the whole list, an insertion near the front shifts the index of every later item. Those items then appear in `moved` even though their relative order did not change. The next worked example shows this.

### Using a diff in a renderer

A renderer typically follows the diff in this order:

1. Remove the nodes for every key in `removed`.
2. Create a node for each item in `added`.
3. Reorder existing nodes to match the order of `retained`, touching only the keys in `moved`.

Keys listed in `retained` but not in `moved` stay where they are in the DOM, so the renderer does not need to touch them at all. The diff itself does no rendering. It only tells the renderer what to do.

```pudu
import PuduLangSmf.Core.Callback {KeyOf}

/// A row in a list keyed by its identifier.
type Row = { id: Str, title: Str }

let byId: KeyOf[Row] = |row: &Row| row.id
let changes = Track.diff(&previousRows, &nextRows, byId)
```

The `KeyOf[T]` type is `fn(&T) -> Str`, so any function with that shape can serve as the key.

## Worked example: an insertion at the front

Inserting one item at the head of a list shows what the positional comparison reports.

```pudu
let before = ["a", "b", "c"]
let after = ["x", "a", "b", "c"]
let diff = Track.diff(&before, &after, |s: &Str| *s)

// diff.added    == ["x"]
// diff.removed  == []
// diff.retained == ["a", "b", "c"]
// diff.moved    == ["a", "b", "c"]
```

Every retained key moved one position to the right, so each one is reported as moved. A renderer that follows the diff will reorder all three nodes. If the renderer only needs the relative order of existing nodes, it can ignore `moved` and rebuild the order from `retained`, which is already in the new sequence.

## Pure memoized pipes

A pipe is a pure transform from one value to another, with a cache. Create one with `Smf.pipe(name, transform)`, where `name` labels the pipe and `transform` is a mapper from the input type to the output type. Apply it with `Pipe.apply`.

```pudu
import PuduLangSmf as Smf
import PuduLangSmf.Signals.Pipe as Pipe

let money = Smf.pipe("money", |n: Int| "$" + show(n))
let label = Pipe.apply(&money, 1250) // "$1250"
```

A pipe caches its last input and output. When `Pipe.apply` receives an input equal to the previous one, it returns the cached output without running the transform again. When the input differs, it runs the transform and replaces the cache.

```pudu
let first = Pipe.apply(&money, 1250) // runs the transform, "$1250"
let again = Pipe.apply(&money, 1250) // equal input, served from the cache
let other = Pipe.apply(&money, 980) // different input, runs and replaces the cache
```

The cache holds only one entry. Alternating between two inputs recomputes on every call, because each call replaces the entry the other one needs. Use a pipe for a value that is read repeatedly with the same input, such as a formatted header while a list re-renders.

Pipes must be pure. The transform should depend only on its input, and it should not write signals or read state that changes outside the input.

## Built-in pipes

The module provides three ready-made pipes:

| Pipe | Input | Output | Behaviour |
|---|---|---|---|
| `Pipe.trim()` | `Str` | `Str` | Removes leading and trailing whitespace |
| `Pipe.currency(symbol)` | `Int` | `Str` | Prefixes the integer with `symbol`, such as `$1250` |
| `Pipe.percent()` | `Int` | `Str` | Appends `%`, such as `42%` |

```pudu
let trimmer = Pipe.trim()
let cleaned = Pipe.apply(&trimmer, "  Ada  ") // "Ada"

let percentage = Pipe.percent()
let share = Pipe.apply(&percentage, 42) // "42%"
```

`Pipe.currency` does not group digits or add decimal places. It only prefixes the integer, so format grouping separately if you need it.

## Composing pipes

`Pipe.compose(first, second)` builds one pipe that applies `first` and then `second` to the result. The composed pipe is itself memoized, and its name is `first` and `second` joined with `->`, such as `trim->percent`. The name is a label for diagnostics and does not affect the result.

```pudu
let trimmed = Pipe.trim()
let shout = Smf.pipe("shout", |s: Str| s + "!")
let pipeline = Pipe.compose(trimmed, shout)
let text = Pipe.apply(&pipeline, "  Ada  ") // "Ada!"
```

Use composition when several formatting steps always run together. Each step keeps its own cache, so a change to the first step's input does not force the second step to recompute when its output is unchanged.

## Connecting a pipe to a signal

`Pipe.overSignal(&sig, pipe)` connects a writable signal to a pipe. It returns a lazy `Computed[O]` that applies the pipe to the signal's value and tracks the signal like any computed value.

```pudu
let amount = Smf.signal(&env, 1250)
let label = Pipe.overSignal(&amount, Pipe.currency("$"))

let text = Computed.get(&label) // "$1250"
Signal.set(&amount, 980)
let updated = Computed.get(&label) // "$980"
```

The computed value is read with `Computed.get`, and it recomputes only when the signal changes, as with any computed value.

## Behaviour details

- `Track.diff` never reads or writes signals. It is an ordinary function over two lists.
- A key that appears twice in the previous list keeps only its later position, so a `moved` entry for that key can be wrong.
- Two items with the same key in the next list are both placed in `added` or `retained`, so the renderer receives both. Keep keys unique so that each node maps to one item.
- A pipe's cache is written only after the transform returns. A transform that fails stops the call before the cache changes.
- `Pipe.currency` and `Pipe.percent` take plain integers. They do not check the sign of the value or add a symbol placement rule.

## Functions

| Function | Purpose |
|---|---|
| `Track.diff(&prev, &next, keyOf)` | Compute added, removed, retained, and moved items by key |
| `Smf.pipe(name, transform)` | Create a memoized pipe with an empty cache |
| `Pipe.pure(name, transform)` | Create a memoized pipe, the same as `Smf.pipe` |
| `Pipe.apply(&pipe, input)` | Apply the pipe, returning the cached output for an equal input |
| `Pipe.compose(first, second)` | Build a memoized pipe that applies `first` then `second` |
| `Pipe.overSignal(&sig, pipe)` | Connect a writable signal to a pipe as a lazy computed value |
| `Pipe.trim()` | Built-in pipe that trims whitespace from a string |
| `Pipe.currency(symbol)` | Built-in pipe that prefixes an integer with a currency symbol |
| `Pipe.percent()` | Built-in pipe that appends `%` to an integer |

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Every row after an insert appears in `moved` | Positions are compared across the whole list, so later items shift | This is expected. Rebuild order from `retained` if only relative order matters |
| A row is reported with the wrong move | Two items share a key, and the map keeps only the later position | Make keys unique within the list |
| A pipe recomputes on every call | Two inputs alternate, and each call evicts the other input | Use one pipe per input, or a constant lookup map |
| A formatted value is stale | The transform read state outside its input, so the cache holds an old result | Pass every value the transform needs as its input |
| A currency value has no thousands separators | The built-in currency pipe only prefixes the integer | Write a custom pipe that groups the digits |

## Common mistakes

- **Using positions as keys.** Index-based keys make every insertion look like a move of all later items. Use a stable identifier from the data.
- **Duplicate keys in one list.** The diff records one previous position per key, so when two old items share a key, the position it reports for them is unreliable and the `moved` result can be wrong. Make keys unique within a list.
- **Expecting a pipe to remember several inputs.** The cache holds one input. Alternating inputs recompute each time, so do not rely on the pipe for lookup tables. Use a constant map for that.
- **Impure transforms.** A transform that reads changing state returns stale output from its cache. Pass every value the transform needs as its input.
- **Reading the diff as rendering.** `Track.diff` computes changes and does nothing else. The renderer still has to create, remove, and reorder nodes.
- **Expecting `Pipe.currency` to format money fully.** It only prefixes the integer. Grouping separators and decimal places are not part of the built-in pipe.

## Next steps

- [Signals overview](../signals.md) introduces the primitives these helpers work with.
- [Lazy computed signals](computed.md) covers the derived values that `Pipe.overSignal` returns.
- [Writable LinkedSignal](linked.md) covers selections that often sit beside a keyed list.
- [Effects and untracked reads](effects.md) covers the side effects a renderer runs after a diff.
