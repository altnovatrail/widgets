# widgets

[![CI](https://github.com/altnovatrail/widgets/actions/workflows/ci.yml/badge.svg)](https://github.com/altnovatrail/widgets/actions/workflows/ci.yml)
[![CodeQL](https://github.com/altnovatrail/widgets/actions/workflows/codeql.yml/badge.svg)](https://github.com/altnovatrail/widgets/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/altnovatrail/widgets/badge)](https://scorecard.dev/viewer/?uri=github.com/altnovatrail/widgets)
[![License](https://img.shields.io/github/license/altnovatrail/widgets)](LICENSE)

[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=altnovatrail_widgets&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=altnovatrail_widgets&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=altnovatrail_widgets&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=altnovatrail_widgets&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets)
[![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=altnovatrail_widgets&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets)

widgets holds NovaTrail's official module widgets: the interactive components a lesson puts on the canvas. A widget kind — a number line, strips of parts, a sheet of cells to fold, balances, a logic table and others — draws its scene, takes the learner's moves on it, and computes from its states the hints and, in a lesson's walkthrough of a solution, what depends on where the learner is: how far the goal is, the best way there, where each move leads. All kinds share one shell: its side of the widget protocol and the handles an AI may call — highlights and clearing them, the camera, undo and reset, beside a kind's own —, with the rights of child and grown-up mode.

A kind is chosen by its state, its move and its verdict, not by a skill, so one kind serves the tasks of several skills. A widget gives no verdict: whether an answer is correct is decided by the module's check, which may read the state the widget reports. The folder `template/` is where a third-party author's widget starts.

A component of [NovaTrail](https://github.com/altnovatrail/spec), a universal open platform for adaptive learning, interactive lessons and AI tutoring.

Its widgets run in `app` through the widget host of `canvas`, in an iframe sandbox with no network; each kind has a scene schema and a solver of its own; `modules` takes its bundles at a tag and pins each by its hash, and proves each scene's key with the kinds' solvers, an npm package of the same release.

Its design is detailed, and its first widget kind, the sheet of cells, is built: folds and paint, pieces on a board, paper folded in layers and punched, a table of numbers, paths, cuts and polyominoes; its rules and solver on the cores of search over states and of enumeration, which prove the fewest moves to a goal, a count, a maximum or a minimum, with their scene vectors, as an npm package checked the way a module's build takes it; its drawing — the sheet in perspective on a canvas, seen on the table or from above, as the learner switches —, bundled as one HTML file; the shell every kind shares, which speaks the widget protocol 1.0 of spec; and the test host that plays it in the engines of Chromium, WebKit and Firefox and passes spec's conformance tests of both sides. A release carries the bundle with its bundle's file — its protocol version and the digests a host's Content Security Policy names —, its handles, the npm package and the list of withdrawn bundles by the protocol's schema; the releases are published, the package in npm by trusted publishing.

Its card is in the architecture of [spec](https://github.com/altnovatrail/spec); its own documents, its decisions and its plan are in [docs/](docs/README.md).
