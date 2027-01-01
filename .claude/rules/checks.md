---
paths:
  - "justfile"
  - ".github/workflows/ci.yml"
  - "scripts/checks.test.ts"
  - "vitest.config.ts"
  - "drawing/**/*engines.test.ts"
  - "template/**/*engines.test.ts"
  - "scripts/**/*engines.test.ts"
---

# The checks CI runs, and how the browsers' tests are dealt among them

The code's own rule is [typescript.md](typescript.md).

- **The checks.** `just ci` runs the thirty-two checks CI runs. Five are jobs of `.github`'s shared `typescript.yml`: `ci-lint` — Biome, with the layer's rules, and `tsc` of each program; `ci-test` — the package's build, Vitest in Node with the layer's coverage, the package's check, the test host's tests, spec's conformance tests among them, and the scripts' in Chromium; `ci-engines` — the browsers' tests in WebKit but for the shares and the lessons; `ci-vuln` — advisories of what the package ships with; `ci-licenses` — spec's `licenses-check-repo` with `licenses.json`'s exceptions, `release-verify-npm`, and `widget-protocol/` held to `spec/`. Twenty-seven are of the input `checks` that `.github/workflows/ci.yml` gives the shared `typescript.yml`, the checks "TypeScript / <check>" by their names: `ci-drawings` and `ci-drawings-2` — the drawings' tests in Chromium but for the shares, the kinds from a to c and from d to z; `ci-vectors` and its `-2` to `-8` — the shares in Chromium, the file of its number of every kind each; `ci-lessons` and its `-2` to `-4` — the walks of the lessons, `template/<name>.engines.test.ts`, in Chromium, a quarter of the files each, dealt by Vitest's `--shard`; `ci-webkit-lessons` and `ci-firefox-lessons` with their `-2` to `-4` — the same in WebKit and in Firefox; `ci-webkit-vectors` and `ci-firefox-vectors` with their `-2` — the shares there, numbered odd and even; `ci-firefox` — the browsers' tests in Firefox but for the shares and the lessons. By hand `just lessons`, `just webkit-lessons` and `just firefox-lessons` run an engine's four parts side by side, and `just vectors`, `just webkit-vectors` and `just firefox-vectors` its shares, one check after the other. Only the twenty-nine with the browsers run in the stage `toolchain`; only `ci-licenses` reads `spec/`.
- **The limit of a job.** The shared checks cancel a job at their limit of time, so the browsers' tests are dealt among the twenty-nine checks, each in one engine, the shares and walks of the lessons apart from the other tests in each. One past half of the limit on `main` is cut again by its files before a grade more comes, which adds as much as half to a check's time — a recipe more and its name in the input `checks`; for Chromium's shares a file more of every kind too, for the lessons a part more, the count raised in each part's `--shard` —, never by dropping an engine or raising the workers; `scripts/checks.test.ts` holds that each recipe is a check CI runs, that `just ci` runs it, that every kind with scene vectors has a share for each of Chromium's checks of them, and, dealing the files as Vitest does, that every one of the browsers' tests is run in each engine by one check alone: none left out of every part, none in two.
