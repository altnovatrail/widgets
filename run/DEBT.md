# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д1 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д6.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д1 | `docs/draft/` — four research and prototype pages in Russian, the repository's starting material; SonarCloud and CodeQL leave them out | the setup of the repository | a session reads a draft as the current design, where the documents and spec say otherwise | once every widget kind has its first version: delete the folder, its line in `docs/README.md` and its exclusions |
| Д2 | The generator of the places of a widget's seed, by the module format's section on randomness, and its test against spec's random vectors: `cells` draws nothing at random, so E2 only bans `Math.random` and `crypto` in the layer | the planning of E2 | none while no kind draws; a kind that drew otherwise than by the format would reach states a repeat could not | with the first kind that draws at random — balances, the coins against an adversary |
| Д3 | The first run of the TypeScript checks on a pull request — "TypeScript / lint", "/ test", "/ vuln", "/ licenses", CodeQL's "analyze (javascript-typescript)" and Codecov's report with `codecov/patch` — and the author's step: Codecov connected to the repository, and those six checks required by the ruleset of `main` after the first green run. E2 works on one branch, and a push to it runs no CI | T08 | a check that passes in the container may fail in CI's stages — `ci-lint`, `ci-vuln` and `ci-licenses` run in `toolchain-core`, with no browser; until the checks are required, a red one does not hold a merge; and until the layer has a module, `coverage/lcov.info` is empty, which Codecov may refuse | the pull request of E2's branch: open it, see the six checks green and the report in Codecov, then require them |
| Д4 | The speed of the moves of `cells` on a device: each move reads the marks of its state anew and writes them again, so a whole graph of folds on a sheet of 8 × 8, within the limit, takes about 2.3 s in Node on a laptop, and a graph past the limit up to about a second (measurements 2.1) | T11 | a hint or a walkthrough on a scene with a large sheet waits seconds on a phone; the course's scenes, 4 × 4, take milliseconds | with the shell and the test host of E3, measured in the engines of the conformance tests: speed the moves up, or lower the limit, before a lesson puts a sheet larger than 6 × 6 under folds |
| Д5 | A goal of `cells` reads only the sheet and the state, never the scene's operations, so the kind takes a scene whose goal names a piece the scene does not allow — `{"step_on": …}` with only a `knight` — and proves its key `unreachable` with no error; a state reported from outside with that piece's member may still meet it | T12 | an author's typo in a goal ships a task whose key is "cannot be reached" | when a goal first needs the scene's operations, or before E3's first lesson of pieces: give a goal's `read` the operations the scene chose — a change of `kinds/cells/operation.ts` and `kinds/cells/kind.ts`, the next major version if any scene relies on it — and refuse such a scene |
