# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д29.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д7 | The stand-in for a phone is Chromium on the measuring laptop with its processor slowed six times: no device is measured, so the margin is not confirmed, and WebKit on an iPhone is measured only at full speed on the laptop | T18 | a phone slower than the stand-in waits longer than a second for a hint on the largest scenes the limit takes | the author's decision: the same scenes measured on a low-end Android phone and an iPhone, before the first interactive lessons reach learners |
| Д25 | The eye of `cells` takes its first place from the canvas's first width, `firstPosition` and `#place` of `drawing/cells/tableEye.ts`, and keeps it at every later width: a host that lays the iframe at a provisional width first — the browser's default 300 CSS px, or grown in by an animation — sets the place by that width. The test host lays the iframe at its width before the document loads; the platform's host of `canvas` is not built yet | T50 | on a phone a sheet of 4 to 6 a side opens on the table with cells under 24 CSS px, as before, until the learner presses the switch | when `canvas`'s widget host lays the iframe: confirm it sets the width before the widget's document loads, or take the place again at a width that changes before the learner's first touch, with a test in the engines |
| Д26 | The limit of work counts a state after the kind lists its moves, and a scene is read before any count: figures of six cells on 26 × 26 read and list their first state's 121,136 moves before they stop past the limit, 1.3 to 1.6 s on the stand-in for a phone (measurements 2.4) | T54 | none on a device while only scenes a module's build proved reach one: such a scene is refused at the build, in Node; a build of many such scenes is slower | when a device computes the graph of a scene no build proved, or a kind lists far more moves from one state: a count of a state's moves, or its work, that the kind gives before it lists them, and a reading that stops past the limit |
| Д27 | The engines' test of `cells` "leaves no part of a fold behind once it settles, on a fold over a hole, from above", `drawing/cells/engines.test.ts`, timed out once in WebKit with no state at version 1 after the fold's move, under the load of another session's checks beside `just ci`; it passed when run again, and the cause is not known: a move made before the eye settles above, or WebKit's timers under load | E5, a run of `just ci` after T54 | a red `just ci` for no fault of the change, more likely when two sessions run checks at once | when it fails again, locally or in CI: run it in WebKit in a loop under load and find whether the move is lost or late |
