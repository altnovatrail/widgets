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

widgets holds NovaTrail's official module widgets: the interactive components a lesson puts on the canvas. A widget kind — a number line, strips of parts, a sheet of cells to fold, balances, a logic table and others — draws its scene, takes the learner's moves on it, and computes from its states the hints and the walkthrough of a solution, with the forks a learner meets on the way. All kinds share one shell: its side of the widget protocol, the handles an AI may call with the rights of child and grown-up mode, highlights, notes and the camera.

A kind is chosen by its state, its move and its verdict, not by a skill, so one kind serves the tasks of several skills. A widget gives no verdict: whether an answer is correct is decided by the module's check, which may read the state the widget reports. The folder `template/` is where a third-party author's widget starts.

A component of [NovaTrail](https://github.com/altnovatrail/spec), a universal open platform for adaptive learning, interactive lessons and AI tutoring.

Its widgets run in `app` through the widget host of `canvas`, in an iframe sandbox with no network; their scenes are scenes of `picture-kit`'s kinds, which it takes as a library; `modules` takes its bundles at a tag and pins each by its hash.

Its card is in the architecture of [spec](https://github.com/altnovatrail/spec); its own documents, its decisions and its plan are in [docs/](docs/README.md).
