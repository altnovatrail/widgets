# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д29.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д7 | The stand-in for a phone is Chromium on the measuring laptop with its processor slowed six times: no device is measured, so the margin is not confirmed, and WebKit on an iPhone is measured only at full speed on the laptop | T18 | a phone slower than the stand-in waits longer than a second for a hint on the largest scenes the limit takes | the author's decision: the same scenes measured on a low-end Android phone and an iPhone, before the first interactive lessons reach learners |
| Д27 | The engines' test of `cells` "leaves no part of a fold behind once it settles, on a fold over a hole, from above", `drawing/cells/engines.test.ts`, timed out once in WebKit with no state at version 1 after the fold's move, under the load of another session's checks beside `just ci`; it passed when run again, and the cause is not known: a move made before the eye settles above, or WebKit's timers under load | E5, a run of `just ci` after T54 | a red `just ci` for no fault of the change, more likely when two sessions run checks at once | when it fails again, locally or in CI: run it in WebKit in a loop under load and find whether the move is lost or late |
