# Security

Report a vulnerability through a private
[security advisory](https://github.com/chrismichaelps/pudu-lang-smf/security/advisories/new). Do not
open a public issue. Expect a first answer within a week.

## In scope

- State or signal values leaking across isolated `Injector` / `Epoch.Runtime` instances during concurrent SSR rendering.
- Unescaped user text injected into SSR hydration payloads, HTML templates, or DevTools inspector output.
- Route guards or hierarchical DI resolution modifiers (`SkipSelf`, `SelfOnly`, `HostOnly`) being bypassed.
- Client bridge scripts mutating DOM nodes outside `data-smf-*` boundaries.

## Out of scope

- Markup a caller deliberately passes through `Std.Html.Build` `.raw`, which is an explicit escape hatch.
- Unvalidated external URLs passed into `HttpResource` without application-level URL allowlisting.
