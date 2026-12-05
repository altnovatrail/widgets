# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д35.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д29 | The width of a card's characters in `drawing/cards/picture.ts`, by which a task's text and a card's words wrap, is reckoned from the container's system faces in the three engines (measurements 8.1); an iPad's and a phone's own faces were not measured | T70 | a line wider on a device than reckoned runs past its card's frame | T82, the author's step: the page is ready — `just type-page <file>` writes it, a private page of claude.ai serves it to a device, `just author` at `/type` (measurements 8.2); the author opens it on an iPad, an Android phone and an iPhone and sends each table; then the devices' columns of measurements 8.2, and a class that passes raised in `picture.ts` with its test |
