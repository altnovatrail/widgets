---
paths:
  - "template/**"
  - "scripts/look.ts"
---

# The test host

`template/` is the test host: the page that plays the platform's host as the widget protocol has it, its origins answered by Playwright's routes, the harness the tests in the browsers share, the check of every message a widget sends, the widgets that break the protocol on purpose, and the scenarios. `scripts/look.ts` serves the same page to a person. What it does and why is in [docs/architecture.md](../../docs/architecture.md).

- **The page** in `template/host.ts` is plain JavaScript in a string, run as it is: its CSP names its script and look by their digests and lets an iframe load from the widgets' origin alone, so it compiles no code from text — a test reads the page's `host` by a function of its own, never by `new Function` or `eval` — and never takes `bypassCSP`, which would let a widget navigate out unseen. A change of what the host does comes with its scenario in `template/engines.test.ts` and its case in `template/host.test.ts`.
- **No network.** The routes answer the origins of `template/origins.ts` alone and refuse every other request; a new origin enters there.
- **Conformance.** After each test of a kind's bundle, in the test host's scenarios and each drawing's `engines.test.ts` alike, `conformance` holds every message the widget sent to the protocol's schemas and versions; a misbehaving widget of `template/rogues.ts` is left out. A new rule of versions or answers comes with its case in `template/host.test.ts`.
- **Misbehaving widgets** are documents of `template/rogues.ts`, one script each under a CSP that names it; they break the protocol on purpose and are never a kind.
- **The scenarios** of the handles and a lesson are played on `cells`, a reply sent by `reply` of the harness, as the platform's host sends one: in order, stopping at the first call not done; every state held to what the kind's rules give in Node.
- **The test kind**, `template/dice/`, draws at random and is never released: its bundle is built by `testKind()` of the harness from its folder, its sources are in the drawings' program and under their rules of what a widget may not reach, its rules `kind.ts` under the layer's rules of Biome instead, its `drawing.ts` and `main.ts` out of the coverage, and its show handle rolls the die on purpose, which `conform` names the kind's failure. It holds the seed in the engines; a scenario that needs a kind to break its class takes it, never `cells`.
- **The engines.** Each test file that opens a browser ends in `engines.test.ts`, and a module such files share in `.engines.ts`, which the tests' program type-checks and which is outside the drawings' refusals and the coverage, as a test is; each takes its engines from `engines()` of `template/harness.ts`, by the environment's `ENGINES`: `ci-test` runs them in Chromium, `ci-engines` in WebKit and Firefox, where a drawing plays its sample of scene vectors instead of every one. Vitest's workers run the files at once, and a run splits only by file, so plays that take long are split among files of their own. A wait on the widget is `quiet` or `settled` of the harness, never the clock alone.
- **Checks.** `just ci`; `ENGINES=webkit just ci-engines` narrows the engines of a run, and `ENGINES=chromium node_modules/.bin/vitest run <file>…` runs the files named alone.
