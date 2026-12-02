---
paths:
  - "protocol/**"
  - "scripts/protocol-types*.ts"
---

# The draft of the widget protocol

`protocol/` is this repository's draft of the widget protocol's messages, which the shell and the test host are built on until a tag of spec carries the protocol's schemas; then a task of its own moves them to spec's and deletes the folder. What each file holds is in [docs/architecture.md](../../docs/architecture.md).

- **A change of a schema** in `protocol/schemas/` keeps the conventions of the module format's schemas, which `scripts/schema-conventions.ts` checks, and raises the version in the `$id` of every schema, the four alike: while the major version is 0 each minor one is a protocol of its own. A new message is a definition under `$defs` that the root of its side takes in `oneOf`.
- **Examples.** Each message the root of a schema takes has its file, `protocol/examples/<schema>/<definition>.json`: messages it takes and messages it refuses, each with a description and, for a refused one, the error a validator gives, `<keyword> at <JSON Pointer>`, which must be among Ajv's errors against the message's definition. A new rule of a message comes with an example that breaks it.
- **The types.** `protocol/messages.ts` is written, never edited: `just protocol-types` writes it anew from the schemas by `scripts/protocol-types.ts`, and `ci-test` fails while it differs. The script types only the keywords the schemas use and throws on any other: a schema that needs a new keyword teaches the script first, with its test in `scripts/protocol-types.test.ts`. `protocol/messages.check.ts`, type-checked and never run, holds the types to messages the schemas take and refuse.
- **For spec.** The draft goes to spec by the row В1 of `run/QUESTIONS.md`: a change of what a message carries changes that row too, where it names the message.
- **Checks.** `just ci`; the tests are `protocol/protocol.test.ts`, in `ci-test`.
