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

- The row of epic E1 is its window from its first day, 2026-12-01, to the start of the session that archived it, 2026-12-02T00:44. The epic was seven tasks of documents, with no code. With 342 main calls, at least the 300 a reference needs, it is the repository's reference: a later row is compared with its 132.9 thousand for a main call and its 132.5 among the first 80. No threshold of a new analysis is met.
- The row of epic E2 starts where E1's ends, 2026-12-02T00:44, not at the start of its first day, which would count E1's last tasks again; so it holds the session that archived E1 and planned E2, and the sessions of its first six tasks, to the start of the session of its last task, which archived it, 2026-12-02T03:06. The epic was the repository's first code. Its 158.4 thousand for a main call are 19% above the reference, 132.9, and its 157.0 among the first 80 are 18% above 132.5: under the threshold's 25%. `docs-budgets.json` raises no budget, and the repository is not a quarter old. No threshold is met, so no analysis is set.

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
