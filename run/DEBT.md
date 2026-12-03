# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д1 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д23.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д1 | `docs/draft/` — four research and prototype pages in Russian, the repository's starting material; SonarCloud and CodeQL leave them out | the setup of the repository | a session reads a draft as the current design, where the documents and spec say otherwise | T15 of epic E5, at the author's word; delete the folder, its line in `docs/README.md` and its exclusions; the pages stay readable in git at commit `503200d` |
| Д6 | The limit of `cells` counts states, not the work each carries: on a sheet of 26 × 26, folds with a number in every cell, paper, whose state holds where each of its 676 cells lies, and figures of six cells, whose first state has 121,136 moves to try, stop at the limit after 3.8 s, 1.8 s and 1.0 s on the stand-in for a phone (measurements 2.3), where the largest scene of every other operation, within the limit or past it, ends within one | T18; E4's measurement of every operation | a scene whose states carry hundreds of marks or places, or have a hundred thousand moves, enters a module within the limit and makes a hint on a device wait seconds; no scene of the course comes near it | before a class puts under moves a sheet larger than 8 × 8 with marks on most of its cells, paper larger than 8 × 8, or figures of five cells or more on a large sheet: a limit of the work — the states times the marks, places and moves each carries — or the build refusing such a scene, measured by `just graphs` |
| Д7 | The stand-in for a phone is Chromium on the measuring laptop with its processor slowed six times: no device is measured, so the margin is not confirmed, and WebKit on an iPhone is measured only at full speed on the laptop | T18 | a phone slower than the stand-in waits longer than a second for a hint on the largest scenes the limit takes | the author's decision: the same scenes measured on a low-end Android phone and an iPhone, before the first interactive lessons reach learners |
| Д19 | The key of `par-56-d2-2` — which counts of moves bring the knight back to its cell — is a set of numbers, not the fewest moves, a count, a maximum or a minimum, so no key of the cores says it | T31 | the scene of `par-56-d2-2` stays without a goal, and its verdict on the handwriting sheet | when a class of another kind asks a set of numbers too, or the author asks for it: a key of its own form, or the question turned into one the cores answer — the knight back on its cell after an odd count of moves, `"unreachable"` once the state keeps the parity of the moves made, a choice of the task that brings goals to the pieces |
| Д22 | In a scene that lays figures beside paint, a figure cannot be laid from the keyboard: Enter on a free cell paints it, where alone it would add the cell to the figure drawn; a pointer lays it by a drag | T40 | a learner on a keyboard or a screen reader cannot lay a figure in such a scene; no task of the course has one yet | E5, or before a class puts paint and figures in one scene: a key of its own that adds the cell to the figure drawn |
