# widgets — measurements

> The results of the repository's measurements: what was measured, how, on what, and what numbers came out. [architecture.md](architecture.md) and the decision log hold no numbers of measurements themselves. A measurement is cited by section: `measurements 1.1`.
>
> The model is `spec/docs/measurements.md`. An external fact a measurement rests on is a record of [sources.md](sources.md).

## 1. Claude Code sessions

### 1.1. Epics at their archive

**The measurement.** `just -f spec/justfile tokens-report --since <first day of the epic> --row` reads this machine's Claude Code transcripts of the folder `-workspaces-widgets` and prints one row of the table below: from the epic's first day to the start of the session that archived it, so that the archive is not in it. What it counts and how is spec's recipe, measurements 1.1 spec; the table's columns and when a new analysis is due are spec's, measurements 1.9 spec. The figures are only sums, with no text of transcripts.

| Project | Window, UTC | Sessions | Calls, main / subagents | Context of a call, k, main / subagents | Compactions | Cost at API prices | Context of a main call among its session's first 80, k |
|---|---|---|---|---|---|---|---|
| `-workspaces-widgets` — epic E1, at its archive | 2026-12-01T00:00 … 2026-12-02T00:44 | 8 | 342 / 261 | 132.9 / 79.4 | 0 | $37.89 | 132.5 |
| `-workspaces-widgets` — epic E2, at its archive | 2026-12-02T00:44 … 2026-12-02T03:06 | 7 | 478 / 124 | 158.4 / 67.0 | 0 | $43.36 | 157.0 |
| `-workspaces-widgets` — epic E3, at its archive | 2026-12-02T03:06 … 2026-12-02T09:50 | 5 | 311 / 1,509 | 137.3 / 185.6 | 1 | $125.08 | 132.9 |

- The row of epic E1 is its window from its first day, 2026-12-01, to the start of the session that archived it, 2026-12-02T00:44. The epic was seven tasks of documents, with no code. With 342 main calls, at least the 300 a reference needs, it is the repository's reference: a later row is compared with its 132.9 thousand for a main call and its 132.5 among the first 80. No threshold of a new analysis is met.
- The row of epic E2 starts where E1's ends, 2026-12-02T00:44, not at the start of its first day, which would count E1's last tasks again; so it holds the session that archived E1 and planned E2, and the sessions of its first six tasks, to the start of the session of its last task, which archived it, 2026-12-02T03:06. The epic was the repository's first code. Its 158.4 thousand for a main call are 19% above the reference, 132.9, and its 157.0 among the first 80 are 18% above 132.5: under the threshold's 25%. `docs-budgets.json` raises no budget, and the repository is not a quarter old. No threshold is met, so no analysis is set.
- The row of epic E3 starts where E2's ends, 2026-12-02T03:06, though its first day is the same 2026-12-02, so as not to count E2 again; so it holds four sessions of their own — the one that archived E2, the planning of E3, the putting off of the deletion of the drafts and the epic's first task — and then one session, from 2026-12-02T04:16, that ran the other eleven tasks, each in a subagent of its own, to the start of the subagent that archived the epic, 2026-12-02T09:50. That session's 53 main calls only led the tasks, and its subagents' 1,461 calls did them: the tasks' work is in the subagents' 185.6 thousand a call, which the threshold does not count. The 137.3 thousand for a main call are 3% above the reference, 132.9, and the 132.9 among the first 80 are 0.3% above 132.5: under the threshold's 25%. `docs-budgets.json` raises no budget, and the repository is not a quarter old. No threshold is met, so no analysis is set.

## 2. State graphs of the kind `cells`

### 2.1. Whole state graphs of folds and paint

**The measurement.** The whole state graph of each scene below by the search core, `stateGraph` of `cores/search.ts`, over the kind `cells` of `kinds/cells/index.ts`, with its folds and paint and its limit of 10 000 states: the count of states, or that the graph passes the limit, and the time of one graph, the median of five runs in a row. Run in Vitest in Node v24.21.0 in the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-02, by a test written for the measurement and not kept. Each fold scene has A1 painted red, the fold red and the goal every cell red; the counts of the fold scenes are the same by the prototype's rule of folds, `docs/draft/widgets-prototype.html`, counted apart.

| Scene | States | Time, ms |
|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 2.1 |
| fold, 4 × 4, hole B2 | 46 | 2.9 |
| fold, 2 × 6, hole B4 | 69 | 4.0 |
| fold, 5 × 5 | 121 | 24.0 |
| fold, 6 × 6 | 576 | 122.4 |
| fold, 8 × 8 | 7 569 | 2 279.1 |
| fold, 9 × 9 | past the limit | 1 125.1 |
| fold, 10 × 10 | past the limit; 106 276 by the prototype's rule | 726.5 |
| paint, 4 × 4 with 5 cells painted — the free cells of the task `grid-56-d3-5` | 2 048 | 107.7 |
| paint, 26 × 26 | past the limit | 32.7 |

- The largest scene of the class of folding a sheet, 4 × 4, has a whole graph of tens of states; the limit leaves room for folds up to 8 × 8 and for paint on 13 free cells.
- The time of a state grows with the marks it carries: each move reads the marks of its state anew and writes them again, so the 8 × 8 sheet, with up to 64 marks a state, takes 0.3 ms a state, the slowest graph within the limit of the scenes measured; a scene past the limit stops in about a second or less, the 9 × 9 sheet the slowest of them. The 9 × 9 sheet was measured after the others, the same way, in the same session.

### 2.2. State graphs in the engines of the browsers, and a phone's stand-in

**The measurement.** `just graphs`, `scripts/graphs.ts`: the whole state graph of each scene below by the built package, `stateGraph` of `cores/search.ts` over `cells`, imported by the package's name, the median of five runs in a row; in Node v24.21.0, and by Playwright 1.65.0 in Chromium 158.0.8127.18, Firefox 159.0 and WebKit 27.2, the browsers of the devcontainer, and in Chromium with its processor slowed six times by the DevTools protocol's `Emulation.setCPUThrottlingRate`, the stand-in for a phone. On an AMD Ryzen AI 9 365 laptop, 2026-12-02, three times: the code before its moves were made faster, with the limit of 10 000 states; the faster moves with the same limit; and the faster moves with the limit of 3 000 states that `kinds/cells/index.ts` sets now. Each fold scene but the task's has A1 painted red, the fold red and the goal every cell red; the course's scenes are those of their vectors; the last scene has a number in every cell and A1 red, with folds and no goal.

Before, the limit of 10 000:

| Scene | States | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 4.5 | 3.1 | 4.0 | 4.0 | 10.6 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 92.6 | 62.0 | 144.0 | 106.0 | 687.4 |
| fold, 6 × 6 | 576 | 69.8 | 48.0 | 94.0 | 59.0 | 482.3 |
| fold, 7 × 7 | 2,116 | 390.3 | 415.1 | 472.0 | 345.0 | 2,280.6 |
| fold, 8 × 8 | 7,569 | 2,010.6 | 1,446.3 | 1,960.0 | 1,762.0 | 8,599.3 |
| paper, 6 × 6 | 2,500 | 194.8 | 164.0 | 136.0 | 176.0 | 908.2 |
| fold, 9 × 9 | past the limit | 814.9 | 568.8 | 769.0 | 844.0 | 3,586.3 |
| paint, 26 × 26 | past the limit | 23.6 | 16.3 | 28.0 | 25.0 | 97.5 |

The faster moves, the limit of 10 000:

| Scene | States | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 1.6 | 1.3 | 1.0 | 1.0 | 9.7 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 71.9 | 30.0 | 40.0 | 32.0 | 442.1 |
| fold, 6 × 6 | 576 | 26.1 | 15.8 | 20.0 | 18.0 | 252.4 |
| fold, 7 × 7 | 2,116 | 129.0 | 96.9 | 106.0 | 110.0 | 812.5 |
| fold, 8 × 8 | 7,569 | 681.0 | 488.3 | 583.0 | 590.0 | 3,064.4 |
| paper, 6 × 6 | 2,500 | 161.2 | 119.8 | 102.0 | 123.0 | 738.5 |
| fold, 9 × 9 | past the limit | 327.7 | 225.3 | 284.0 | 293.0 | 1,357.8 |
| paint, 26 × 26 | past the limit | 16.1 | 10.2 | 18.0 | 15.0 | 60.1 |

The faster moves, the limit of 3 000:

| Scene | States | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 1.6 | 1.5 | 1.0 | 1.0 | 9.4 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 45.3 | 85.9 | 62.0 | 39.0 | 551.2 |
| fold, 6 × 6 | 576 | 28.2 | 24.9 | 31.0 | 20.0 | 166.1 |
| fold, 7 × 7 | 2,116 | 151.5 | 144.8 | 169.0 | 117.0 | 902.5 |
| fold, 8 × 8 | past the limit | 76.6 | 65.6 | 70.0 | 64.0 | 392.2 |
| paper, 6 × 6 | 2,500 | 181.0 | 145.3 | 111.0 | 142.0 | 884.0 |
| fold, 9 × 9 | past the limit | 52.6 | 35.0 | 51.0 | 44.0 | 233.5 |
| paper, 8 × 8 | past the limit | 157.9 | 161.5 | 94.0 | 119.0 | 702.6 |
| paint, 26 × 26 | past the limit | 4.2 | 4.6 | 6.0 | 4.0 | 20.9 |
| fold, 26 × 26, a number in every cell | past the limit | 1,654.0 | 748.8 | 918.0 | 791.0 | 4,286.4 |

- The moves made faster take the sheet of 8 × 8 under folds from 1.4–2.0 s to 0.5–0.6 s in the three engines, and from 8.6 s to 3.1 s on the stand-in for a phone: still seconds. With the limit of 3 000 every graph within it ends under a second on the stand-in — the slowest the sheet of 7 × 7 under folds and paper of 6 × 6, about 0.9 s —, and so does the search that stops at the limit on the sheets of folds, paper and paint past it.
- Firefox and WebKit stay within about 1.5 times Chromium's time at full speed, either way of it; Node is no faster than the browsers.
- The limit counts states, not the marks they carry: the sheet of 26 × 26 with a mark on every cell carries 676 marks a state, and its search stops at the limit after 0.7–1.7 s at full speed and 4.3 s on the stand-in.
- Every time of Firefox and WebKit is whole milliseconds, their clock in this page being that coarse, so their times of a few milliseconds are rough; the times move by tens of percent from run to run on this laptop: the paint of the task took 30.0 ms in Chromium in one run of the same code and 85.9 ms in the next.

## 3. The canvas of `cells` against the prototype

### 3.1. A fold of the sheet of 4 × 4 on the table, frame by frame

**The measurement.** `just compare-prototype <folder>`, `scripts/compare-prototype.ts`: the fold along v1 of the sheet of 4 × 4 with A1 painted — the prototype's first task, the scene vector `fold-4x4-a1` —, its smaller part laid over, on the table in the dark theme, as the widget's canvas draws it and as the canvas of the prototype's widget of folds and paint does, `docs/draft/widgets-prototype.html`. The widget is opened by the test host with its motion, in the mode for a child; the fold is the button of v1's tab pressed in a frame, the prototype's its own `NTFold.show.folds(["v1"])` in a frame, so that each begins at a frame of its page. Both pages run by Playwright's clock, which gives a frame every 16 ms, from the same time; seven frames are read from each canvas by `getImageData`, in the middle of the frame named. Both canvases are 800 × 500 pixels, a device pixel to a CSS pixel; the names of the rows and columns are hidden in both, their colour made transparent, since the prototype asks for a face the network would bring and the widget takes the system's; every request but the two pages is refused. A pixel differs where one of its channels, the canvas laid over its stage first, differs by more than 32 of 255; a frame passes with no more than 1% of its pixels differing. Run by Playwright 1.65.0 in Chromium 158.0.8127.18, the browser of the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-02. The light theme is left out: there the widget's flap is lit apart from the prototype's on purpose, to read on the light stage.

As the script prints it — the frames in flight below upright, past upright, at the flap's first touch of the sheet, pressed with the paint coming on, opening past upright, nearly open, and at rest with the paint all on:

| Frame | Since the fold began, ms | Pixels that differ at all | Pixels that differ by more than 32/255 | Their share | Within 1% |
|---|---|---|---|---|---|
| flight | 128 | 0 | 0 | 0.00% | yes |
| upright | 192 | 0 | 0 | 0.00% | yes |
| touch | 336 | 0 | 0 | 0.00% | yes |
| paint | 896 | 0 | 0 | 0.00% | yes |
| opening | 1344 | 0 | 0 | 0.00% | yes |
| open | 1472 | 0 | 0 | 0.00% | yes |
| rest | 3200 | 0 | 0 | 0.00% | yes |

- Every frame of the widget is the prototype's to the pixel: the canvas plays the prototype's list of shapes in its order, its camera, its spring stepped the same way and its tones of the dark theme, so the same engine draws the same pixels. The threshold of 1% is met with all its margin; it is there for a rounding of a shade or an edge that a change of the code may yet bring.
- The tests in Node hold the numbers this rests on — the camera, the spring, the order and the tones of the list —, and the script's own test holds that each frame read falls in the phase of the fold it is named for. The comparison is no test of CI: it is run again by hand, after a change of the drawing of the sheet on the table.

## 4. The canvas of `cells` on the stand-in for a phone

### 4.1. Frames of sheets up to 26 × 26 from both places of the eye

**The measurement.** `just frame-time`, `scripts/frame-time.ts`: the widget opened by the test host at a phone's width, its iframe 390 CSS pixels wide at two device pixels to one, its canvas in the proportion 16 to 10, in the dark theme, with its motion, in Chromium with its processor slowed six times by the DevTools protocol's `Emulation.setCPUThrottlingRate`, the stand-in for a phone of measurements 2.2. Each square sheet of folds below, A1 red, the last with a number in every cell too, is measured from each place of the eye: a frame at rest — the canvas drawn again for its focus, the median of 21 —, the fold along the middle line, its tab's button pressed, whose flap is half the sheet, and the eye's move to the other place, the switch pressed. Each frame the widget's document draws by `requestAnimationFrame` or by the drawing's timer is timed there: its work, the script's time from the callback's start to its end, which leaves out the browser's rasterizing and compositing of the frame; and the time since the frame before. Three rounds, the median of each figure. The least side of a cell is reckoned, not timed: the projection of `drawing/cells/table.ts` with the whole sheet framed at that width, the far row's on the table. Run by Playwright 1.65.0 in Chromium 158.0.8127.18, the browser of the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-02, its load average 2.1 of its 20 processors as the run began and 3.2 as it ended.

| Sheet | Place | The least side of a cell, CSS px | A frame at rest, ms | Fold: a frame's work, median / 90%, ms | Fold: between frames, ms | Fold: frames a second | The eye's move: a frame's work, median / 90%, ms | The eye's move: between frames, ms |
|---|---|---|---|---|---|---|---|---|
| fold, 4 × 4 | table | 23.8 | 1.2 | 2.6 / 3.9 | 31.5 | 32 | 3.6 / 6.1 | 34.5 |
| fold, 4 × 4 | above | 34.8 | 1.6 | 1.8 / 3.4 | 23.2 | 43 | 2.6 / 4.3 | 24.9 |
| fold, 6 × 6 | table | 16.7 | 1.4 | 2.4 / 3.4 | 26.2 | 38 | 3.1 / 5.9 | 24.4 |
| fold, 6 × 6 | above | 25.4 | 1.2 | 2.3 / 3.0 | 21.6 | 46 | 3.3 / 5.3 | 28.2 |
| fold, 8 × 8 | table | 12.8 | 1.9 | 2.8 / 4.1 | 26.4 | 38 | 3.5 / 6.3 | 25.9 |
| fold, 8 × 8 | above | 20.0 | 1.8 | 2.7 / 4.5 | 26.7 | 37 | 3.4 / 5.7 | 36.7 |
| fold, 9 × 9 | table | 11.5 | 2.3 | 3.2 / 4.4 | 29.5 | 34 | 4.1 / 7.0 | 30.7 |
| fold, 9 × 9 | above | 18.0 | 2.0 | 2.8 / 3.8 | 24.1 | 41 | 4.1 / 7.0 | 29.0 |
| fold, 12 × 12 | table | 8.7 | 5.6 | 5.5 / 9.8 | 51.6 | 19 | 5.6 / 11.1 | 43.1 |
| fold, 12 × 12 | above | 14.0 | 5.6 | 5.8 / 16.8 | 51.0 | 20 | 9.1 / 16.8 | 64.5 |
| fold, 16 × 16 | table | 6.6 | 10.2 | 5.7 / 8.0 | 37.3 | 27 | 6.5 / 12.1 | 40.0 |
| fold, 16 × 16 | above | 10.7 | 8.7 | 5.7 / 9.8 | 33.7 | 30 | 6.4 / 8.8 | 38.8 |
| fold, 20 × 20 | table | 5.3 | 17.6 | 9.7 / 19.0 | 60.1 | 17 | 8.0 / 9.7 | 48.5 |
| fold, 20 × 20 | above | 8.7 | 23.3 | 10.2 / 16.9 | 58.2 | 17 | 7.8 / 19.2 | 48.3 |
| fold, 26 × 26 | table | 4.1 | 20.7 | 12.4 / 17.7 | 60.7 | 16 | 11.9 / 15.8 | 50.0 |
| fold, 26 × 26 | above | 6.8 | 21.3 | 14.3 / 27.4 | 58.5 | 17 | 11.4 / 19.1 | 48.6 |
| fold, 26 × 26, a number in every cell | table | 4.1 | 33.8 | 18.2 / 25.5 | 72.7 | 14 | 22.7 / 43.3 | 62.7 |
| fold, 26 × 26, a number in every cell | above | 6.8 | 34.9 | 22.2 / 33.8 | 67.7 | 15 | 21.8 / 39.0 | 115.4 |

- The time of a frame is the same from either place, within what the load moves it by: the list a frame draws is the same, and the eye only lays it otherwise. So the frame's time sets no bound between the places, and the eye's first place is set by the size a cell is laid at: on the table at the phone's width the far row of a sheet of 9 × 9 is 11.5 CSS px, which holds a word at the drawing's least size, 11 px, and of 10 × 10, reckoned the same way, 10.4. The eye first stands on the table over a sheet whose longer side is 9 cells or less, above a larger one, where the same sheet's cells are about half as large again.
- A frame's work grows with the sheet, from 2–3 ms on a sheet of 4 × 4 to 12–14 ms on 26 × 26 and 18–23 ms with a number in every cell. The time between frames has a floor of about 22–35 ms on the stand-in even on the smallest sheet, the browser's own work of a frame, slowed as well, and reaches 58–61 ms, 16–17 frames a second, in a fold of 26 × 26, and 68–73 ms, 14–15 a second, with every cell numbered: the fold, about a second and a half, and the eye's move, half a second, run their whole time in fewer frames. The times move by tens of percent from run to run: here the sheet of 12 × 12 came out slower than 16 × 16, and a run of the same code under a load average of 6–13 gave up to 106 ms between frames.
- The still sheet is not cached on a canvas of its own: the slowest frames, a fold along the middle line and the eye's move, change every cell — the flap turns half the sheet and shades the half under it as it rises, the eye's move moves the whole —, and the canvas's own work is a third of the time between frames or less.
- No framing lays the cells of a large sheet at a finger's size at the phone's width: WCAG 2.2 asks a pointer's target of at least 24 by 24 CSS px (sources 3.1), which the cells reach from above on sheets of 6 × 6 and less and on the table only nearly, on 4 × 4. The room the view keeps for a flap's lift costs the largest sheet most, so from above it is the least in which a fold of a sheet's smaller part keeps every corner of its flap on the canvas, on every sheet up to 26 × 26 — 0.3 of the longer side, where 0.25 lets the flap off the canvas on 24 × 24 and 26 × 26 —, against the prototype's 0.45, which the table keeps: a cell of 26 × 26 from above is 6.8 CSS px at the phone's width, not 6.2, and 12.2 at 700, not 11.0, reckoned the same way; with no room for the lift at all it would be 8.1 at the phone's width, a fold's flap leaving the canvas. A fold of a sheet's larger part, by a drag from it or Shift on a tab, leaves the canvas from either place, as it does on the table with the prototype's room.
- The measurement is no test of CI: it is run again by hand, `just frame-time [rounds]`, after a change of what a frame draws.

### 4.2. Frames of the sheet of 26 × 26 covered with figures

**The measurement.** As in 4.1, by `just frame-time` restricted to the sheets of 26 × 26 by its third argument, `node scripts/frame-time.ts 3 6 "26 × 26"`: the sheet of folds, the same with a number in every cell, and the same that lays dominoes too, opened at a state with every cell covered, each row by 13 dominoes side by side — 338 cards, a figure's card for every two cells, the most a sheet of 26 × 26 holds. Two runs, one after the other, on the same laptop and browser as 4.1, 2026-12-03, each the median of three rounds; the machine's load moved through both, the load average 12.2 as the first began and 5.2 as it ended, 4.8 and 12.8 for the second.

| Run | Sheet | Place | A frame at rest, ms | Fold: a frame's work, median / 90%, ms | Fold: between frames, ms | The eye's move: a frame's work, median / 90%, ms | The eye's move: between frames, ms |
|---|---|---|---|---|---|---|---|
| 1 | fold | table | 26.0 | 13.6 / 25.6 | 64.8 | 15.2 / 27.8 | 66.2 |
| 1 | fold | above | 34.0 | 17.9 / 33.5 | 68.2 | 15.0 / 28.9 | 65.9 |
| 1 | a number in every cell | table | 46.6 | 27.2 / 50.0 | 100.8 | 27.4 / 39.7 | 105.7 |
| 1 | a number in every cell | above | 43.7 | 24.1 / 42.2 | 75.2 | 25.3 / 44.4 | 118.5 |
| 1 | a domino on every two cells | table | 38.9 | 19.1 / 31.9 | 68.2 | 27.2 / 41.5 | 74.5 |
| 1 | a domino on every two cells | above | 48.3 | 20.0 / 33.1 | 61.7 | 27.4 / 65.1 | 84.7 |
| 2 | fold | table | 21.2 | 11.4 / 22.0 | 51.5 | 14.8 / 34.2 | 66.3 |
| 2 | fold | above | 22.2 | 13.0 / 24.4 | 57.8 | 14.4 / 33.8 | 60.9 |
| 2 | a number in every cell | table | 38.7 | 20.5 / 35.1 | 73.1 | 28.0 / 40.1 | 110.4 |
| 2 | a number in every cell | above | 41.0 | 21.3 / 32.8 | 65.0 | 25.0 / 52.7 | 105.6 |
| 2 | a domino on every two cells | table | 54.0 | 27.4 / 47.8 | 96.9 | 32.5 / 56.1 | 85.7 |
| 2 | a domino on every two cells | above | 40.7 | 23.3 / 31.5 | 69.6 | 52.0 / 69.4 | 143.4 |

- A sheet covered with figures draws a frame in about the time the sheet with a number in every cell does, the slowest sheet of 4.1: the two change places between the runs, by as much as the load moves either, and both stay above the plain sheet. A card is three fills and no word; a frame of the covered sheet draws about 1,000 fills more than the plain sheet, where the numbered one draws 676 words more.
- The time between frames of a fold of the covered sheet, 62–97 ms, 10–16 frames a second, lies within that of the numbered sheet, 65–101 ms; of the eye's move, 75–143 ms against 106–119. The load of this machine moved the numbers of the same sheet by up to half between the runs.
