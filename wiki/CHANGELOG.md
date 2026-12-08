---
type: changelog
tags: [changelog]
---

# Changelog

## 2026-12-08 — Share card

- The share card repeats the README band layout and is published as `share.png` so link previews refresh (refs #45).

## 2026-12-08 — API Catalogue

- The per-layer API tables are replaced by one generated, filterable API catalogue at `website/docs/reference/api.md`. The catalogue lists every exported declaration with its kind token, its status, and a one-line description, and is filtered by search text, layer, kind chips, and status chips (refs #43).
- New `Catalogue.Scan` reads each module's leading summary and each exported declaration's summary, status, and kind from the source; `Catalogue.Kind` holds the kind and status factory tables; `Catalogue.Render` builds the markup; `Catalogue` writes the page, and `website/build.sh` runs it before docgen (refs #43).
- New `Theme.Catalogue` styles the catalogue; its kind token colours come from the `KINDS` table through `light-dark()`. `Styles` adds the sheet after `Theme.Api`, and the script filters the rows with `applyApiFilter` (refs #43).

## 2026-12-08 — Landing Home Page

- The home page uses a landing layout (`_layout: landing`) with a full-width tinted banner and a centred title and lead. The layout has no section navigation, contents rail, or breadcrumb (refs #41).
- The banner has no button; it stays a title card, and the shelves are the way in (refs #41).
- Guide shelves use clean text-only note cards: a bordered box with the guide's title over a one-line summary (refs #41).
- Pudu website and GitHub link tiles sit above the footer on the landing page, each with a 64 pixel icon, a title, and a summary (refs #41).
- The footer keeps its columns and legal line only (refs #41).
- The top bar drops the repository icon and the Errors entry; error pages stay reachable from Reference > Error Encyclopedia and the footer (refs #41).
- The first example section is removed from the home page (refs #41).
- New `Art.Logo`: the Pudu P mark traced from the 192 pixel PNG as vector parts, in two finishes: full colour for the top bar brand (`banners/logo.svg`) and a ghost watermark for the home banner (`banners/logo-ghost.svg`), themed through a mask (refs #41).
- New `Theme.Home`: the landing frame, banner, three principle columns that stack under 900 pixels, shelves of note cards with a View all link, and the link tile row (refs #41).
- `Banners` writes both logo files and appends the watermark mask rule; `Art.Pages` no longer lists the home page; the home page has no page hero (refs #41).
- The banner tint is now the site-wide brand band: the top bar on every page, tinted page heroes, and `--banner-*` tokens replacing `--home-*` (refs #41).
- Home copy uses SMF's own terms: the banner reads "Pudu State Management" with its lead, and the principle columns are Signal graph, Service layers, and Safe rendering (refs #41).
- The link-preview card and the README header are the text-free home banner: the light brand tint with the faded P mark, placed as on the home page. The Overview drawing is removed (refs #41).

## 2026-12-08 — v0.1.2 Pre-release

- The package version is 0.1.2: `Core.Version.VERSION` carries `0.1.2`, and `tools/Smf/Constants` requires `^0.1.2` for a new project (refs #38).
- The `smf explain <code>` command (alias `e`) is listed in the command help, so each numbered error can be looked up from the terminal (refs #38).

## 2026-12-08 — Numbered Error Catalog

- New `Constants.ErrorCatalog` (since 0.1.2) (refs #35): 42 numbered errors across seven areas, each area owning one block of one hundred numbers. Every entry carries its title, area, phase, legacy validation codes, cause, and fix, and the validators keep their mnemonic codes through `legacy`.
- New `Core.Fault` (since 0.1.2) (refs #36): the `Fault` type, `spec`, `areaSpec`, `phaseLabel`, `id`, `reference`, `message`, `fault`, `describe`, `raise`, `lookup`, `ofFailure`, and `inArea`. A message reads `SMF0201: No provider found: svc.cart. See https://www.pudu-lang-smf.dev/errors/SMF0201`.
- Runtime errors carry their numbered code: `Signals.Signal`, `Signals.Linked`, and `Signals.Computed` raise `SMF0101`, `SMF0103`, `SMF0102`, and `SMF0100` through `Fault.raise`; `Signals.Binding` reports `SMF0104`; `Resource.HttpResource` reports `SMF0510` and `SMF0511`; `Web.View.renderToString` reports `SMF0600` and `SMF0601` (refs #36).
- New `Web.NavFault` (since 0.1.2) (refs #36): `of` classifies a `NavOutcome` as a numbered fault, leaving `NavOutcome` and its string reasons unchanged.
- `Di.Diagnostics` gains `fault` and `layerFault` (refs #36). `describe` now renders the numbered message, such as `SMF0200: Circular dependency in injection: a -> b -> a. See https://www.pudu-lang-smf.dev/errors/SMF0200`. The unreleased `SMF_DI_NOT_FOUND`, `SMF_DI_CYCLE`, and `SMF_DI_DESTROYED` codes are removed from `Constants.Codes`.
- `Constants.Limits` gains five rejection prefixes: `REJECT_ENTER`, `REJECT_LEAVE`, `REJECT_UNSAFE_URL`, `REJECT_REDIRECT_LOOP`, and `REJECT_NAVIGATION_FAILED`. `Web.Router` builds its rejection reasons from them, with the same text as before (refs #36).
- `tools/ErrorPages.pudu` renders one reference page per code, plus the index and navigation, from the catalog, under `website/docs/errors`. `tools/ErrorPagesTest.pudu` checks that the committed pages match the catalog, that every code has a page, and that `smf explain` describes each code, and a CI step runs that suite (refs #37).
- `smf explain <code>` prints a code's title, cause, fix, legacy codes, and reference address. A code that names no error exits with status 2 (refs #37).
- New suite `test/PuduLangSmf/ErrorCatalogTest.pudu` covers catalog integrity, the message format, lookup by printed code and legacy name, the failures and outcomes the runtime reports, and parity with the codes the source emits (refs #37).

## 2026-12-08 — Route Context Readers, Leave Destinations, and Computed Recovery

- Leave guards see the destination URL (refs #31): `RouteContext` gains `destination: Str`, the URL the navigation is heading to, query included, while guards and resolvers run and empty once the route is active. `Router.leaveBlocked` runs each `canDeactivate` guard against its level's context with `destination` set to the target. Entered levels store `destination: ""`, and the `Guard` type is unchanged.
- Typed route param and query readers (refs #32): `Web.Route.kindParam(ctx, name, kind)` and `kindQuery(ctx, name, kind)` (since 0.1.2) return a value only when it has the shape of its `Kind.ParamKind`, under the rule a typed `:name<kind>` segment matches. `Web.Route.queryFlag(ctx, name)` (since 0.1.2) reads `?name`, `name=1`, and `name=true` as `Some(true)`, `0` and `false` as `Some(false)`, and anything else as `None`, through the const table `FLAG_VALUES`; spellings are case-sensitive.
- Computed recovers after a failed derive (refs #33): `Signals.Computed` moves the `computing` flag out of `Cache` into a `busy: Sync.AtomicInt` field on `Computed`. A private `DeriveScope` implements `Drop` and clears `busy` when a derive ends, including while a panic unwinds. A computed whose derive panicked is readable again instead of reporting a false cyclic dependency; a true cycle still panics on every read.
- `Core.Epoch` pops the capture stack on panic: a private `CaptureScope` created in `capture` and `untracked` pops every frame above its entry depth in `Drop`, so a consumer that panics never leaves its frame on the stack.
- New tests `test/PuduLangSmf/RouteContextTest.pudu` (destination, typed readers, and flags through a router) and `test/PuduLangSmf/ComputedRecoveryTest.pudu` (a computed reads again after a panicked derive, and a true cycle still panics).

## 2026-12-08 — Form Flow

- New `Forms.FormFlow` (since 0.1.2): `checkAsync` runs an async validator against a snapshot of the model and applies its failures only while no edit or newer check has started; `setServerErrors` and `serverFailure` carry failures a server reports; `submit` returns a `SubmitOutcome` of `Accepted`, `Invalid`, `Rejected`, or `Busy`.
- `Forms.SignalForm` (since 0.1.2) gains `advance`, `isCurrent`, `pending`, `wasSubmitted`, and `isSubmitting`. The record holds async failures, server failures, the checks in flight, a generation counter, and the submit flags.
- `updateField` starts a new generation and drops the async and server failures of the edited property; `reset` clears async, server, and submitted state and starts a new generation.
- `field`, `isValid`, and `errors` count synchronous, async, and server failures together, excluding failures of disabled fields and their nested paths. A disabled field reports no errors.
- Cross-field rules built with `Rule.mustWith` and `equalToProperty` report on their own property; the new test `test/PuduLangSmf/FormFlowTest.pudu` pins this and the async, server, and submit behaviour.

## 2026-12-08 — Security Hardening

- New `Core.UrlShape` (since 0.1.2): `isPlain` refuses surrounding whitespace and hidden characters, `isPublicTarget` accepts only relative paths and absolute http(s) targets on public hosts, `originOf` reads an origin, and `isCustomElementName` requires a hyphen and excludes the reserved SVG and MathML names.
- `Core.Security` adds a `_HIDDEN` and a `_SHAPE` rule to every context. The raw value must be plain, so the allowlist reads the value that is used. `HttpTargetContext` uses the public-host rule, `SelectorContext` uses the custom element rule, and route paths refuse plain and `%2e`-encoded dot segments, so `/.//evil.test` no longer passes. `sanitizeSelector` returns `Constants.Limits.FALLBACK_SELECTOR` (`smf-host`, a valid custom element name) instead of `div`, so the fallback passes the same policy and the function is idempotent.
- `Core.Security` attribute names refuse `xmlns`, `xmlns:*`, `xml:base`, and reserved `data-smf-*` names. The URL sink table adds `codebase`, `manifest`, `icon`, `archive`, `classid`, `profile`, `usemap`, and `imagesrcset`.
- `Resource.HttpResource` keeps default headers at the base origin: an absolute target with a different origin, or any absolute target without a base address, is refused before the request.
- `Web.Hydration.stateScript` also escapes `&` as `&`.
- `Web.BridgeScript` reads state only from `script[type="application/json"][data-smf-state="true"]`.
- New test `test/PuduLangSmf/SecurityAdvisoryTest.pudu` covers routes, HTTP hosts, selectors, attribute names, state escaping, the bridge lookup, and header origin scenarios.

## 2026-12-08 — Route Parameter Edges

- `Core.Kind.canonicalInt(value)` (since 0.1.2) reads an integer only in its canonical decimal form: optional `-`, no `+`, no leading zeros, no `-0`, within 64 bits. The `int` kind uses the same rule, so `/users/+7`, `/users/007`, `/users/-0`, and out-of-range values fall through to a looser sibling instead of matching `:id<int>`. The predicate in `PARAM_SPECS` inlines the check, since a const-table function cannot call its module in 0.1.4 (filed upstream).
- `Web.RoutePath.splitQuery` drops the fragment, splits the query at the first `?`, and reads pairs through `Std.Url.parseQuery`: each pair splits at its first `=`, a key with no `=` holds empty text, keys and values are percent-decoded with `+` as a space, empty keys are skipped, the first value of a repeated key wins, and at most `MAX_QUERY_PAIRS` (64) pairs are read.
- `Web.RoutePath` matching compares percent-decoded static and parameter segments through `Std.Url.decodeSegment`, so `/users/%37` binds `7` and `%2F` never splits a segment. A trailing `**` keeps the remaining segments encoded.
- `Web.RoutePath.parseSegment` requires identifier parameter names and exact `:name<kind>` shape; `:**`, `::id`, `:2id`, `:a-b`, `:id<int>>`, `:id<int>x`, `:id<<int>>`, `:id<>`, `:<int>`, and unknown or upper-case kinds are malformed.
- `Web.Route.intParam` reads through `canonicalInt`; `Web.Route.queryInt(ctx, name)` (since 0.1.2) reads a query value under the same rule. `RouteContext.params` and `.query` are documented as percent-decoded, and the query keeps the first value per key.
- `Web.RouteCheck.validateRoutes` gains the `shadowing` rule (`SMF_ROUTE_SHADOWED_PARAM`): a parameter name bound twice along one route path is rejected, while siblings may reuse a name. The validator's facts gain `chains`.
- All route codes come from `Constants.Codes` (`ROUTE_PATH`, `ROUTE_PARAM`, `ROUTE_REDIRECT`, `ROUTE_DUPLICATE`, `ROUTE_DEPTH`, `ROUTE_SHADOWED_PARAM`, since 0.1.2); `ROUTE_PARAM` now also covers invalid parameter names.
- New test `test/PuduLangSmf/RouteParamEdgeTest.pudu` covers integers, slugs, specificity, URL shapes, rest combinations, nested levels, pattern parsing, query parsing, typed readers through a router, and shadowed names.

## 2026-12-08 — Typed Route Data

- `Web.Route.Loader[T]`, `Web.Route.DataBinding`, and `Route.resolveTo(token, loader)`; a route's `provides` list binds each loaded value to its injection token in a data injector under the level's injector, so the page, its leave guards, and child routes read it with `Injector.inject`.
- `Web.Route.Resolver` is `Loader[Str]`.
- A failing typed loader reports `ResolveFailed(path, reason)`.
- `Web.RouteData` runs text resolvers and typed loaders; the router keeps only what a failure means for the navigation.

## 2026-12-08 — Resolver Failures

- `Web.Route.Resolver` returns `Result[Str, Str]`; `Ok` values fill `RouteContext.data` and an `Err` stops the navigation.
- `Web.Router.NavOutcome.ResolveFailed(path, reason)` reports the first failing resolver in declaration order; entered levels are left and the active route stays.
- A failed resolver thread reports `ResolveFailed` with `Limits.RESOLVER_FAILED` instead of `GuardRejected("resolver:<path>")`.

## 2026-12-08 — Guard Verdicts

- `Web.Route.Verdict` (`Allow`, `Deny`, `RedirectTo`) and `Web.Route.Guard`; `canActivate` and `canDeactivate` hold guards.
- A guard that answers `RedirectTo` continues the same navigation to its target through the safe-path check and the redirect limit, and the navigation reports `Redirected`.
- `Route.allowIf` adapts a yes-or-no check; `Route.redirectUnless` sends the navigation elsewhere unless a check holds.
- `Testing.Fixtures.refuse` is a guard answering `Deny`.

## 2026-12-08 — Dependency Resolution Integrity

- `Di.Injector` tracks the resolution path: a factory or alias that reaches a token already being built answers `DiError.Cycle` with the full path instead of recursing, and a cycle fails the whole top-level request. The factory that closes it receives `Cycle`, no factory in the request memoizes its value, and the caller receives `Cycle` with the full path; `Cycle` replaces `AliasCycle`.
- A destroyed injector answers `DiError.Destroyed` and builds nothing; `injectMulti` on it returns an empty array.
- Each injector layer owns its teardown handle, so cleanup a factory registers through its view runs when the layer holding the provider is destroyed, not when the requester is.
- Factory memos and scoped defaults are first-writer-wins under a lock, so concurrent first resolutions share one value.
- `Di.Diagnostics.describe` renders a `DiError` with the new codes `SMF_DI_NOT_FOUND`, `SMF_DI_CYCLE`, and `SMF_DI_DESTROYED` in `Constants.Codes`.
- `Limits.MAX_ALIAS_DEPTH` is deprecated; nothing reads it.

## 2026-12-07 — v0.1.1 Pre-release

- The package version is 0.1.1 in `pudu.toml`, and the `^0.1.1` dependency line in the install guides matches it.
- `website/release-notes/v0.1.1.md` records the second pre-release, with the highlights, the computed race fix, the unstable features, and the install steps; the index and table of contents list it.
- The docs version references (the home page, installation, versions, releases, and the update guide) now name 0.1.1 as current, with 0.1.0 listed as the previous pre-release.

## 2026-12-07 — Live Views and Connected Application Services

- Fixed a race in `Signals.Computed`: a dependency written while a computed was deriving is now stamped unseen, so the next read recomputes instead of serving the stale value; covered by a new `SignalsTest` check.
- `PuduLangSmf.App.Services`: one record of pending tasks, render hooks, and error handler, shared by the application and every component context. `detached` gives a component mounted outside an application its own working services.
- `PuduLangSmf.App.PendingTasks`: `whenStable` and `waitStable` over a promise fulfilled when the last task closes, and `opener` for lower layers that count work.
- `PuduLangSmf.App.Application`: `ApplicationRef` holds `services`, and `waitStable` blocks until the application has no pending task.
- `PuduLangSmf.Core.Callback.Opener`: a thunk that opens one unit of outstanding work and returns its closer.
- `PuduLangSmf.Resource.Resource.trackedBy`: counts each load of a resource as pending work; a superseding load opens its work before the old one closes.
- `PuduLangSmf.Web.Component`: `attach`, `renderHost`, and `mountWith`, with `Context.services`; `mount` drains its detached hooks once.
- `PuduLangSmf.Web.View`: `bootstrap`, `tick` returning a `TickReport`, `html`, `renderToString` settling by tick, wait, and repeat, and `destroy`.
- `PuduLangSmf.Constants.Limits.MAX_SETTLE_PASSES`: bounds the passes `View.renderToString` runs.
- The smf starter boots with `View`: `Main` prints the settled page and exits 1 with the reason when the view does not settle.
- `Smf.Unit.imports`: the formatter's canonical import order, shared by `Sources` and `Project`.
- `examples/AppLifecycle` rewritten as a storefront booted with `View.bootstrap`.
- `ViewTest` and a new `AppTest` stability check cover settling, quiet ticks, and services.
- smf `generate` writes a mirrored vault page for each generated module when the package has a `wiki/<source folder>` vault (`Blueprint.mirrorPage`, `Workspace.target`, `Constants.VAULT_FOLDER`), and `smf new` prints its `next:` hint only when the plan wrote at least one file.

## 2026-12-07 — Application Lifecycle and the smf Command Line

- App layer (rank 5, pure): `PuduLangSmf.App.Application` with a config trait chain (`provide`, `initializer`, `onError`, `merge`), a bootstrap that runs initializers as pending work, `tick`, and `destroy`.
- `PuduLangSmf.App.PendingTasks`: idempotent closers, `run`, and a read-only count signal.
- `PuduLangSmf.App.RenderHooks`: `afterNextRender` and `afterEveryRender` with `earlyRead`, `write`, `mixedReadWrite`, and `read` phases, filed by phase at registration, owner-bound removal through a `DestroyRef`, and a re-entrant flush guard.
- `PuduLangSmf.App.ErrorHandler`: bounded reports, a sink that runs outside the lock, and a guard that returns an `Option`.
- `PuduLangSmf.Core.Version` and `PuduLangSmf.Core.Kind.RenderPhase`.
- `PuduLangSmf.Constants.Limits.MAX_ERROR_REPORTS`.
- The smf command line at `tools/Smf.pudu` with `tools/SmfTest.pudu`: new, generate with six schematics, check, fmt, lint, test, verify, version, doctor, and help.
- `AppTest` converted to fluent validation, where each check ends with `Validator.validate(&schema, facts).isValid`.
- `examples/AppLifecycle`, a runnable caller of the App layer.
- The CLI & Tooling reference rewritten around smf.
- CI runs the command line suite and a smoke run.

## 2026-12-07 — Control Flow Blocks and Reference Lifecycle

- Flow blocks added in `PuduLangSmf.Web.Flow`: guarded branches (`guard`, `guardSome`, `orGuard`, `otherwise`), keyed repeats with slot context (`repeat`, `slotAt`, `orEmpty`), keyed choices (`choose`, `on`, `onAny`, `fallback`), and track-key diagnostics (`keyReport`, `validateKeys`) with codes `SMF_FLOW_DUPLICATE_KEY` and `SMF_FLOW_EMPTY_KEY` in `PuduLangSmf.Constants.Codes`.
- Eager Template helpers `when`, `showIf`, `each`, and `switchOn` are deprecated in 0.1.1; each deprecation names its `Web.Flow` replacement.
- Banners redrawn: a shaded front-facing pudu bust fills the right, lit by gradients and shaded with hard-edged facets; props take soft gradients, scene objects are shrunk to the left, and API lifecycle notices carry their own drawings.
- API reference pages show stability badges, "since" versions, and deprecation and unstable notices with mascot drawings (`Theme.Api`); summary-table descriptions now appear, since the reference generator used to drop documentation written above a lifecycle attribute.
- Edit links on page banners point at `website/docs/...` on GitHub; the path no longer repeats `docs/`.
- Release notes and other pages without an on-this-page column use the full content width.
- Props are drawn with deeper shades, rim highlights and a cast shadow; gears, coins and the globe are redrawn with depth.
- The mascot is a shaded front-facing bust whose neck runs off the banner's bottom edge.

## 2026-12-07 — Search Console and Icons

- Registered `https://www.pudu-lang-smf.dev/` in Google Search Console twice: the URL-prefix property verifies with the HTML file `website/template/public/google11241fb94e6b9621.html`, and the domain property `pudu-lang-smf.dev` verifies with the DNS TXT record at the registrar.
- The verification file and its `google-site-verification` meta tag stay in the build, so verification survives redeploys.
- Submitted `sitemap.xml`; Search Console read all 169 pages with status Correcto, and the homepage is indexed.
- `favicon.ico` is generated from `logo.png` at 48, 96, 144, and 192 pixels and served beside the existing 48 and 192 PNG icons; the head names the ICO (as `icon` and `shortcut icon`), both PNG sizes, the Apple touch icon, the manifest, and the sitemap. The ICO keeps only multiples of 48 so Google's favicon crawler never selects an undersized source.
- Social metadata gains `og:image:alt` and `twitter:image:alt`.

## 2026-12-07 — v0.1.0 Pre-release

- The release-notes/ folder holds the history, starting with v0.1.0.
- The site renders release notes under /releases/, with a navbar entry and a shared banner.
- The footer API reference link is fixed.
- Site URLs move to https://pudu-lang-smf.dev.
- The canonical host is `https://www.pudu-lang-smf.dev/`, the address Vercel serves; the bare domain redirects to it.

## 2026-12-07 — Documentation Website

- Vertical rail shell with the section sidebar and an on-this-page column.
- Per-page hero with a unique two-tone pudu banner: 42 SVGs generated by `website/Banners.pudu` from a factory table of scenes.
- Typography in Inter, Inter Tight, and DM Mono, with light and dark tokens.
- Navigation progress bar, view-transition page fades, and a Cmd/Ctrl+K search dialog; reduced-motion preference honoured.
- Expanded guide pages checked against the sources.
- Social card, web manifest, sitemap priorities, and Vercel prebuilt output via `website/vercel.sh`.
- Line-art banners: each page's scene is built from `Art.Things` objects (paper fill, thin ink outline, one flat accent) with the mascot scaled to 0.55 and perched on the scene; the social card uses a navy gradient.
- Sliding sidebar navigation: the sidebar is a server-rendered table of contents shown as panels, with section headings and chevron group rows at the root and a back row inside each group.
- Brand palette of navy, brand blue, fur, leaf, and ember with accent-ink and accent-line tokens; no pink.
- Four-column footer (Learn, Reference, Community, Support) that folds to two columns on narrow screens.
- Donate page with a PayPal donate button styled from its link.
- New guide pages: essentials, rendering, inspector, ecosystem, style guide, and accessibility; plus an API landing page under reference.
- Deeper guide and reference pages checked against the sources, with a page-to-banner subject for each of the 49 written pages.
- Horizontal top bar replaces the vertical rail: a sticky translucent `.smf-bar` with the brand and version chip on the left, text section links with a soft brand-tinted active pill, an icon-only source link, and search, theme, and menu at the far end; under 900px the links scroll in a second row.
- Search styling moved to its own `Theme.Search` module: a borderless top-bar pill with a shortcut hint, a floating dialog with an entry animation, rounded divider-free result rows with matches in accent ink, folding at 1100px and 900px, and no entry animation under reduced motion.
- Vault parity: a page under `wiki/src/` may mirror a file outside `src/` (the website program and its build scripts), and `grammar/pudu` lists the website pages that cite it.

## 2026-12-07 — Test Depth

- Hydration round-trip suite (`test/PuduLangSmf/HydrationRoundTripTest.pudu`): 64 generated snapshots of hostile text (`</script>`, U+2028/U+2029 line separators, quotes, emoji) must decode back to their pairs, re-encode to the same bytes, and stay inside their script tag when embedded.
- Security fuzz suite (`test/PuduLangSmf/SecurityFuzzTest.pudu`): six properties over 400 seeded hostile inputs — `sanitizeUrl` and `sanitizeSelector` are closed and idempotent, script and data schemes never pass, parent segments never pass a route path, HTTP targets with userinfo never pass, and `on…` attributes never pass.
- Route fuzz suite (`test/PuduLangSmf/RouteFuzzTest.pudu`): 300 seeded paths check segment round-trips through doubled and trailing slashes, a static segment outranking a parameter declared before it, a trailing `**` capturing every remaining segment, and the `MAX_QUERY_PAIRS` cap with the path kept intact.
- Fix: the `SMF_ATTR` handler denylist now covers `:` (`^(?:on[a-z0-9_:-]*|…)$`), so names like `onjavascript:` no longer pass `isSafeHostAttr`. Found by the security fuzz suite.
- Reactive benchmark (`bench/ReactiveBench.pudu`, run with `pudu run`): signal write plus read, write then pull a 32-deep computed chain, write then pull a 32-wide fan, and a cached chain read. Interpreted baseline on the development machine: about 107µs per signal write plus read, 3.9ms per chain write plus pull, 2.9ms per fan write plus pull, and 27µs per cached chain read. These are interpreter figures, not native ones.
- CI checks, formats, and lints the `bench` folder.
## 2026-12-07 — Automatic Effect Scheduling

- Automatic effect scheduling: `Core.Schedule` runs every watched effect after a signal write that changes a value, in creation order, once the signal lock is released. `Signal.set`/`update` and `Linked.set` announce changes; equal writes do not. `Effect.create` registers the effect and `destroy` unwatches it; `Effect.sync` remains available for manual runs.
- Settling: one caller drains at a time through a compare-and-swap on `flushing`; a write made by an effect only marks `dirty` and the running drain picks it up; a write missed while another caller was finishing is retried.
- `Schedule.batch` and the facade `batch(env, action)` hold effects while the action writes and settle once after the outermost batch.
- Pass limit: `Constants.Limits.MAX_EFFECT_PASSES` (100) bounds the passes of one settle, so an effect that writes what it reads stops and resumes on the next write.
- `Epoch.Runtime` gains `watchers`, `watchLock`, `holds`, `flushing`, and `dirty`.
- `Testing.TestBed.configure` holds the runtime, so effects run only when `flush` is called, and `flush` counts re-runs deterministically.
- Added `Core.Schedule` with `watch`, `unwatch`, `changed`, `batch`, and `hold`.

## 2026-12-07 — Router Route Injector Lifecycle

- Nested routes: `Route.children` match under a parent route, the parent renders around `RouteContext.outlet`, and `Router.outlet` draws the active branch leaf first; `Route.isParent` and `Route.intParam` read the tree.
- Shared parent levels: a navigation keeps the leading levels whose pattern and parameters match, leaves only the changed levels (deepest first, with `canDeactivate` guards on those alone), and enters the rest under the level above. `activeTitle` returns the deepest non-empty title.
- Specificity ranking: `RoutePath.ordered` ranks static segments above `:name<int>`, `<slug>`, and `<text>`, with the end of a pattern above a trailing `**`; the first differing segment decides and ties keep declaration order. `RoutePath.matchPattern` and `findRoute` are replaced by `segmentsOf`, `parseSegment`, `ordered`, and `matchTree`.
- Typed `:name<int|slug|text>` segments and a trailing `**` segment, which binds the remaining URL segments under the `**` key. `Core.Kind` adds `ParamKind`, `ParamSpec`, `PARAM_SPECS`, `PARAM_KINDS`, and `paramSpec`; `Constants.Limits` adds `REST_SEGMENT`, `RANK_STATIC`, `RANK_END`, `RANK_REST`, and `MAX_ROUTE_DEPTH`.
- Lazy children: `Route.lazy` builds its child table on first match through a cache and lock, and `Route.childrenOf` returns eager or lazy children.
- Tree validation: `Web.RouteCheck.validateRoutes` checks the eager route tree for unsafe paths, malformed patterns, unsafe or self-referencing redirects, duplicate sibling patterns, and nesting depth (`SMF_ROUTE_PATH`, `SMF_ROUTE_PARAM`, `SMF_ROUTE_REDIRECT`, `SMF_ROUTE_DUPLICATE`, `SMF_ROUTE_DEPTH`). The facade delegates to it, and `Web.Route` no longer validates.

- Async model: `Resource.fetch` returns a cancellable `Pending` handle (`generation`, `stop`, `done`) with `wait` and `abort`; `Loader[T] = fn(Cancel.Token) -> Result[T, Str]`; a superseding load fires the previous token with `CANCEL_SUPERSEDED`, and stale generations never commit. `HttpResource.reload` returns `Option[Resource.Pending]` (`None` for an empty URL).
- Async navigation: `Router.navigateAsync`, `awaitNavigation`, and `cancelNavigation` return and drive a `Navigation {stop, outcome}` handle; a newer navigation cancels the older one, a commit lock lets only a live navigation activate, resolvers run concurrently when there are two or more, and leaving a route fires its stop token. `NavOutcome` gains `Cancelled(Str)`.
- Background work starts through the new `Core.Background.run`, which falls back to an already-fulfilled promise when no task can start.
- Added `Constants.Limits` cancel reasons `CANCEL_SUPERSEDED`, `CANCEL_ABORTED`, `CANCEL_DEACTIVATED`, and the bounds `MAX_QUERY_PAIRS` (64) and `MAX_REDIRECTS` (10).
- Route split: route definitions (`Route`, `RouteContext`, `route`, `redirect`, `validateRoutes`) moved to `Web.Route`; URL splitting and pattern matching moved to `Web.RoutePath`. `Web.Router` keeps only navigation state.
- Callback aliases replace inline function types: added `Core.Callback.Projection[S, R]`, and role aliases `Component.Renderer`, `Route.Renderer`, `Route.Resolver`, `Directive.Enhancer`, `Template.ItemRenderer[T]`, `Linked.Compute[S, T]`, and the private `Injector.Deliver`. `SignalStore` selects take `Projection`, `Security.check` predicates are `Mapper[V, Bool]`, and the facade's `linkedSignal` takes `Linked.Compute` and `createRouter` takes `Array[Route.Route]`.
- Added `Testing.Fixtures`: named callback fixtures (`holds`, `fails`, `refuse`, `page`, `view`, `text`, `constant`, `bump`) so repeated closure literals in specs become one named helper.

- Browser bridge: `bindAction` is live through delegated clicks and `window.__smf.onAction`; deferred blocks reveal and hydrate on their triggers (`immediate`, `idle`, `viewport`, `interaction`, `hover`, `when`) via the new `Web.BridgeDefer` module, with `reveal(id)`/`hydrate(id)` for programmatic control; actions and inputs inside unhydrated blocks are inert. Pending `Defer` blocks carry their content in a `<template>`. The bridge runs in CI against a server-rendered fixture (`tools/BridgeFixture.pudu`, `tools/bridge/harness.mjs`).
- Router keeps one injector per route activation, reused by `outlet` and `canDeactivate` and disposed on navigation; added `Router.dispose`. `DestroyRef` gains `register`, `unregister`, `hookCount`, and `RAN_IMMEDIATELY`, and serializes state updates; child injectors unregister their parent cascade hook when destroyed.
- `Signal.set` and `Signal.update` are atomic per signal (lock-guarded compare-and-write); `Epoch.bump` and `Epoch.allocId` use one atomic add. Concurrent writes from eight tasks no longer lose updates. Tracked evaluation stays task-confined.
- Typed dependency injection: `InjectionToken[T]`, `MultiToken[T]`, and `TokenRef`; providers, `inject`, `injectMulti`, layers, and `TestBed` carry the value type end to end. Factories resolve dependencies from the layer they are bound at. `providedIn` now selects where a default factory is memoized (`Root`, `Environment`, `Feature`, `Transient`). `MultiMismatch` is removed because multi tokens are a separate type. Breaking: requirement lists take `Token.ref(&tok)`.
- Added shared `Core.Callback` function types `Thunk[T]`, `Transform[T]`, `Mapper[I, O]`, `Equality[T]`, `Predicate[T]`, and `KeyOf[T]` beside `Callback` and `CallbackOf[A]`; signatures across `Di`, `Signals`, `Store`, `Forms`, `Resource`, `Web`, and the root facade now use them.
- Added `Di.Injector.Factory[T]`; `Provider` no longer has a `multi` field because `Kind.ProviderKind` decides dispatch.
- Added `Web.Router.Params` and `Web.Router.Resolver`; route guards are `Array[Predicate[RouteContext]]` and resolvers are `Array[(Str, Resolver)]`.
- Added attribute constants `ATTR_COMPONENT`, `ATTR_OUTLET`, `ATTR_KEY`, `ATTR_SIGNAL_ROW`, and `ATTR_FILTER` to `Constants.Limits`; `Web.Component`, `Web.InspectorLayout`, and `Web.BridgeScript` read attribute names from it.
- Removed unused `ScopeSpec`, `SCOPE_SPECS`, `scopeSpec`, `PROVIDER_LABELS`, and `providerLabel` from `Core.Kind`.
- Added `SurfaceTest.pudu`, a seven-check suite covering previously unexercised exports: facade layer builders, `buildChild` and injection context, read-only views, scoped listeners, form flags, HTTP resources, and template helpers.
- Test checks state expectations as validation rules: each check gathers observed values into a facts record and validates it with a `Security.schema` of `Security.check` rules instead of chaining boolean conditions.

## 2026-12-06 — JSDoc-style Doc Tags

- Adopted `@param`, `@returns`, and `@field` doc tags (preserved by `pudu doc`); documented in `grammar/pudu` and applied to every exported module API across `Core`, `Di`, `Signals`, `Resource`, `Store`, `Forms`, `Testing`, `Web`, and the root facade.

## 2026-12-06 — Global Callback Types

- Added `Core.Callback` (`Callback`, `CallbackOf[A]`) and replaced every void-returning `fn(...) -> ()` type in `DestroyRef`, `Effect`, `Binding`, `Layer`, `Component`, and the root facade.

## 2026-12-06 — Security Hardening, Edge-Case Fixes & Expanded Docs

- Added `Core.Security` pure sanitizers (`isSafeUrl`, `sanitizeUrl`, `isSafeRoutePath`, `isSafeHttpUrl`, `isSafeComponentSelector`, `sanitizeSelector`, `isSafeHostAttr`) blocking XSS URLs, control-char/backslash bypasses, CRLF, open redirects, path traversal, dangerous component selectors (`script`, `svg:script`, `iframe`), inline `on*` handlers, and SVG/SMIL/style sinks.
- Hardened `Web.Component`, `Web.Directive.hostAttr`, `Web.Template.attrIf`, `Web.AppLayout`, `Web.Router` (including query-parameter cap and redirect loop guard), `Resource.HttpResource`, `Web.Hydration` (full `<`/`>` JSON escaping), `Web.BridgeScript` (`Object.create(null)` + prototype key guard), and `Core.Attributes` (`@redact` excluded from `persistedFields`).
- Fixed nested DI factory singleton cache clobbering in `Di.Injector`, enforced `Layer.provide` encapsulation in `Di.Layer`, and fixed `SignalForm` disabled/readonly mutation guards and equal-length validation error diffing.
- Added `SecurityTest.pudu`, `EdgeCasesTest.pudu`, full `website/docs/reference/` section, and multi-page `Components`, `Signals`, and `DI` guides.

## 2026-12-06 — Performance Audit, TestBed, Governance & Documentation Site

- Switched `Epoch.recordRead` to set-backed deduplication via `CaptureFrame`.
- Added compile-time state attributes (`@injectable`, `@state_key`, `@persist`, `@redact`, `@transient`, `@input_field`, `@model_field`) and `derive StateSnapshot` in `Core.Attributes`.
- Added composable service dependency graph layers (`succeed`, `fromFactory`, `scoped`, `merge`, `provide`, `provideMerge`, `validate`, `build`, `buildChild`) in `Di.Layer`.
- Eliminated unused `EqualityKind` dead code in `Core.Kind` and replaced per-lookup provider dispatch allocation in `Di.Injector` with a zero-allocation `const DIRECT_EVAL` table.
- Added `PuduLangSmf.Testing.TestBed` (layer rank 7, pure) with isolated DI provider overrides, component mounting, and deterministic effect flushing, plus `TestBedTest.pudu` and mirrored wiki documentation.
- Updated `Web.InspectorStyles` with Pudu's signature blue `.hero-banner` styling and `scroll-behavior: smooth`.
- Added standard Apache-2.0 `LICENSE`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `.github/` templates & CI workflow.
- Added full `website/` documentation site built with `pudu-lang-docgen` (`Styles.pudu`, `Scripts.pudu`, `docgen.json`, `build.sh`, and 11 SMF guide pages with blue page banners and smooth anchor scrolling).

## 2026-12-06 — Initial 0.1.0 Foundation

- Initialized `pudu-lang-smf` with strict acyclic dependency layers (`Constants` -> `Core` -> `Signals` -> `Di` -> `Resource` -> `Store` / `Forms` -> `Web` -> `Root`), enforced by `tools/Layers.pudu`.
- Implemented isolated lock-free reactive `Epoch.Runtime`, `DestroyRef`, and factory-dispatched `Core.Kind` tables.
- Implemented generic `Signal[T]`, `WritableSignal[T]`, lazy `Computed[T]` with automatic dependency tracking, `LinkedSignal[S, T]`, `EffectRef`, component `Binding` (`InputSignal`, `OutputEmitter`, `ModelSignal`), and keyed `Track.diff`.
- Implemented hierarchical DI (`InjectionToken`, `InjectOptions`, `EnvironmentInjector`, child/host injectors, `multi` providers, cascading `DestroyRef`).
- Integrated Pudu ecosystem packages: `PuduLangResilience` and `PuduLangHttpClient` (`Resource`, `HttpResource`), `PuduLangMediator` and `PuduLangLog` (`SignalStore`), and `PuduLangValidator` (`SignalForm`).
- Implemented SSR `Hydration`, `Defer` incremental hydration blocks, `Std.Web.Script` `BridgeScript`, `Std.Web.Style` `InspectorStyles`, and `Layout`-pattern `InspectorLayout`.

## Referenced by

[[00-INDEX]]
