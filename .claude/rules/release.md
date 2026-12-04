---
paths:
  - "release/**"
  - "scripts/release.ts"
  - "scripts/release.test.ts"
  - ".github/workflows/release.yml"
---

# The release

A release of widgets is `.github`'s shared `release.yml`, which `.github/workflows/release.yml` calls at the release of `.github` that `ci.yml` pins. How it is built is in [docs/architecture.md](../../docs/architecture.md), and how a release comes out and what the author does by hand in [docs/README.md](../../docs/README.md).

- **Nobody tags by hand.** A run after a green CI on `main`, or the button on `main`, works out the next number of `RELEASE_LINE`, creates the tag with the release, signs every file and publishes; a tag pushed by hand stops every release after it. Every pull request tries the release, publishing nothing.
- **A new line.** `RELEASE_LINE` rises in the change that gives the bundles another version of the widget protocol or brings a new kind of file into the release, so that within a line the bundles speak one version and every release has the same kinds of files. A new widget kind brings files of the kinds a release has, and raises nothing.
- **The files** are what `just release-files <version> <previous list>`, `scripts/release.ts`, writes into `dist/` on the commit's tree alone, in the stage `toolchain-core`, with no git, no `spec/` and no token: the package's archive at the release's number, checked from that very archive; each kind's bundle `<kind>.html`, its bundle's file `<kind>.bundle.json` by the widget protocol's schema, and its handles `<kind>.handles.json`, by the protocol's schema of a handles file; `withdrawn-bundles.json`; `LICENSE`; `SHA256SUMS`. A new file, or a new folder or file that a release file is built from, joins the `paths` of `.github/workflows/release.yml` in the same change, or a change of it gives no release.
- **The list of withdrawn bundles.** `release/withdrawn-bundles.json` holds every withdrawal this repository has made, oldest first, by the widget protocol's schema of the list, `widget-protocol/schemas/withdrawn-bundles.schema.json`: an entry is only ever added, at the end, and never changed or taken out. The shared release hands the recipe the previous release's list, checked by spec's `release-verify`, and the recipe refuses a tree's list that does not begin with it as it is.
- **Checks.** `scripts/release.test.ts`, in `ci-test`, holds the reading of a list to the protocol's schema by Ajv on each sample and on the protocol's examples, each bundle's file to its schema and to the bundle's digest, and builds a whole release into a temporary folder; `scripts/bundle.test.ts` holds the file's hash sources to the bundle's own script and look and to its CSP. `just release-files v<line>.0 ""`, `<line>` the `RELEASE_LINE` of `.github/workflows/release.yml`, tries a release locally; it ends with the sums it wrote.
