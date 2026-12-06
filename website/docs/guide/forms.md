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
let emailRule = Rule.notEmpty(Rule.ruleFor("email", fn(u: &Signup) -> Str { u.email }))
let rules = Validator.create([emailRule])
let signupForm = Smf.form(modelSig, rules)
```

## Reactive Field State

`SignalForm` tracks per-field `touched`, `dirty`, `valid`, and error messages reactively, allowing components to render accessible inline feedback and disable submission until the entire model passes validation.
