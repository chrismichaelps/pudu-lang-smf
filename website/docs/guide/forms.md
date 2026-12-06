---
title: Signal Forms
description: Schema-driven reactive forms backed by signals and PuduLangValidator.
---

<div class="smf-banner">
  <span class="smf-banner-kicker">Application Architecture</span>
  <h1>Signal Forms</h1>
  <p class="smf-banner-lead">Bind typed form models to reactive signals and validate every field declaratively with @chrismichaelps/pudu-lang-validator.</p>
</div>

## Schema-Driven Validation

`PuduLangSmf.Forms.SignalForm` (`@unstable("signal-forms")`) pairs a `WritableSignal[T]` model with a `PuduLangValidator.Validator[T]` rule set.

```pudu
let emailRule = Rule.build(TextRules.emailAddress(TextRules.notEmpty(Rule.ruleFor("email", |u: Signup| u.email))))
let rules = Validator.add(Validator.create(), emailRule)
let signupForm = Smf.form(modelSig, rules)
```

## Reactive Field State

`SignalForm` tracks per-field `touched`, `dirty`, `valid`, and error messages reactively, allowing components to render accessible inline feedback and disable submission until the entire model passes validation.

## Related Guides

<div class="smf-grid">
  <a class="smf-card" href="signals.html">
    <span class="smf-card-title">Signals &amp; Reactivity</span>
    <span class="smf-card-desc">Bind form state to WritableSignal and ModelSignal primitives.</span>
  </a>
  <a class="smf-card" href="attributes.html">
    <span class="smf-card-title">State Attributes &amp; Derives</span>
    <span class="smf-card-desc">Annotate form models with @state_key and @redact.</span>
  </a>
  <a class="smf-card" href="../api/PuduLangSmf/Forms/SignalForm.html">
    <span class="smf-card-title">API: Forms.SignalForm</span>
    <span class="smf-card-desc">Full reference for SignalForm and FieldState.</span>
  </a>
</div>
