---
title: Pudu State Management Foundation
description: Signals, hierarchical dependency injection, components, routing, resources, stores, and typed forms for Pudu applications.
_layout: landing
---

<section class="smf-home-banner">
<div class="smf-home-mark" aria-hidden="true"></div>
<div class="smf-home-copy">
<h1 class="smf-home-title">Pudu State Management</h1>
<p class="smf-home-lead">Signals, injectors, and server rendering in one foundation for Pudu applications</p>
</div>
</section>

<section class="smf-home-pillars">
<div>
<h2>Signal graph</h2>
<p>Writable signals, computed values, and effects form one dependency graph, so a write reaches only the values and effects that read it.</p>
<p>Each injector owns its own reactive runtime, so state on the server never leaks from one request to another.</p>
</div>
<div>
<h2>Service layers</h2>
<p>Hierarchical injectors and service layers build services in dependency order and tear them down in reverse.</p>
<p>A layer checks its whole dependency graph before anything is built, so a missing or cyclic service fails early.</p>
</div>
<div>
<h2>Safe rendering</h2>
<p>Typed builders produce HTML, CSS, and scripts with escaping built in, so no page is assembled from raw strings.</p>
<p>One set of validators checks URLs, route paths, attributes, and HTTP targets wherever they are used.</p>
</div>
</section>

<section class="smf-home-shelf">
<div class="smf-home-shelf-head"><h2>Featured guides</h2><a href="guide/essentials.html">View all guides</a></div>
<div class="smf-home-cards smf-reveal">
<a class="smf-home-note" href="guide/signals.html"><strong>Signals</strong><span>Writable signals, computed values, and effects.</span></a>
<a class="smf-home-note" href="guide/components.html"><strong>Components</strong><span>Host injectors, content slots, and lifecycle hooks.</span></a>
<a class="smf-home-note" href="guide/di.html"><strong>Dependency injection</strong><span>Hierarchical injectors with ordered teardown.</span></a>
<a class="smf-home-note" href="guide/routing.html"><strong>Routing</strong><span>Routes with guards, resolvers, and parameters.</span></a>
<a class="smf-home-note" href="guide/forms.html"><strong>Signal forms</strong><span>A model signal bound to a validation schema.</span></a>
<a class="smf-home-note" href="guide/rendering.html"><strong>Rendering</strong><span>Server rendering with a safe state snapshot.</span></a>
</div>
</section>

<section class="smf-home-shelf">
<div class="smf-home-shelf-head"><h2>Guides</h2><a href="reference/index.html">View the reference</a></div>
<div class="smf-home-cards smf-reveal">
<a class="smf-home-note" href="guide/installation.html"><strong>Installation</strong><span>Add the package and create your first environment.</span></a>
<a class="smf-home-note" href="guide/essentials.html"><strong>Essentials</strong><span>A guided tour that builds one feature end to end.</span></a>
<a class="smf-home-note" href="guide/testing.html"><strong>Testing with TestBed</strong><span>Isolated injectors, provider overrides, and deterministic effect flushing.</span></a>
<a class="smf-home-note" href="guide/security.html"><strong>Security</strong><span>The checks every URL, route path, HTTP target, and attribute passes.</span></a>
<a class="smf-home-note" href="guide/performance.html"><strong>Performance</strong><span>How reads, writes, batching, and route activation affect cost.</span></a>
<a class="smf-home-note" href="guide/ecosystem.html"><strong>Ecosystem packages</strong><span>The Pudu packages SMF builds on for validation, logging, and HTTP.</span></a>
</div>
</section>

<section class="smf-home-links">
<a class="smf-home-link" href="https://www.pudu-lang.org/" rel="external noopener"><span class="smf-home-link-icon"><img src="public/banners/logo.svg" alt="" width="64" height="64"></span><strong>Pudu</strong><span>The Pudu language website</span></a>
<a class="smf-home-link" href="https://github.com/chrismichaelps/pudu-lang-smf" rel="external noopener"><span class="smf-home-link-icon is-github" aria-hidden="true"></span><strong>GitHub</strong><span>Source, issues, and releases for SMF</span></a>
</section>
