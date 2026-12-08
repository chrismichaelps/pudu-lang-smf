---
type: moc
tags: [moc]
---

# Core

- [[src/PuduLangSmf/Core/Background]] — starts a thunk on its own thread and answers a future of its value, with an inline fallback
- [[src/PuduLangSmf/Core/Attributes]] — Compile-time state attributes and `StateSnapshot` derive.
- [[src/PuduLangSmf/Core/Callback]] — shared callback function types (`Callback`, `CallbackOf[A]`, `Thunk`, `Mapper`, `Projection`, and more)
- [[src/PuduLangSmf/Core/DestroyRef]] — scoped lifecycle teardown registry for injectors, effects, and resources
- [[src/PuduLangSmf/Core/Epoch]] — isolated lock-free reactive runtime holding epoch, node IDs, and dependency capture stack
- [[src/PuduLangSmf/Core/Kind]]
- [[src/PuduLangSmf/Core/Schedule]] — runs watched effects after signal writes, with batching, holds, and a pass limit
- [[src/PuduLangSmf/Core/UrlShape]] — pure URL shape checks: invisible characters, outbound host classes, origins, and custom element names
- [[src/PuduLangSmf/Core/Version]] — framework version and compiler range comparison
- [[src/PuduLangSmf/Core/Security]] — Pure URL, route, HTTP target, and host-attribute sanitizers. — closed Kind sum types and const factory tables across SMF
- [[src/PuduLangSmf/Core/Fault]] — numbered errors: printed codes, messages, coded panics, and lookup by code or legacy name

## Referenced by

[[src/_MOC]]
[[src/PuduLangSmf/Core/Version]]
[[src/PuduLangSmf/Core/Fault]]
