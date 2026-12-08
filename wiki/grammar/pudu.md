---
type: grammar
tags: [grammar]
---

# Pudu 0.1.4 Grammar & Architectural Laws

## Pinned Toolchain

- **Language:** Pudu `>=0.1.4 <0.2.0`
- **Core Stdlib:** `Std.Html`, `Std.Html.Build`, `Std.Json`, `Std.List`, `Std.Map`, `Std.Option`, `Std.Result`, `Std.Set`, `Std.Text`, `Std.Web.Script`, `Std.Web.Style`

## Mandatory Conventions

1. **Anchors & Doc Comments:** Every file and exported type opens with `/** @Smf.<Layer>.<Entity> — intent */`. Every function and constant carries a `///` doc comment.
2. **Lifecycle Attributes:** Every public module and exported declaration carries `@since("0.1.0")` (plus `@unstable("...")` or `@deprecated("...", "...")` where applicable).
3. **Factory Table Dispatch:** Every closed `Kind` sum type dispatches through a `const` `Map[Kind, ...]` table — never an `if/else` ladder.
4. **Pure Shipped Layers:** No module under `src/` may import effectful standard modules (`Std.Fs`, `Std.Io`, `Std.Net`, `Std.Http`, `Std.Process`, `Std.Env`, `Std.Db`, `Std.Random`).
5. **Typed Web Generation:** Render HTML via `Std.Html.Build` (`Layout` pattern), CSS via `Std.Web.Style`, and browser JS via `Std.Web.Script`. Zero raw CSS or JS strings.
6. **File Size Limit:** Every file under `src/` stays at or below 500 lines.

## Doc Tags (JSDoc-style)

Doc comments carry plain `@` tags that `pudu doc` preserves verbatim and IDE hovers display. No custom attribute is needed.

- Functions (`///`): summary line, blank `///`, then `@param <name> <description>` per parameter in signature order, then `@returns <description>` unless the result is `()`.
- Record types (`/** */`): anchor line, blank ` *`, then `@field <name> <description>` per field in declaration order.
- Tag names must match the real parameter or field names; align descriptions in a column.
- Reference implementation: `src/PuduLangSmf/Web/Component.pudu`; applied to every exported module API under `src/`.

## Referenced by

[[00-INDEX]] · [[src/PuduLangSmf]] · [[src/PuduLangSmf/Constants/Limits]] · [[src/PuduLangSmf/Core/Attributes]] · [[src/PuduLangSmf/Core/Callback]] · [[src/PuduLangSmf/Core/DestroyRef]] · [[src/PuduLangSmf/Core/Epoch]] · [[src/PuduLangSmf/Core/Kind]] · [[src/PuduLangSmf/Core/Security]] · [[src/PuduLangSmf/Core/Schedule]] · [[src/PuduLangSmf/Core/UrlShape]] · [[src/PuduLangSmf/Di/Injector]] · [[src/PuduLangSmf/Di/Layer]] · [[src/PuduLangSmf/Di/Token]] · [[src/PuduLangSmf/Forms/FormFlow]] · [[src/PuduLangSmf/Forms/SignalForm]] · [[src/PuduLangSmf/Resource/HttpResource]] · [[src/PuduLangSmf/Resource/Resource]] · [[src/PuduLangSmf/Signals/Binding]] · [[src/PuduLangSmf/Signals/Computed]] · [[src/PuduLangSmf/Signals/Effect]] · [[src/PuduLangSmf/Signals/Linked]] · [[src/PuduLangSmf/Signals/Pipe]] · [[src/PuduLangSmf/Signals/Signal]] · [[src/PuduLangSmf/Signals/Track]] · [[src/PuduLangSmf/Store/Entities]] · [[src/PuduLangSmf/Store/SignalStore]] · [[src/PuduLangSmf/Testing/TestBed]] · [[src/PuduLangSmf/Web/AppLayout]] · [[src/PuduLangSmf/Web/BridgeScript]] · [[src/PuduLangSmf/Web/BridgeDefer]] · [[src/PuduLangSmf/Web/Component]] · [[src/PuduLangSmf/Web/Defer]] · [[src/PuduLangSmf/Web/Directive]] · [[src/PuduLangSmf/Web/Hydration]] · [[src/PuduLangSmf/Web/InspectorLayout]] · [[src/PuduLangSmf/Web/InspectorStyles]] · [[src/PuduLangSmf/Web/Router]] · [[src/PuduLangSmf/Web/Template]] · [[src/PuduLangSmf/Web/View]] · [[src/PuduLangSmf/App/Services]]
[[src/PuduLangSmf/Di/Diagnostics]]
[[src/PuduLangSmf/Core/Background]]
[[src/PuduLangSmf/Testing/Fixtures]]
[[src/PuduLangSmf/Web/Route]]
[[src/PuduLangSmf/Web/RouteCheck]]
[[src/PuduLangSmf/Web/RoutePath]]
[[src/website/Art/Ink]]
[[src/website/Art/Logo]]
[[src/website/Art/Mascot]]
[[src/website/Art/Pages]]
[[src/website/Art/Props]]
[[src/website/Art/Things]]
[[src/website/Banners]]
[[src/website/Scripts]]
[[src/website/Styles]]
[[src/website/Theme/Cards]]
[[src/website/Theme/Home]]
[[src/website/Theme/Prose]]
[[src/website/Theme/Rule]]
[[src/website/Theme/Search]]
[[src/website/Theme/Shell]]
[[src/website/Theme/Tokens]]
[[src/website/build]]
[[src/website/vercel]]
[[src/PuduLangSmf/Constants/Codes]]
[[src/PuduLangSmf/Web/Flow]]
[[src/website/Theme/Api]]
[[src/PuduLangSmf/App/Application]]
[[src/PuduLangSmf/App/ErrorHandler]]
[[src/PuduLangSmf/App/PendingTasks]]
[[src/PuduLangSmf/App/RenderHooks]]
[[src/PuduLangSmf/Core/Version]]
[[src/examples/AppLifecycle]]
[[src/tools/Smf]]
[[src/tools/Smf/Blueprint]]
[[src/tools/Smf/Command]]
[[src/tools/Smf/Constants]]
[[src/tools/Smf/Doctor]]
[[src/tools/Smf/Names]]
[[src/tools/Smf/Plan]]
[[src/tools/Smf/Project]]
[[src/tools/Smf/Sources]]
[[src/tools/Smf/Toolchain]]
[[src/tools/Smf/Unit]]
[[src/tools/Smf/Workspace]]
[[src/tools/SmfTest]]
[[src/PuduLangSmf/Web/RouteData]]
[[src/tools/ErrorPages]]
[[src/tools/ErrorPagesTest]]
[[src/tools/ErrorPages/Render]]
[[src/tools/Smf/Explain]]
[[src/PuduLangSmf/Core/Fault]]
[[src/PuduLangSmf/Web/NavFault]]
[[src/PuduLangSmf/Constants/ErrorCatalog]]
[[src/website/Catalogue]]
[[src/website/Catalogue/Kind]]
[[src/website/Catalogue/Scan]]
[[src/website/Catalogue/Render]]
[[src/website/Theme/Catalogue]]
