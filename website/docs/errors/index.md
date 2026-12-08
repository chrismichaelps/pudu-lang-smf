---
title: Error Reference
description: "Every numbered error SMF reports, what causes it, and how to fix it."
---

Every error SMF reports has a code: `SMF` followed by four digits. The first two digits name the area, so `SMF02xx` codes come from dependency injection and `SMF05xx` codes from security checks. A runtime error prints its code, title, detail, and the address of its page here:

```text
SMF0201: No provider found: svc.cart. See https://www.pudu-lang-smf.dev/errors/SMF0201
```

Validators keep reporting their mnemonic codes, such as `SMF_URL_DENIED`, in each failure. `Fault.ofFailure(&failure)` and `Fault.lookup(text)` map both forms to the numbered error, and `smf explain <code>` prints a code's page in a terminal.

## Signals

Signals, computed signals, linked signals, and bound inputs.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0100`](SMF0100.md) | Cyclic computed signal | at runtime |
| [`SMF0101`](SMF0101.md) | Signal read after disposal | at runtime |
| [`SMF0102`](SMF0102.md) | Computed signal read after disposal | at runtime |
| [`SMF0103`](SMF0103.md) | Linked signal read after disposal | at runtime |
| [`SMF0104`](SMF0104.md) | Required input read before binding | at runtime |

## Dependency injection

Injectors, providers, and service layers.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0200`](SMF0200.md) | Circular dependency in injection | at runtime |
| [`SMF0201`](SMF0201.md) | No provider found | at runtime |
| [`SMF0202`](SMF0202.md) | Injector already destroyed | at runtime |
| [`SMF0210`](SMF0210.md) | Layer requirement not provided | by a validator |
| [`SMF0211`](SMF0211.md) | Circular layer graph | by a validator |
| [`SMF0212`](SMF0212.md) | Layer with an empty token | by a validator |

## Routing

Route tables and navigations.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0300`](SMF0300.md) | Invalid route path | by a validator |
| [`SMF0301`](SMF0301.md) | Invalid route parameter | by a validator |
| [`SMF0302`](SMF0302.md) | Invalid redirect target | by a validator |
| [`SMF0303`](SMF0303.md) | Duplicate route pattern | by a validator |
| [`SMF0304`](SMF0304.md) | Route tree too deep | by a validator |
| [`SMF0305`](SMF0305.md) | Route parameter bound twice | by a validator |
| [`SMF0310`](SMF0310.md) | Navigation refused by a guard | at runtime |
| [`SMF0311`](SMF0311.md) | Redirect loop | at runtime |
| [`SMF0312`](SMF0312.md) | Unsafe navigation target | at runtime |
| [`SMF0313`](SMF0313.md) | No route matches | at runtime |
| [`SMF0314`](SMF0314.md) | Route data failed to resolve | at runtime |
| [`SMF0315`](SMF0315.md) | Navigation failed | at runtime |

## Templates

Control-flow blocks and their track keys.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0400`](SMF0400.md) | Duplicate track key | by a validator |
| [`SMF0401`](SMF0401.md) | Empty track key | by a validator |

## Security

Values checked before they reach markup, navigation, or the network.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0500`](SMF0500.md) | Unsafe URL | by a validator |
| [`SMF0501`](SMF0501.md) | Unsafe route path | by a validator |
| [`SMF0502`](SMF0502.md) | Unsafe HTTP target | by a validator |
| [`SMF0503`](SMF0503.md) | Unsafe element selector | by a validator |
| [`SMF0504`](SMF0504.md) | Unsafe inline style | by a validator |
| [`SMF0505`](SMF0505.md) | Unsafe attribute name | by a validator |
| [`SMF0506`](SMF0506.md) | Unsafe DOM identifier | by a validator |
| [`SMF0510`](SMF0510.md) | HTTP request URL rejected | at runtime |
| [`SMF0511`](SMF0511.md) | Default headers would leave the origin | at runtime |

## Views

Live views settling before they render.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0600`](SMF0600.md) | View did not settle in time | at runtime |
| [`SMF0601`](SMF0601.md) | View kept changing | at runtime |

## Components

Component selectors, host attributes, shells, and deferred blocks.

| Code | Error | Reported |
| --- | --- | --- |
| [`SMF0700`](SMF0700.md) | Invalid component selector | by a validator |
| [`SMF0701`](SMF0701.md) | Unsafe component host attribute | by a validator |
| [`SMF0702`](SMF0702.md) | Empty application name | by a validator |
| [`SMF0703`](SMF0703.md) | Unsafe brand link | by a validator |
| [`SMF0704`](SMF0704.md) | Invalid navigation item | by a validator |
| [`SMF0705`](SMF0705.md) | Invalid deferred block identifier | by a validator |
