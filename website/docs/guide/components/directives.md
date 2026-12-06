---
title: Directives
description: Composing reusable attribute and structural directives with PuduLangSmf.Web.Directive.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Guides &rsaquo; Components</span>
  <h1>Directives</h1>
  <p class="smf-banner-lead">Share cross-cutting DOM attributes and structural transformations cleanly across components without duplicating render logic.</p>
</div>

## Attribute Directives

An attribute directive enhances an existing `H.Node` with attributes, classes, or ARIA semantics:

```pudu
let highlight = Directive.attribute("smf-highlight", fn(node: H.Node) -> H.Node {
  node.at("data-highlighted", "true")
})
let styledNode = Directive.applyAttribute(&highlight, H.p().says("Important"))
```

## Structural Directives

A structural directive transforms or conditionally includes view fragments:

```pudu
let gate = Directive.structural("smf-auth-only", fn(cond: Bool, render: fn() -> H.Node) -> H.Node {
  if cond { render() } else { H.nothing() }
})
```

Directives compose cleanly with `Web.Template` helpers (`when`, `each`, `switchOn`) and remain completely pure for deterministic SSR output.
