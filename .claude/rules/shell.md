---
paths:
  - "shell/**"
  - "tsconfig.shell.json"
---

# The shell

`shell/` is the widget's side of the protocol that every kind shares: the channel, the reading of each message by the protocol's schemas, the state with its version and history, the seed, the handles with the rights of their classes, a lesson's steps laid by `view` with what the solver computes where the learner is, and the interface a kind is written against. What it does and why is in [docs/architecture.md](../../docs/architecture.md).

- **Its program.** `tsconfig.shell.json` type-checks the shell's sources with the DOM and never Node; `shell/boundary.check.ts` fails `tsc` if the program ever sees Node, or if the browser's window and port stop fitting the channel's types. The tests are in the program of `tsconfig.node.json`, so a module a test imports names no type of the DOM: the window, the port and the drawing are the shell's own interfaces, which the browser's objects fit.
- **What it may not reach.** Biome's `noRestrictedGlobals` over the shell's sources in `biome.json`: the network, navigation, storage, a window past the port, the global objects that hold them — `window`, `self`, `globalThis`, `document` —, code compiled from text, workers, `crypto` and Node. `scripts/purity.test.ts` holds a sample of each; a new refusal comes with its sample. The same override covers the drawings, `drawing/**`, so a refusal added here holds there too.
- **The schemas on the device.** `shell/schema.ts` reads the keywords of JSON Schema the protocol's schemas use and throws, when built, on any other: a schema that needs a new keyword teaches it first, with its case in `shell/schema.test.ts`, which holds the reader to Ajv on every example of `protocol/examples/` and on messages one change away from each. No validator runs on the device.
- **Nothing throws.** A message is checked as JSON, then by the envelope, then by its method's definition; a request that fails gets an error of JSON-RPC, a notification that fails is dropped, and the kind's code that throws fails the widget with `failed`. A new message comes with a test of what it answers and what it drops.
- **Handles.** `shell/handles.json` is the text of the shell's handles, which its code imports; it keeps `cores/handles.schema.json` and the conventions of the format's schemas, by `shell/handles.test.ts`. A show handle is written in a module named `show.ts`, which reaches no core of solvers through any import: `scripts/show-imports.ts` holds it in `ci-test`, and a new core is named a solver or none in that script. The hand gives the solver's answers to a handle of the class `solve` alone. A call refused leaves nothing: a change of how a call runs comes with its case in `shell/shell.test.ts`, a cell of the table of rights among them.
- **Lessons.** `shell/lesson.ts` reads a segment at `init` — every scene, every step's moves, and the graph of each scene with a goal by the search core — and gives the drawing the step and the solver's answers at each state; a change of what a view lays or computes comes with its case in `shell/lesson.test.ts`, and of how a view acts on the state, the history or a reply, in `shell/shell.test.ts`.
- **The kinds.** `shell/shell.test.ts` names every folder of `kinds/` with its kind and plays each kind's vectors through the shell with the clock, `Math.random` and `crypto` made to throw: a new kind enters its table.
- **Checks.** `just ci`; the tests are `shell/*.test.ts`, in `ci-test`, with the coverage of the shell's sources.
