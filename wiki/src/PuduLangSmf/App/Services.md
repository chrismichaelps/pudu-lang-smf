---
type: module
path: "@root/src/PuduLangSmf/App/Services.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.App.Services]
---

# PuduLangSmf.App.Services

## Purpose

the pending tasks, render hooks, and error handler an application shares with every component it renders

## Interface

### Signatures

```pudu
export type Services = { tasks: PendingTasks.PendingTasks, hooks: RenderHooks.RenderHooks, errors: ErrorHandler.ErrorHandler }
export fn create(rt: &Epoch.Runtime, errors: ErrorHandler.ErrorHandler) -> Services
export fn detached(rt: &Epoch.Runtime) -> Services
```

## Algorithm

`Services` is one record of three fields: the task registry an application waits on, the after-render hooks each tick drains, and the handler every failure is reported to. `create` builds a fresh task registry and an empty hook list on the given runtime, and stores the handler it is given. `detached` builds the same record with a collecting handler, which only retains reports, for a component mounted outside any application.

`Application.bootstrap` creates the application's services once. `Component.attach` copies that record into the context of each component it attaches, so every copy refers to the same registries. A component's hooks therefore register on the list the application drains on its ticks, its pending work counts toward the application's stability, and its errors reach the application's handler. Mounting outside an application uses `detached` services, and `Component.mount` drains their hooks once after its single render.

## Negative Logic (Prohibited Paths)

- Never create a second set of services for a component that an application renders; attach the application's services.
- Never pass services through a module-level injection token; the component context carries them.
- Never drain the hooks of an application's services from a component; only the application's ticks drain them.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why one Services record?
  **A:** The application and every component context share the same tasks, hooks, and error handler. A component's hooks run on the application's ticks, and its errors reach the application's handler, so the render path needs one set of registries. _Rejected:_ separate registries per component, whose hooks no tick would drain and whose errors no handler would report.
- **Q:** Why `detached`?
  **A:** A component mounted outside an application still gets working services, so its hooks and errors have a home. The standalone mount drains its hooks once after its single render, because no tick runs for it.
- **Q:** Why services in the context instead of DI tokens?
  **A:** A token hands its value over through a cell inside the token instance, and constants fold at compile time, so no module-level token could name an application's services. The context already carries the component's destroy reference the same way. _Rejected:_ per-application tokens passed around by callers.

## Related

- [[src/PuduLangSmf/App/PendingTasks]] — the task registry the application waits on.
- [[src/PuduLangSmf/App/RenderHooks]] — the after-render hooks each tick drains.
- [[src/PuduLangSmf/App/ErrorHandler]] — the handler every failure is reported to.
- [[src/PuduLangSmf/App/Application]] — creates the services of an application.
- [[src/PuduLangSmf/Web/Component]] — attaches the services to each component context.
- [[src/PuduLangSmf/App/_MOC]] — the App layer catalogue.

## Referenced by
[[src/PuduLangSmf/App/_MOC]]
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/Web/Component]]
[[src/PuduLangSmf/Web/View]]
[[src/examples/AppLifecycle]]
