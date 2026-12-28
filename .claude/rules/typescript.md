---
paths:
  - "cores/**"
  - "kinds/**"
  - "widget-protocol/**"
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

# The TypeScript code and its checks

The code is TypeScript in the root: the layer — the cores of solvers in `cores/`, each kind's rules and solver in `kinds/<kind>/`, its scene vectors in `kinds/<kind>/vectors/` — and the repository's tools and their tests in `scripts/`; spec's copies, `format/` and `widget-protocol/`, which `just random-vectors` and `just widget-protocol` copy from its verified release after each move of `spec/`, never by hand, as `ci-test` has no `spec/`; the layer, the shell, `shell/`, the drawings, `drawing/`, and the test host, `template/`, each with a rule of its own besides this one. Tests sit beside the code, `*.test.ts`. How it is built is in [docs/architecture.md](../../docs/architecture.md).

- **The checks.** `just ci` runs the thirty-two checks CI runs; what each runs, and what to do when one nears its limit of time, is the rule [checks.md](checks.md). A task that touches the code runs `just ci` before review, then the tests its fixes touch; `just fmt` formats.
- **The package** `@altnovatrail/widgets` is the layer's program built by `just build`, `tsconfig.build.json`, into `lib/`, which git ignores, and it depends on nothing. Its entry points repeat the folders — `./package.json`, `./cores/kind`, `./cores/key`, `./cores/search`, `./cores/enumerate`, `./cores/random`, `./cores/vector.schema.json`, and for each kind `./kinds/<kind>`, the kind under its own name and its limits, `./kinds/<kind>/parts`, its function `parts`, `./kinds/<kind>/<kind>.schema.json`, `./kinds/<kind>/<kind>.handles.json` and `./kinds/<kind>/vectors/*` —, so a new kind adds its five to `package.json`; a new core that a module's build calls adds its own, in `scripts/package.ts` too. `ci-test` builds it before the tests, and the test of `scripts/package.ts` checks it from its archive, installed offline in a fresh folder outside the repository: the manifest, the files `npm pack` takes, each entry point imported by name, every vector proved, a consumer type-checked against the declarations. That script imports nothing but Node's modules, the package by its name alone, since its copy runs where only the archive is.
- **Tests.** Code comes with its tests, and the merge waits for `codecov/patch`, at least 90% of the changed lines covered (`.github/codecov.yml`); the coverage counts the layer, `shell/`, `scripts/`, `drawing/` and `template/`.
- **A test over every vector** of a kind — one, or a table's test, that reads the kind's folder of vectors, calls `vectorsWithStart`, `vectorsOf` or `playEveryVector`, or goes over a collection read so — sets a limit of time of its own of a minute at least: `{ timeout: 60_000 }` before its body, or the number after it, a number or a name the module gives one. Its time grows with the kind's vectors, and on a busy host it passes Vitest's default of five seconds long before a quiet one shows it. `scripts/vector-limits.test.ts` holds it by the sources of the tests and their fixtures, in `ci-test` and in every run of the tests in Node; a test that only looks one vector up is none.
- **Versions and licenses.** Every tool is an npm package at the exact version `package-lock.json` pins, run from `node_modules/.bin`, and every version in the lock, transitive too, at least three days old when it is installed. `.npmrc` keeps versions exact and runs no install script. A new dependency needs a license spec's list allows; a tool that never ships may carry another only as an exception in `licenses.json` and in its decision, as `lightningcss` does.
- **The container** is spec's template for the kind `typescript`, unchanged: a move to a new tag of spec takes it anew. Its browsers serve `just graphs`, `just constraints`, `just games` and the engines' tests.
