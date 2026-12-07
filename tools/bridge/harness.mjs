// Runs the server-rendered bridge fixture (tools/BridgeFixture.pudu) inside a minimal DOM and
// checks every browser bridge behavior: hydration, text/value sync, delegated actions, deferred
// reveal, incremental hydration gating, and unsafe-key refusal. Exit code is the failure count.

import { execFileSync } from "node:child_process";
import vm from "node:vm";

const VOID = new Set(["input", "br", "img", "meta", "link", "hr"]);
const ENTITIES = { "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#39;": "'" };
const decode = (s) => s.replace(/&(quot|amp|lt|gt|#39);/g, (m) => ENTITIES[m]);

class Node {
  constructor() { this.parentNode = null; this.childNodes = []; this.listeners = []; }
  get children() { return this.childNodes.filter((n) => n instanceof Element); }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
  set textContent(v) { this.replaceChildren(new Text(String(v))); }
  appendChild(n) {
    if (n instanceof Fragment) { for (const c of [...n.childNodes]) this.appendChild(c); return n; }
    if (n.parentNode) n.parentNode.childNodes = n.parentNode.childNodes.filter((c) => c !== n);
    n.parentNode = this; this.childNodes.push(n); return n;
  }
  replaceChildren(...nodes) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    for (const n of nodes) this.appendChild(n);
  }
  contains(n) { for (let cur = n; cur; cur = cur.parentNode) if (cur === this) return true; return false; }
  *descendants() { for (const c of this.children) { yield c; yield* c.descendants(); } }
  querySelectorAll(sel) {
    const scoped = sel.match(/^:scope\s*>\s*(.+)$/);
    if (scoped) return this.children.filter((c) => c.matches(scoped[1]));
    return [...this.descendants()].filter((e) => e.matches(sel));
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  addEventListener(type, fn, opts) {
    const o = typeof opts === "object" && opts ? opts : { capture: opts === true };
    this.listeners.push({ type, fn, once: !!o.once, capture: !!o.capture });
  }
  fire(ev, capturePhase) {
    for (const l of [...this.listeners]) {
      if (l.type !== ev.type || (ev.eventPhase !== 2 && l.capture !== capturePhase)) continue;
      if (l.once) this.listeners = this.listeners.filter((x) => x !== l);
      ev.currentTarget = this;
      l.fn.call(this, ev);
    }
  }
  dispatchEvent(ev) {
    const path = [];
    for (let cur = this.parentNode; cur; cur = cur.parentNode) path.unshift(cur);
    ev.target = this;
    ev.eventPhase = 1;
    for (const n of path) { if (ev.stopped) return true; n.fire(ev, true); }
    ev.eventPhase = 2;
    this.fire(ev, true);
    if (!ev.bubbles) return true;
    ev.eventPhase = 3;
    for (const n of path.reverse()) { if (ev.stopped) return true; n.fire(ev, false); }
    return true;
  }
}

class Text extends Node {
  constructor(t) { super(); this.data = t; }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
  cloneNode() { return new Text(this.data); }
}

class Fragment extends Node {
  cloneNode(deep) { const f = new Fragment(); if (deep) for (const c of this.childNodes) f.appendChild(c.cloneNode(true)); return f; }
}

class Element extends Node {
  constructor(tag) { super(); this.localName = tag; this.attrs = new Map(); this.value = ""; if (tag === "template") this.content = new Fragment(); }
  get tagName() { return this.localName.toUpperCase(); }
  getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  removeAttribute(n) { this.attrs.delete(n); }
  hasAttribute(n) { return this.attrs.has(n); }
  matches(sel) {
    const m = sel.match(/^([a-z0-9-]*)((?:\[[^\]]+\])*)$/i);
    if (!m) throw new Error("harness: unsupported selector " + sel);
    if (m[1] && m[1] !== this.localName) return false;
    for (const [, name, val] of m[2].matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
      if (!this.attrs.has(name)) return false;
      if (val !== undefined && this.attrs.get(name) !== val) return false;
    }
    return true;
  }
  closest(sel) { for (let cur = this; cur instanceof Element; cur = cur.parentNode) if (cur.matches(sel)) return cur; return null; }
  cloneNode(deep) {
    const e = new Element(this.localName);
    for (const [k, v] of this.attrs) e.attrs.set(k, v);
    e.value = this.value;
    if (deep) {
      for (const c of this.childNodes) e.appendChild(c.cloneNode(true));
      if (this.content) e.content = this.content.cloneNode(true);
    }
    return e;
  }
}

class Event {
  constructor(type, init = {}) { this.type = type; this.bubbles = !!init.bubbles; this.stopped = false; }
  stopPropagation() { this.stopped = true; }
  preventDefault() {}
}
class CustomEvent extends Event { constructor(type, init = {}) { super(type, init); this.detail = init.detail; } }

function parse(html, root) {
  const tokens = /<\/([a-z0-9-]+)\s*>|<([a-z0-9-]+)((?:\s+[^\s=>\/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi;
  const scripts = [];
  let cur = root;
  let m;
  while ((m = tokens.exec(html))) {
    if (m[1]) { cur = cur.owner ? cur.owner.parentNode : cur.parentNode; continue; }
    if (m[5]) { cur.appendChild(new Text(decode(m[5]))); continue; }
    const el = new Element(m[2].toLowerCase());
    for (const [, k, v] of m[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) el.attrs.set(k, v === undefined ? "" : decode(v));
    if (el.attrs.has("value")) el.value = el.attrs.get("value");
    cur.appendChild(el);
    if (el.localName === "script") {
      const end = html.indexOf("</script>", tokens.lastIndex);
      el.appendChild(new Text(html.slice(tokens.lastIndex, end)));
      tokens.lastIndex = end + "</script>".length;
      scripts.push(el);
      continue;
    }
    if (VOID.has(el.localName) || m[4]) continue;
    if (el.content) { el.content.owner = el; cur = el.content; } else cur = el;
  }
  return scripts;
}

function boot(html) {
  const document = new Node();
  document.documentElement = document;
  const scripts = parse(html, document);
  const idle = [];
  const observers = [];
  class IntersectionObserver {
    constructor(cb) { this.cb = cb; this.targets = []; observers.push(this); }
    observe(t) { this.targets.push(t); }
    disconnect() { this.targets = []; }
  }
  const warnings = [];
  const ctx = {
    document, Element, Event, CustomEvent, IntersectionObserver, Object, JSON, Number, String,
    console: { warn: (...a) => warnings.push(a.join(" ")), log() {}, error() {} },
    requestIdleCallback: (fn) => idle.push(fn),
    setTimeout: (fn) => idle.push(fn),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const s of scripts) if (!s.hasAttribute("type")) vm.runInContext(s.textContent, ctx);
  const byId = (id) => [...document.descendants()].find((e) => e.getAttribute("id") === id) ?? null;
  const click = (el) => el.dispatchEvent(new CustomEvent("click", { bubbles: true }));
  const flushIdle = () => { while (idle.length) idle.shift()(); };
  const intersect = (el) => { for (const o of observers) if (o.targets.includes(el)) o.cb([{ isIntersecting: true, target: el }]); };
  return { document, smf: ctx.window.__smf, byId, click, flushIdle, intersect, warnings };
}

const html = execFileSync("pudu", ["run", "tools/BridgeFixture.pudu"], { encoding: "utf8" });
const { document, smf, byId, click, flushIdle, intersect, warnings } = boot(html);
const results = [];
const check = (name, ok) => results.push([name, !!ok]);
const box = (id) => [...document.descendants()].find((e) => e.getAttribute("data-smf-defer") === id);
const seen = [];
document.addEventListener("smf:action", (ev) => seen.push(ev.detail.name));

check("hydration syncs text bindings", byId("count-text").textContent === "1");
check("hydration syncs value bindings", byId("name-input").value === "pudu");

check("onAction registers a safe handler", smf.onAction("inc", (c) => c.set("count", String(Number(c.get("count")) + 1))));
check("onAction refuses prototype keys", smf.onAction("__proto__", () => {}) === false);
click(byId("inc"));
check("delegated click runs the action and syncs text", byId("count-text").textContent === "2");
check("actions announce smf:action", seen.includes("inc"));
click(byId("proto"));
check("unsafe action names never dispatch", !seen.includes("__proto__"));

const input = byId("name-input");
input.value = "llama";
input.dispatchEvent(new CustomEvent("input", { bubbles: true }));
check("input binding writes the signal", smf.get("name") === "llama");

const late = box("late");
check("pending block shows its placeholder", byId("late-placeholder") && !byId("inner"));
let innerRuns = 0;
smf.onAction("inner", () => { innerRuns += 1; });
click(byId("late-placeholder"));
check("interaction trigger reveals template content", byId("inner") && late.getAttribute("data-smf-ready") === "true");
check("revealed content syncs existing signals", byId("inner")?.textContent === "2");
check("immediate hydration follows reveal", late.getAttribute("data-smf-hydrated") === "true");
byId("inner") && click(byId("inner"));
check("actions inside a hydrated block run", innerRuns === 1);

let gatedRuns = 0;
smf.onAction("gated", () => { gatedRuns += 1; });
click(byId("gated"));
check("actions inside an unhydrated block are inert", gatedRuns === 0 && !seen.includes("gated"));
smf.hydrate("ssr");
click(byId("gated"));
check("explicit hydrate(id) activates a when-block", gatedRuns === 1);

const lazy = box("lazy");
flushIdle();
check("viewport block waits for intersection", !byId("lazy-content") && lazy.getAttribute("data-smf-ready") === "false");
intersect(lazy);
check("intersection reveals the viewport block", byId("lazy-content") !== null);
check("idle hydration waits for the idle callback", lazy.getAttribute("data-smf-hydrated") === "false");
flushIdle();
check("idle callback hydrates the revealed block", lazy.getAttribute("data-smf-hydrated") === "true");
check("no runtime warnings", warnings.length === 0);

let failed = 0;
for (const [name, ok] of results) {
  if (!ok) failed += 1;
  console.log((ok ? "ok   " : "FAIL ") + name);
}
console.log(`${results.length - failed}/${results.length} bridge checks held`);
process.exit(failed);
