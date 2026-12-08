---
type: module
path: "@root/tools/Smf/Command.pudu"
fidelity: Active
grammar: "[[grammar/pudu]]"
tags: [module]
aliases: [Smf.Command]
---

# Smf.Command

## Purpose

the commands smf accepts, their names, usage, and the help text built from them

## Interface

### Signatures

```pudu
export type Command = New | Generate | Check | Format | Lint | Test | Verify | Version | Doctor | Explain | Help
export type CommandSpec = { label: Str, aliases: Array[Str], usage: Str, summary: Str }
export const COMMANDS: Map[Command, CommandSpec]
export const COMMAND_ORDER: Array[Command]
export fn commandSpec(command: Command) -> CommandSpec
export fn resolve(word: Str) -> Option[Command]
export fn usage(command: Command) -> Str
export fn overview() -> Str
```

## Algorithm

`Command` is a closed sum of the eleven commands: New, Generate, Check, Format, Lint, Test, Verify, Version, Doctor, Explain, and Help. `explain` takes one error code, with the alias `e`, and its help line describes the code. `COMMANDS` gives each a `CommandSpec` with its label, aliases, usage text, and summary. `COMMAND_ORDER` fixes the order help lists them. `resolve` maps a typed label or alias to its command.

`usage` builds the usage line of one command from the program name, its label, and its usage text. `overview` builds the full help text: every command label padded to a fixed column with its summary, followed by the schematics with their aliases. `commandSpec` falls back to the help spec for a command with no row.

## Negative Logic (Prohibited Paths)

- Never list a command in help that `resolve` does not accept.
- Never give two commands the same label or alias.

## Grill Log

- **Q:** Why do help and resolution read one spec table?
  **A:** The word a user types and the text shown to them come from one record, so the help never lists a name the parser refuses.
- **Q:** Why does the formatter command use the label fmt with an alias of format?
  **A:** `fmt` matches the compiler's own command name, and `format` is accepted as the long form.
- **Q:** Why do commands accept aliases at all?
  **A:** Short words serve the commands run most often, such as `g` for generate, and each alias resolves to exactly one command. The suite checks that no word is shared.

## Related

- [[src/tools/Smf]] — dispatches each command and prints its help.
- [[src/tools/Smf/Blueprint]] — lists the schematics in the overview.
- [[src/tools/Smf/Explain]] — the text the `explain` command prints.
- [[src/tools/_MOC]] — the command line and repository tools catalogue.

## Referenced by
[[src/tools/SmfTest]]
[[src/tools/_MOC]]
[[src/tools/Smf]]
