---
type: module
path: "@root/src/PuduLangSmf/Web/BridgeScript.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Web.BridgeScript]
---

# PuduLangSmf.Web.BridgeScript

## Purpose

zero-dependency browser reactive signal runtime built via Std.Web.Script

## Interface

### Signatures

```pudu
export const RUNTIME_SCRIPT: Str
export fn scriptNode() -> H.Node
```

## Algorithm

Builds one IIFE. Signals live in a null-prototype store; `isSafeKey` refuses `__proto__`, `constructor`, and `prototype` for signal and action names. Hydration reads the state element through the selector `script[type="application/json"][data-smf-state="true"]`, so an element of another type that carries the marker is never parsed as state, and then parses its JSON and syncs `data-smf-text` and `data-smf-value` bindings. Input and click listeners are delegated from `document`, so content revealed later by a deferred block is wired without rescanning. A click on `[data-smf-action]` runs the handler registered with `onAction(name, handler)`, passing `{name, el, event, get, set}`, then emits a bubbling `smf:action` event; handler errors are caught and warned. Actions and input bindings inside an unhydrated deferred block are inert. `window.__smf` exposes `signals`, `get`, `set`, `onAction`, `reveal(id)`, and `hydrate(id)`. Deferred block scheduling comes from [[src/PuduLangSmf/Web/BridgeDefer]].

## Negative Logic (Prohibited Paths)

- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why keep `PuduLangSmf.Web.BridgeScript` isolated in its own pure layer module?
  **A:** Separating `PuduLangSmf.Web.BridgeScript` preserves acyclic dependency layers, keeps every module well below 500 lines, and makes root-cause analysis immediate. _Rejected:_ collapsing unrelated concerns into monolithic files.
- **Q:** Why delegate listeners from the document?
  **A:** Deferred blocks insert nodes after boot; per-element wiring at boot would miss them. Delegation also makes `bindAction` live without a per-node pass. _Rejected:_ rescanning after each reveal.
- **Q:** How is the bridge tested?
  **A:** `tools/BridgeFixture.pudu` renders a page through the public SSR APIs and `tools/bridge/harness.mjs` executes it in a minimal DOM under a script engine in CI, checking hydration, bindings, actions, reveal, hydration gating, and unsafe-key refusal. _Rejected:_ string assertions on the rendered script alone.
- **Q:** Why do attribute names come from the Limits constants?
  **A:** Attribute names are read from the Limits attribute constants so renderers and the browser bridge cannot drift.
- **Q:** Why require `type="application/json"` on the state element instead of matching the marker alone?
  **A:** Bound attributes are checked, but a fragment that reaches the page from another source could still carry `data-smf-state="true"` on an element of another type. If the bridge matched on the marker alone, that element would be read as state. Requiring the JSON type means only the element `stateScript` writes is state. _Rejected:_ matching the marker alone, which trusts every element that carries it.

## Referenced by

[[src/PuduLangSmf/Web/_MOC]]
