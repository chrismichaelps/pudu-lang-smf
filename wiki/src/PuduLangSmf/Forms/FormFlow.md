---
type: module
path: "@root/src/PuduLangSmf/Forms/FormFlow.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [PuduLangSmf.Forms.FormFlow]
---

# PuduLangSmf.Forms.FormFlow

## Purpose

async checks, server failures, and submission for a SignalForm

## Interface

### Signatures

```pudu
export type SubmitOutcome
export async fn checkAsync[T](form: &SignalForm.SignalForm[T], validator: &Async.AsyncValidator[T]) -> Bool
export fn setServerErrors[T](form: &SignalForm.SignalForm[T], failures: Array[Validation.Failure]) -> ()
export fn serverFailure(property: Str, message: Str) -> Validation.Failure
export fn submit[T](form: &SignalForm.SignalForm[T], action: Mapper[T, Result[(), Array[Validation.Failure]]]) -> SubmitOutcome
```

`SubmitOutcome` has four variants: `Accepted`, `Invalid(Array[Str])`, `Rejected(Array[Str])`, and `Busy`. The arrays hold `"property: message"` text.

## Algorithm

`checkAsync` starts a new generation with `SignalForm.advance`, which discards every check still in flight. It snapshots the model with `Signal.peek`, counts the check in `checking` so `SignalForm.pending` reports it, and awaits the async validator against that snapshot. It then removes the count. The failures are applied to `asyncFailures` only when the stamp is still current through `SignalForm.isCurrent`; otherwise the result is discarded. The function returns `true` when the failures were applied and `false` when they were discarded.

`setServerErrors` replaces `serverFailures`. `serverFailure` builds an error-severity `Validation.Failure` for a property with no code and no state.

`submit` marks the form submitted before any check, so a refused attempt still reveals failures on untouched fields. It returns `Busy` while a check is pending or another submit is running, which also refuses a re-entrant submit made from inside the action. It then clears the server failures from an earlier attempt. When the form has any counted failure, it returns `Invalid` with the `"property: message"` list and does not run the action. Otherwise it sets `submitting`, runs the action on a snapshot of the model, and clears `submitting`. An `Err` applies its failures as server failures and returns `Rejected` with the form's current error list. An `Ok` returns `Accepted`.

The module imports only the Forms layer, the Signals layer, the shared callback aliases, and the validator package. It holds no state of its own; every value lives in the `SignalForm` record.

## Negative Logic (Prohibited Paths)

- Never apply the async failures of a check whose generation is no longer current.
- Never run a submit action while a check is pending or another submit is running.
- Never cancel a caller's await from inside the form; a stale result is refused instead.
- Never import effectful `Std.*` modules; every shipped layer is pure.
- Never violate the layer catalog in `tools/Layers/Catalog.pudu`.

## Grill Log

- **Q:** Why use a generation counter rather than cancelling the task of a stale check?
  **A:** A check is a cold task that the caller awaits, so the form cannot cancel the caller's await. It can refuse a stale answer instead: each check records the generation it started under, and its failures are applied only if that generation is still current when it lands. _Rejected:_ cancelling the task, which the form does not own.
- **Q:** Why does an edit drop the async and server failures of the edited field?
  **A:** Those failures describe a value that no longer exists. Keeping them would show a message about the old value beside the new one. Failures of other fields stay, because their values did not change. _Rejected:_ keeping them until the next check, which leaves a stale message on screen.
- **Q:** Why does submit mark the form submitted before it refuses?
  **A:** After an attempt, views reveal failures on fields the user never touched. A user who presses submit on an empty form should see every required message, not only those for fields already visited. The flag records that an attempt happened, not that it succeeded. _Rejected:_ marking the form submitted only when the attempt is accepted, which would hide the failures of a refused attempt.
- **Q:** Why does Busy refuse a submit rather than queue it?
  **A:** Double submits are a common duplicate-order bug. A queued second submit would run the action again after the first finished, sending the same model twice. Refusing makes the second attempt visible to the caller, who decides whether to retry. _Rejected:_ a queue, which would run the second attempt without the caller's decision.
- **Q:** Why is checkAsync async rather than spawning the check inside the form?
  **A:** The module has no synchronous bridge into tasks. A check spawned inside the form would need an owner for its await and its scope, and the form could not tell when it ended. Making the function async keeps the caller in charge of the await and its scope, while the form's pending count tracks the run. _Rejected:_ a spawn inside the form, which has no synchronous way to join the task.

## Related

- [[src/PuduLangSmf/Forms/SignalForm]] — the form record, generations, failure sources, and the reads these functions build on.
- [[src/PuduLangSmf/Signals/Signal]] — the model and failure signals are `WritableSignal` values.
- [[src/PuduLangSmf/Core/Callback]] — `Mapper` is the type of the submit action.

## Referenced by

[[src/PuduLangSmf/Forms/SignalForm]]
[[src/PuduLangSmf/Forms/_MOC]]
