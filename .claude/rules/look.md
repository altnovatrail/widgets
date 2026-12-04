---
paths:
  - "scripts/look.ts"
  - "scripts/look-gallery.ts"
  - "scripts/compare-prototype.ts"
  - "scripts/prototype-difference.ts"
  - "scripts/frame-time.ts"
  - "scripts/frame-stats.ts"
---

# The scripts that shoot, compare and time a drawing

They drive the browsers on a kind's bundle through the test host, for a person to look at or for a measurement, and run by hand, not in `just ci`; a kind's drawing and its look are the drawing's rule. What they are for is in [docs/architecture.md](../../docs/architecture.md).

- **What each does.** `just look <folder>` takes screenshots of every scene vector in the three engines, light and dark, at a phone's width with `--phone`, from both places of the canvas's eye and turned by a drag, and frames of a fold and of the eye's move, for a person to look at; `just author` serves the page to a person; `just compare-prototype <folder>`, run by hand after a change of the sheet on the table, compares a fold's frames with the prototype's pixel by pixel, the prototype read from git, `git show 503200d:docs/draft/widgets-prototype.html`, as the repository keeps it nowhere else; `just frame-time`, run by hand after a change of what a frame draws, measures its time on the stand-in for a phone. The three drive the browsers and are out of the coverage: what they shoot, compare and sum up is worked out in `scripts/look-gallery.ts`, `scripts/prototype-difference.ts` and `scripts/frame-stats.ts`, with their tests.
