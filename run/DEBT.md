# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д35.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д29 | The width of a card's characters in `drawing/cards/picture.ts`, by which a task's text and a card's words wrap, is reckoned from the container's system faces in the three engines (measurements 8.1); an iPad's and a phone's own faces were not measured | T70 | a line wider on a device than reckoned runs past its card's frame | when the author opens `cards` on an iPad and a phone, at the end of E9 or with `canvas`'s host: measure the classes there, as the page of measurements 7.1 did, and raise a class that passes |
| Д32 | A scene of `cells` that allows both `polyomino` and `rectangle` gives the learner no gesture for the rectangle: the tap, Shift and Enter and the drag are the figures', and only the handle draws one (R65); the kind reads such a scene and no vector or task has one | T77 | a module's author who writes such a scene gets a rectangle the learner cannot draw | with the first scene that needs both: the kind refuses the pair as it reads the scene, the schema's next minor version, or the rectangle takes a key of its own there |
| Д34 | The solver's bar says the distance by what the key asks, `distanceLine` of `drawing/solver.ts`, with no words for a key read off the scene, `parts` or `value`: on a scene of `line` whose goal `pattern` no move can meet — a row only to look at, a number with no box —, it says the goal cannot be reached, though the key is proven (R68) | T84 | a tutor or an author reads "unreachable" beside a scene with a key; shown on the author's page and in a lesson once the panel of things is drawn, wherever a step or the tutor asks the distance | with the handles of `line` for patterns and the lesson on the test host: words for a key read off the scene, in English and Russian, or no line of distance where no move meets it |
