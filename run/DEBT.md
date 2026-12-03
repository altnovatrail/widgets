# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д25.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д6 | The limit of `cells` counts states, not the work each carries: on a sheet of 26 × 26, folds with a number in every cell, paper, whose state holds where each of its 676 cells lies, and figures of six cells, whose first state has 121,136 moves to try, stop at the limit after 3.8 s, 1.8 s and 1.0 s on the stand-in for a phone (measurements 2.3), where the largest scene of every other operation, within the limit or past it, ends within one | T18; E4's measurement of every operation | a scene whose states carry hundreds of marks or places, or have a hundred thousand moves, enters a module within the limit and makes a hint on a device wait seconds; no scene of the course comes near it | before a class puts under moves a sheet larger than 8 × 8 with marks on most of its cells, paper larger than 8 × 8, or figures of five cells or more on a large sheet: a limit of the work — the states times the marks, places and moves each carries — or the build refusing such a scene, measured by `just graphs` |
| Д7 | The stand-in for a phone is Chromium on the measuring laptop with its processor slowed six times: no device is measured, so the margin is not confirmed, and WebKit on an iPhone is measured only at full speed on the laptop | T18 | a phone slower than the stand-in waits longer than a second for a hint on the largest scenes the limit takes | the author's decision: the same scenes measured on a low-end Android phone and an iPhone, before the first interactive lessons reach learners |
| Д23 | R and F, which turn a figure on the canvas of `cells`, are read by the character the key types, `drawing/cells/gesture.ts`: under a Russian layout the browser reports the Cyrillic letter of the same key, and the figure does not turn | T52 | a learner typing in a Russian layout presses R or F as the label says and nothing happens; a figure is still turned by drawing it again | before the first lesson with figures reaches learners: the key read by its place on the keyboard as well, `KeyboardEvent.code`, with a test in the engines |
| Д24 | The tasks' sessions read the drawing's largest modules again and again, a part at a time: `drawing/cells/tablePlay.ts` and `drawing/cells/tableList.ts`, 52 and 57 KB, about 140 times each in E4's window, whose fourteen task subagents ran at 200.8 thousand a call (measurements 1.2). Split each by what it draws or plays — the sheet, the table of numbers, paths, cuts, figures — so a task reads the module of its operation | T43 | each task on the drawing of `cells` carries tens of KB it does not change, where the subagents are about nine tenths of an epic's cost | the first task on `drawing/cells/` after the epic's other tasks on it, or the analysis that В18 calls for |
