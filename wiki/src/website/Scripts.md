---
type: module
path: "@root/website/Scripts.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Scripts]
---

# Scripts

## Purpose

Generates the site script: navigation progress, the sliding section navigation, the search dialog, smooth same-page anchors, and the back-to-top link.

## Interface

### Signatures

```pudu
const OUT: Str
fn doc() -> Js.Expr
fn win() -> Js.Expr
fn rootClasses() -> Js.Expr
fn anyOf(items: Array[Js.Expr]) -> Js.Expr
fn behavior() -> Js.Expr
fn anchorClick() -> Js.Stmt
fn navigationClick() -> Js.Stmt
fn pageShown() -> Js.Stmt
fn searchToggle() -> Js.Stmt
fn searchClick() -> Js.Stmt
fn searchKeys() -> Js.Stmt
fn navigationSlide() -> Js.Stmt
fn backToTop() -> Js.Stmt
fn currentYear() -> Js.Expr
fn mountCurrentYear() -> Js.Stmt
fn listen(target: Js.Expr, event: Str, handler: Str) -> Js.Stmt
fn siteProgram() -> Js.Program
fn main() -> Int
```

## Algorithm

`siteProgram` emits named handlers and then registers them. Same-page anchors scroll into view, using `auto` instead of `smooth` when `prefers-reduced-motion` matches. A click on a same-site link to another page adds `smf-loading` to the root element, and `pageshow` removes it, so history restores also clear the bar. Command or Control with K opens the search dialog, Escape closes it, and the back-to-top link is appended to the contents rail on `DOMContentLoaded`. `mountCurrentYear` runs on `DOMContentLoaded` too, reads the visitor's current year through `currentYear`, and rewrites the year in the `.smf-copy` footer text, which has the shape "© YYYY holder". The server-rendered build year remains the text when scripts are off. `onGroupClick` runs after the group's own toggle has changed its `aria-expanded` state. It reads that state and sets the `smf-nav-forward` class when the group opened, which slides its panel in from the right, or `smf-nav-back` when it closed, which slides the root view in from the left. It clears both classes first and forces a reflow so the animation replays on each click.

## Negative Logic (Prohibited Paths)

- Never start the progress bar for a modified click, a non-primary button, a `_blank` target, a download, or an external origin; `navigationClick` returns early for each.
- Never bypass the reduced-motion check in `behavior`; every scroll reads the preference.
- Never set both slide classes at once; `onGroupClick` removes both before it adds the one that matches the group's state.

## Grill Log

- **Q:** Why pick the slide direction from `aria-expanded` rather than from a stored state?
  **A:** The attribute is the group's own record of open or closed, so the direction always matches what the reader sees. _Rejected:_ a separate module-level flag for the open panel.
- **Q:** Why rewrite the footer year in the browser rather than rely on the build-time year?
  **A:** A static site built once would show the build year forever, so the year is read from the visitor's clock on each load and the server-rendered year stays as the no-script fallback. _Rejected:_ rebuilding the site each new year to refresh the footer.
- **Q:** Why read the reduced-motion query at each scroll rather than once at load?
  **A:** The preference can change while the page is open, and reading it per scroll keeps the behaviour current. _Rejected:_ caching the media query result at startup.

## Referenced by

[[src/website/_MOC]]
