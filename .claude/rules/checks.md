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

- **The checks.** `just ci` runs the fourteen checks CI runs. Five are jobs of `.github`'s shared `typescript.yml`: `ci-lint` — Biome, with the layer's rules, and `tsc` of each program; `ci-test` — the package's build, Vitest in Node with the layer's coverage, the package's check, the browsers' tests in Chromium but for the shares of the scene vectors and the walks of the lessons; `ci-engines` — the browsers' tests in WebKit but for the shares and grade 1's lessons; `ci-vuln` — advisories of what the package ships with; `ci-licenses` — spec's `licenses-check-repo` with `licenses.json`'s exceptions, `release-verify-npm`, and `widget-protocol/` held to `spec/`. Nine are of the input `checks` that `.github/workflows/ci.yml` gives the shared `typescript.yml`, the checks "TypeScript / <check>" by their names: `ci-lessons` — the walks of the lessons, `template/<lesson>.engines.test.ts`, in Chromium; `ci-webkit-lessons` and `ci-firefox-lessons` — those of grade 1, with no digit at the name's end, in WebKit and in Firefox; `ci-cells-vectors` — the shares of `cells` in Chromium; `ci-vectors` and `ci-vectors-even` — the other shares in Chromium, numbered odd and even; `ci-webkit-vectors` — the shares in WebKit; `ci-firefox` — the browsers' tests in Firefox but for the shares and grade 1's lessons; `ci-firefox-vectors` — the shares in Firefox. Only the eleven with the browsers run in the stage `toolchain`; only `ci-licenses` reads `spec/`.
- **The limit of a job.** The shared checks cancel a job at their limit of time, so the browsers' tests are dealt among the eleven checks, each in one engine, the shares and walks of the lessons apart from the other tests in each. One that nears three quarters of the limit is cut again by its files, the next grade's lessons first — a recipe more and its entry in the matrix of `browsers` —, never by dropping an engine or raising the workers; `scripts/checks.test.ts` holds that each recipe is a check CI runs, that `just ci` runs it, and that every file of the browsers' tests is run in each engine by one check alone.
