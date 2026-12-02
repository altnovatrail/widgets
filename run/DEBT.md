# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д1 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д4.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д1 | `docs/draft/` — four research and prototype pages in Russian, the repository's starting material; SonarCloud and CodeQL leave them out | the setup of the repository | a session reads a draft as the current design, where the documents and spec say otherwise | once every widget kind has its first version: delete the folder, its line in `docs/README.md` and its exclusions |
| Д2 | The generator of the places of a widget's seed, by the module format's section on randomness, and its test against spec's random vectors: `cells` draws nothing at random, so E2 only bans `Math.random` and `crypto` in the layer | the planning of E2 | none while no kind draws; a kind that drew otherwise than by the format would reach states a repeat could not | with the first kind that draws at random — balances, the coins against an adversary |
| Д3 | The first run of the TypeScript checks on a pull request — "TypeScript / lint", "/ test", "/ vuln", "/ licenses", CodeQL's "analyze (javascript-typescript)" and Codecov's report with `codecov/patch` — and the author's step: Codecov connected to the repository, and those six checks required by the ruleset of `main` after the first green run. E2 works on one branch, and a push to it runs no CI | T08 | a check that passes in the container may fail in CI's stages — `ci-lint`, `ci-vuln` and `ci-licenses` run in `toolchain-core`, with no browser; until the checks are required, a red one does not hold a merge; and until the layer has a module, `coverage/lcov.info` is empty, which Codecov may refuse | the pull request of E2's branch: open it, see the six checks green and the report in Codecov, then require them |
