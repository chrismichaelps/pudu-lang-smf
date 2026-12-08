---
type: moc
tags: [moc]
---

# App

- [[src/PuduLangSmf/App/Application]] — boots an application from a config, with its initializers, pending work, render hooks, and teardown
- [[src/PuduLangSmf/App/ErrorHandler]] — bounded error reports, forwarded to one sink
- [[src/PuduLangSmf/App/PendingTasks]] — idempotent task closers and a read-only open-task count signal
- [[src/PuduLangSmf/App/RenderHooks]] — after-render hooks run phase by phase, with owner-bound removal
- [[src/PuduLangSmf/App/Services]] — the tasks, hooks, and error handler one application shares with every component it renders

## Referenced by

[[src/_MOC]]
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/Services]]
[[src/PuduLangSmf/App/ErrorHandler]]
[[src/PuduLangSmf/App/PendingTasks]]
[[src/PuduLangSmf/App/RenderHooks]]
