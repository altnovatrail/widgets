# widgets's own recipes: the package's build, and the checks CI runs, one job each, in a new
# container of a stage of .devcontainer/Dockerfile, as the runner's user, with HOME=/tmp and with CI
# from the step's environment: the five .github's typescript.yml runs — ci-test and ci-engines in
# toolchain, and ci-lint, ci-vuln and ci-licenses in toolchain-core, which start no browser — and
# the twenty-seven .github/workflows/ci.yml names in its input checks, in toolchain: ci-drawings and
# ci-drawings-2, ci-firefox, the shares of the scene vectors — ci-vectors with its -2 to -8,
# ci-webkit-vectors and ci-firefox-vectors with their -2 —, and the lessons in four parts an engine,
# ci-lessons, ci-webkit-lessons and ci-firefox-lessons with their -2 to -4. The tests in the
# browsers — the test host's, the lessons' and the drawings' — drive the engines by Playwright, from
# toolchain's browsers, each recipe in the one engine it sets as ENGINES, which template/harness.ts
# reads, so that no job plays more than the shared checks' limit of time lets it: in each engine the
# plays of the scene vectors, the shares, and the walks of the lessons stand apart from the other
# tests, which are WebKit's ci-engines, Firefox's ci-firefox and, in Chromium, ci-drawings, its -2
# and ci-test, which has the test host's beside Node's. Only ci-licenses reads spec/: it runs spec's recipes
# licenses-check-repo and release-verify-npm, and the licenses job alone gets the submodule. The
# code and its tests read nothing of spec/ — the generator's vectors they read from format/, which
# random-vectors copies from spec's release —, and the documents are checked by spec's own recipe,
# just -f spec/justfile docs-check-repo.

set shell := ["bash", "-euo", "pipefail", "-c"]

# The tools are the packages package-lock.json pins, run from where npm ci puts them: nothing is
# fetched on the fly.
bin := "node_modules/.bin"

# Run the thirty-two checks CI runs, before a pull request: ci-lint first, which fails the most often
# and at once, then the twenty-nine with the browsers, their outputs interleaved, then the two that
# read the lock file. It refuses to start while the environment names ENGINES: each check with the
# browsers runs in its own engine whatever that names, and would refuse another only after ci-lint.
ci: _every-engine ci-lint _browsers ci-vuln ci-licenses

[private]
_every-engine:
    @if [[ -n "${ENGINES:-}" ]]; then echo "just ci runs every engine: unset ENGINES ($ENGINES) first" >&2; exit 1; fi

# A check with the browsers runs in its one engine: it refuses an ENGINES of the environment that
# names another, rather than run its own with no word to who asked for those.
[private]
_engine name:
    @if [[ "${ENGINES:-{{ name }}}" != "{{ name }}" ]]; then echo "this check runs in {{ name }} alone: unset ENGINES ($ENGINES) first, or give it to vitest run itself" >&2; exit 1; fi

# The checks with the browsers, Chromium's beside the other engines': their tests wait on the
# widget's frames more than they work, so the machine runs the two rows in the time of the slower.
[parallel]
[private]
_browsers: _chromium _beyond

# Each row one check after the other, where CI runs the twenty-nine side by side, a runner each: the
# tests' waits are bounded, and twice the browsers at once would pass them on a loaded machine. The
# four parts of an engine's lessons alone run at once, as each takes a quarter of the machine.
[private]
_chromium: ci-test ci-drawings ci-drawings-2 lessons vectors

[private]
_beyond: ci-engines webkit-lessons webkit-vectors ci-firefox firefox-lessons firefox-vectors

# Fail on code Biome would format or flag — the layer's sources by the rules of the layer too, in
# biome.json and biome/layer.grit, and the shell's and the drawings' by their own — and on a type
# error in any program: the layer of cores and kinds, which sees neither the DOM nor Node; the shell,
# and the drawings, each of which sees the DOM and not Node; and the tests, the scripts and the
# configuration, which see Node.
ci-lint: _install
    {{ bin }}/biome ci
    {{ bin }}/tsc --noEmit -p tsconfig.layer.json
    {{ bin }}/tsc --noEmit -p tsconfig.shell.json
    {{ bin }}/tsc --noEmit -p tsconfig.drawing.json
    {{ bin }}/tsc --noEmit -p tsconfig.node.json

# Build the package, then run the tests in Node with the coverage of the layer's sources, the
# shell's, the drawings', the test host's and the scripts, and with them in Chromium the tests of the
# test host and of the scripts — the drawings', the shares of the scene vectors and the walks of the
# lessons have checks of their own —, which .github's TypeScript wrapper sends to Codecov from
# coverage/lcov.info. The tests import
# the sources, but for that of scripts/package.ts, which checks the build the way a module's
# build takes it: from its archive, installed where nothing else is. node scripts/package.ts runs
# the same check alone.
ci-test: (_engine "chromium") build
    ENGINES=chromium {{ bin }}/vitest run --coverage --exclude {{ quote(drawings) }} --exclude {{ quote(lessons_all) }}

# Each drawing's tests in the browsers, the files of its shares among them.
drawings := "drawing/*/*engines.test.ts"

# The drawings' other tests in Chromium, without coverage: a layout is worked out in modules that
# Node's tests cover, so the report of ci-test loses by it but one line of the harness, a wait.
# Two checks by the kind's first letter, near even in time, the shares left to ci-vectors: a to c is
# the check "TypeScript / drawings". A new kind falls to one of them by itself.
ci-drawings: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/[a-c]*/*engines.test.ts --exclude {{ quote(shares) }}

# The kinds from d to z, the check "TypeScript / drawings-2".
ci-drawings-2: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/[d-z]*/*engines.test.ts --exclude {{ quote(shares) }}

# Each drawing's files of the shares of its scene vectors, which each engine's check of the other
# tests leaves to checks of their own.
shares := "drawing/*/vectors-*.engines.test.ts"

# The walks of the lessons, a file or more each, whatever the grade: more of an engine's time than its
# other tests but for the shares, and more with each grade, so each engine's check of the other tests
# leaves them to four checks of their own, a quarter of the files each by Vitest's --shard=<part>/4.
# It deals the files by a digest of their paths, in counts one apart at most, so a new lesson enters a
# part by itself, and the parts take near the same time. spec's conformance tests are no lesson and
# lie in template/conformance/, out of the glob's reach: as much as two walks a file, they end with the
# other tests. scripts/checks.test.ts proves on the files as they stand that the parts of an engine
# leave out none and hold none twice. The recipes give Vitest the glob unquoted, so the shell lays
# out the files.
lessons_all := "template/*.engines.test.ts"

# By hand the parts of an engine run side by side, a quarter of the processors' files each; on CI's
# runner, a part alone there, as many as Vitest runs by itself.
part_workers := if env("CI", "") == "" { "--maxWorkers=25%" } else { "" }

# Play every scene vector of every kind in Chromium — the files of the shares — without coverage:
# the larger part of Chromium's time, in eight jobs of their own in .github/workflows/ci.yml. Every
# kind deals its vectors by weight among eight files, and each check plays one file of every kind, so
# the checks take near the same time whichever kind grows, and a new vector enters one by itself;
# scripts/checks.test.ts fails while a kind has fewer files than the checks, or more. What the
# shares run of the modules the coverage counts, the tests in Node run too. The first shares, the
# check "TypeScript / vectors".
ci-vectors: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-1.engines.test.ts

# The second shares, the check "TypeScript / vectors-2".
ci-vectors-2: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-2.engines.test.ts

# The third shares, the check "TypeScript / vectors-3".
ci-vectors-3: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-3.engines.test.ts

# The fourth shares, the check "TypeScript / vectors-4".
ci-vectors-4: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-4.engines.test.ts

# The fifth shares, the check "TypeScript / vectors-5".
ci-vectors-5: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-5.engines.test.ts

# The sixth shares, the check "TypeScript / vectors-6".
ci-vectors-6: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-6.engines.test.ts

# The seventh shares, the check "TypeScript / vectors-7".
ci-vectors-7: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-7.engines.test.ts

# The eighth shares, the check "TypeScript / vectors-8".
ci-vectors-8: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run drawing/*/vectors-8.engines.test.ts

# Every share in Chromium.
vectors: ci-vectors ci-vectors-2 ci-vectors-3 ci-vectors-4 ci-vectors-5 ci-vectors-6 ci-vectors-7 ci-vectors-8

# The first part of the lessons in Chromium, without coverage, the check "TypeScript / lessons": what
# they run of the modules the coverage counts, Node's tests run too, in ci-test.
ci-lessons: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run {{ part_workers }} --shard=1/4 {{ lessons_all }}

# The second part, the check "TypeScript / lessons-2".
ci-lessons-2: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run {{ part_workers }} --shard=2/4 {{ lessons_all }}

# The third part, the check "TypeScript / lessons-3".
ci-lessons-3: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run {{ part_workers }} --shard=3/4 {{ lessons_all }}

# The fourth part, the check "TypeScript / lessons-4".
ci-lessons-4: (_engine "chromium") _install
    ENGINES=chromium {{ bin }}/vitest run {{ part_workers }} --shard=4/4 {{ lessons_all }}

# Every lesson in Chromium, the four parts side by side.
[parallel]
lessons: ci-lessons ci-lessons-2 ci-lessons-3 ci-lessons-4

# Run the tests in the browsers — each file whose name ends in engines.test.ts, the test host's and
# each drawing's — in WebKit, without coverage, but for the shares of the scene vectors, which
# ci-webkit-vectors and its -2 play, and the lessons, which ci-webkit-lessons and its -2 to -4 walk: the
# wrapper runs it as the check "TypeScript / engines", beside ci-test. They build each kind's bundle
# from the sources themselves and play it on the drawing's sample of scene vectors, where Chromium
# plays every one; Vitest's workers run the files at once, a drawing's vectors split among files of
# their own.
ci-engines: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run engines.test --exclude {{ quote(shares) }} --exclude {{ quote(lessons_all) }}

# The first part of the lessons in WebKit, the check "TypeScript / webkit-lessons".
ci-webkit-lessons: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run {{ part_workers }} --shard=1/4 {{ lessons_all }}

# The second part, the check "TypeScript / webkit-lessons-2".
ci-webkit-lessons-2: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run {{ part_workers }} --shard=2/4 {{ lessons_all }}

# The third part, the check "TypeScript / webkit-lessons-3".
ci-webkit-lessons-3: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run {{ part_workers }} --shard=3/4 {{ lessons_all }}

# The fourth part, the check "TypeScript / webkit-lessons-4".
ci-webkit-lessons-4: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run {{ part_workers }} --shard=4/4 {{ lessons_all }}

# Every lesson in WebKit, the four parts side by side.
[parallel]
webkit-lessons: ci-webkit-lessons ci-webkit-lessons-2 ci-webkit-lessons-3 ci-webkit-lessons-4

# The shares in WebKit, each drawing's sample of scene vectors played, in two jobs of their own in
# .github/workflows/ci.yml: those numbered odd, the check "TypeScript / webkit-vectors".
ci-webkit-vectors: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run drawing/*/vectors-*[13579].engines.test.ts

# The shares numbered even, the check "TypeScript / webkit-vectors-2".
ci-webkit-vectors-2: (_engine "webkit") _install
    ENGINES=webkit {{ bin }}/vitest run drawing/*/vectors-*[02468].engines.test.ts

# Every share in WebKit.
webkit-vectors: ci-webkit-vectors ci-webkit-vectors-2

# The tests of ci-engines in Firefox: a job of its own in .github/workflows/ci.yml, the check
# "TypeScript / firefox", since two engines in one job pass the limit of time the shared checks
# give a job.
ci-firefox: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run engines.test --exclude {{ quote(shares) }} --exclude {{ quote(lessons_all) }}

# The first part of the lessons in Firefox, the check "TypeScript / firefox-lessons".
ci-firefox-lessons: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run {{ part_workers }} --shard=1/4 {{ lessons_all }}

# The second part, the check "TypeScript / firefox-lessons-2".
ci-firefox-lessons-2: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run {{ part_workers }} --shard=2/4 {{ lessons_all }}

# The third part, the check "TypeScript / firefox-lessons-3".
ci-firefox-lessons-3: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run {{ part_workers }} --shard=3/4 {{ lessons_all }}

# The fourth part, the check "TypeScript / firefox-lessons-4".
ci-firefox-lessons-4: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run {{ part_workers }} --shard=4/4 {{ lessons_all }}

# Every lesson in Firefox, the four parts side by side.
[parallel]
firefox-lessons: ci-firefox-lessons ci-firefox-lessons-2 ci-firefox-lessons-3 ci-firefox-lessons-4

# The shares in Firefox, as in WebKit: those numbered odd, the check "TypeScript / firefox-vectors".
ci-firefox-vectors: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run drawing/*/vectors-*[13579].engines.test.ts

# The shares numbered even, the check "TypeScript / firefox-vectors-2".
ci-firefox-vectors-2: (_engine "firefox") _install
    ENGINES=firefox {{ bin }}/vitest run drawing/*/vectors-*[02468].engines.test.ts

# Every share in Firefox.
firefox-vectors: ci-firefox-vectors ci-firefox-vectors-2

# Fail on a published advisory, high or above, for a package the package ships with: it ships with
# none, so the check holds the line for the first one. Of the tools of development, Dependabot's
# alerts tell. npm audit reads the lock file and asks the registry, so nothing is installed first.
ci-vuln:
    npm audit --omit=dev --audit-level=high

# The checks of package-lock.json. First, fail if a package of it, the tools of development too,
# carries a license that spec's list does not allow and is no exception that licenses.json names.
# The list, the reading of SPDX expressions and the rule of an exception are spec's, at the tag
# spec/ is on. That reads the lock file, licenses.json and spec/ at its tag, and installs nothing.
# Then, fail unless each package of @altnovatrail in the lock file is the signed file of its
# release, by spec's release-verify-npm; the lock file holds none yet, and the check is there for
# the first one. It installs spec/tools from spec's lock file and reads Sigstore, the registry and
# GitHub, so spec/ has to be checked out, and the network reachable. spec's recipes run under this
# same just. Last, as the one job that has spec/, fail while the copy widget-protocol/ differs from
# spec's protocol at the tag spec/ is on, but for the text the copy leaves out: a copy edited by
# hand, or left behind by a move of spec/.
ci-licenses:
    {{ quote(just_executable()) }} -f spec/justfile licenses-check-repo package-lock.json licenses.json
    {{ quote(just_executable()) }} -f spec/justfile release-verify-npm package-lock.json
    diff <(cd spec/widget-protocol && find . -type f ! -path ./README.md -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) \
        <(cd widget-protocol && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum)

# Build the package into lib/: the layer's JavaScript and its declarations, by the layer's own
# program. lib/ is emptied first, so that no file of an older build ships.
build: _install
    rm -rf lib
    {{ bin }}/tsc -p tsconfig.build.json

# Write the files of a release into dist/, emptied first, as .github's shared release builds them in
# the stage toolchain-core on the commit's tree alone: the package's archive at the version's number,
# checked from that very archive, each kind's bundle, bundle's file and handles,
# withdrawn-bundles.json, LICENSE and SHA256SUMS, whose sums it prints. The version is v<major>.<minor>.<patch>; previous is the
# withdrawn-bundles.json of the release before, which the shared release has checked, or "" at the
# first release: `just release-files v<line>.0 ""`, `<line>` the RELEASE_LINE of the release workflow, tries a release here.
release-files version previous: build
    node scripts/release.ts {{ quote(version) }} {{ quote(previous) }}

# Write each kind's JSON Schema anew from its registry — kinds/<kind>/<kind>.schema.json —, after a
# change of an operation, a goal or the sheet: ci-test fails while a file differs from what its
# registry assembles. The file is written by a test, as Vitest writes a file snapshot. The scene
# vectors are left out: they read the file as it was before the run, and pass once it is written.
schemas: _install
    {{ bin }}/vitest run --update --exclude kinds/vectors.test.ts kinds

# Write the types of the widget protocol anew from its schemas — shell/messages.ts from
# widget-protocol/schemas/ by scripts/protocol-types.ts —, after just widget-protocol has copied
# another version: ci-test fails while the file differs from what the schemas give. The file is
# written by a test, as Vitest writes a file snapshot.
protocol-types: _install
    {{ bin }}/vitest run --update shell/messages.test.ts -t "the types"

# Copy the widget protocol anew from its file of spec's release at the tag spec/ is on — its
# version, schemas, examples and conformance tests, all but its text —, after a move of spec/ to
# another tag: each bundle carries the schemas, and the tests and the test host read the rest, where
# ci-test and the release have no spec/. The archive enters only once spec's release-verify has
# accepted it; git holds the copy from then on, byte for byte as the archive has it, and
# ci-licenses fails while it differs from spec/. Needs gh, and the network for GitHub and Sigstore.
widget-protocol:
    #!/usr/bin/env bash
    set -euo pipefail
    tag="$(git -C spec describe --tags --exact-match --match 'v*')"
    work="$(mktemp -d)"
    trap 'rm -rf "$work"' EXIT
    gh release download "$tag" --repo altnovatrail/spec --dir "$work" \
        --pattern 'widget-protocol-*.tar.gz' --pattern 'widget-protocol-*.tar.gz.sigstore.json'
    archives=("$work"/widget-protocol-*.tar.gz)
    if [[ ${#archives[@]} -ne 1 ]]; then
        echo "widget-protocol: spec's release $tag has ${#archives[@]} archives of the protocol, not one" >&2
        exit 1
    fi
    {{ quote(just_executable()) }} -f spec/justfile release-verify spec "$tag" "${archives[0]}"
    mkdir "$work/out"
    tar -xzf "${archives[0]}" -C "$work/out" --strip-components=1 --wildcards '*/widget-protocol/*'
    if [[ ! -f "$work/out/widget-protocol/VERSION" ]]; then
        echo "widget-protocol: the archive of spec $tag holds no widget-protocol/ where the recipe looks" >&2
        exit 1
    fi
    rm "$work/out/widget-protocol/README.md"
    rm -rf widget-protocol
    mv "$work/out/widget-protocol" widget-protocol
    echo "widget-protocol: widget-protocol/ holds the protocol $(cat widget-protocol/VERSION) of spec $tag"

# Copy the generator's vectors and their schema anew from the module format's file of spec's
# release at the tag spec/ is on, after a move of spec/ to another tag: the tests read the copy in
# format/, since ci-test has no spec/ and code takes spec's files from its releases, and npm's
# @altnovatrail/spec carries none of these. The archive enters only once spec's release-verify has
# accepted it; git holds the copy from then on, byte for byte as the archive has it. Needs gh, and
# the network for GitHub and Sigstore.
random-vectors:
    #!/usr/bin/env bash
    set -euo pipefail
    tag="$(git -C spec describe --tags --exact-match --match 'v*')"
    work="$(mktemp -d)"
    trap 'rm -rf "$work"' EXIT
    gh release download "$tag" --repo altnovatrail/spec --dir "$work" \
        --pattern 'format-*.tar.gz' --pattern 'format-*.tar.gz.sigstore.json'
    archives=("$work"/format-*.tar.gz)
    if [[ ${#archives[@]} -ne 1 ]]; then
        echo "random-vectors: spec's release $tag has ${#archives[@]} archives of the format, not one" >&2
        exit 1
    fi
    {{ quote(just_executable()) }} -f spec/justfile release-verify spec "$tag" "${archives[0]}"
    mkdir "$work/out"
    tar -xzf "${archives[0]}" -C "$work/out" --strip-components=1 --wildcards \
        '*/format/schemas/random-vector.schema.json' '*/format/vectors/random/*.yaml'
    if [[ ! -f "$work/out/format/schemas/random-vector.schema.json" ]]; then
        echo "random-vectors: the archive of spec $tag holds no format/ where the recipe looks" >&2
        exit 1
    fi
    rm -rf format
    mv "$work/out/format" format
    echo "random-vectors: format/ holds the generator's vectors of spec $tag"

# spec's xrepo ship runs this by .github/pins.json once it has moved spec/ to the release <tag>.
# The recipes it runs download and verify spec's files themselves, so the folder of the release's
# files, of which the pins name none, is not read; a tag spec/ is not on is refused.
# Write anew what a move of spec/ to <tag> changes: widget-protocol/, format/ and shell/messages.ts.
pin-spec tag folder:
    #!/usr/bin/env bash
    set -euo pipefail
    at="$(git -C spec describe --tags --exact-match --match 'v*')"
    if [[ "$at" != {{ quote(tag) }} ]]; then
        echo "pin-spec: spec/ is at $at, not "{{ quote(tag) }} >&2
        exit 1
    fi
    {{ quote(just_executable()) }} widget-protocol
    {{ quote(just_executable()) }} random-vectors
    {{ quote(just_executable()) }} protocol-types

# Format and fix the code in place, the way ci-lint checks it.
fmt: _install
    {{ bin }}/biome check --write

# Install the packages from package-lock.json, again whenever package.json or the lock file changes:
# the stamp holds their hashes, as spec's _tools does. In CI each job starts from a fresh checkout,
# so it always installs. Package scripts never run: .npmrc sets ignore-scripts, and the flag says it
# again.
[private]
_install:
    #!/usr/bin/env bash
    set -euo pipefail
    stamp=node_modules/.installed-from
    wanted="$(sha256sum package.json package-lock.json)"
    if [[ ! -f "$stamp" || "$(cat "$stamp")" != "$wanted" ]]; then
        npm ci --ignore-scripts --no-audit --no-fund
        printf '%s\n' "$wanted" > "$stamp"
    fi

# Write each kind's bundle, the widget's whole document as one file of HTML, into dist/: the file a
# host loads as the iframe's document, under a CSP that names its script and look by their digests.
bundle folder="dist": _install
    node scripts/bundle.ts {{ quote(folder) }}

# Serve the author's page of a kind of drawing/, cells where none is named, on the loopback interface: a host that
# opens the bundle with a scene vector, a theme, a language, a mode and a width, at
# http://localhost:<port>/, which VS Code forwards from the container. The bundle is built once,
# when the page starts.
author port="8040" kind="cells": _install
    node scripts/look.ts serve {{ quote(port) }} {{ quote(kind) }}

# Write the page that measures how wide each class of a card's characters is in a device's own
# faces, against the width the drawing reckons it at, as docs/measurements.md records it: one file
# of HTML that loads nothing, for a person to open on a device; just author serves it at /type.
type-page file: _install
    node scripts/type-page.ts > {{ quote(file) }}
    @echo "The page that measures a card's characters: {{ file }}"

# Take screenshots of the drawing of a kind on its scene vectors — as given, and where each first
# sequence ends — in Chromium, WebKit and Firefox, light and dark, into a folder with its index.md;
# vectors by name narrow it, --phone among them lays the iframe at a phone's width, 390 CSS px, and
# --kind=line shoots line or any other kind of drawing/, cells where no kind is named. A few minutes, not part of ci-test.
look folder *vectors: _install
    node scripts/look.ts shots {{ quote(folder) }} {{ vectors }}

# Measure the time of whole state graphs of a kind, balance, cards, cells, cipher, dots, line or
# sums, in Node and in Chromium, Firefox and WebKit, as docs/measurements.md records it: a few
# minutes, not part of ci-test. Each scene's graph is built runs times in a row, and the median
# printed as a row of its table; for sums and cipher, each of the solver's showings too, as a row of
# a second table.
graphs runs="5" kind="cells": build
    node scripts/graphs.ts {{ quote(runs) }} {{ quote(kind) }}

# Measure the time of the core of constraints — every solution, the derivation by steps and the
# answer to a question — on the course's tasks of clues and on larger problems, in Node and in
# Chromium, Firefox and WebKit, as docs/measurements.md records it: a few minutes, not part of
# ci-test. Each call runs runs times in a row within the core's limit of work, or the limit named,
# and the median is printed as a row of its table.
constraints runs="5" limit="": _install
    node scripts/constraints.ts {{ quote(runs) }} {{ quote(limit) }}

# Measure the time of the core of games — a bag's whole game, its proof and the bag's answer — on
# the bags of the course's tasks and on larger ones, in Node and in Chromium, Firefox and WebKit, as
# docs/measurements.md records it: a few minutes, not part of ci-test. Each bag's game is solved runs
# times in a row within the core's limits, or the limits named, and the median is printed as a row
# of its table.
games runs="5" states="" work="": _install
    node scripts/games.ts {{ quote(runs) }} {{ quote(states) }} {{ quote(work) }}

# Compare the frames of a fold of the sheet of 4 × 4 with A1 painted, on the table in the dark
# theme, as the widget's canvas draws them, with the prototype's, pixel by pixel in Chromium, as
# docs/measurements.md records it: the share of pixels that differ in each frame is printed, and the
# frames, the maps of what differs and a collage go into the folder. A measurement run by hand, not
# part of ci-test; it fails where a frame differs in more than its limit.
compare-prototype folder: _install
    node scripts/compare-prototype.ts {{ quote(folder) }}

# Measure how long the canvas of cells takes to draw a frame — at rest, in a fold and in the eye's
# move — on the stand-in for a phone, Chromium with its processor slowed six times, sheets from 4 × 4
# to 26 × 26 from both places of the eye, as docs/measurements.md records it: ten minutes or so, not
# part of ci-test. The whole is run rounds times and the median of each figure printed.
frame-time rounds="3": _install
    node scripts/frame-time.ts {{ rounds }}
