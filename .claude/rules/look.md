---
paths:
  - "scripts/look.ts"
  - "scripts/look-gallery.ts"
  - "scripts/compare-prototype.ts"
  - "scripts/prototype-difference.ts"
  - "scripts/frame-time.ts"
  - "scripts/frame-stats.ts"
  - "scripts/type-page.ts"
  - "scripts/type-page.engines.test.ts"
---

# The scripts that shoot, compare and time a drawing

They drive the browsers on a kind's bundle through the test host, for a person to look at or for a measurement, and run by hand, not in `just ci`; a kind's drawing and its look are the drawing's rule. What they are for is in [docs/architecture.md](../../docs/architecture.md).

- **What each does.** `just look <folder>` takes screenshots of every scene vector of a kind, `cells` or the one `--kind=<kind>` names, in the three engines, light and dark, at a phone's width with `--phone` — of `cells` from both places of the canvas's eye and turned by a drag, with frames of a fold and of the eye's move, a scene seen flat once —, for a person to look at; `just author [port] [kind]` serves a kind's page to a person; a new kind's drawing needs no change of either; `just compare-prototype <folder>`, run by hand after a change of the sheet on the table, compares a fold's frames with the prototype's pixel by pixel, the prototype read from git, `git show 503200d:docs/draft/widgets-prototype.html`, as the repository keeps it nowhere else; `just frame-time`, run by hand after a change of what a frame draws, measures its time on the stand-in for a phone. The three drive the browsers and are out of the coverage: what they shoot, compare and sum up is worked out in `scripts/look-gallery.ts`, `scripts/prototype-difference.ts` and `scripts/frame-stats.ts`, with their tests.
- **The page of a card's characters.** `just type-page <file>` writes, and `just author` serves at `/type`, one page of HTML that measures each class of `TYPE_CLASSES` of `drawing/cards/picture.ts` on the device that opens it, in the faces of `drawing/cards/style.css`, against its reckoning; it is made from those two files alone, never from a list of its own. Unlike the three above it is in the coverage, and `scripts/type-page.engines.test.ts` plays it in `just ci`, every class held within its reckoning in each engine.
