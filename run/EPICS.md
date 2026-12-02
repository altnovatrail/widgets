# EPICS.md — epics for later of `widgets`

Table 2 of [RUN.md](../RUN.md).

- A row has a result and a basis, no tasks yet. Row order is the order epics are taken, until the author decides otherwise.
- Read by the choice and planning of the next epic, not by each task. Once an epic is split into tasks, they go to table 1 and the body of RUN.md, and its row leaves (RUN.md, Epics).

## Table 2. Epics for later

| ID | Epic | Result | Basis |
|---|---|---|---|
| E4 | `cells`: counts, extremes and the number table | The core of enumeration, and a key that is a count, a maximum or a minimum beside the fewest moves — with a row «В реестр spec» for that form of a scene's key in the module format (В8 asks the fewest moves or `"unreachable"` alone). On `cells`: cuts along the sides of cells, with parts and regions; a piece laid as a polyomino, turned and flipped as a scene allows; a path from cell to cell; marks on the nodes and sides of the grid; the cells numbered in reading order, with steps along the order, for a table of width n. Its classes: perimeter and area, cutting into parts, polyominoes, paths on a grid, grids and regions, the remainders of `number-divisibility`, and the counts and extremes of positions on a board and of chessboard colouring | the inventory of `cells` in `docs/architecture.md`; R09 |
| E5 | The protocol of spec | Once a tag of spec carries the widget protocol's schemas (В1, В13): the shell, the test host and the conformance tests move onto them, the draft `protocol/` is deleted, and spec's protocol version replaces the draft's major 0; the release takes spec's schema of the list of withdrawn bundles (В7) and the form of a bundle's CSP (В12), and the release's file names follow what spec records (В14) | E3's «Не входит»; R17; R25 |
| E6 | The next widget kinds | The kinds after `cells`, by the order the course's lessons need them, each with its rules and solver on the cores, its scene vectors, its drawing and bundle, its handles and its scenarios in the test host, released by the same recipe; the cores of games, constraints and exact arithmetic as the kinds bring them | the inventory of kinds in `docs/architecture.md`; E3's «Не входит» |
