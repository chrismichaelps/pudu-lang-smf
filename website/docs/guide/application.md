---
title: Application Lifecycle
description: Boot an application from its config, mount a live root view, share services with components, wait for pending work, and tear everything down together.
---

> [!TIP]
> This page assumes you have read [Components](components.md) and [Rendering & Hydration](rendering.md). An application is the root that holds a component tree together: one environment injector, one set of shared services, and one error handler, all booted and torn down as a unit.

An application starts from a config. The config lists the root providers, the startup initializers, and an optional error sink. `View.bootstrap` boots that config and mounts a root component into it, and the result is a live view. Each render pass is a tick. The view re-renders only when a signal its root template read has changed, and it runs the render hooks that components registered.

## Configuring an application

`Application.config(name)` starts an empty config. The `Configuring` methods add to it, and each one returns a new config. Import the trait with `{Configuring}` so the methods are available:

```pudu
import PuduLangSmf.App.Application as Application
import PuduLangSmf.App.Application {Configuring}
import PuduLangSmf.App.ErrorHandler as ErrorHandler

let setup = Application.config("storefront").provide(Injector.useValue(&endpoint, "shop.pudu.local")).initializer(|| Ok(())).onError(|r: ErrorHandler.ErrorReport| report(r))
```

| Method | Effect |
|--------|--------|
| `provide(provider)` | Adds a root provider binding to the environment injector |
| `initializer(init)` | Adds startup work that returns `Result[(), Str]` |
| `onError(sink)` | Forwards every reported error to `sink`, replacing any earlier sink |
| `merge(other)` | Adds another config's providers and initializers after this one's; its sink wins when it has one |

Initializers run in the order they were added. Each one runs as pending work, so the application does not count as stable until it has finished. If an initializer returns `Err`, the boot stops there. The failure is reported, the injector is destroyed, and later initializers never run, because they may depend on the one that failed. The boot then returns `Err` with every report gathered so far. A failure in the first initializer produces a report such as `initializer 0: <message>`.

## Booting a live view

`View.bootstrap(&setup, &rootSpec)` boots the config, builds the root component's host injector under the application injector, and returns `Result[ViewRef, Array[ErrorReport]]`:

```pudu
import PuduLangSmf.Web.View as View

match View.bootstrap(&setup, &root) {
  case Ok(view) => {
    let report = View.tick(&view)
  }
  case Err(reports) => ()
}
```

Nothing renders before the first `View.tick`. A tick returns a `TickReport{rendered, hooks}`:

- `rendered` is `true` when the root re-rendered. The root re-renders only when a signal its template read has changed since the last tick.
- `hooks` is the number of render-hook callbacks the tick ran.

`afterRender` on the root runs only after a render, never on a tick that rendered nothing. After the tick, the view's after-render hooks run. `View.html(&view)` returns the HTML text of the root's latest page.

## Services in every component

Every component receives the application's services on its context. A component reads them through `ctx.services`:

| Field | Type | Use |
|-------|------|-----|
| `ctx.services.tasks` | `PendingTasks` | Opens work the application waits on before it is stable |
| `ctx.services.hooks` | `RenderHooks` | Registers callbacks that run on the application's ticks |
| `ctx.services.errors` | `ErrorHandler` | Reports failures to the application's error sink |

### Render hooks

A component registers a hook with `RenderHooks.afterNextRender` for a single flush, or `RenderHooks.afterEveryRender` for every flush. The spec is either a set of phased callbacks built with `RenderHooks.phases()` and the `Phasing` methods, or a single callback built with `RenderHooks.single`:

```pudu
import PuduLangSmf.App.RenderHooks as RenderHooks
import PuduLangSmf.App.RenderHooks {Phasing}

let ref = RenderHooks.afterNextRender(&ctx.services.hooks, RenderHooks.phases().earlyRead(|| measure()).write(|| place()))

let every = RenderHooks.afterEveryRender(&ctx.services.hooks, RenderHooks.single(|| log()))
```

The application's ticks run the hooks in phase order across all hooks: every `earlyRead` first, then every `write`, then every `mixedReadWrite`, then every `read`. Because each phase finishes for every hook before the next begins, no hook reads a layout that another hook has half-written.

Tie a hook's lifetime to a component with `RenderHooks.bindTo(&ref, &ctx.destroyRef)`. The hook is removed when that component is destroyed.

A component mounted with `Component.mount` outside an application gets services of its own. Its hooks run once, right after that single render.

> [!NOTE]
> Hooks registered during a flush wait for the next flush. A flush started from inside a hook callback does nothing.

## Pending work and stability

Pending work is what `Application.waitStable` waits for. The application is stable when no task is open.

| Function | Purpose |
|----------|---------|
| `PendingTasks.add(&tasks)` | Opens a task and returns its closer. Calling the closer closes the task; closing twice is harmless. |
| `PendingTasks.run(&tasks, work)` | Runs `work` as one open task and closes it when `work` returns |
| `PendingTasks.count(&tasks)` | The open task count as a read-only signal, which can be read inside a computed or effect |
| `PendingTasks.whenStable(&tasks)` | A future fulfilled the next time no task is open |
| `Application.isStable(&app)` | `true` when no task is open |
| `Application.waitStable(&app, millis)` | Waits until the application is stable, or until `millis` pass. Returns `true` when it became stable in time. |

```pudu
let done = PendingTasks.add(&ctx.services.tasks)

// ... work the application should wait for ...

done()
done()   // harmless
```

## Errors

`ErrorHandler.guard(&ctx.services.errors, source, work)` runs a fallible `work` thunk. A success returns `Some(value)`. A failure is reported under `source` and returns `None`.

```pudu
let reviews: Option[Int] = ErrorHandler.guard(&ctx.services.errors, "reviews", || Err("service offline"))
```

Each report is kept in the handler. The handler keeps at most 256 reports and drops the oldest first when the cap is reached. Every report also goes to the `onError` sink as it is handled. Read the kept reports with `ErrorHandler.reports(&errors)` and count them with `ErrorHandler.count(&errors)`.

## Teardown

`View.destroy(&view)` destroys the application injector. That runs the root's `onDestroy` and every teardown hook registered under the application, each one once. Destroying a view twice does nothing. After destruction, `View.tick` does nothing and returns an idle report.

```pudu
View.destroy(&view)

let torn = Application.isDestroyed(&view.app)   // true
```

## A full example

This example boots a small storefront. The root starts a catalogue load as tracked work, places its cards in render phases, and shows the cart. It is adapted from `examples/AppLifecycle.pudu`.

```pudu
import Std.Html.Build as H
import Std.Io as Io
import Std.Option as Option
import Std.Result as Result
import Std.Sync as Sync
import PuduLangSmf.App.Application as Application
import PuduLangSmf.App.Application {Configuring}
import PuduLangSmf.App.ErrorHandler as ErrorHandler
import PuduLangSmf.App.PendingTasks as PendingTasks
import PuduLangSmf.App.RenderHooks {Phasing}
import PuduLangSmf.App.RenderHooks as RenderHooks
import PuduLangSmf.Di.Injector as Injector
import PuduLangSmf.Di.Token as Token
import PuduLangSmf.Resource.Resource as Resource
import PuduLangSmf.Signals.Signal as Signal
import PuduLangSmf.Web.Component as Component
import PuduLangSmf.Web.View as View

type Cart = Signal.WritableSignal[Int]
type Shelf = Sync.Cell[Option[Resource.ResourceRef[Str]]]

fn shelfText(shelf: &Shelf) -> Str {
  match Result.unwrapOr(Sync.get(shelf), None) {
    case Some(res) => Option.unwrapOr(Resource.value(&res), "loading")
    case None => "loading"
  }
}

fn storefront(cart: Token.InjectionToken[Cart], endpoint: Token.InjectionToken[Str]) -> Component.Spec {
  let shelf: Shelf = Sync.cell(None)
  let base = Component.define("shop-front", |ctx: &Component.Context| {
      let items = Result.unwrapOr(Injector.inject(&ctx.injector, &cart), Signal.create(&ctx.injector.rt, 0))

      H.main().holding([H.p().says(shelfText(&shelf)), H.p().says("cart {Signal.get(&items)}")])
    })

  Component.Spec{..base, onInit: |ctx: &Component.Context| {
      let url = Result.unwrapOr(Injector.inject(&ctx.injector, &endpoint), "")
      let plain: Resource.ResourceRef[Str] = Resource.create(&ctx.injector.rt, "catalogue")
      let res = Resource.trackedBy(&plain, PendingTasks.opener(&ctx.services.tasks))
      let _ = Sync.set(&shelf, Some(res))
      let _pending = Resource.fetch(&res, |_stop| Ok("24 products from {url}"))
      let _ = RenderHooks.afterEveryRender(&ctx.services.hooks, RenderHooks.single(|| ()))
      let _reviews: Option[Int] = ErrorHandler.guard(&ctx.services.errors, "reviews", || Err("service offline"))
    } }
}

fn main() -> Int {
  let cart = Token.create[Cart]("shop.cart", "Cart")
  let endpoint = Token.create[Str]("shop.endpoint", "Catalogue endpoint")
  let setup = Application.config("storefront").provide(Injector.useValue(&endpoint, "shop.pudu.local")).provide(Injector.useFactory(&cart, |inj: &Injector.Injector| Signal.create(&inj.rt, 0))).initializer(|| Ok(())).onError(|r: ErrorHandler.ErrorReport| { let _ = Io.writeErrorLine("{r.source}: {r.message}") })

  match View.bootstrap(&setup, &storefront(cart, endpoint)) {
    case Err(reports) => 1
    case Ok(view) => {
      let first = View.renderToString(&view, 2000)
      let quiet = View.tick(&view)

      let _ = Io.writeLine(Result.unwrapOr(first, "not settled"))
      let _ = Io.writeLine("quiet tick rendered {quiet.rendered}: {View.html(&view)}")

      View.destroy(&view)

      if Application.isDestroyed(&view.app) { 0 } else { 1 }
    }
  }
}
```

The example uses `View.renderToString` to settle the view, so the page it prints includes the catalogue once its load has finished. The quiet tick after that renders nothing, because no signal the root read has changed.

## Next steps

- [Rendering & Hydration](rendering.md) covers `View.renderToString` and the server-side page output.
- [Resources & HTTP](resources.md) explains how a tracked resource counts as pending work.
- [Testing with TestBed](testing.md) shows how to assert on a booted view in a test suite.
- [CLI & Tooling](../reference/cli.md) lists the commands for building and running an application.
