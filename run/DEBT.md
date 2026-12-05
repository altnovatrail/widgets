# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д31.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д29 | The width of a card's characters in `drawing/cards/picture.ts`, by which a task's text and a card's words wrap, is reckoned from the container's system faces in the three engines (measurements 8.1); an iPad's and a phone's own faces were not measured | T70 | a line wider on a device than reckoned runs past its card's frame | when the author opens `cards` on an iPad and a phone, at the end of E9 or with `canvas`'s host: measure the classes there, as the page of measurements 7.1 did, and raise a class that passes |
| Д30 | After a rectangle of `cells` that does not meet the goal, the solver gives the state no distance: its moves to try leave a rectangle drawn again out, so the graph stays a star within the limits, though drawing again reaches the goal in one move (R64). The bar then says the goal can no longer be reached, and the best path shows nothing | T76 | a learner who drew a trap of `grid-56-d5-1` is told the goal is out of reach | with the canvas of the rectangle: the bar and the showings say «draw again» on a state whose rectangle is drawn where the scene's own state reaches the goal, in the drawing's words, with a test |
