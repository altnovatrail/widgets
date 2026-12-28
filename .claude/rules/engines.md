---
paths:
  - "drawing/**/engines.test.ts"
  - "drawing/**/*.engines.test.ts"
  - "drawing/sample.fixture.ts"
  - "drawing/**/*.engines.ts"
  - "drawing/**/sample.ts"
  - "drawing/**/sample.test.ts"
---

# A kind's drawing in the engines

A drawing's tests in the browsers' engines, and the sample of scene vectors they play beyond Chromium. What a drawing lays and why is in [docs/architecture.md](../../docs/architecture.md); the drawing's own rule is [drawing.md](drawing.md).

- **The files.** `drawing/<kind>/engines.test.ts` and the files of the vectors' shares, `drawing/<kind>/vectors-<n>.engines.test.ts`, open the bundle through the test host in the engines of `engines()`, the one engine its check sets — Chromium in `ci-drawings` and its `-2` and, for the shares, in `ci-vectors` and its `-2` to `-8`, WebKit in `ci-engines` and `ci-webkit-vectors`, Firefox in `ci-firefox` and `ci-firefox-vectors` —, every message held to the protocol. A new file of tests needs no change of the checks: `scripts/checks.test.ts` holds that each engine's checks take every file once. A new kind has eight files of shares, `vectors-1` to `vectors-8`, copies of another kind's with its name, one for each of Chromium's checks of them; the same test fails while one lacks.
- **The shares** play the scene vectors with a start by touch on the parts the widget reports, holding each state to the vector's: in Chromium every one, and the sample `SAMPLE` of `drawing/<kind>/sample.ts`; in WebKit and Firefox the sample — for `cells` each from both places of the eye, but Chromium's other vectors from its first, and a scene seen flat, which has no eye, once —; and, where the kind moves, the sample again with its motion, in every engine, but a scene of `cells` seen flat, played once: its one motion, the card's, a test of its own runs by the clock. `drawing/<kind>/play.engines.ts` deals the vectors among the shares by weight, their moves and openings, so a new vector needs no change; each share's file holds that the shares play every vector of the kind's folder once, but for those `isDrawn` of the kind's `sample.ts` says the drawing does not draw.
- **What a new thing needs.** A new operation's move needs its gesture there, or its handle's call where the learner makes it by none, as a fork's supposition, `byHandle` of `drawing/play.engines.ts`; a new thing a vector draws — an operation, a goal, a member of the scene, a move — fails `sample.test.ts` until a vector of the sample draws it, and a vector of the sample whose things the others draw leaves it.
- **Targets.** A target a touch makes a move on is 24 CSS px or more on every vector the engine plays, which a test that opens each in turn takes by `playedIn` of `drawing/play.engines.ts`: every vector in Chromium, the sample beyond it.
