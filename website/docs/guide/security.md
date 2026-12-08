---
title: Security
description: How Pudu SMF checks URLs, route paths, HTTP targets, host attributes, and DOM identifiers, and how hydration and secrets stay contained.
---

## Where the risks are

A reactive web application mixes three kinds of input: text that users type, URLs and paths that navigation follows, and state that the server sends to the browser. Each one can carry an attack. A link can name a `javascript:` URL, a route can redirect a user to another site, a fetch can reach an internal address, a host attribute can attach an event handler, and a serialized snapshot can break out of its script tag. Pudu SMF checks each of these at the point where it would become dangerous, so a caller does not have to remember to check every value.

The checks live in `PuduLangSmf.Core.Security`. The module is a policy engine built on `PuduLangValidator` and `Std.Regex`. Each sink has a named context with its own length limit, allowlist pattern, and denylist pattern, and the engine runs the rules for that context against a value.

## The policy engine

A `SecurityContext` names the kind of value being checked. Each context maps to a validator built from the same rules: the raw value must be within the length limit and must not match the denylist, and the trimmed value must be non-empty and must match the allowlist.

| Context | Used for | Length limit | Allows | Rejects |
| --- | --- | --- | --- | --- |
| `UrlContext` | `href`, `src`, `action`, and other URL attributes | 2048 | Paths that start with `/`, fragments, queries, `http(s)://` URLs, `mailto:`, `tel:` | Control characters, backslashes, `//` prefixes, `javascript:`, `vbscript:`, `data:`, `blob:`, `filesystem:`, `file:`, and URLs with userinfo |
| `RouteContext` | Route paths and redirect targets | 2048 | Paths that start with `/` but not `//` | Control characters, backslashes, `//`, `..` segments, and encoded `%2e%2e`, `%2f%2f`, `%5c` |
| `HttpTargetContext` | Outbound HTTP targets | 2048 | `http(s)://` URLs and single-slash paths | Userinfo, `//` prefixes, and the metadata hosts `169.254.169.254`, `metadata.google.internal`, `0.0.0.0`, and `[::1]` |
| `SelectorContext` | Component host tag names | 64 | Lowercase tags that start with a letter | Tags such as `script`, `style`, `iframe`, `object`, `svg`, `template`, and `html` |
| `StyleContext` | Inline `style` attributes | 1024 | Any text without tabs or newlines | `javascript:`, `vbscript:`, `data:`, `expression(`, `@import`, `behavior:`, and `-moz-binding` |
| `AttrNameContext` | Attribute names | 64 | Lowercase names that start with a letter | `on*` handlers, `srcdoc`, `formaction`, `attributename`, `xmlns`, `dynsrc`, `lowsrc`, and `background` |
| `DomIdContext` | `id` and `name` values, defer block IDs | 64 | Letters, digits, `_`, `:`, and `-` | Reserved names such as `__proto__`, `constructor`, `prototype`, `__smf`, `window`, `document`, `location`, `top`, `parent`, and `self` |

Two functions expose the engine directly. `Security.validate(ctx, raw)` returns a `Bool`. `Security.inspect(ctx, raw)` returns the full `ValidationResult`, listing every failure with its code.

```pudu
import PuduLangSmf.Core.Security as Security

let ok = Security.validate(Security.UrlContext, "https://docs.example.com/guide")
let blocked = Security.validate(Security.UrlContext, "javascript:alert(1)")
```

Both return the same answer for the same input, so it is safe to call them from tests and from the render path.

## URLs

`Security.isSafeUrl(raw)` is the `Bool` form of `UrlContext`. `Security.sanitizeUrl(raw)` returns the trimmed value when it is safe, and `"about:blank"` when it is not, so it can be used directly in an output position.

```pudu
let href = Security.sanitizeUrl(item.href)
```

`AppLayout` uses `sanitizeUrl` for navigation links and the brand link, so a link in the shell cannot carry a script URL.

> [!NOTE]
> `sanitizeUrl` trims whitespace before it returns a value. A caller that compares the result to the original input must trim the input first.

## Route paths and redirects

`Security.isSafeRoutePath(path)` checks a path against `RouteContext`. The router calls it for every navigation, including each redirect hop, before any route matches. An unsafe target returns `GuardRejected("unsafe-url:<url>")` and no route is activated.

```pudu
let outcome = Router.navigate(&router, "//evil.example/login")
```

The outcome is `GuardRejected("unsafe-url://evil.example/login")`, so an attacker-controlled path cannot send the user off the site. Route validation applies the same rule to every path and redirect in a route table, so a bad table fails before it is mounted. See [Routing](routing.md) for the table checks.

## HTTP targets

`Security.isSafeHttpUrl(url)` checks an outbound target against `HttpTargetContext`. It blocks protocol-relative URLs such as `//attacker.example/api`, which would otherwise move a request, and any URL with userinfo, which would hide the real host. It also blocks the metadata hosts used for server-side request forgery.

`HttpResource.reload` calls this check before it dispatches a request. A rejected target returns `Err("SMF0510: HTTP request URL rejected: <url>. See https://www.pudu-lang-smf.dev/errors/SMF0510")`, and no request is sent. A crafted URL therefore cannot send the request to another host.

```pudu
let allowed = Security.isSafeHttpUrl("https://api.example.com/v1/orders")
let refused = Security.isSafeHttpUrl("http://169.254.169.254/latest/meta-data")
```

Use `isSafeHttpUrl` for fetch targets, and `isSafeUrl` for anything that becomes a link. The HTTP rules are stricter: a link may point to a relative path or a `mailto:` address, but a request may not.

## Host attributes on components and templates

`Security.isSafeHostAttr(name, value)` is the gate for attributes that a component host, a directive, or `Template.attrIf` writes onto an element. It normalizes the name to lowercase and trims it, then checks the name against `AttrNameContext`. If the name passes, it checks the value against the sink context for that name:

| Attribute name | Value policy |
| --- | --- |
| `href`, `src`, `xlink:href`, `action`, `poster`, `srcset`, `ping`, `data`, `cite`, `longdesc` | `UrlContext` |
| `style` | `StyleContext` |
| `id`, `name` | `DomIdContext` |
| Any other name | Name policy only |

Attributes that fail are dropped. `Component.mount` drops unsafe entries from `spec.hostAttrs`, `Directive.hostAttr` leaves the node unchanged, and `Template.attrIf` returns the node without the attribute. Event handlers such as `onclick` and `onerror` never reach the markup, and neither do `srcdoc` and `formaction`.

```pudu
let node = Template.attrIf(H.a().says("Read"), true, "href", "javascript:alert(1)")
```

The node is returned without an `href`. Because the rejection is silent, check the rendered HTML in a test if a missing attribute matters.

## Component selectors

`Security.isSafeComponentSelector(selector)` and `Security.sanitizeSelector(selector)` apply `SelectorContext` to a host tag. An unsafe selector becomes `"smf-host"` when it goes through `sanitizeSelector`. That name is a valid custom element name, so the fallback passes the same policy as any other selector. This keeps a component from mounting as a `script`, `iframe`, `svg`, or `template` element.

## DOM identifiers

`DomIdContext` checks `id` and `name` attribute values, and the IDs of deferred blocks. A reserved name such as `window` or `__smf` is rejected, because a page element with that ID could shadow a global the bridge relies on. `Defer.validateSpec` applies the same check to a block's ID, so a block cannot clobber a global when it is revealed.

## Hydration output

Server-rendered signal snapshots are written into a script tag. `Hydration.stateScript` escapes the JSON before it is embedded, replacing `<` and `>` with `<` and `>`, and escaping the line separators U+2028 and U+2029. The result cannot close the script element or start a comment, whatever the values contain.

```pudu
let entries = Hydration.fromPairs(&env.rt, "state", &[("query", "</script><script>alert(1)</script>")])
let script = Hydration.stateScript(&env.rt, &entries)
```

The rendered `<script type="application/json" data-smf-state="true">` element contains only escaped text. The browser reads it with `JSON.parse` and never evaluates it.

The bridge runtime also resists prototype pollution. It stores hydrated and set signals in an `Object.create(null)` table, so no prototype is reachable from a signal name. It rejects the keys `__proto__`, `constructor`, and `prototype` during hydration, in `setSignal`, and in `onAction` registration. A payload that names one of those keys has no effect.

## Isolated server runtimes

Each `Injector` owns its own `Epoch.Runtime`. Two requests rendered at the same time use two separate runtimes, so a signal written by one request is never read by another. This is the basis for safe concurrent server rendering. See [Performance](performance.md) for the cost side of the same design.

## Redacting secrets

A field annotated with `@redact` on a record that derives `StateSnapshot` is masked in the snapshot and removed from the persisted fields. The mask is the text `[redacted]`.

```pudu
type SessionRecord = {
  @persist("user.name") name: Str,
  @persist("user.token") @redact token: Str
} derives StateSnapshot
```

`session.snapshot()` returns the name and `("token", "[redacted]")`, so a snapshot can be shown in an inspector without exposing the token. `session.persistedFields()` returns only the name, even though `token` carries `@persist`, because `@redact` wins over `@persist`. A field marked `@transient` is left out of the snapshot altogether.

> [!WARNING]
> `@redact` protects only the field it marks. Build hydration entries from `snapshot()` or `persistedFields()`, not from the raw record, or a secret will be serialized into the page.

## Testing the defenses

The repository tests these defenses in three ways.

- `SecurityTest` checks each context, the host attribute policy, the defer and route validators, the router guard, the hydration escape, and the redaction rules with named expectations.
- `SecurityFuzzTest` runs 400 seeded hostile inputs through six properties. `sanitizeUrl` and `sanitizeSelector` are closed and idempotent, script and data schemes never pass, parent segments never pass a route path, HTTP targets with userinfo never pass, and `on...` attributes never pass.
- `HydrationRoundTripTest` encodes 64 generated snapshots of hostile text, such as `</script>` and the line separators, and checks that each decodes back to its pairs and stays inside its script tag.

When you add a sink, add a context or reuse an existing one, and add it to the fuzz properties.

## Common mistakes

- **Using `validate` as a sanitizer.** `validate` returns `true` or `false`. It does not rewrite the value. Use `sanitizeUrl` or `sanitizeSelector` for output.
- **Using `isSafeUrl` for requests.** A link may be relative or a `mailto:` address, but a request may not. Use `isSafeHttpUrl` for fetch targets.
- **Passing user input to `raw`.** `raw` writes its text without the policy checks, so it is only safe for text the code controls. For hydration data, pass the entries to `Hydration.stateScript`, which escapes the JSON for you, and do not write the state script by hand.
- **Serializing raw records.** Build hydration entries from `snapshot()` or `persistedFields()`, and never from the record's fields directly.
- **Relying on `attrIf` to report a problem.** A rejected attribute is dropped without an error. Test the output.
- **Assuming a redirect is safe because the source is safe.** Every navigation hop is checked, but a route table should also be validated with `Smf.validateRoutes`, so the problem is found before the first request.
- **Adding a sink without a context.** A new attribute that carries a URL or an identifier must use the matching policy, or it will bypass the checks.

## Parser differentials and outbound hosts

A value is only safe when the check and the consumer read the same string. Every context refuses a value with surrounding whitespace or a hidden character, such as a zero-width space, a byte-order mark, a bidirectional override, or a control character. The value is refused rather than trimmed, because parsers disagree about which of these characters they strip. A value that is checked in one form and used in another is the usual way a validator is bypassed.

Route paths also refuse single and double dot segments, plain or encoded as `%2e`, when they are followed by `/`, `?`, `#`, or the end of the path. A path such as `/.//evil.test` therefore never reaches the router as a protocol-relative target.

An outbound HTTP target must name a public host. A relative path such as `/api/orders` is always accepted, because it resolves against the base address the application configured. An absolute `http` or `https` URL must use a well-formed port (one to five digits, at most 65535) and a public host:

- A dotted IPv4 address must be canonical, with no leading zeros. Loopback, private, link-local, shared, documentation, and multicast ranges are refused.
- A bracketed IPv6 address must be a public literal. The unspecified, loopback, mapped, embedded, unique-local, link-local, and multicast forms are refused, as are addresses with a zone identifier.
- A DNS name must use letters, digits, and inner hyphens. The names `localhost`, `metadata`, and `metadata.google.internal` are refused, and so are the suffixes `.localhost`, `.local`, `.internal`, and `.home.arpa`.
- A host whose last label is numeric is never read as a name. Resolvers accept hexadecimal, octal, and single-integer spellings of an address, so such a host must be a canonical dotted quad. A host with a trailing dot is refused.

Default headers, such as credentials, stay with the origin the client was configured for. When a client has default headers, `HttpResource` sends them only to a target whose origin matches the base address. An absolute target to another origin is refused with `SMF0511: Default headers would leave the origin: <url>`, and a client with no base address refuses every absolute target. A relative path resolves against the base address and is always allowed.

Custom element names must contain a hyphen and must not be one of the reserved SVG or MathML names, so a component host can never mount as a built-in element. An attribute name that begins with `xmlns`, is `xml:base`, or begins with `data-smf-` is refused, so a bound attribute cannot forge a bridge sink, an action, or the state marker.

The state script is read only from `<script type="application/json" data-smf-state="true">`. An element of another type that carries the marker is never parsed as state. The script body also escapes `&`, so it holds no character reference that a consumer could decode into different text.

## Functions and types

| Name | Module | Purpose |
| --- | --- | --- |
| `Security.validate` | `Core.Security` | Returns whether a value passes a context. |
| `Security.inspect` | `Core.Security` | Returns the full validation result with every failure. |
| `Security.isSafeUrl` | `Core.Security` | Checks a value as a link URL. |
| `Security.sanitizeUrl` | `Core.Security` | Returns the trimmed URL, or `"about:blank"` when unsafe. |
| `Security.isSafeRoutePath` | `Core.Security` | Checks a route path or redirect target. |
| `Security.isSafeHttpUrl` | `Core.Security` | Checks an outbound request target. |
| `Security.isSafeComponentSelector` | `Core.Security` | Checks a component host tag. |
| `Security.sanitizeSelector` | `Core.Security` | Returns the tag, or `"smf-host"` when unsafe. |
| `Security.isSafeHostAttr` | `Core.Security` | Checks an attribute name and its value together. |
| `Security.schema` | `Core.Security` | Builds a validator from a list of rules. |
| `Security.check` | `Core.Security` | Builds one coded rule from a selector and predicate. |
| `Smf.inspectSecurity` | root facade | Facade entry point for `Security.inspect`. |
| `Hydration.stateScript` | `Web.Hydration` | Renders the escaped state script tag. |
| `Hydration.encodeSnapshot` | `Web.Hydration` | Serializes signal entries as deterministic JSON. |
| `Template.attrIf` | `Web.Template` | Sets an attribute only when it passes the policy. |

## Next steps

- [Routing](routing.md) for how route paths, redirects, and guards are checked during navigation.
- [Templates](templates.md) for the attribute helpers and defer block IDs.
- [Attributes](attributes.md) for the `@redact` and `@persist` attributes and `StateSnapshot`.
- [Performance](performance.md) for the isolated runtimes that keep server requests apart.
