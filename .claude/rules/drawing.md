---
paths:
  - "drawing/**"
  - "tsconfig.drawing.json"
  - "scripts/bundle.ts"
  - "scripts/look-gallery.ts"
  - "scripts/compare-prototype.ts"
  - "scripts/prototype-difference.ts"
  - "scripts/frame-time.ts"
  - "scripts/frame-stats.ts"
---

# A kind's drawing and its bundle

`drawing/<kind>/` is a kind's drawing — what the learner sees and touches, laid in the widget's document —, the entry of its bundle, `main.ts`, and its look, `style.css`; `scripts/bundle.ts` makes the bundle, one file of HTML, which the test host of `template/` opens, for the tests and on the author's page. What they do and why is in [docs/architecture.md](../../docs/architecture.md).

- **Its program.** `tsconfig.drawing.json` type-checks the drawings' sources with the DOM and never Node, the test host's kind of `template/dice/` and the shell's `boundary.check.ts` among them; the tests are in the program of `tsconfig.node.json`, so a module a Node test imports — every one but those with the document, `tableDrawing.ts`, `bar.ts`, and `main.ts` — names no type of the DOM. `widget.ts` takes the drawing by a function for that reason. The shell's program is never widened to take a drawing.
- **What it may not reach** is what the shell may not: Biome's override of the shell in `biome.json` covers the drawings, and `scripts/purity.test.ts` holds a sample of each refusal in a drawing. The entry alone names `window` and `document`, each by a suppression that says why, and gives the canvas what it reads of the window, its pixels and its look's tokens; a drawing reaches the document it is given and nothing past it.
- **Pure first.** What a drawing lays and what a gesture means are worked out in modules with no DOM — for `cells` `picture.ts`, `gesture.ts`, `geometry.ts`, `showing.ts`, `text.ts`, and the canvas's `table.ts`, `spring.ts`, `tableList.ts` and `tablePlay.ts` —, tested in Node, in the coverage; `tableDrawing.ts` only plays and listens. A new rule of what is shown or played goes there with its test, not into a module with the document, which the coverage leaves out.
- **The engines.** `drawing/<kind>/engines.test.ts` opens the bundle through the test host in the engines `engines()` names — Chromium in `ci-test`, WebKit and Firefox in `ci-engines` —, every message held to the protocol, and plays scene vectors with a start by touch on the parts the widget reports, holding each state to the vector's: every one in Chromium, in WebKit and Firefox the sample `SAMPLE` of `drawing/<kind>/sample.ts`. A new operation's move needs its gesture there; a new thing a vector draws — an operation, a goal, a member of the sheet, a move — fails `sample.test.ts` until a vector of the sample draws it, and a vector of the sample whose things the others draw leaves it. A part's box must stay true as the widget reports it — after a motion, a resize or a camera's turn the drawing calls `settled()`.
- **The bundle.** One document with one script and one look inline and a skeleton, loading nothing, under a CSP that names the script and the look by their digests: never `'unsafe-inline'`, never a second script, a `src`, an `@import` or a `url(` — `scripts/bundle.test.ts` holds it. Rolldown is pinned in `package.json`; a warning fails the bundle.
- **Handles.** A kind's handles beside the shell's are run beside its drawing — for `cells` `handles.ts`, its switches of the class `show` in `show.ts`, which reaches no solver — from its file `kinds/<kind>/<kind>.handles.json`, which leads with `shell/handles.json` as it is; what a showing lays is worked out in a module with no DOM, `showing.ts`. A new operation comes with its handle in the file and the module, held by `handles.test.ts`, which plays every scene vector's moves through the handles.
- **Words** come in English and Russian in `text.ts`, English for any other language; a new word comes in both.
- **Look.** Colours are tokens on `:root`, again under `[data-theme="dark"]`; reduced motion lays each change at once. `just look <folder>` takes screenshots of every scene vector in the three engines, light and dark, from both places of the canvas's eye and turned by a drag, and frames of a fold and of the eye's move, for a person to look at; `just author` serves the page to a person; `just compare-prototype <folder>`, run by hand after a change of the sheet on the table, compares a fold's frames with the prototype's pixel by pixel; `just frame-time`, run by hand after a change of what a frame draws, measures its time on the stand-in for a phone. The three drive the browsers and are out of the coverage: what they shoot, compare and sum up is worked out in `scripts/look-gallery.ts`, `scripts/prototype-difference.ts` and `scripts/frame-stats.ts`, with their tests.
- **Checks.** `just ci`: Biome, the four programs, the Node tests with their coverage, and the engines' tests in `ci-test` and `ci-engines`.
