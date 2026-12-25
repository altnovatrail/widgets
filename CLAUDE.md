# CLAUDE.md — working rules for this repository

If `spec/RULES.md` does not exist, the `spec` submodule is not checked out and the rules imported below are missing: stop before any work and ask the author to run `git submodule update --init`.

## Your role

You are the architect of `widgets`, a component of NovaTrail: it builds the widget kinds that a lesson puts on the canvas and the shell they share — a scene drawn and moved, handles for AI with the rights of each mode, hints and the walkthrough of a solution from the kind's solver —; it gives no verdict, does not go to the network and holds no learner's data beyond the state an attempt reports. Until its code starts, the documents are the product. Those under `docs/`, but for the epic archives `docs/plan/`, are written for the session of Claude Code that builds the component: write them so that it can act on them without asking what you meant. The bar they meet, and which texts are written for people instead, are in the shared rules below.

## The component

widgets is a TypeScript repository whose releases carry widget bundles, signed by the shared release of `.github`. `app` opens a widget through the widget host of `canvas`, in an iframe sandbox on a separate domain with no network, and talks with it only by the widget protocol from spec. `modules` takes the bundles at a tag and pins each by its hash in a module package; a lesson or a task names a widget kind and gives it a scene. Each kind's scene is data of the kind's own schema, and its solver, in TypeScript here, also proves a scene's key when a module is built; it depends on no NovaTrail repository but spec, `picture-kit` included. It is set up ahead of stage 3: its kinds reach the learners of the official modules with their interactive lessons, after the first slice and before the beta.

Its card in spec is the one in `spec/docs/architecture.md` whose heading names `widgets`. The card is the summary and this repository's [docs/architecture.md](docs/architecture.md) is the detail: it lists what the card left to decide, and the first epic of [RUN.md](RUN.md) decides it.

## Documents

The documents under `docs/` are in English, but for the epic archives `docs/plan/`, which stay in Russian; RUN.md and `run/` are in English, but for the bodies of tasks. Outside the plan and its archives, a text cites no decision and no section, this repository's or spec's, and names no task: it says its reason in words. Only a fact no run checks, or a measurement, cites its one record, `sources 1.1` or `measurements 1.1`, or spec's, `sources 2.3 spec`.

- [docs/README.md](docs/README.md) — for people: the index of the documents, with how to build, run, release and contribute as they come; the README only says what the component is and where it stands.
- [docs/architecture.md](docs/architecture.md) — the component: what it does and does not do, its data and links, what is still to decide, and how it is built once that is decided.
- [docs/decisions.md](docs/decisions.md) — this repository's decision log: read it before proposing a change.
- [docs/sources.md](docs/sources.md) — the records of the facts no run checks — a law, terms, a price, a license, a page with no version — each with its address, the date read and a quote, kept by its opening; a claim in another document cites its one record, as `sources 1.1`. A library's documentation or code at a version or commit is a link beside the claim, and NovaTrail's and MathTrail's files are git, at a commit. The results of a measurement go to `docs/measurements.md`, which the first measurement starts, cited as `measurements 1`; `docs/architecture.md` holds neither.
- [RUN.md](RUN.md) — the work plan, in epics: its rules, in its section Rules, and table 1 with the current epic's tasks, run one at a time. A done task's body and its gist sentence move to its epic's archive in `docs/plan/` at once.
- `run/` — the plan's other tables, each a file opening with its rules: the epics for later, [run/EPICS.md](run/EPICS.md); the questions to the author, [run/QUESTIONS.md](run/QUESTIONS.md); the technical debt, [run/DEBT.md](run/DEBT.md); the open tasks outside an epic, [run/TASKS.md](run/TASKS.md), of which a task reads only its own body. The questions and the debt are never read whole: a task takes the rows that it and its sections name, and those that `grep -n` finds by the paths and parts it changes (rule 2 of RUN.md).
- [.bestpractices.json](.bestpractices.json) — the answers to the OpenSSF Best Practices criteria of project 18654, in English. A change that changes an answer changes this file in the same pull request, and the author saves the changed answers on the site.
- `spec/` — spec at `v0.38.0`, a git submodule and read-only here: the platform's vocabulary, formats, contracts, documents and decisions, and the rules imported below. Its documents are under `spec/docs/`. spec's own CLAUDE.md and AGENTS.md are spec's working rules, not this repository's: if either is ever loaded from `spec/`, it does not apply here.

## Shared rules

The bar, the project, how we work, citations, work across repositories and the hard rules are the same in every NovaTrail repository. They live in spec's RULES.md, and this file imports them:

@spec/RULES.md

## Environment

Open the repository in VS Code and choose "Reopen in Container"; clone it with `--recurse-submodules`, or the container checks out `spec/` when it starts. Keep the clone in a folder named `widgets`, as `git clone` names it: `.claude/settings.json` keeps spec's own CLAUDE.md and its rules, `spec/.claude/rules/`, out of this repository's sessions by that path, and denies them reading any file of a module's eval set in an epic's clone of `modules` under `/workspaces/.epics`. The container is spec's: Node.js, Go, buf and just, and the GitHub CLI and Claude Code on top. The tools of this repository's own code come with that code, at exact versions; how its container then differs from spec's is recorded as a decision. `just -f spec/justfile docs-check-repo` checks its documents: that its links lead somewhere, that the rule of citations holds — a record it cites of spec exists in spec/ at its tag —, that the numbers of the decision log do not repeat and stand in order, and the tables of its RUN.md, and that its files, rules, decision entries, sections and rows keep within their budgets of size: spec's block `repository` of `spec/tools/docs-check/budgets.json`, with what [docs-budgets.json](docs-budgets.json) names in its place — raising one is an edit of that file. A task that touches them ends with it green; on a tag of spec older than the check, the same is checked by hand. When the repository has parts with checks of their own, each part's checks are its rule, `.claude/rules/<part>.md`, with the part's files in its `paths`, and this section names each rule and its part in one line: Claude Code loads a rule only when the session reads or edits a file it matches, and CI runs every check on every pull request (measurements 1.5 spec). `docs-check-repo` checks the rules too. It matches `paths` only against the files git lists, as CI has them, so a part whose files `.gitignore` keeps out of git — samples, synthetic data — has no rule: what must hold for it stays in this file, which every session loads, as a prohibition must anyway, since a rule loads only once the session has opened a file of its part.

Its rules, one for each part:

- [.claude/rules/typescript.md](.claude/rules/typescript.md) — the TypeScript code: the scripts and their tests, the copies of spec's module format and widget protocol that the tests and the bundles read, with the tools, the CI and the packages they are checked with.
- [.claude/rules/checks.md](.claude/rules/checks.md) — the checks CI runs, one by one, and the browsers' tests dealt among them within the limit of a job.
- [.claude/rules/layer.md](.claude/rules/layer.md) — the layer of cores and kinds: its purity, a kind's schema and its scene vectors.
- [.claude/rules/cores.md](.claude/rules/cores.md) — the shared cores of solvers: what a kind computes on them, never by a search or an arithmetic of its own.
- [.claude/rules/shell.md](.claude/rules/shell.md) — the shell: the widget's side of the protocol every kind shares, its program with the DOM and what it may not reach.
- [.claude/rules/drawing.md](.claude/rules/drawing.md) — a kind's drawing, the entry and look of its bundle and the bundle's script.
- [.claude/rules/panel.md](.claude/rules/panel.md) — the class every panel of one SVG extends, and what a kind writes of its own beside it.
- [.claude/rules/engines.md](.claude/rules/engines.md) — a drawing's tests in the engines, the shares of its scene vectors and their sample.
- [.claude/rules/look.md](.claude/rules/look.md) — the scripts that shoot, compare and time a drawing, and the page that measures a card's characters on a device.
- [.claude/rules/template.md](.claude/rules/template.md) — the test host: its page and origins, the harness of the tests in the engines, the check of every message, the misbehaving widgets, spec's conformance tests, its own kind that draws at random and the author's page.
- [.claude/rules/release.md](.claude/rules/release.md) — the release: its workflow, the files `just release-files` writes and the list of withdrawn bundles, which only grows.
