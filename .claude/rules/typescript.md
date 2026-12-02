---
paths:
  - "cores/**"
  - "kinds/**"
  - "protocol/**"
  - "shell/**"
  - "scripts/**"
  - "format/**"
  - "template/**"
  - "biome/**"
  - "justfile"
  - "package.json"
  - "package-lock.json"
  - "licenses.json"
  - ".npmrc"
  - "tsconfig*.json"
  - "biome.json"
  - "vitest.config.ts"
  - ".github/**"
  - ".devcontainer/**"
---

# The TypeScript code, its checks and the purity of the layer

The code is TypeScript in the root: the layer — the cores of solvers in `cores/`, each kind's rules and solver in `kinds/<kind>/`, its scene vectors in `kinds/<kind>/vectors/` — and the repository's tools and their tests in `scripts/`; spec's vectors of the generator in `format/`; the protocol's draft, `protocol/`, the shell, `shell/`, the drawings, `drawing/`, and the test host, `template/`, each with a rule of its own. Tests sit beside the code, `*.test.ts`. How it is built is in [docs/architecture.md](../../docs/architecture.md).

- **The checks.** `just ci` runs the five checks CI runs, each a job of `.github`'s shared `typescript.yml`: `ci-lint` — Biome, with the layer's rules, and `tsc` of each program; `ci-test` — the package's build, Vitest in Node with the coverage of the layer, the package's check, the browsers' tests in Chromium; `ci-engines` — in WebKit and Firefox; `ci-vuln` — the advisories of what the package ships with; `ci-licenses` — spec's `licenses-check-repo` with the exceptions of `licenses.json`, and `release-verify-npm`. Only `ci-test` and `ci-engines` run in the stage `toolchain`, with the browsers; only `ci-licenses` reads `spec/`. `ci-vuln`, `ci-licenses` and the first install need the network. A task that touches this part ends with `just ci` green; `just fmt` formats.
- **The purity of the layer.** The layer's sources give the same output for the same input, in Node at a module's build and in the learner's browser, with no dependency at run time. Three things hold it, and a change to one keeps the others: the program `tsconfig.layer.json` has the ES library alone, no DOM and no types of Node, and `cores/boundary.check.ts` fails `tsc` if it ever sees either, and the program is composite, so `tsc` refuses a file the layer imports from outside `cores/` and `kinds/`; Biome's `noRestrictedGlobals` in the override of `biome.json` refuses the clock, timers, `crypto`, `globalThis`, the DOM's and Node's globals, `Intl`, `Function` and the collector's `WeakRef` and `FinalizationRegistry`; the plugin `biome/layer.grit` refuses `Math.random`, `Math` by any other way, the members of `Math` that each engine approximates and the operators `**` and `**=`, `import.meta`, members that read the locale, an import that is not `./` or `../` or that reaches `node_modules`, a test or a type check, and `import()`. A pattern of the plugin is a node of Biome's syntax tree, a snippet at most inside it, so that it matches `?.` too. The tests and `*.check.ts` are outside them. `scripts/purity.test.ts` holds each refusal and each allowance, the program's among them: a new rule comes with its samples there. A program with the DOM is never this one widened.
- **A kind's schema** is assembled from its registry of operations and goals — for `cells`, `kinds/cells/schema.ts` — and kept as `kinds/<kind>/<kind>.schema.json`, which Biome leaves as written: `just schemas` writes it anew after a change of an operation, a goal or the sheet, and `ci-test` fails while it differs. The kind reads a scene by code of its own, with no validator at run time; the tests hold that code to the schema with Ajv, and the schema to the conventions of the module format's schemas.
- **Scene vectors** are files of JSON in `kinds/<kind>/vectors/`, by the schema `cores/vector.schema.json`; `kinds/vectors.test.ts` passes every kind's in `ci-test`, by its rules, its solver and its schema, and a new kind enters its table with its vectors. A new operation or goal comes with vectors of its cases; `just schemas` leaves them out, and `just ci` runs them on the written schema.
- **The package** `@altnovatrail/widgets` is the layer's program built by `just build`, `tsconfig.build.json`, into `lib/`, which git ignores, and it depends on nothing. Its entry points repeat the folders — `./package.json`, `./cores/kind`, `./cores/key`, `./cores/search`, `./cores/random`, `./cores/vector.schema.json`, and for each kind `./kinds/<kind>`, the kind under its own name and its `limit`, `./kinds/<kind>/<kind>.schema.json` and `./kinds/<kind>/vectors/*` —, so a new kind adds its three to `package.json`; a new core that a module's build calls adds its own, in `scripts/package.ts` too. `ci-test` builds it before the tests, and the test of `scripts/package.ts` checks it: the manifest, the files `npm pack` takes, and the archive installed offline in a fresh folder outside the repository, where the script's copy imports each entry point by name and proves every vector, and `tsc` type-checks a consumer against the installed declarations. That script imports nothing but Node's modules, the package by its name alone, since its copy runs where only the archive is.
- **`format/`**, never edited by hand, is what `just random-vectors` copies from spec's verified release file after each move of `spec/`: `ci-test` has no `spec/`.
- **Tests.** Code comes with its tests, and the merge waits for `codecov/patch`, at least 90% of the changed lines covered (`.github/codecov.yml`); the coverage counts the layer, `shell/`, `scripts/`, `drawing/` and `template/`.
- **Versions and licenses.** Every tool is an npm package at the exact version `package-lock.json` pins, run from `node_modules/.bin`, and every version in the lock, transitive too, at least three days old when it is installed. `.npmrc` keeps versions exact and runs no install script. A new dependency needs a license spec's list allows; a tool that never ships may carry another only as an exception in `licenses.json` and in its decision, as `lightningcss` does.
- **The container** is spec's template for the kind `typescript`, unchanged: a move to a new tag of spec takes it anew. Its browsers serve `just graphs` and the engines' tests.
