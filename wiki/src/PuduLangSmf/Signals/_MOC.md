---
type: moc
tags: [moc]
---

# Signals

- [[src/PuduLangSmf/Signals/Binding]] — reactive component inputs, outputs, and two-way model bindings
- [[src/PuduLangSmf/Signals/Computed]] — lazy memoized derived signals with automatic dependency tracking
- [[src/PuduLangSmf/Signals/Effect]] — reactive side-effect observer with cleanup hooks and DestroyRef teardown
- [[src/PuduLangSmf/Signals/Linked]] — writable derived LinkedSignal[S, T] that auto-resets when its source changes
- [[src/PuduLangSmf/Signals/Pipe]] — pure memoized value transform pipes for template formatting
- [[src/PuduLangSmf/Signals/Signal]] — generic typed WritableSignal[T] and read-only Signal[T] primitives
- [[src/PuduLangSmf/Signals/Track]] — O(N) keyed list reconciliation for minimal DOM and state updates

## Referenced by

[[src/_MOC]]
