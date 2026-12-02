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

- The row of epic E1 is its window from its first day, 2026-12-01, to the start of the session that archived it, 2026-12-02T00:44. The epic was seven tasks of documents, with no code. With 342 main calls, at least the 300 a reference needs, it is the repository's reference: a later row is compared with its 132.9 thousand for a main call and its 132.5 among the first 80. No threshold of a new analysis is met.
