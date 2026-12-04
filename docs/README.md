# The documents of widgets

What the [README](../README.md) of the repository leaves out, which says only what the component is and where it stands in NovaTrail. How to build and run the component, and anything else of the kind, is added here as it comes, or in a document of its own that this list names.

- [architecture.md](architecture.md) — the component: what it does and does not do, its data and links, what is still to decide, and its design as decided.
- [decisions.md](decisions.md) — the decision log: what was decided, why, and what was rejected.
- [sources.md](sources.md) — the records of the facts no run checks that the documents rest on, each with its address, the date read and a quote.
- [measurements.md](measurements.md) — the results of the repository's measurements: the Claude Code sessions of each epic at its archive, the state graphs of the kind `cells` on every operation with its limits of states and of work and those of `line`, the frames of its canvas, against the prototype and on a phone's stand-in, and the steps and time of the local `just ci`.
- [RUN.md](../RUN.md) — the work plan, in epics; the bodies of done tasks are in the epic archives, in Russian: [epic E1](plan/E1.md), [epic E2](plan/E2.md), [epic E3](plan/E3.md), [epic E4](plan/E4.md), [epic E5](plan/E5.md).
- `run/` — the plan's other tables: [the epics for later](../run/EPICS.md), [the open questions](../run/QUESTIONS.md), [the technical debt](../run/DEBT.md) and [the tasks outside an epic](../run/TASKS.md).

## Build and check

Open the repository in VS Code and choose "Reopen in Container": the container has Node, just and every other tool the checks need, and the npm packages install themselves from `package-lock.json` on the first recipe that needs them.

- `just ci` — the five checks CI runs on a pull request: formatting, lint and types; the package's build, the tests with their coverage, and the package checked from its archive, installed in a fresh folder, and the tests in Chromium — the test host's scenarios, spec's conformance tests and each widget kind's bundle played on every scene vector —; the same tests in WebKit and Firefox, on a sample of the vectors; the advisories of what the package ships with; the licenses of every package, and that `widget-protocol/` is spec's. The tests in the browsers run side by side, once formatting and types have passed. Run it before a pull request, with `ENGINES` unset, or it refuses to start; the advisories, the licenses and the first install of the packages need the network.
- `just build` — build the npm package `@altnovatrail/widgets` into `lib/`: the widget kinds' rules and solvers, which a module's build imports.
- `just fmt` — format and fix the code the way the checks want it.
- `just schemas` — write each widget kind's JSON Schema anew from its operations and goals, after a change of them.
- `just widget-protocol`, then `just protocol-types` — after `spec/` moves to another tag: copy the widget protocol of spec's release at that tag into `widget-protocol/`, once its signature is verified, and write the shell's TypeScript types of its messages anew. Needs `gh` and the network.
- `just bundle` — build each widget kind's bundle into `dist/<kind>.html`: the whole widget as one HTML file, speaking spec's widget protocol, its script and look inline, which a host serves under a Content Security Policy that names both by their digests.
- `ENGINES=firefox just ci-engines` — the tests in the browsers in the engines named, by commas: `chromium`, `webkit`, `firefox`.
- `just author` — open a widget kind's bundle on the author's page, the test host with a form, at http://127.0.0.1:8040/ by default: pick a scene vector, the mode, the theme, the language, the motion and the width — a phone's, 390 CSS px, among them —, and play it as a learner.
- `just look <folder> [--phone] [vector…]` — take screenshots of the `cells` drawing on every scene vector, or on those named, at a phone's width with `--phone`, from both places of its eye and turned off the place above by a drag, in Chromium, WebKit and Firefox, light and dark, with frames of a fold and of the eye's move between its places, into the folder, with an `index.md` listing them.
- `just compare-prototype <folder>` — compare a fold's frames on the table with the prototype's, pixel by pixel in Chromium, after a change of how the sheet is drawn on the table: it fails where a frame differs past its limit.
- `just frame-time` — measure how long the `cells` canvas takes to draw a frame, at rest, in a fold and in the eye's move, from both places on sheets up to 26 × 26, on the phone's stand-in, after a change of the drawing: ten minutes or so, never part of `just ci`.
- `just graphs` — measure how long the state graphs of `cells`, or with `just graphs 5 line` of `line`, take in Node and in the three browsers' engines, Chromium also slowed down as a phone's stand-in, after a change of a kind's rules or the search: a few minutes, never part of `just ci`.
- `just release-files v0.2.0 ""` — build the files of a release into `dist/` as the release builds them, the second argument the previous release's `withdrawn-bundles.json` or empty: the package's archive at that version, checked from the archive itself, each kind's bundle with its bundle's file, which names its protocol version and the digests of its CSP, and its handles, the list of withdrawn bundles, `LICENSE` and `SHA256SUMS`, whose sums it prints.
- `just -f spec/justfile docs-check-repo` — the documents.
- `just --list` — every recipe, with what it does.

## Release

Nobody tags by hand: a tag pushed by hand stops every release after it. Once CI passes on a push to `main` that changes what a release is built from — the `paths` of [.github/workflows/release.yml](../.github/workflows/release.yml) —, the release workflow, NovaTrail's shared one, works out the next number of `RELEASE_LINE`, builds the files with `just release-files`, signs each one and publishes the release with its tag; the button "Run workflow" of the workflow on `main` does the same for a commit whose CI passed. Every pull request tries it and publishes nothing. A file of a release enters another repository only once `just -f spec/justfile release-verify widgets <tag> <file>` has accepted it.

- **npm.** The release publishes the same archive to npm as `@altnovatrail/widgets`, by trusted publishing, with no token. npm takes a trusted publisher only for a package it already holds, so the first version is published by hand: download the first release's archive with its `.sigstore.json`, check it by `release-verify`, then from an empty folder `npm publish ./altnovatrail-widgets-<number>.tgz --access public` and `npm trust github @altnovatrail/widgets --file release.yml --repository altnovatrail/widgets --allow-publish`. Then `npm-package` in the workflow names the package on every event, not on a pull request alone.
- **Withdrawing a bundle.** A bundle that harms learners is withdrawn by an entry at the end of [release/withdrawn-bundles.json](../release/withdrawn-bundles.json) — the kind, the kind's version, the digest `sha256:<hex>` of the bundle as its release published it, after `release-verify` has accepted that file, and the reason — in a pull request; the next release carries it to `modules`. An entry is never changed or taken out.

The working rules, for people and coding agents alike, are in [CLAUDE.md](../CLAUDE.md) and [AGENTS.md](../AGENTS.md). The platform's shared vocabulary, formats, contracts and decisions are in [spec](https://github.com/altnovatrail/spec), checked out here as a git submodule: clone this repository with `git clone --recurse-submodules`.
