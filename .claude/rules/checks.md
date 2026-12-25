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

- **The checks.** `just ci` runs the twenty checks CI runs. Five are jobs of `.github`'s shared `typescript.yml`: `ci-lint` — Biome, with the layer's rules, and `tsc` of each program; `ci-test` — the package's build, Vitest in Node with the layer's coverage, the package's check, the browsers' tests in Chromium but for the shares of the scene vectors and the walks of the lessons; `ci-engines` — the browsers' tests in WebKit but for the shares and the lessons; `ci-vuln` — advisories of what the package ships with; `ci-licenses` — spec's `licenses-check-repo` with `licenses.json`'s exceptions, `release-verify-npm`, and `widget-protocol/` held to `spec/`. Fifteen are of the input `checks` that `.github/workflows/ci.yml` gives the shared `typescript.yml`, the checks "TypeScript / <check>" by their names: `ci-lessons`, `ci-lessons-2` and `ci-lessons-3` — the walks of the lessons, `template/<lesson>.engines.test.ts`, in Chromium, a third of the files each, dealt by Vitest's `--shard`; `ci-webkit-lessons` and `ci-firefox-lessons` with their `-2` and `-3` — the same in WebKit and in Firefox, but for spec's cases, `template/cases.engines.test.ts`, which `ci-engines` and `ci-firefox` run there; `ci-cells-vectors` — the shares of `cells` in Chromium; `ci-vectors` and `ci-vectors-even` — the other shares in Chromium, numbered odd and even; `ci-webkit-vectors` — the shares in WebKit; `ci-firefox` — the browsers' tests in Firefox but for the shares and the lessons; `ci-firefox-vectors` — the shares in Firefox. By hand `just lessons`, `just webkit-lessons` and `just firefox-lessons` run an engine's three parts side by side. Only the seventeen with the browsers run in the stage `toolchain`; only `ci-licenses` reads `spec/`.
- **The limit of a job.** The shared checks cancel a job at their limit of time, so the browsers' tests are dealt among the seventeen checks, each in one engine, the shares and walks of the lessons apart from the other tests in each. One that nears three quarters of the limit is cut again by its files — a recipe more and its name in the input `checks`; for the lessons, a part more, the count raised in each part's `--shard` —, never by dropping an engine or raising the workers; `scripts/checks.test.ts` holds that each recipe is a check CI runs, that `just ci` runs it, and, dealing the files as Vitest does, that every one of the browsers' tests is run in each engine by one check alone: none left out of every part, none in two.
