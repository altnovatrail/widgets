# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д34.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д29 | The width of a card's characters in `drawing/cards/picture.ts`, by which a task's text and a card's words wrap, is reckoned from the container's system faces in the three engines (measurements 8.1); an iPad's and a phone's own faces were not measured | T70 | a line wider on a device than reckoned runs past its card's frame | when the author opens `cards` on an iPad and a phone, at the end of E9 or with `canvas`'s host: measure the classes there, as the page of measurements 7.1 did, and raise a class that passes |
| Д31 | The bar of `cells` lays its words on a row of its own once they are wider than the room beside its buttons, and the widget asks the host for that much more height, so the sheet comes down by a line of words while they show: between the two taps of a rectangle's corners, or the taps of a figure, the second corner lies a line lower than where the first tap found it (R65) | T77 | a learner who taps the first corner and goes for the opposite one at once, on a phone above all, where the words wrap the most, takes a cell of the row above | with a change of the bar's look: a row kept for its words, or the words laid over the canvas; every screenshot and the widget's height change with it |
| Д32 | A scene of `cells` that allows both `polyomino` and `rectangle` gives the learner no gesture for the rectangle: the tap, Shift and Enter and the drag are the figures', and only the handle draws one (R65); the kind reads such a scene and no vector or task has one | T77 | a module's author who writes such a scene gets a rectangle the learner cannot draw | with the first scene that needs both: the kind refuses the pair as it reads the scene, the schema's next minor version, or the rectangle takes a key of its own there |
| Д33 | A tap on a sheet of `cells` only to look at, a scene with no operation such as `grid-56-d2-3`'s, does nothing and says nothing, so a person who taps it cannot tell a sheet to look at from a widget that does not work; the bar could say that the sheet is to look at and the count is the learner's own, in words that name no count | E7 | a learner or an author taps, sees nothing happen and takes the widget for broken | with the next task on the bar of `cells`, or when the author asks for it |
