# EPICS.md — epics for later of `widgets`

Table 2 of [RUN.md](../RUN.md).

- A row has a result and a basis, no tasks yet. Row order is the order epics are taken, until the author decides otherwise.
- Read by the choice and planning of the next epic, not by each task. Once an epic is split into tasks, they go to table 1 and the body of RUN.md, and its row leaves (RUN.md, Epics).

## Table 2. Epics for later

| ID | Epic | Result | Basis |
|---|---|---|---|
| E2 | The layer of `cells` | The repository's TypeScript set up: Node from the container, TypeScript and the test runner at exact versions in `package.json`, the TypeScript job of CI with coverage to Codecov, the part's rule in `.claude/rules/`, how the container differs from spec's recorded as a decision. The kind `cells` — a sheet of cells painted, cut, folded and walked — without its drawing: the core of search over states and what else of the five cores it needs, its scene schema, rules, goal and solver with its limit of states, in exact arithmetic, a random draw only from the places of the widget's seed; its scene vectors in `kinds/cells/vectors/` and their schema, passed in CI; a check that the layer reads no DOM, clock, `Math.random` or `crypto`; the npm package `@altnovatrail/widgets` built, not yet released | R02, R03; the card of `widgets` in spec; the prototype's solver of folds in `docs/draft/`; needs nothing of the widget protocol, so it goes first |
| E3 | The shell, the test host and the first release | The shell's side of the protocol: the port, the messages, the state's version, parts, the seed, a lesson's views by `view` with what the widget computes there; the shell's handles and its check of a handle's class, the CI check that a `show` handle imports no solver. The drawing of `cells`, its own handles and their file, from the author's prototype. The test host in `template/` with its scenarios on Chromium, WebKit and Firefox. The first release by the shared release of `.github`: the bundle of `cells`, the package's archive and its npm publication, the handles' file, and `withdrawn-bundles.json`, told it has no list before it | R01, R04, R05, R06; spec's order of repositories, which puts the shell and the first kinds ahead of spec's epic E5; the protocol's schemas — В10 |
