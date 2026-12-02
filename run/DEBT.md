# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д1 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д15.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д1 | `docs/draft/` — four research and prototype pages in Russian, the repository's starting material; SonarCloud and CodeQL leave them out | the setup of the repository | a session reads a draft as the current design, where the documents and spec say otherwise | T15 of `run/TASKS.md`, put off by the author: not before E4 is done, and only on the author's consent; delete the folder, its line in `docs/README.md` and its exclusions; the pages stay readable in git at commit `503200d` |
| Д6 | The limit of `cells` counts states, not the marks they carry: a sheet of 26 × 26 with a mark on every cell, under folds, stops at the limit after about a second at full speed and four on the stand-in for a phone (measurements 2.2), where the scenes measured with few marks end within one | T18 | a scene whose states carry hundreds of marks enters a module within the limit and makes a hint on a device wait seconds; no scene of the course comes near it | before a class puts a sheet larger than 8 × 8 with marks on most of its cells under moves: a limit of the work — the states times the marks and moves each carries — or the build refusing such a scene, measured by `just graphs` |
| Д7 | The stand-in for a phone is Chromium on the measuring laptop with its processor slowed six times: no device is measured, so the margin is not confirmed, and WebKit on an iPhone is measured only at full speed on the laptop | T18 | a phone slower than the stand-in waits longer than a second for a hint on the largest scenes the limit takes | the author's decision: the same scenes measured on a low-end Android phone and an iPhone, before the first interactive lessons reach learners |
| Д14 | The check of the release that first publishes to npm by trusted publishing: the commit that names `@altnovatrail/widgets` in `.github/workflows/release.yml` on every event is in the release's paths, so its merge gives the next version, whose step "Publish to npm" publishes it. Then: the Release run is green; `npm view @altnovatrail/widgets@<version> dist.attestations.provenance` is there; in a fresh folder `npm init -y && npm install --save-exact --ignore-scripts @altnovatrail/widgets@<version> && just -f /workspaces/widgets/spec/justfile release-verify-npm package-lock.json` accepts the lock — what `modules`' CI will run on its own lock | T27 | a trusted publishing that fails is found only when `modules` asks for a version npm lacks | at the merge of this change: watch the Release run, then check; delete this row |
