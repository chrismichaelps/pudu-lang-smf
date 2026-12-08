---
type: module
path: "@root/src/PuduLangSmf/Core/UrlShape.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Core.UrlShape]
---

# PuduLangSmf.Core.UrlShape

## Purpose

pure URL shape checks: invisible characters in raw text, outbound host classes, origins, and custom element names

## Interface

### Signatures

```pudu
export const RESERVED_ELEMENT_NAMES: Set[Str]
export fn isPlain(raw: Str) -> Bool
export fn isPublicTarget(url: Str) -> Bool
export fn originOf(url: Str) -> Option[Str]
export fn isCustomElementName(name: Str) -> Bool
```

## Algorithm

`isPlain` accepts text only when it equals its own trimmed form and holds no hidden character. The hidden set is the C0 controls, DEL, the C1 controls, NBSP, soft hyphen, U+1680, U+180E, U+2000 to U+200F, U+2028 to U+202F, U+205F to U+206F, U+3000, and U+FEFF. `trim` strips NBSP but not U+FEFF, so the hidden check is separate from the trim check.

`isPublicTarget` first accepts any target that starts with `/`, because a relative path resolves against an address the application configured. An absolute target must start with `http://` or `https://` after lowercasing. Its authority is everything up to the first `/`, `?`, or `#`. The authority holds an optional port of one to five digits no greater than 65535, and a bracketed IPv6 literal may carry the port after its closing bracket. A host with more than one colon outside brackets is malformed. The host is then classified in one of three ways:

| Host form | Rule |
| --- | --- |
| Dotted quad | Canonical IPv4 only: four decimal octets in 0 to 255 with no leading zero. Refused in 0/8, 10/8, 127/8, 169.254/16, 172.16/12, 192.168/16, 192.0.0/24, 100.64/10, 198.18/15, and 224 and above. |
| Bracketed IPv6 | Hex digits and colons only, with no zone identifier and no embedded dot. Refused for `::`, `::1`, `::ffff:`, `64:ff9b:`, `fc` and `fd` (unique local), `fe8` to `feb` (link-local), and `ff` (multicast). |
| DNS name | Refused for `localhost`, `metadata`, and `metadata.google.internal`, and for the suffixes `.localhost`, `.local`, `.internal`, and `.home.arpa`. Every label holds letters, digits, and inner hyphens, with at most 63 characters per label and 253 for the whole name. |

A host whose last label is numeric, in decimal or as `0x` hex, is never read as a DNS name. Such a host must be a canonical dotted quad, so `0x7f.1`, `2130706433`, and a host with a trailing dot all fail.

`originOf` returns the lowercased `scheme://authority` of an absolute `http` or `https` URL, and `None` for anything else. `isCustomElementName` requires a lowercase letter first, a hyphen somewhere in the name, characters from `[a-z0-9._-]`, no trailing hyphen, and no member of `RESERVED_ELEMENT_NAMES`.

## Negative Logic (Prohibited Paths)

- Never normalize a hidden character away; a value that holds one is refused, so the checked text is the text that is used.
- Never accept a numeric host that is not a canonical dotted quad.
- Never accept a bracketed IPv6 literal that is unspecified, loopback, mapped, embedded, unique-local, link-local, or multicast.
- Never accept a DNS name in the local or internal namespaces.
- Never accept a custom element name without a hyphen, since a name without one can be a built-in element.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why reject a hidden character instead of stripping it before the check?
  **A:** Parsers disagree on which of these characters they strip or ignore. A value that holds a zero-width space can pass the check as one string and reach a navigation or request parser as another, which is the differential the policy exists to close. Stripping would make the checked string differ from the used string; rejecting keeps them the same. _Rejected:_ normalizing hidden characters, because the normalized form is a second string that the browser or the resolver never sees.
- **Q:** Why must a numeric host be a canonical dotted quad?
  **A:** Resolvers accept hexadecimal, octal, and single-integer spellings of an IPv4 address, so `0x7f000001` and `2130706433` both name the loopback address. A host that a regular expression sees as a name can be read as loopback by the resolver. Accepting only the canonical dotted form means the classifier and the resolver read the same address. _Rejected:_ allowing numeric hosts and classifying them after decoding, which would repeat the resolver's parsing rules inside the check.
- **Q:** Why a host classifier instead of a longer regular expression?
  **A:** The private and reserved IPv4 ranges need arithmetic on octets, such as 172.16 to 172.31 and 100.64 to 100.127, and a regular expression for each range is hard to read and easy to get wrong. A canonical form also needs a check that a number prints back as the text it came from, which a pattern cannot express. _Rejected:_ a single pattern for the whole host, which would be longer than the classifier and would not reject leading zeros.
- **Q:** Why do relative targets pass without a host check?
  **A:** A relative target resolves against an address the application configured, so its host is chosen by the application and not by the user. The check that matters for a relative target is the path rule in `RouteContext` and `HttpTargetContext`, not the host. _Rejected:_ refusing relative targets, which would block every same-origin request the application makes.
- **Q:** Why must a custom element name contain a hyphen?
  **A:** The HTML grammar reserves the built-in element names, and a name with no hyphen can be one of them. A hyphen guarantees the name can only ever name a custom element, so a component host cannot mount as a built-in tag. The reserved list covers the SVG and MathML names that contain a hyphen, which the rule alone would let through. _Rejected:_ a name list alone, which would need updating every time the grammar gains an element.

## Related

- [[src/PuduLangSmf/Core/Security]] — the policy contexts that call `isPlain`, `isPublicTarget`, and `isCustomElementName`.
- [[src/PuduLangSmf/Resource/HttpResource]] — uses `originOf` to keep default headers at the base origin.

## Referenced by

[[src/PuduLangSmf/Core/Security]]
[[src/PuduLangSmf/Core/_MOC]]
[[src/PuduLangSmf/Resource/HttpResource]]
