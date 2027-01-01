# widgets — measurements

> The results of the repository's measurements: what was measured, how, on what, and what numbers came out. [architecture.md](architecture.md) and the decision log hold no numbers of measurements themselves. A measurement is cited by section: `measurements 1.1`.
>
> The model is `spec/docs/measurements.md`. An external fact a measurement rests on is a record of [sources.md](sources.md).

## 1. Claude Code sessions

### 1.1. Epics at their archive

**The measurement.** `just -f spec/justfile tokens-report --since <first day of the epic> --row` reads this machine's Claude Code transcripts of the folder `-workspaces-widgets` and prints one row of the table below: from the epic's first day to the start of the session that archived it, so that the archive is not in it. What it counts and how is spec's recipe, measurements 1.1 spec; the table's columns and when a new analysis is due are spec's, measurements 1.9 spec. The figures are only sums, with no text of transcripts.

| Project | Window, UTC | Sessions | Calls, main / subagents | Context of a call, k, main / subagents | Compactions | Cost at API prices | Context of a main call among its session's first 80, k | Sessions that lead / tasks' sessions: calls · context, k · among the first 80, k |
|---|---|---|---|---|---|---|---|---|
| `-workspaces-widgets` — epic E1, at its archive | 2026-12-01T00:00 … 2026-12-02T00:44 | 8 | 342 / 261 | 132.9 / 79.4 | 0 | $37.89 | 132.5 | — / 342 · 132.9 · 132.5 |
| `-workspaces-widgets` — epic E2, at its archive | 2026-12-02T00:44 … 2026-12-02T03:06 | 7 | 478 / 124 | 158.4 / 67.0 | 0 | $43.36 | 157.0 | — / 478 · 158.4 · 157.0 |
| `-workspaces-widgets` — epic E3, at its archive | 2026-12-02T03:06 … 2026-12-02T09:50 | 5 | 311 / 1,509 | 137.3 / 185.6 | 1 | $125.08 | 132.9 | 53 · 78.3 · 78.3 / 1,406 · 202.4 · 183.9 |
| `-workspaces-widgets` — epic E4, at its archive | 2026-12-02T09:50 … 2026-12-03T16:58 | 3 | 519 / 3,722 | 193.1 / 182.9 | 3 | $315.76 | 114.0 | 471 · 197.7 · 113.0 / 2,995 · 203.1 · 155.6 |
| `-workspaces-widgets` — epic E5, at its archive | 2026-12-03T16:58 … 2026-12-04T02:43 | 2 | 300 / 1,879 | 164.2 / 144.4 | 1 | $119.37 | 90.1 | 195 · 143.4 · 90.1 / 1,421 · 164.0 · 130.6 |
| `-workspaces-widgets` — epic E8, at its archive | 2026-12-04T02:43 … 2026-12-04T16:40 | 3 | 332 / 1,784 | 163.7 / 159.9 | 2 | $125.63 | 115.7 | 224 · 161.3 · 95.3 / 1,266 · 188.2 · 141.9 |
| `-workspaces-widgets` — epic E9, at its archive | 2026-12-04T19:00 … 2026-12-05T00:23 | 2 | 214 / 1,376 | 213.1 / 168.2 | 0 | $92.80 | 165.2 | 163 · 210.4 · 165.2 / 1,185 · 182.5 · 134.9 |
| `-workspaces-widgets` — epic E7, at its archive | 2026-12-05T00:51 … 2026-12-05T04:08 | 2 | 128 / 638 | 182.8 / 154.7 | 0 | $42.86 | 148.0 | 116 · 166.7 · 148.0 / 499 · 175.3 · 127.2 |
| `-workspaces-widgets` — epic E6, at its archive | 2026-12-05T04:08 … 2026-12-07T17:45 | 8 | 2,410 / 31,904 | 204.3 / 184.8 | 42 | $2,641.01 | 118.7 | 2,297 · 205.5 · 114.4 / 25,270 · 206.1 · 167.6 |

- The row of epic E1 is its window from its first day, 2026-12-01, to the start of the session that archived it, 2026-12-02T00:44. The epic was seven tasks of documents, with no code. With 342 main calls, at least the 300 a reference needs, it was the repository's reference until E6's analysis: a row before it is compared with its 132.9 thousand for a main call and its 132.5 among the first 80. No threshold of a new analysis is met.
- The row of epic E2 starts where E1's ends, 2026-12-02T00:44, not at the start of its first day, which would count E1's last tasks again; so it holds the session that archived E1 and planned E2, and the sessions of its first six tasks, to the start of the session of its last task, which archived it, 2026-12-02T03:06. The epic was the repository's first code. Its 158.4 thousand for a main call are 19% above the reference, 132.9, and its 157.0 among the first 80 are 18% above 132.5: under the threshold's 25%. `docs-budgets.json` raises no budget, and the repository is not a quarter old. No threshold is met, so no analysis is set.
- The row of epic E3 starts where E2's ends, 2026-12-02T03:06, though its first day is the same 2026-12-02, so as not to count E2 again; so it holds four sessions of their own — the one that archived E2, the planning of E3, the putting off of the deletion of the drafts and the epic's first task — and then one session, from 2026-12-02T04:16, that ran the other eleven tasks, each in a subagent of its own, to the start of the subagent that archived the epic, 2026-12-02T09:50. That session's 53 main calls only led the tasks, and its subagents' 1,461 calls did them: the tasks' work is in the subagents' 185.6 thousand a call, which the threshold does not count. The 137.3 thousand for a main call are 3% above the reference, 132.9, and the 132.9 among the first 80 are 0.3% above 132.5: under the threshold's 25%. `docs-budgets.json` raises no budget, and the repository is not a quarter old. No threshold is met, so no analysis is set.
- The row of epic E4 starts where E3's ends, 2026-12-02T09:50, and ends at the start of its archive in the same session, 2026-12-03T16:58. It holds three sessions, each leading its tasks in subagents of their own: the end of E3's orchestrator session, which went on past E3's archive to lead the tasks outside an epic between the two epics, its one compaction of the main calls, two more in its subagents; the planning of E4, a short one; and E4's orchestrator session, which led all fourteen tasks, two at a time, merged them into the epic's branch and ran its checks, with no compaction. Both conditions of the threshold are met. The 193.1 thousand for a main call are 45% above the reference, 132.9, over 519 main calls; by the analysis's first step, the 114.0 among a session's first 80 are 14% below 132.5, so the excess is the length of the two orchestrator sessions, not what the sessions read. `docs-budgets.json` has had four raises since the repository's first — the questions' table once, a section of the architecture three times, which the epic's last summary split into three and took back. Its analysis is measurements 1.2.
- The row of epic E5 starts where E4's ends, 2026-12-03T16:58, and ends at the start of its archive in the same session, 2026-12-04T02:43. It holds two sessions: the planning of E5 and E5's orchestrator session, which led all fourteen tasks in subagents, two at a time, merged them into the epic's branch, ran its checks, closed SonarCloud's and CodeQL's findings on the pull request and archived the epic, with one compaction of its main calls. Its 164.2 thousand for a main call are 24% above the reference, 132.9, over 300 main calls: under the threshold's 25%; the 90.1 among a session's first 80 are 32% below 132.5. The tasks' work is in the subagents' 1,879 calls at 144.4 thousand a call, which the threshold did not count then. `docs-budgets.json` has raised no budget since the last analysis: its one change dropped the repository's own limit of `run/QUESTIONS.md` for spec's. No threshold is met, so no analysis is set.
- The row of epic E8 starts where E5's ends, 2026-12-04T02:43, and ends at the start of its archive in the same session, 2026-12-04T16:40; E6 and E7 are epics for later, with no rows yet. It holds three sessions: the end of E5's closing session, the planning of E8 and E8's orchestrator session, which led all twelve tasks in subagents, two at a time, merged them into the epic's branch, ran its checks, closed SonarCloud's findings on the pull request and archived the epic, with two compactions of its main calls. Its 163.7 thousand for a main call are 23% above the reference, 132.9, over 332 main calls: under the threshold's 25%; the 115.7 among a session's first 80 are 13% below 132.5. The tasks' work is in the subagents' 1,784 calls at 159.9 thousand a call, which the threshold did not count then. `docs-budgets.json` has raised no budget since the last analysis. No threshold is met, so no analysis is set.
- The row of epic E9 starts at the author's start of the epic, 2026-12-04T19:00, after the tasks outside an epic that followed E8, and ends at the start of its archive in the same session, 2026-12-05T00:23. It holds two sessions, the last E9's orchestrator session, which planned the epic with the author, led all seven tasks and one fix of SonarCloud's findings in subagents, one at a time, merged them into the epic's branch, ran its checks and archived the epic, with no compaction. Its 214 main calls are short of the 300 the first condition needs; their 213.1 thousand a call are 60% above the reference, 132.9, as an orchestrator's calls are when its whole epic stays in one context; the 165.2 among a session's first 80 are 25% above 132.5, 24.7% unrounded: under the threshold. The tasks' work is in the subagents' 1,376 calls at 168.2 thousand a call, which the threshold did not count then. `docs-budgets.json` has raised no budget since the last analysis. No threshold is met, so no analysis is set.
- The row of epic E7 starts at the author's start of the epic, 2026-12-05T00:51, the commit of its plan, and ends at the start of its archive in the same session, 2026-12-05T04:08. It holds two sessions: the last eleven calls of the session that planned E7 after E9's archive, and E7's orchestrator session, which asked the author the epic's open questions, led its four tasks in subagents, one at a time, merged them into the epic's branch, closed one finding of SonarCloud's, ran the checks and archived the epic, with no compaction; one of its subagents stopped at the API's limit and went on where it stopped. Its 128 main calls are short of the 300 the first condition needs; their 182.8 thousand a call are 38% above the reference, 132.9, as an orchestrator's calls are when its whole epic stays in one context; the 148.0 among a session's first 80 are 12% above 132.5: under the threshold. The tasks' work is in the subagents' 638 calls at 154.7 thousand a call, which the threshold did not count then. `docs-budgets.json` has raised no budget since the last analysis. No threshold is met, so no analysis is set.
- The row of epic E6 starts where E7's ends, 2026-12-05T04:08, and ends at the start of its archive in the same session, 2026-12-07T17:45. It holds eight sessions: the planning of E6 and its orchestrator's sessions, each started where the last one stopped, which led the epic's tasks in subagents, two or three at a time, split its large tasks, merged them into the epic's branch, ran its checks and archived the epic. Its 2,410 main calls at 204.3 thousand a call are 54% above the reference, 132.9: the first condition is met. The 118.7 among a session's first 80 are 10% below 132.5. `docs-budgets.json` has raised one budget three times since the last analysis, `run/QUESTIONS.md` to 64, 72 and 96 KB, for the rows «For spec's registers» that E6 decided in widgets while spec has still to record them: the second condition is met too. So an analysis is set, a task of `run/TASKS.md`. The tasks' work is in the subagents' 31,904 calls at 184.8 thousand a call, which the threshold did not count then.

The last column is measured by the recipe of 2026-12-22 for every row at once, from the same transcripts: a subagent of 80 calls or more is a task's session, the session it ran in leads, and any other main session is a task's too. E6's cost holds its 6,691 calls of Fable 5.2, which had no price at its archive.

**The reference** of a task's session is E5's row, 164.0 thousand a call and 130.6 among the first 80: the first epic of code run by the measures of E4's analysis. E1's 132.9 is of seven tasks of documents, and every epic of code since is above it. The reference of a session that leads is spec's, measurements 1.9 spec.

Last analysis: measurements 1.3, 2026-12-22.

### 1.2. The threshold met at epic E4: the budgets and the orchestrator's session

**The measurement.** The window of E4's row, 2026-12-02T09:50 to 2026-12-03T16:58, read again on 2026-12-03 by `just -f spec/justfile tokens-report --project=-workspaces-widgets --since 2026-12-02T09:50 --until 2026-12-03T16:58`: 512 main calls at 191.2 thousand, against the row's 519 at 193.1, read while the last session ran — under 2% apart, which changes no conclusion. Its `--classes` counts only the executors of spec's orchestrator, started by `claude -p`, and finds none here. So each orchestrator session's transcript was read by a script of the analysis, not kept, which counts only numbers: the context of each main call, as tokens-report sums it; and what entered the context between calls, by kind — a tool's result by the tool and, for Bash, by what the command did, a subagent's report, a notification, a prompt, the model's own output —, in characters, as tokens at the window's 2.41 characters a token, and as what it carried: its tokens times the main calls from its entry to the session's next compaction or end. The raises are `git log -p docs-budgets.json`, and the sizes of the files and sections at each commit are measured as the documents' check measures them, a section its own text to the next heading.

**The sessions.**

| Session | Main calls | Context of a main call, k | By its calls in the window, 1–80 / 81–160 / 161–240 / 241 on, k | Compactions | Subagents' calls |
|---|---|---|---|---|---|
| E3's orchestrator, past E3's archive | 222 | 211.8 | 194.7 / 293.7 / 128.2 | 1, at its call 151, at 368 thousand | 1,301 |
| the planning of E4 | 41 | 116.7 | — | 0 | 0 |
| E4's orchestrator | 249 | 185.1 | 101.8 / 178.8 / 259.6 / 318.9 | 0; its largest call 323.9 thousand | 2,421 |

- E4's orchestrator starts below the reference and gathers about 1.1 thousand tokens a call, 19 thousand a task, never dropping: from 101.8 thousand over its first 80 calls to 318.9 over its last; a compaction comes at 400 thousand, so an epic a few tasks longer would have compacted in the middle of its runs. E3's orchestrator entered the window already long, its first 80 calls here at 194.7, and fell to 128.2 after its compaction.
- What E4's orchestrator gathered and what it carried, of the 46.1 million tokens of context its calls read:

| What entered | Count | Tokens, k | Carried, M | Share of its context |
|---|---|---|---|---|
| its own output — commands, words to the author, the agents' briefs, thinking | 249 calls | 116.6 | 14.06 | 30.5% |
| the subagents' reports, as messages, about 1.9 thousand tokens each | 15 | 28.1 | 3.94 | 8.6% |
| notifications of a subagent or a run in the background | 69 | 27.5 | 3.67 | 8.0% |
| files read by `sed`, `cat`, `grep` and the like | 80 | 33.0 | 4.43 | 9.6% |
| merges into the epic's branch and their conflicts | 36 | 18.9 | 2.82 | 6.1% |
| the start: instructions, the lists of skills, agents and tools, the memory | — | 21.8 | 5.00 | 10.9% |
| the lists of tools as they change | 148 | 7.4 | 0.92 | 2.0% |
| the author's prompts | 17 | 2.9 | 0.55 | 1.2% |
| `git log`, `status`, `commit`, `diff`, `show` and `gh` | 41 | 9.9 | 1.67 | 3.6% |
| the checks: `just ci`, Vitest, the documents' check | 39 | 7.9 | 0.88 | 1.9% |
| the subagents' results as tools | 14 | 6.1 | 0.93 | 2.0% |

  The rest of its context is the system prompt and the tools' definitions every call carries. The checks cost little, their logs already in files; the reports and the merges, with the commands that resolved the merges, are about a fifth of what it gathered.
- What the threshold misses. The orchestrators' main calls only lead: $35.09 of the window's $315.18 at API prices, and the excess over the reference, about 30 million tokens of cache read, about $6 of it. The tasks ran in subagents: the fourteen of E4's tasks took 98 to 192 calls each, 2,026 calls at 200.8 thousand a call, 147.3 among each one's first 80 — 11% above the reference's 132.5, which the threshold does not count. Their sessions read the drawing's largest modules again and again, a part at a time: `drawing/cells/tablePlay.ts` and `drawing/cells/tableList.ts`, 52 and 57 KB, about 140 times each across the window.

**The raises.**

| Raise | Limit | Grew by | Since |
|---|---|---|---|
| `run/QUESTIONS.md`, 24 → 32 KB | the file | the rows «For spec's registers» waiting for spec's answer, 1–3 KB each, to 25.9 KB | the move to spec's tag that answered them took it to 17.0 KB, under the default limit, and the raise is taken back |
| `architecture 3.9`, 24 → 32, 36 and 38 KB | the section | the kind `cells`, one section for its sheet, its operations and goals, its drawing and its handles, 24.5 KB at E4's planning — within 0.1 KB of its limit —, which ten tasks of E4 each grew by an operation and its goals or by its drawing, 0.3–2.9 KB a task, two of them at a time, to 38.5 KB | split by E4's summary into the kind, its operations and goals, and its drawing and handles, 13.9, 16.2 and 12.9 KB now, with no cut and no limit of its own |

- No text was too long: each raise held new content once — a question for spec, an operation and its drawing —, with no history and no repeat. A limit was raised where a section had to be split: under two tasks at a time, raising a number is the change least likely to clash with the other task's edit of the same section, and the split waited for the summary.
- The section of the operations of `cells` holds a paragraph an operation, 1–2.5 KB each, and its drawing's section a paragraph each too: they grow with every operation and will reach their limits in a few more.

**What changes.**
- The budgets: a raise is kept for a text that cannot be split along its parts — one table, one entry, one row —; the planning of an epic splits first a file or a section its tasks will grow that stands within a fifth of its limit, and a task that would still pass a limit splits the text along its parts instead of raising it. `docs-budgets.json` drops the questions' limit. That the documents' check lists what stands near its limit, spec has decided; until it does, the planning measures by hand.
- The orchestrator: each executor rebases its commit onto the epic's branch, resolves the conflicts and takes the next free numbers itself before it reports, so the orchestrator merges fast-forward and resolves nothing; a report is at most 15 lines, a check's log a file; the orchestrator keeps the epic's state in a file of its scratchpad, so a compaction or a new session loses nothing. By the shares above, that moves the merges and part of the reports and commands out — an estimate of a seventh to a fifth of what it gathers, to be measured at the archive of the first epic run this way.
- The session's length is not capped: its excess costs about $6 of an epic's $315, and a new session every few tasks would need the author, who is away while an epic runs. The threshold now holds the tasks' sessions, subagents of 80 calls or more among them, and gives a leading session a reference of its own. The drawing's largest modules are split by what each operation lays and plays, so that a task reads its own.

### 1.3. The threshold met at epic E6: its tasks, its orchestrator and the questions' table

**The measurement.** The window of E6's row, 2026-12-05T04:08 to 2026-12-07T17:45, read again on 2026-12-22 from the same transcripts: 2,407 main calls at 204.3 thousand, against the row's 2,410 at 204.3. A script of the analysis, not kept, counted only numbers, as in measurements 1.2: the context of each call; what entered between calls, by kind and by file, and what it carried to the next compaction. What a file carried is shared by characters, 2.44 a token, so it is an estimate. A session that leads has a subagent of 80 calls or more, and such a subagent is a task's session.

**Where E6's $2,641 went.**

| Who | Sessions | Calls | Context of a call, k | Among the first 80, k | Cost |
|---|---|---|---|---|---|
| the tasks' subagents | 175 | 25,160 | 206.2 | 167.7 | $2,040 |
| the sessions that lead | 6 | 2,297 | 205.5 | 114.4 | $154 |
| searches and reviews in subagents of fewer calls, and two sessions that lead none | 221 | 6,854 | 106.0 | — | $447 |

- The threshold of E6 was met by the main calls, 6% of the cost. The tasks' subagents are 77%, and by the new reference they meet it too: 206.1 thousand a call against E5's 164.0, 26% above.
- An orchestrator's session starts near 115 thousand over its first 80 calls, passes 300 thousand after about 240, and compacts at 365–367 thousand, down to 48–71: five compactions in six sessions, after 246 to 330 calls. Compacting it at 250 thousand instead would take its context from 205 to 141 thousand and save about $25, 1% of the epic, for seven compactions more.
- What the orchestrators carried: their own output 24.5%, the start 14.8%, files read by the shell 12.9%, reminders 12.1%, what a compaction left 8.5%, notifications 6.3%. The merges are 0.7%, against 6.1% in E4: the executors' own rebase took them out, as E4's analysis estimated.

**What the tasks' subagents carried.** By forty calls each, a call's context goes 114.8, 220.6, 258.3, 264.7 thousand: a subagent takes most of its context before its 80th call and carries it to its end.

| | E5 | E6 |
|---|---|---|
| Subagents of 80 calls or more | 11 | 175 |
| Calls of one: median, upper quartile, largest | 118, 142, 160 | 143, 167, 269 |
| Compacted, at about 370 thousand | 0 | 37 |
| Documents read by one, k tokens | 49 | 53 |
| Code and tests read by one, k tokens | 36 | 79 |

- The documents did not grow: each subagent read about 53 thousand tokens of them, 15.3 of `docs/architecture.md`, 11.6 of `docs/decisions.md` and 10.1 of RUN.md, whose 66 KB held the whole epic's bodies of tasks. They carried about 18% of the subagents' context, RUN.md alone 4%.
- The code did: 79 thousand tokens against 36. E6's tasks built whole kinds — a scene, a solver, a drawing, a lesson —, so one subagent read the shell, a neighbouring kind and the drawing's largest modules, each a part at a time.
- 59 of the 175 read whole an output Claude Code had saved to a file because it was too long for the context: 82 reads, about 14 thousand tokens each, 3% of the context carried.

**The raises.** `run/QUESTIONS.md` went from 24 KB to 64, 72 and 96: 14 rows and 23.6 KB before the first raise, 47 rows and 64.8 KB at the second, 54 rows and 71.8 KB at the third, about 1.4 KB a row, every one marked «For spec's registers». The rows said nothing twice. They stayed because spec takes them only when its session reads the inbox, after the epic, and they were still there once it had recorded them. The limit goes back to spec's own when the rows spec has recorded leave.

**What changes** for an epic led by one session:
- a task is planned for about 120 calls of its executor: one part of a kind — its scene and solver, its drawing, its lesson —, not the kind whole. A subagent of 80 to 120 calls works at E5's context; past that each call costs the whole of what was read;
- the brief carries the body of the task and names the sections and the modules to read, so the executor reads no RUN.md, and its documents by section;
- an output saved to a file is read by its end or by `grep`, never whole;
- a row «For spec's registers» leaves at the task after spec records it, not at the next move to a tag;
- the orchestrator's session stays as it is: what it could still save is 1%.

By the shares above, without RUN.md and the saved outputs a subagent's context falls by about 7%; the split of tasks gives the rest, up to E5's 164 thousand. The next epic's row shows it.

## 2. State graphs of the kind `cells`

### 2.1. Whole state graphs of folds and paint

**The measurement.** The whole state graph of each scene below by the search core, `stateGraph` of `cores/search.ts`, over the kind `cells` of `kinds/cells/index.ts`, with its folds and paint and its limit of 10 000 states: the count of states, or that the graph passes the limit, and the time of one graph, the median of five runs in a row. Run in Vitest in Node v24.21.0 in the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-02, by a test written for the measurement and not kept. Each fold scene has A1 painted red, the fold red and the goal every cell red; the counts of the fold scenes are the same by the prototype's rule of folds, [widgets-prototype.html at 503200d](https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/widgets-prototype.html), counted apart.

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

### 2.3. State graphs of every operation of `cells`, at the limit of 3 000

**The measurement.** As in 2.2, `just graphs`, by the same versions of Node, Playwright and the three browsers, on the same laptop, 2026-12-03, the median of five runs in a row, with the limit of 3 000 states that `kinds/cells/index.ts` sets: the scenes of 2.2 and, of each operation that came after them, its largest scene within the limit and scenes past it — paths, cuts along sides, along lines and through parts, dominoes and figures, the counter and the sieve on a table of numbers. The course's scenes are those of their vectors: the figure of four cells is `grid-56-d5-3`'s, one figure at a time; the path of 5 × 5 goes from A1 to E5 in all four directions; the tear is the sheet of stamps of `gaps-56-d3-1` torn into single stamps; the dominoes of 4 × 4 lie any number at once. The counter starts on A1 with the steps 1, −1, 26 and −26; the sieve counts out by every width from 2 to 12; the paper of 26 × 26 is folded at will, its state where each of its 676 cells lies; the figures of six cells take every shape of six cells, any number at once, and the first state has 121,136 moves to try. The load average was 2.0 as the run began and 1.5 as it ended; a run the same morning under a load of 9 to 19, which other work on the machine made, gave times up to three times longer in the browsers and is not recorded.

| Scene | States | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 2.8 | 0.7 | 2.0 | 2.0 | 7.3 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 105.3 | 31.0 | 46.0 | 67.0 | 264.1 |
| fold, 6 × 6 | 576 | 48.6 | 16.3 | 41.0 | 42.0 | 145.2 |
| fold, 7 × 7 | 2,116 | 195.0 | 93.0 | 169.0 | 152.0 | 876.9 |
| fold, 8 × 8 | past the limit | 110.1 | 52.1 | 76.0 | 88.0 | 458.2 |
| paper, 6 × 6 | 2,500 | 249.1 | 130.7 | 124.0 | 195.0 | 752.6 |
| path right and down, 6 × 6 | 923 | 5.0 | 3.3 | 4.0 | 5.0 | 16.4 |
| path across the sides, 4 × 4 | 2,305 | 11.1 | 7.2 | 11.0 | 10.0 | 38.2 |
| cut along sides, 2 × 4 | 1,024 | 12.6 | 8.1 | 9.0 | 7.0 | 34.5 |
| cut along lines, 6 × 7 | 2,048 | 81.9 | 46.7 | 53.0 | 61.0 | 238.0 |
| cut along parts, 2 × 5 | 650 | 9.8 | 5.9 | 6.0 | 8.0 | 27.5 |
| dominoes, 4 × 4 less two corners | 2,328 | 35.4 | 23.2 | 27.0 | 26.0 | 100.1 |
| a figure of four cells, 4 × 4 — the task `grid-56-d5-3` | 114 | 0.9 | 1.8 | 0.0 | 1.0 | 3.0 |
| counter by ±1 and ±26, 26 × 26 | 676 | 4.3 | 6.6 | 3.0 | 3.0 | 11.6 |
| sieve of 11 widths, 26 × 26 | 2,048 | 21.7 | 9.0 | 14.0 | 15.0 | 56.4 |
| fold, 9 × 9 | past the limit | 71.0 | 32.8 | 51.0 | 59.0 | 194.0 |
| paper, 8 × 8 | past the limit | 223.4 | 106.1 | 116.0 | 154.0 | 649.0 |
| paint, 26 × 26 | past the limit | 6.6 | 2.6 | 4.0 | 5.0 | 18.6 |
| path across the sides, 5 × 5 | past the limit | 12.3 | 7.6 | 12.0 | 16.0 | 44.8 |
| tear, 5 × 8 — the stamps of `gaps-56-d3-1` | past the limit | 42.5 | 20.3 | 29.0 | 29.0 | 118.0 |
| cut along lines, 26 × 26 | past the limit | 71.4 | 32.8 | 43.0 | 57.0 | 209.1 |
| dominoes, 4 × 4 | past the limit | 28.6 | 14.0 | 22.0 | 22.0 | 79.0 |
| fold, 26 × 26, a number in every cell | past the limit | 1,648.5 | 632.3 | 908.0 | 1,115.0 | 3,796.9 |
| paper, 26 × 26 | past the limit | 446.6 | 300.7 | 292.0 | 346.0 | 1,804.4 |
| figures of six cells, 26 × 26 | past the limit | 222.7 | 193.8 | 169.0 | 129.0 | 1,023.7 |

- Every graph within the limit ends under a second on the stand-in for a phone, the slowest still folds on 7 × 7, 0.9 s, and paper on 6 × 6, 0.8 s. Of the operations that came after, the slowest within the limit is the cut along the lines of 6 × 7, 0.24 s, then the course's dominoes, 0.10 s; a path, a cut along sides or through parts, a figure, the counter and the sieve take tens of milliseconds. Their states carry a few names each — a path's cells, the sides cut, the figures laid, the widths counted —, where a state of folds carries every mark of the sheet.
- Every search of theirs past the limit stops within 0.21 s on the stand-in, the course's sheet of stamps in 0.12 s. Past the limit three large sheets do not stop within a second, each by the work of a state, not by the count of states: the sheet with a number in every cell, 3.8 s, as in 2.2; paper of 26 × 26, 1.8 s, each state holding where 676 cells lie; and figures of six cells on 26 × 26, 1.0 s, its first state trying 121,136 moves.
- Node is no faster than the browsers, as in 2.2, and in this run slower than Chromium at full speed on most scenes.

### 2.4. The limit of work beside the limit of states

**The measurement.** As in 2.3, `just graphs`, by the same versions of Node, Playwright and the three browsers, on the same laptop, 2026-12-04, the median of five runs in a row, with the limit of 3 000 states, and a column more, each graph's work as the search core counts it, for a scene within the limits. The scenes are those of 2.3 and one more: paint on the sheet of 26 × 26 with a number in every cell, every cell red but the first 11 in reading order, 2,048 states as the course's paint, each of 676 marks. Two runs one after the other, the load average 2.3 as the first began, 4.1 between them and 3.7 at the end: the first with the work counted and no limit of it, as before the limit; the second with the limit of work of 6 000 000 that `kinds/cells/index.ts` sets. Runs the same night under a load of 8 to 12, which other work on the machine made, are not recorded.

The work counted, no limit of it:

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 44,550 | 2.4 | 0.8 | 1.0 | 2.0 | 7.2 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 3,210,240 | 135.0 | 37.0 | 43.0 | 100.0 | 340.0 |
| fold, 6 × 6 | 576 | 2,058,240 | 54.3 | 18.9 | 23.0 | 46.0 | 168.5 |
| fold, 7 × 7 | 2,116 | 11,388,672 | 208.3 | 113.6 | 153.0 | 200.0 | 987.3 |
| fold, 8 × 8 | past the limit of states | — | 105.8 | 68.0 | 83.0 | 102.0 | 520.8 |
| paper, 6 × 6 | 2,500 | 8,087,120 | 274.6 | 166.3 | 167.0 | 237.0 | 1,275.2 |
| path right and down, 6 × 6 | 923 | 116,660 | 4.8 | 3.9 | 5.0 | 7.0 | 27.0 |
| path across the sides, 4 × 4 | 2,305 | 316,300 | 11.3 | 7.4 | 10.0 | 16.0 | 56.1 |
| cut along sides, 2 × 4 | 1,024 | 591,370 | 12.3 | 7.1 | 9.0 | 11.0 | 43.6 |
| cut along lines, 6 × 7 | 2,048 | 3,490,827 | 87.2 | 47.4 | 62.0 | 75.0 | 308.0 |
| cut along parts, 2 × 5 | 650 | 356,949 | 9.9 | 6.0 | 6.0 | 8.0 | 47.7 |
| dominoes, 4 × 4 less two corners | 2,328 | 1,216,484 | 37.0 | 21.8 | 31.0 | 30.0 | 124.1 |
| a figure of four cells, 4 × 4 — the task `grid-56-d5-3` | 114 | 10,283 | 1.0 | 0.8 | 1.0 | 1.0 | 3.0 |
| counter by ±1 and ±26, 26 × 26 | 676 | 250,833 | 4.4 | 2.2 | 3.0 | 3.0 | 17.3 |
| sieve of 11 widths, 26 × 26 | 2,048 | 1,096,715 | 20.9 | 9.3 | 14.0 | 16.0 | 60.3 |
| fold, 9 × 9 | past the limit of states | — | 77.8 | 34.1 | 54.0 | 65.0 | 215.4 |
| paper, 8 × 8 | past the limit of states | — | 226.7 | 128.5 | 155.0 | 202.0 | 761.8 |
| paint, 26 × 26 | past the limit of states | — | 5.8 | 3.1 | 6.0 | 6.0 | 17.2 |
| path across the sides, 5 × 5 | past the limit of states | — | 11.5 | 7.8 | 15.0 | 19.0 | 48.5 |
| tear, 5 × 8 — the stamps of `gaps-56-d3-1` | past the limit of states | — | 41.0 | 24.8 | 40.0 | 41.0 | 136.3 |
| cut along lines, 26 × 26 | past the limit of states | — | 71.7 | 36.5 | 56.0 | 67.0 | 233.2 |
| dominoes, 4 × 4 | past the limit of states | — | 29.2 | 26.1 | 30.0 | 26.0 | 91.2 |
| fold, 26 × 26, a number in every cell | past the limit of states | — | 1,992.7 | 855.3 | 1,143.0 | 1,299.0 | 4,429.8 |
| paper, 26 × 26 | past the limit of states | — | 572.4 | 368.1 | 389.0 | 498.0 | 2,019.2 |
| figures of six cells, 26 × 26 | past the limit of states | — | 309.7 | 185.3 | 242.0 | 163.0 | 1,297.5 |
| paint, 26 × 26, a number in every cell, 11 cells unpainted | 2,048 | 262,552,576 | 3,173.5 | 2,592.2 | 3,840.0 | 3,976.0 | 15,651.0 |

The limit of work of 6 000 000:

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 44,550 | 1.4 | 1.5 | 1.0 | 1.0 | 4.5 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 3,210,240 | 67.0 | 36.4 | 73.0 | 57.0 | 260.7 |
| fold, 6 × 6 | 576 | 2,058,240 | 39.8 | 34.6 | 31.0 | 29.0 | 125.6 |
| fold, 7 × 7 | past the limit of work | — | 107.8 | 85.2 | 106.0 | 96.0 | 419.2 |
| fold, 8 × 8 | past the limit of states | — | 104.8 | 87.8 | 116.0 | 79.0 | 415.3 |
| paper, 6 × 6 | past the limit of work | — | 180.6 | 130.0 | 154.0 | 118.0 | 663.5 |
| path right and down, 6 × 6 | 923 | 116,660 | 6.0 | 4.5 | 6.0 | 5.0 | 19.1 |
| path across the sides, 4 × 4 | 2,305 | 316,300 | 12.0 | 8.1 | 14.0 | 11.0 | 68.4 |
| cut along sides, 2 × 4 | 1,024 | 591,370 | 13.4 | 8.7 | 13.0 | 9.0 | 51.6 |
| cut along lines, 6 × 7 | 2,048 | 3,490,827 | 57.8 | 61.2 | 90.0 | 62.0 | 273.7 |
| cut along parts, 2 × 5 | 650 | 356,949 | 7.0 | 7.1 | 10.0 | 6.0 | 48.4 |
| dominoes, 4 × 4 less two corners | 2,328 | 1,216,484 | 25.3 | 17.3 | 42.0 | 25.0 | 130.6 |
| a figure of four cells, 4 × 4 — the task `grid-56-d5-3` | 114 | 10,283 | 0.9 | 0.4 | 1.0 | 1.0 | 5.9 |
| counter by ±1 and ±26, 26 × 26 | 676 | 250,833 | 2.8 | 2.2 | 4.0 | 3.0 | 13.6 |
| sieve of 11 widths, 26 × 26 | 2,048 | 1,096,715 | 14.4 | 9.1 | 21.0 | 11.0 | 75.6 |
| fold, 9 × 9 | past the limit of states | — | 48.9 | 32.8 | 85.0 | 50.0 | 250.0 |
| paper, 8 × 8 | past the limit of work | — | 92.2 | 92.5 | 122.0 | 93.0 | 451.3 |
| paint, 26 × 26 | past the limit of states | — | 4.2 | 5.5 | 7.0 | 4.0 | 20.2 |
| path across the sides, 5 × 5 | past the limit of states | — | 7.8 | 12.6 | 18.0 | 15.0 | 57.7 |
| tear, 5 × 8 — the stamps of `gaps-56-d3-1` | past the limit of states | — | 27.3 | 19.3 | 56.0 | 38.0 | 152.0 |
| cut along lines, 26 × 26 | past the limit of states | — | 49.5 | 45.1 | 65.0 | 57.0 | 264.1 |
| dominoes, 4 × 4 | past the limit of states | — | 19.5 | 15.9 | 39.0 | 17.0 | 110.6 |
| fold, 26 × 26, a number in every cell | past the limit of work | — | 81.0 | 46.5 | 83.0 | 56.0 | 271.0 |
| paper, 26 × 26 | past the limit of work | — | 31.4 | 26.6 | 39.0 | 33.0 | 185.7 |
| figures of six cells, 26 × 26 | past the limit of work | — | 252.7 | 197.5 | 346.0 | 124.0 | 1,551.6 |
| paint, 26 × 26, a number in every cell, 11 cells unpainted | past the limit of work | — | 70.8 | 59.7 | 116.0 | 79.0 | 370.0 |

- The limit of states alone let in paint on the sheet of 26 × 26 with a number in every cell and 11 cells left: 2,048 states, as the course's paint, 82 times its work, 15.7 s on the stand-in for a phone. Past the limit of work it stops in 0.37 s; the sheet with a number in every cell under folds, 4.4 s at the limit of states, in 0.27 s; paper of 26 × 26, 2.0 s, in 0.19 s.
- A unit of work takes 55 to 158 ns on the stand-in over the scenes within the limit of states whose work passes a million, the slowest paper of 6 × 6, then the course's paint, 106 ns, and dominoes, 102 ns; so a graph within the limit of work of 6 000 000 ends within 0.95 s on the stand-in. The course's paint takes about half the limit; folds on 7 × 7, 1.0 s, and paper on 6 × 6, 1.3 s, pass it; folds on 6 × 7 and paper on 5 × 6, which a test holds, are within it.
- Figures of six cells on 26 × 26 still take 1.3 to 1.6 s on the stand-in to stop: the reading of the scene and the listing of its first state's 121,136 moves come before any work is counted, and the first state alone passes the limit. A probe in Node, written for this measurement and not kept, put about 0.15 s of Node's 0.3 s in the reading and 0.07 s in the listing.
- The weight of a move, 64 characters of key beside its state's key, and the places paper leaves out of its key come from two earlier runs of the same night, recorded here for what they decided. A probe in Node over the scenes above and paper with few lines drawn on 26 × 26 put a unit of work at 11 to 46 ns over every scene of a million or more units once a move weighs 64 and paper counts its places, where a move that weighed 1 left figures of six cells at 77 ns a unit beside folds at about 21. A run of `just graphs` with the key alone and a limit of work of 5 000 000, the load average 3.4 as it began and 2.0 at the end, stopped paper of 26 × 26 after 1.8 s on the stand-in, more time a unit than any scene within the limit of states: paper's small states lay out the whole sheet at each move.

### 2.5. A state's moves counted before they are listed

**The measurement.** `just graphs 5 cells`, the scenes of 2.4, on 2026-12-04, on an AMD Ryzen AI 9 365 laptop in the devcontainer, with no other agent or run on the machine, by Node 24.21.0 and, by Playwright 1.65.0, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone; the median of five runs in a row, at the limits of `kinds/cells/index.ts`, 3 000 states and work of 6 000 000. Two runs: before, the package built from the code before the count — the search counting a state's work once the kind had listed its moves, the polyomino making every place of its figures as it read the scene —, the load average 3.6 as it began and 3.2 at the end; after, with the count — `leastMoves` of the interface, the polyomino counting the first state's places from its forms and making them only for a state within the limit —, 4.0 and 2.9. The last two columns are the run before.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms | Node before, ms | Chromium 6× slower before, ms |
|---|---|---|---|---|---|---|---|---|---|
| fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 44,550 | 1.0 | 0.7 | 1.0 | 2.0 | 4.8 | 1.9 | 3.7 |
| paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 3,210,240 | 43.9 | 28.8 | 100.0 | 95.0 | 219.8 | 74.4 | 190.8 |
| fold, 6 × 6 | 576 | 2,058,240 | 27.2 | 16.5 | 27.0 | 50.0 | 100.3 | 26.5 | 100.3 |
| fold, 7 × 7 | past the limit of work | — | 69.6 | 51.4 | 60.0 | 61.0 | 326.0 | 69.7 | 331.2 |
| fold, 8 × 8 | past the limit of states | — | 72.7 | 50.3 | 64.0 | 65.0 | 318.7 | 71.2 | 312.7 |
| paper, 6 × 6 | past the limit of work | — | 112.7 | 93.1 | 88.0 | 87.0 | 535.6 | 112.3 | 535.1 |
| path right and down, 6 × 6 | 923 | 116,660 | 3.6 | 4.7 | 4.0 | 5.0 | 20.1 | 3.4 | 19.0 |
| path across the sides, 4 × 4 | 2,305 | 316,300 | 8.4 | 6.8 | 10.0 | 10.0 | 42.2 | 6.8 | 42.0 |
| cut along sides, 2 × 4 | 1,024 | 591,370 | 7.6 | 6.0 | 8.0 | 8.0 | 38.2 | 9.0 | 36.3 |
| cut along lines, 6 × 7 | 2,048 | 3,490,827 | 55.8 | 41.6 | 52.0 | 49.0 | 238.2 | 56.3 | 242.8 |
| cut along parts, 2 × 5 | 650 | 356,949 | 6.6 | 5.3 | 6.0 | 6.0 | 30.4 | 6.3 | 31.7 |
| dominoes, 4 × 4 less two corners | 2,328 | 1,216,484 | 27.9 | 17.9 | 28.0 | 21.0 | 112.8 | 25.7 | 113.1 |
| a figure of four cells, 4 × 4 — the task `grid-56-d5-3` | 114 | 10,283 | 0.6 | 0.5 | 1.0 | 1.0 | 3.7 | 0.6 | 3.2 |
| counter by ±1 and ±26, 26 × 26 | 676 | 250,833 | 2.9 | 1.9 | 5.0 | 2.0 | 13.0 | 3.2 | 14.7 |
| sieve of 11 widths, 26 × 26 | 2,048 | 1,096,715 | 15.2 | 9.4 | 13.0 | 11.0 | 57.6 | 14.8 | 62.4 |
| fold, 9 × 9 | past the limit of states | — | 45.4 | 31.5 | 49.0 | 49.0 | 199.4 | 46.0 | 219.6 |
| paper, 8 × 8 | past the limit of work | — | 84.9 | 61.4 | 68.0 | 66.0 | 387.0 | 86.0 | 398.1 |
| paint, 26 × 26 | past the limit of states | — | 3.7 | 2.9 | 4.0 | 4.0 | 20.3 | 4.0 | 16.3 |
| path across the sides, 5 × 5 | past the limit of states | — | 7.3 | 7.7 | 12.0 | 12.0 | 48.2 | 7.5 | 48.1 |
| tear, 5 × 8 — the stamps of `gaps-56-d3-1` | past the limit of states | — | 27.2 | 19.2 | 30.0 | 22.0 | 122.1 | 27.2 | 125.8 |
| cut along lines, 26 × 26 | past the limit of states | — | 46.9 | 33.3 | 41.0 | 50.0 | 214.5 | 47.7 | 229.5 |
| dominoes, 4 × 4 | past the limit of states | — | 19.6 | 13.8 | 23.0 | 17.0 | 94.9 | 19.4 | 87.6 |
| fold, 26 × 26, a number in every cell | past the limit of work | — | 80.8 | 34.2 | 51.0 | 42.0 | 209.2 | 79.5 | 220.2 |
| paper, 26 × 26 | past the limit of work | — | 28.9 | 24.0 | 25.0 | 26.0 | 174.8 | 30.7 | 164.1 |
| figures of six cells, 26 × 26 | past the limit of work | — | 2.6 | 1.4 | 1.0 | 1.0 | 9.1 | 207.4 | 1,039.7 |
| paint, 26 × 26, a number in every cell, 11 cells unpainted | past the limit of work | — | 56.1 | 44.8 | 65.0 | 53.0 | 316.5 | 57.2 | 287.9 |

- Figures of six cells on 26 × 26 stop in 9.1 ms on the stand-in, from 1.04 s before, and in 0.93 s in a second run before: the first state's 121,136 moves are counted from the 216 forms and none is made. Every scene stops past the limits within 0.54 s on the stand-in now, paper of 6 × 6 the slowest.
- Every other scene takes what it took before, within a run's spread: the count is what the kind counts first, and no other operation counts.
- A first version of the search, which computed a move's weight by a closure inside its loop over the states, took 1.4 to 1.7 times as long on the stand-in over the scenes within the limits — fold of 7 × 7, 569 and 716 ms against 324 and 331 ms, paper of 6 × 6, 801 and 780 against 524 and 535 —, in two runs, each beside a run before, while Chromium at full speed and Node took what they took before. The count went into a function of its own, out of the loop, and the run after above is that code.

### 2.6. The rectangle of `cells`

**The measurement.** `just graphs 5 cells`, the scenes of 2.5 and four of the rectangle, on 2026-12-05, on the same laptop in the devcontainer, with no other agent or run on the machine, by the versions of 2.5 — Node 24.21.0, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone —; the median of five runs in a row, at the limits of `kinds/cells/index.ts`, 3 000 states and work of 6 000 000; the load average 2.3 as the run began and 1.8 at the end. The rectangle's scenes: the task `grid-56-d5-1`'s vector, 6 × 6 with its goal; 9 × 9, the largest square sheet within the limit of states; 10 × 10, past it; and 26 × 26, whose first state has 123,201 rectangles to try. The rows of the other scenes are not recorded here.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| a rectangle, 6 × 6 — the task `grid-56-d5-1` | 442 | 41,013 | 0.7 | 0.6 | 2.0 | 1.0 | 3.8 |
| a rectangle, 9 × 9 | 2,026 | 188,325 | 2.5 | 2.3 | 4.0 | 3.0 | 12.9 |
| a rectangle, 10 × 10 | past the limit of states | — | 2.2 | 2.0 | 5.0 | 2.0 | 17.8 |
| a rectangle, 26 × 26 | past the limit of work | — | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 |

- The rectangle's graph is a star, the scene's own state and one state for each rectangle, which has no move of its own to try: the task's sheet ends in 3.8 ms on the stand-in, and 9 × 9, the most states the limit takes, in 12.9 ms, a fiftieth of the second a hint has.
- 10 × 10 stops at its 3,001st state, as the first state's 3,025 rectangles are played, in 17.8 ms; 26 × 26 stops on the count of its first state's rectangles, none listed, in 0.1 ms.
- The other scenes of the same run took what 2.5 gives within twice its times on the stand-in, the slowest past the limits paper of 6 × 6, 0.51 s, and fold of 7 × 7, 0.47 s.

### 2.7. Tangram pieces of `cells`

**The measurement.** `just graphs 5 cells`, the scenes of 2.6 and four of tangram pieces, on 2026-12-06, on the same laptop in the devcontainer, with no other agent or run on the machine, by the versions of 2.5 — Node 24.21.0, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone —; the median of five runs in a row, at the limits of `kinds/cells/index.ts`, 3 000 states and work of 6 000 000; the load average 6.3 as the run began, falling from a run before, and 3.7 at the end. The pieces' scenes: the task `pieces-rocket-nose`'s vector, a rocket 4 × 4 with its nose's gap and five pieces, one at a time, turned but never turned over; the same pieces two at once and every one at once, with no goal; and every one at once on a bare 26 × 26. The rows of the other scenes are not recorded here.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| tangram pieces, 4 × 4 — the task `pieces-rocket-nose` | 59 | 11,600 | 0.7 | 0.6 | 2.0 | 1.0 | 3.8 |
| tangram pieces, two at once, the rocket 4 × 4 | 881 | 406,040 | 10.1 | 7.7 | 13.0 | 8.0 | 44.3 |
| tangram pieces, every one at once, the rocket 4 × 4 | past the limit of states | — | 32.5 | 22.6 | 44.0 | 25.0 | 129.1 |
| tangram pieces, every one at once, 26 × 26 | past the limit of states | — | 18.8 | 18.0 | 33.0 | 14.0 | 107.5 |

- The task's graph, one piece at a time, ends in 3.8 ms on the stand-in, and two pieces at once in 44.3 ms, a twentieth of the second a hint has.
- Every piece at once passes the limit of states on the rocket, in 0.13 s on the stand-in, and on 26 × 26 in 0.11 s, both stopped by their count of states, not of work.
- The other scenes of the same run took what 2.5 gives within twice its times on the stand-in, the slowest past the limits paper of 6 × 6, 0.53 s, and fold of 7 × 7, 0.38 s.

### 2.8. Parts of one shape of `cells`

**The measurement.** `just graphs 5 cells`, the scenes of 2.7 and six of parts of one shape, on 2026-12-06, on the same laptop in the devcontainer, with no other agent or run on the machine, by the versions of 2.5 — Node 24.21.0, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone —; the median of five runs in a row, at the limits of `kinds/cells/index.ts`, 3 000 states and work of 6 000 000, and its count of tries of the ways, 50 000; the load average 0.7 as the run began and 1.2 at the end. The scenes: the vectors of the tasks `cutting-ways-zigzag-shape`, ten cells cut into two parts, the graph of its cut beside the reading of its ways, and `cutting-paper-three-parts`, twelve cells, read off with no moves; the ways into two parts of a bare 4 × 4 and into four of 6 × 6; and, past the tries, into two of 5 × 6 and of 26 × 26. A reading's time is the graph's of one state. The rows of the other scenes are not recorded here.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| ways into two parts alike, 10 cells — the task `cutting-ways-zigzag-shape` | 1,024 | 591,370 | 9.2 | 7.0 | 16.0 | 8.0 | 40.7 |
| cells of three parts alike, 12 cells — the task `cutting-paper-three-parts` | 1 | 0 | 0.1 | 0.2 | 0.0 | 0.0 | 0.9 |
| ways into two parts alike, 4 × 4 | 1 | 0 | 1.7 | 1.5 | 2.0 | 2.0 | 8.5 |
| ways into four parts alike, 6 × 6 | 1 | 0 | 30.5 | 29.5 | 46.0 | 24.0 | 188.6 |
| ways into two parts alike, 5 × 6 | past the tries of its reading | — | 60.9 | 59.3 | 67.0 | 53.0 | 360.7 |
| ways into two parts alike, 26 × 26 | past the tries of its reading | — | 136.6 | 89.0 | 304.0 | 107.0 | 543.7 |

- The tasks' scenes end in 41 ms on the stand-in, the zigzag's cut within the limits, the paper's reading under a millisecond.
- A reading past its tries stops in 0.36 s on the stand-in on 5 × 6 and in 0.54 s on 26 × 26, where each try grows a part across more cells: below the slowest scene past the limits of the same run, paper of 6 × 6, 0.60 s.
- The other scenes of the same run took what 2.7 gives within its times on the stand-in, the slowest past the limits paper of 6 × 6, 0.60 s, and fold of 8 × 8, 0.47 s.

### 2.9. The pile's row and lift of `cells`

**The measurement.** The whole state graph of each scene below by `prove` of `cores/search.ts` over `cells`, built from the layer by `tsc`, at the limits of `kinds/cells/index.ts`, 3 000 states and work of 6 000 000, in Node v24.21.0 in the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-22, five runs in a row, by a script written for the measurement and not kept. The scenes: six square leaves of a pile on 2 × 7, each lying on the one before, the goal `pile_at` of place 2, with its row, `"row": true`, with its lift, `"lift": true`, and with neither, a tap that chooses; and ten leaves of one cell on 1 × 10, a lift and one clue, the second leaf on the first, the goal of place 10. The counts of states are the same in every run. The load average was 84 as the runs began, other agents' tests on the machine, so the times are not recorded.

| Scene | States | Key |
|---|---|---|
| six leaves, a row | 1,957 | the second leaf |
| six leaves, a lift | 7 | the second leaf |
| six leaves, a choice | 7 | the second leaf |
| ten leaves, a lift, one clue | 768 | untold |

- A row's states are every row begun of the leaves, in any order, whatever the clues: 1 + 6 + 30 + 120 + 360 + 720 + 720 = 1,957 for six, within the limit of states; seven leaves would be 13,700, past it, so a row holds six at most, `maxRowLeaves` of `kinds/cells/pile.ts`.
- A lift's states are the sets of leaves lifted that no leaf still lying covers: a chain of leaves lifts one way, 7 states for six, and ten leaves with one clue are the most, 2^10 less the 2^8 sets with the lower leaf lifted and the upper not, 768.
- A choice beside a lift or a row is the tutor's alone, by the handle, and the search tries none: with it, each state of a row of six leaves would be seven, past the limit.

### 2.10. A step with its trail on the boards of the lessons of paths of `cells`

**The measurement.** Every way a walker of `step` with its trail can stand on a board with no walls and no rocks — a state of the trail for each self-avoiding walk from its first cell, the empty walk too —, counted by a depth-first search written for the measurement and not kept, in Node v24.21.0 in the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-22. The kind's limit, `kinds/cells/index.ts`, is 3 000 states; the vectors' proofs agree: `paths-step-trail-beside-frame` on 4 × 4 decides, a board of 5 by 5 with a trail ends `undecided: limit`.

| Board, first cell | States of the trail |
|---|---|
| 3 × 4, a corner | 309 |
| 4 × 4, a corner | 2,111 |
| 4 × 5, a corner | 13,591 |
| 5 × 5, a corner | 153,745 |

The same count of a trail a scene bounds, its walks no longer than `most`:

| Board, first cell | Most steps | States of the trail |
|---|---|---|
| 5 × 5, E1, a corner | 8 | 1,055 |
| 5 × 5, E1, a corner | 9 | 2,003 |
| 5 × 5, E1, a corner | 10 | 3,715 |
| 5 × 5 with rocks on C1, C2 and C3, E1 | 12 | 1,364 |
| 7 × 7, C1 | 8 | 2,502 |
| 7 × 7, C1 | 11 | 29,466 |

- A trail with no end is within the limit on a board of 16 cells at most. Bounded by the length of the way it is meant for, a trail stays within it on the lessons' boards of 5 by 5; the way of 11 steps on the board of 7 by 7 does not fit, so its walker leaves none, each state a cell, 49.

## 3. The canvas of `cells` against the prototype

### 3.1. A fold of the sheet of 4 × 4 on the table, frame by frame

**The measurement.** `just compare-prototype <folder>`, `scripts/compare-prototype.ts`: the fold along v1 of the sheet of 4 × 4 with A1 painted — the prototype's first task, the scene vector `fold-4x4-a1` —, its smaller part laid over, on the table in the dark theme, as the widget's canvas draws it and as the canvas of the prototype's widget of folds and paint does, [widgets-prototype.html at 503200d](https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/widgets-prototype.html). The widget is opened by the test host with its motion, in the mode for a child; the fold is the button of v1's tab pressed in a frame, the prototype's its own `NTFold.show.folds(["v1"])` in a frame, so that each begins at a frame of its page. Both pages run by Playwright's clock, which gives a frame every 16 ms, from the same time; seven frames are read from each canvas by `getImageData`, in the middle of the frame named. Both canvases are 800 × 500 pixels, a device pixel to a CSS pixel; the names of the rows and columns are hidden in both, their colour made transparent, since the prototype asks for a face the network would bring and the widget takes the system's; every request but the two pages is refused. A pixel differs where one of its channels, the canvas laid over its stage first, differs by more than 32 of 255; a frame passes with no more than 1% of its pixels differing. Run by Playwright 1.65.0 in Chromium 158.0.8127.18, the browser of the devcontainer, on an AMD Ryzen AI 9 365 laptop, 2026-12-02. The light theme is left out: there the widget's flap is lit apart from the prototype's on purpose, to read on the light stage.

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

**The measurement.** As in 4.1, by `just frame-time` restricted to the sheets of 26 × 26 by its third argument, `node scripts/frame-time.ts 3 6 "26 × 26"`: the sheet of folds, the same with a number in every cell, and the same that lays dominoes too, opened at a state with every cell covered, each row by 13 dominoes side by side — 338 cards, a figure's card for every two cells, the most a sheet of 26 × 26 holds. On the same laptop and browser as 4.1, 2026-12-03, the median of three rounds, the load average 1.3 as the run began and 2.6 as it ended.

| Sheet | Place | A frame at rest, ms | Fold: a frame's work, median / 90%, ms | Fold: between frames, ms | Fold: frames a second | The eye's move: a frame's work, median / 90%, ms | The eye's move: between frames, ms |
|---|---|---|---|---|---|---|---|
| fold | table | 22.8 | 10.8 / 21.2 | 45.2 | 22 | 11.6 / 15.4 | 43.4 |
| fold | above | 20.4 | 11.0 / 14.3 | 41.1 | 24 | 10.7 / 14.9 | 43.8 |
| a number in every cell | table | 29.2 | 19.0 / 24.3 | 72.6 | 14 | 20.5 / 33.4 | 51.4 |
| a number in every cell | above | 28.4 | 17.4 / 22.0 | 50.8 | 20 | 23.3 / 34.0 | 84.1 |
| a domino on every two cells | table | 32.3 | 16.4 / 24.4 | 56.6 | 18 | 22.2 / 25.1 | 51.0 |
| a domino on every two cells | above | 35.2 | 16.8 / 21.4 | 47.6 | 21 | 24.6 / 41.6 | 64.3 |

- A sheet covered with figures draws a frame in about the time the sheet with a number in every cell does, the slowest sheet of 4.1, and both stay above the plain sheet: a frame's work in a fold is 16–17 ms against 17–19 ms and 11 ms, and a frame at rest 32–35 ms against 28–29 ms and 20–23 ms. A card is three fills and no word; a frame of the covered sheet draws about 1,000 fills more than the plain sheet, where the numbered one draws 676 words more.
- The time between frames of a fold of the covered sheet, 48–57 ms, 18–21 frames a second, lies within that of the numbered sheet, 51–73 ms, 14–20 frames a second; of the eye's move, 51–64 ms against 51–84 ms. A second run right after, as the machine's load began to rise, gave times up to two thirds longer and is not recorded.

## 5. The local `just ci`

### 5.1. Its steps: what each checks, its time, what it caught and what it is worth

**The measurement.** `just ci` run once as it is, on the code of the epic E5's start, with every line of its output stamped by the seconds since its start and Vitest's reporter printing each file and each test slower than 300 ms; then the Node tests of `ci-test` alone, its Vitest with the coverage but without the two files `engines.test.ts`; then `ci-test` and `ci-engines` side by side, as CI runs them. Node v24.21.0, Biome 2.6.9, TypeScript 7.0.2, Vitest 5.1.2, Playwright 1.65.0 with Chromium 158.0.8127.18, Firefox 159.0 and WebKit 27.2, the devcontainer on an AMD Ryzen AI 9 365 laptop of 20 processors, 2026-12-03, nothing else running: the load average 0.9 as it began, 1.7 after `just ci` and 1.3 at the end. The times in CI are each job's of the workflow CI's last 12 green runs on GitHub, 2026-12-03, its start of a container included. What a step caught is read from this machine's Claude Code transcripts of E2–E4 — the failures in the output of a run of `just ci`, of one of its recipes or of a file of tests — and from all 73 runs of CI on GitHub so far; the figures are counts, with no text of the transcripts.

| Step | What it checks | Time here, s | Time in CI, s | What it caught in E2–E4 | Worth |
|---|---|---|---|---|---|
| `ci-lint`: `biome ci` | the format, the lint rules, the layer's purity | 0.2 | 35–78, the job | a file not formatted, a lint rule — `useMathMinMax`, `noDuplicateTestHooks`, a name declared twice —, a nested `biome.json` in a worktree; the most frequent failure of a run | high, at no cost |
| `ci-lint`: `tsc` of the four programs | types of the layer, the shell, the drawings, the tests and scripts | 0.5, the four | in the job above | a type error in a test, a syntax error, an `@ts-expect-error` left unused once the protocol's types changed | high, at no cost |
| `ci-test`: the build and the tests in Node | the package from its archive, the kind's rules and solver, every vector proved, the schema's file, the shell, the drawings' pure modules, the sample's cover, the coverage | 0.1 the build, 7 the tests | — | the sample missing a new thing a vector draws, five times; the measured scenes of `just graphs`, three; a schema's file out of date; a rule of the test host; the most failures after `ci-lint` | high, at no cost |
| `ci-test`: the tests in Chromium | each scene vector with a start played by touch, every message held to the protocol, the test host's scenarios | 791 the whole `ci-test`, of which 789 the drawing's file and, beside it, 27 the test host's | 617–880, the job | the moves of a scene missed from the turned camera, a part's box not where the widget reports it, a state that never came, in the epic's merged run too | high: the only check of what the learner touches; its cost is waits, not work |
| `ci-engines`: WebKit and Firefox | the sample of 29 vectors, 28 of them with moves to play, the test host's scenarios, in each engine | 763 | 546–804, the job | in a local run of `just ci`, nothing that Chromium passed; once, in CI, a timeout in WebKit when all three engines ran in `ci-test`, which made the harness wait for the widget's frames; once, while a test was written, a failure in Firefox alone | an engine's own way with the canvas or a touch, which has not shown yet; half the local time |
| `ci-vuln`: `npm audit` | an advisory, high or above, of what the package ships with | 0.3 | 26–58, the job | nothing: the package ships with no dependency | low, at no cost: it holds the line for the first one |
| `ci-licenses`: the licenses, `release-verify-npm` | each package of the lock file by spec's list; each `@altnovatrail` package's signature | 0.3, the two, spec's tools installed | 34–56, the job | nothing: no license outside the list, no `@altnovatrail` package in the lock | low, at no cost: it holds the line for the first one |
| `just ci` | the five in a row | 1,557 | 617–880, its slowest job, `ci-test`'s | — | — |

- The local `just ci` is its two steps with the browsers: 791 s of `ci-test` and 763 s of `ci-engines`, 99.8% of its 1,557 s; the other steps — Biome, the four programs, the audit and the licenses — take about 3 s, and the build and the 7 s of the tests in Node run inside `ci-test`, its Node tests beside Chromium's file in the same run of Vitest. A cache of `tsc` or any change to the other steps gains nothing.
- The tests in the browsers are waits, not work: the load average stayed under 2 of 20 processors through the run, and a vector takes about 7 s in each engine alike — 441 s for the 64 vectors with moves to play in Chromium, 200 s and 199 s for the sample's 28 in WebKit and Firefox. Each move played waits for its state and then `quiet` of the harness, at least three rounds of the widget's two frames and 100 ms, and each opening of a scene waits the same. So the machine can run many at once: `ci-test` and `ci-engines` side by side took 753 s together, against their 1,554 s in a row, with no step slower.
- Chromium's file, 789 s, plays each vector four times: by touch with reduced motion from each place of the eye, 441 s, and again with its motion from each place, 105 s on the table and 159 s from above; turned by a drag, 4 vectors once more, 20 s; the other 22 tests, 63 s. WebKit and Firefox do the same on the sample: 200 and 199 s with reduced motion, 96 and 108 s with motion, 19 and 20 s turned, 55 and 61 s the rest, and 10–14 s of the test host's scenarios each. The plays with motion hold the same states again; what they add is the motion's own path — the spring's frames, the parts while moving —, which the sample already draws in every engine.
- Vitest's `--shard` splits a run by files, and each drawing's tests in the browsers are one file: a shard cannot split it, so the tests of the vectors have to be split across files first, or played by several tabs of one browser at once.
- What can be made faster, by what it saves of today's run; the first five are taken, and what they gave is measured below:
  1. `ci-test` and `ci-engines` side by side, as CI runs them: `just ci` from 1,557 s to about 760 s, measured.
  2. Chromium plays every vector from one place of the eye and the other place only for the sample: the second play of the 36 vectors outside the sample, about 3.4 s each, about 125 of the 441 s.
  3. The plays with motion on the sample alone in Chromium too, as in WebKit and Firefox: about 160 of the 265 s, by the times of the other engines' sample.
  4. The vectors' tests in several files, run at once, by `--shard` or by Vitest's workers: with the machine idle, near the time of one file divided by their number, so with 1–3 above — Chromium's file about 505 s, WebKit's and Firefox's 371 and 388 s — and four files to an engine, `just ci` would be about two to three minutes, an estimate to be measured.
  5. After the review's small fixes, only the tests they touch, and the full run once on the epic's branch: it saves a whole run, at today's time 26 minutes, in each task — the sessions ran `just ci` 112 times in E2–E4, 59 of them in the window of E4 of measurements 1.1.
  6. A shorter `quiet` — fewer rounds or a shorter pause — would cut each move's wait, but the wait was made that long after a timeout in WebKit in CI, and a run on a slow runner is what it guards: last, and only with runs in CI to show it holds.

### 5.2. After it was made faster

**The measurement.** `just ci` run twice in a row as it is now — `ci-lint` first, then `ci-test` and `ci-engines` side by side, then the audit and the licenses —, with its whole time from the shell and each run of Vitest's own `Duration`; then the files of the tests in the engines alone, Chromium's and then WebKit's and Firefox's, each a run of Vitest with its JSON report, for each file's time and its tests' sum in each engine. The same machine, tools and versions as above, 2026-12-03, nothing else running: the load average 1.1 as it began, 9.1 after the first `just ci`, 7.5 at the end. The vectors' plays are in four files besides `drawing/cells/engines.test.ts`, which Vitest's 19 workers ran at once with every other file of a run. The same was measured once before with the vectors dealt among the files by their place in the list instead of by weight.

| | Before, measurements 5.1, s | Dealt by place, s | Dealt by weight, s |
|---|---|---|---|
| `just ci`, the whole | 1,557 | 203, 201 | 172, 183 |
| `ci-test`, Vitest's `Duration` | 791 | 122, 118 | 114, 127 |
| `ci-engines`, Vitest's `Duration` | 763 | 201, 200 | 170, 181 |
| Chromium's files alone, the run | 789 the drawing's file | 113 | 107 |
| WebKit's and Firefox's files alone, the run | 763 | 195 | 165 |

| File, WebKit and Firefox | Dealt by place, s | Dealt by weight, s |
|---|---|---|
| `drawing/cells/engines.test.ts`, the other tests | 157 | 161 |
| `vectors-1.engines.test.ts` | 114 | 143 |
| `vectors-2.engines.test.ts` | 193 | 156 |
| `vectors-3.engines.test.ts` | 115 | 151 |
| `vectors-4.engines.test.ts` | 173 | 162 |
| `template/engines.test.ts` | 61 | 61 |

- `just ci` takes about three minutes, from 26: its time is that of `ci-engines`, the slower of the two side by side, and `ci-lint`, the audit and the licenses add a few seconds.
- In Chromium the four files of the vectors took 93–106 s each and the drawing's other tests 73 s, against 789 s of its one file before, which played each vector four times, one after another.
- Dealt by their place in the list, a few long vectors — `path-maze.json`, 62 s in WebKit and Firefox together, `route-par-56-d3-3.json` 44 s, `polyomino-grid-56-d3-4.json` 42 s, `fold-4x4-a1.json` 41 s — fell into two of the four files, which took 193 and 173 s against 114 and 115; dealt by weight, a vector's moves and the openings of its sequences, the four took 143–162 s.
- WebKit's and Firefox's time is now that of their slowest file, the drawing's other tests among them, 161 s: a fifth file of vectors would leave it as it is.

### 5.3. The tests in the browsers at a job's limit of time in CI

**The measurement.** The logs of the jobs "TypeScript / engines" and "TypeScript / test" of the workflow CI on the pull request of the epic E6, read by `gh run view --job <id> --log`, 2026-12-06, where Vitest prints each file's time and each test's: the run on the commit `12574e8`, both jobs green, and the run on `810b82b`, whose job of the engines GitHub cancelled at its limit of 20 minutes. Six kinds have a drawing then — `cells`, `line`, `cards`, `balance`, `solids`, `expr` —, and `ci-engines` runs every file of the tests in the browsers in WebKit and in Firefox, `ci-test` in Chromium beside the tests in Node. The runner is GitHub's `ubuntu-24.04` of four processors, on which Vitest runs three files at once; the tools are those `package-lock.json` and `.devcontainer/Dockerfile` pin at the commit. Then, on the machine of measurements 5.1, with two other sessions at work on it and one run with the browsers at a time: `ci-engines` of `12574e8` with `--reporter=verbose`, Vitest's 19 workers; and, with the tests dealt among four checks, each in one engine — `ci-test`, Chromium without the shares of the scene vectors; `ci-vectors`, the shares in Chromium; `ci-engines`, WebKit; `ci-firefox`, Firefox —, WebKit's check on four of the machine's processors alone, by `taskset`, two compact cores with both threads of each, as the runner has two cores with two threads each, with the share of those four that was busy read from `/proc/stat` before and after; and `just ci` once, its `coverage/lcov.info` compared line by line with the report that the job "TypeScript / test" of `12574e8` kept as its artifact.

| Job, commit | The job | Its recipe, s | Vitest's `Duration`, s | Files | The files' times together, s |
|---|---|---|---|---|---|
| "TypeScript / engines", `12574e8` | 18 min 42 s | 1,045 | 1,041 | 36 | 3,044 |
| "TypeScript / test", `12574e8` | 14 min 44 s | 830 | 825 | 196, of them 36 of the browsers | 2,323, of them 2,179 the browsers' |
| "TypeScript / engines", `810b82b` | cancelled at 20 min | 1,145 until then | — | 35 of 36 done | 3,329 |

| The tests' time at `12574e8`, s | Chromium, in `ci-test` | WebKit | Firefox |
|---|---|---|---|
| the shares of the scene vectors, 14 files | 1,284 | 671 | 603 |
| each kind's test that opens every scene vector for its targets, 5 tests | 162 | 165 | 158 |
| the other tests of the drawings | 176 | 160 | 160 |
| the lessons of the test host, 11 tests | 286 | 266 | 258 |
| spec's conformance tests | 79 | 77 | 84 |
| the test host's other scenarios | 161 | 158 | 161 |
| all | 2,148 | 1,497 | 1,424 |

- The time is the tests' own: Vitest's `Duration` is all but 4–5 s of a recipe, and a job adds about a minute to its recipe — the checkout and the toolchain image from the cache. Three files at once: the files' times together, over three, are 1,015 s of the engines' 1,041 and 774 s of the 825 of `ci-test`.
- A test takes the same time in each engine, and on the runner what it takes here: the eleven lessons 286, 266 and 258 s; and here, 19 files at once, WebKit's and Firefox's tests took 1,537 and 1,501 s in a run of 287 s, against 1,497 and 1,424 s on the runner. The tests are waits, as measurements 5.1 found: a run is as long as its files together over the files it runs at once.
- A runner's speed varies: on `810b82b` each file of more than half a minute that the green run before it, on `49180f1`, holds too took 6–26% longer than there, the five of `cells` 16–23% — `drawing/cells/vectors-2.engines.test.ts` 263 s against 214 —, and the 35 files done took 3,329 s before the limit, where `49180f1` took 2,825 s for its 34 and 17 min 19 s the job.
- By kind, the files of WebKit and Firefox together: `cells` 1,079 s, `line` 597, `solids` 335, `cards` 327, `balance` 244, `expr` 147, and the test host's own with spec's cases 310. A kind beside `cells` and `line` is two to three minutes of tests in each engine.
- Chromium's shares are 1,295 s of the 2,179 s of its files in the browsers.
- The test that opens every scene vector for its targets is a ninth of WebKit's time and of Firefox's; dealt, it opens beyond Chromium the samples of its five kinds, 54 of their 415 vectors, a seventh to an eleventh of a kind's.
- Dealt among the four checks, by the figures of `12574e8` at three files at once and a minute for the job: `ci-test` about 7 minutes, `ci-vectors` 8, `ci-engines` and `ci-firefox` 9 each, an estimate until the pull request's next run shows them.
- WebKit's check on four processors here, three files at once: its 36 files and 433 tests in 529 s by Vitest's `Duration`, 530 s the whole, with 49% of the four processors busy through it, whoever used them. Three files at once leave about half of two cores idle, and twice the files would leave none: more workers than Vitest's default shorten no job without runs in CI to show that the waits hold on a runner whose speed varies.
- The coverage without the shares: the report of `ci-test` holds as run every line that the report of `12574e8` holds so, 17,601 lines in each and none lost.
- `just ci` here, the four checks in two rows side by side, with a load of 30 on the machine's 20 processors from the other sessions: 303 s the whole — `ci-engines` 132 s then `ci-firefox` 140 s by Vitest's `Duration`, beside `ci-test` 135 s then `ci-vectors` 166 s.

### 5.4. The four checks with the browsers on `main` after epic E38

**The measurement.** The jobs of the run of the workflow CI on `main` at the merge of epic E38, the commit `b2af1c6` (run 49271138015), each from its `startedAt` to its `completedAt` by `gh run view --json jobs`, read 2026-12-15. Fourteen kinds have a drawing then, with 86 files of the tests in the browsers; the tests are dealt among the four checks as measurements 5.3 has it, on GitHub's `ubuntu-24.04`.

| Check | The job | Its limit |
|---|---|---|
| "TypeScript / firefox" | 18 min 28 s | 20 min, `.github/workflows/ci.yml` |
| "TypeScript / vectors" | 18 min 27 s | 20 min, `.github/workflows/ci.yml` |
| "TypeScript / engines" | 18 min 2 s | 20 min, the shared `typescript.yml` |
| "TypeScript / test" | 15 min 15 s | 20 min, the shared `typescript.yml` |

- Each of the four is past three quarters of its limit, 15 minutes, and the three with the most tests within two minutes of it: a runner a fifth slower, as measurements 5.3 found one, cancels them.
- The runs of `main` before it, at `6bb81b7` and `48ad3e0`, took 15 to 18 and a half minutes the same.

### 5.5. The shares apart in each engine, after epic E50's lessons

**The measurement.** On `main` after epic E49, the run of the workflow CI at the merge of its pull request, the commit `7cc31bd` (run 49457405461), each job from its `startedAt` to its `completedAt` and each file's time from its log, by `gh run view`, read 2026-12-15. Then here, on the code of epic E50 at `744b835` with the tests in the browsers dealt among seven checks, each engine's shares apart and Chromium's by their numbers, each recipe once with `VITEST_MAX_WORKERS=3`, the three files at once that Vitest runs on the runner's four processors, in the container of the stage `toolchain` of 20 processors, two or three recipes at a time, the load average 4 to 5: Vitest's `Duration`, which is all but a second of a recipe. A job adds about a minute to its recipe — the checkout and the toolchain image from the cache (measurements 5.3).

| Check | E49, `main`: the job | E50, here: Vitest's `Duration` |
|---|---|---|
| "TypeScript / engines", WebKit | 18 min 3 s, the shares too | 660 s, but the shares |
| "TypeScript / webkit-vectors", WebKit | — | 370 s |
| "TypeScript / firefox", Firefox | 20 min 5 s, the shares too | 703 s, but the shares |
| "TypeScript / firefox-vectors", Firefox | — | 384 s |
| "TypeScript / vectors", Chromium | 17 min 23 s, every share | 519 s, the shares numbered odd; 994 s, every share |
| "TypeScript / vectors-even", Chromium | — | 493 s |
| "TypeScript / test", Chromium and Node | 15 min 19 s | 787 s |

- Here is the runner, file for file: the 30 files of Chromium's shares took 2,886 s together here against 2,829 s in E49's job, each within a tenth of it but one of `cells`, 12% longer, a kind whose vectors E50 changed.
- In E49's jobs the shares were 38% of WebKit's files' time together, 1,143 s of 3,010, and 36% of Firefox's, 1,194 s of 3,297.
- Apart, WebKit's tests but the shares take 11 minutes and Firefox's 12, their shares 6 and 6 and a half: each check about half the shared limit of 20 minutes, where the two together would take 17 and 18 and stand past three quarters of it, as they did in E49.
- Chromium's shares, 16 and a half minutes in one check, past three quarters of the shared limit, take 8 and a half and 8 by their numbers, odd and even: a drawing deals its vectors among its shares by weight, so the 15 files of each half took 1,455 s and 1,431 s together in the run of all of them. `ci-test`, 13 minutes, nears three quarters.
- One test of `ci-test` failed in that run, beside two other recipes with the browsers: `drawing/cells/pieces.engines.test.ts` read a piece's box before its turn was laid, 96 by 144 where 144 by 96 was asked; alone it passed three times in a row.

### 5.6. Grade 2's lessons, and the checks past their limit

**The measurement.** On the pull request of epic E54, the run of the workflow CI at `4457981` (run 51044295491), 2026-12-22, the seven checks of measurements 5.5: each job from its `startedAt` to its `completedAt`, and each file's time as Vitest prints it in the job's log, summed by what the file holds. Three jobs were cancelled at their limit, so their sums lack the files not yet played: of 33 walks of grade 1's lessons and 24 of grade 2's.

| Check | The job | Its files' time together |
|---|---|---|
| "TypeScript / test", Chromium and Node | cancelled at 20 min | Node 179 s; the drawings' and the test host's 1,190 s; grade 1's lessons 1,305 s, 31 files; grade 2's 652 s, 17 files |
| "TypeScript / engines", WebKit | cancelled at 20 min | the drawings' and the test host's 811 s; grade 1's 1,502 s; grade 2's 909 s, 22 files |
| "TypeScript / firefox", Firefox | cancelled at 30 min, 14 of them the image's build | the drawings' and the test host's 773 s; grade 1's 1,177 s, 30 files; grade 2's 703 s, 17 files |
| "TypeScript / vectors", Chromium | 29 min, 14 of them the image's build | `cells` 499 s of 2,497 s |
| "TypeScript / vectors-even", Chromium | 29 min, 14 of them the image's build | `cells` 477 s of 2,445 s |
| "TypeScript / webkit-vectors", WebKit | 22 min, 13 of them the image's build | `cells` 575 s of 1,489 s |
| "TypeScript / firefox-vectors", Firefox | 22 min, 13 of them the image's build | `cells` 511 s of 1,452 s |

- The image was built, not loaded: the branch changed the Dockerfile, the cache's key is its hash, and only a push to `main` saves an entry. The shared checks build it once and hand it on by an artifact of the run; each job of `browsers` builds its own.
- The lessons are two thirds of an engine's time but for the shares and Node's tests, grade 1's alone near half. With grade 1's apart, at `2e96e3f` (run 51051386331, Vitest's `Duration`), WebKit's took 589 s and what stayed 571 s, Firefox's 685 s and 734 s, Chromium's 536 s; `ci-test` did not end in the 15 minutes its image left it, 2,467 s of its files played, 799 s of them grade 2's lessons. Every grade's lessons in one check of Chromium are about 2,200 s of files, 12 minutes on three workers, and leave `ci-test` about 10, an estimate.
- Each half of Chromium's shares ran 15 minutes, three quarters of the shared limit. With `cells` apart a half has about 1,980 s of files, 11 minutes, and `cells`' four files, near four minutes each on three workers, about 8; the odd half took 671 s there.
- The image's build is as slow as `snapshot.ubuntu.com`, whose packages its last step installs: in that run from two and a half minutes to more than the 30 of a job, on runners started at the same second. A job cancelled so is rerun, not mended.

### 5.7. The lessons in three parts an engine

**The measurement.** On `main` after epic E59, the run of the workflow CI 51670907264, 2026-12-24, with the lessons of three grades: each job from its `startedAt` to its `completedAt`, Vitest's `Duration` and each file's time from the jobs' logs. The parts are worked out from those times: the files dealt by the pinned Vitest's `--shard`, each part's files three at once, the largest file first, as Vitest starts files whose times it does not know. Laid so, the five checks as they ran come out within 2% of their `Duration`: 751 s for 758, 770 for 780, 832 for 846, 449 for 452, 484 for 488. Thirty-six lessons more are grade 3's 33 files and three of grade 2's under new names, each at its model's time.

| Check, as it ran | The job | Vitest's `Duration` | Its files' time together |
|---|---|---|---|
| "TypeScript / lessons", three grades, Chromium | 13 min 52 s | 758 s | 2,232 s, 90 files |
| "TypeScript / engines", grades 2 and 3 in it, WebKit | 14 min 16 s | 780 s | 2,299 s, 85 files |
| "TypeScript / firefox", grades 2 and 3 in it, Firefox | 15 min 10 s | 846 s | 2,494 s, 85 files |
| "TypeScript / webkit-lessons", grade 1 | 8 min 51 s | 452 s | 1,004 s, 33 files |
| "TypeScript / firefox-lessons", grade 1 | 9 min 5 s | 488 s | 1,044 s, 33 files |

| Dealt anew, Vitest's time worked out | The lessons as they are, by parts | With thirty-six more, by parts |
|---|---|---|
| Chromium's lessons, spec's conformance tests among them | 236, 241, 331 s | 322, 338, 395 s |
| WebKit's lessons | 267, 274, 252 s | 365, 384, 374 s |
| Firefox's lessons | 272, 280, 255 s | 372, 390, 383 s |
| "TypeScript / engines" without the lessons, with spec's conformance tests | 407 s | the same |
| "TypeScript / firefox" without the lessons, with spec's conformance tests | 475 s | the same |

- A job adds 57 to 79 s to Vitest's time, so with thirty-six lessons more the longest part of the lessons is a job of about 8 minutes of its 20, and "TypeScript / firefox" one of about 9: each under half.
- A lesson's file takes 8 to 49 s in Chromium, and spec's conformance tests, one file, 190 s there, 201 in WebKit and 234 in Firefox.
- The size of a lesson's file tells nothing of its time: over the 90 files the correlation is 0.10 in Chromium, 0.11 in WebKit and 0.08 in Firefox.

### 5.8. A grade's vectors, and the checks cut at half of the limit

**The measurement.** On `main` before and after epic E62, which brought grade 4 — 749 scene vectors more, 3,268 for 2,519, 37 files of walks more and a kind —, the runs of the workflow CI 51670907264, 2026-12-24, and 51786558967, 2026-12-25: each job from its `startedAt` to its `completedAt`, and each file's time from the jobs' logs. The checks cut anew are worked out from the times of the second run: each kind's shares together, dealt in eight, 3 s more for each file's own browsers; three files at once, the shares in any order, the worst given; the lessons' files dealt by the pinned Vitest's `--shard`, each at the longer of its times in two runs. A grade more is as many seconds more as grade 4 brought each file, and twice the lessons of grade 4. Laid so, sixteen checks as they ran come out within 4% of Vitest's `Duration`, and `ci-test`, whose coverage is reckoned after its files, 104 s under it.

| Check, as it ran | The job before grade 4 | The job after |
|---|---|---|
| "TypeScript / vectors", Chromium | 12 min 32 s | 19 min 17 s; 19 min 41 s on the pull request |
| "TypeScript / vectors-even", Chromium | 14 min 2 s | 18 min 38 s |
| "TypeScript / cells-vectors", Chromium | 8 min 50 s | 9 min 12 s |
| "TypeScript / test", Chromium and Node | 12 min 37 s | 16 min 7 s |
| "TypeScript / webkit-vectors" | 8 min 36 s | 11 min 42 s |
| "TypeScript / firefox-vectors" | 8 min 44 s | 9 min 45 s |
| the longest part of the lessons, three an engine | — | 9 min 0 s, "TypeScript / webkit-lessons" |

| Cut anew, Vitest's time worked out | Now | With a grade more |
|---|---|---|
| each of the eight checks of Chromium's shares | 378 s | 457 s |
| `ci-drawings` and its `-2` | 306, 308 s | 380, 371 s |
| `ci-test`, with the 104 s | 374 s | 466 s |
| `ci-webkit-vectors`, each of its two | 416 s | 514 s |
| `ci-firefox-vectors`, each of its two | 356 s | 397 s |
| `ci-engines`, `ci-firefox` | 236, 262 s | 261, 284 s |
| the longest of the four parts of the lessons with spec's conformance tests: Chromium, WebKit, Firefox | 346, 372, 403 s | 443, 478, 490 s |
| the longest of three parts, for the choice | 428, 466, 480 s | 551, 599, 611 s |

- A job adds 57 to 79 s to Vitest's time, so with a grade more the longest check, WebKit's shares, is a job of at most 10 of its 20 minutes in the worst order of its files, and every other is under it; with three parts the longest of the lessons would be past half.
- Spec's conformance tests take 212 s in WebKit and 253 in Firefox. With them "TypeScript / firefox" ran 497 s, 96 s past a third of its files' time together: Vitest starts the largest files first, and theirs is small.
- Node's tests are 662 s of the 2,408 of `ci-test`'s files, from 410 before grade 4.
- The coverage. The report of the tests in Node alone lacks 70 of the 51,562 lines that the one with the tests of the drawings, the test host and the scripts in Chromium holds as run, all of them in `template/harness.ts`, `scripts/constraints.ts`, `scripts/games.ts` and `scripts/graphs.ts`; the tests of the test host and of the scripts in Chromium, which stay in `ci-test`, run 69 of them, and the one left is the body of `settled` of `template/harness.ts`, a wait only a drawing's test calls.
- The tests of the shares by their names, listed by Vitest before and after, are the same 5,046 in Chromium, each once, and the 1,049 of WebKit's job.
- Here, in the container of the stage `toolchain` of 20 processors, 2026-12-28, each recipe once with `VITEST_MAX_WORKERS=3`, three recipes at a time beside other sessions' work, the load average 10 to 75, by Vitest's `Duration`: the eight checks of Chromium's shares 361 to 483 s, `ci-drawings` and its `-2` 392 and 353, WebKit's shares 434 and 426, Firefox's 444 and 394, `ci-firefox` 391 — a file longer here than on the runner, by a fifth to a half, and each still under half of the limit.
### 5.9. A fifth grade's checks, and spec's conformance tests out of the lessons' parts

**The measurement.** On `main` after epic E63, which brought grade 5 — 36 files of walks more —, the run of the workflow CI 52309241966, 2026-12-28, with the thirty-two checks of measurements 5.8: each job from its `startedAt` to its `completedAt`, and each file's time from the jobs' logs, read 2027-01-01. The checks cut anew and a grade more are worked out from those times as in measurements 5.8: three files at once, the largest file first, which comes out within 4% of each `Duration` of eight checks as they ran; the lessons' files dealt as the pinned Vitest's `--shard` deals them; to each, what the jobs of its engine add to Vitest's time, 85 s in Chromium, 77 in WebKit, 69 in Firefox, and to `ci-test` 44 s more, as its coverage is reckoned after its files. A grade more is forty files of walks with the times of grade 5's, 33 s a file in Chromium, 37 in WebKit and 34 in Firefox, under 600 draws of names, which settle their parts: the longest part's median, and the ninth of ten in brackets. To the other checks it is as many seconds more as grade 5 brought them. The limit is 1,200 s, its half 600.

| The longest job, s | It ran | Cut anew, now | Cut anew, with a grade more | As it was cut, with a grade more |
|---|---|---|---|---|
| "TypeScript / lessons", the four parts | 555 | 480 | 590 (606) | 645 (662) |
| "TypeScript / webkit-lessons", the four parts | 596 | 532 | 649 (671) | 714 (736) |
| "TypeScript / firefox-lessons", the four parts | 601 | 510 | 621 (641) | 702 (721) |
| "TypeScript / test" | 367 | 416 | 443 | 394 |
| "TypeScript / engines" | 459 | 517 | 540 | 483 |
| "TypeScript / firefox" | 505 | 572 | 609 | 542 |
| "TypeScript / vectors", the eight | 513 | the same | 583 | the same |
| "TypeScript / webkit-vectors", the two | 516 | the same | 586 | the same |
| "TypeScript / firefox-vectors", the two | 517 | the same | 611 | the same |
| "TypeScript / drawings", the two | 442 | the same | 499 | the same |

- Spec's conformance tests, one file, took 207 s in Chromium, 227 in WebKit and 273 in Firefox, and the part of the lessons they fell into was the longest check of its engine. In four files beside the test host's other tests they end with the rest; in three, five, six or eight the job comes out the same within 30 s.
- Every check of WebKit, were all its files dealt evenly among its seven jobs, would take about 570 s with a grade more, and Firefox's the same: no cut within these names keeps every one under half with room for a slower runner. One part more of the lessons in each engine would take its longest to about 540 s in WebKit and 520 in Firefox, an estimate by the files' time over five.
- Two cuts more were worked out for WebKit by the same model: its lessons in twenty-nine parts, seven to each of their four checks and one to `ci-engines`, 628 s the longest; and all its files but the shares in five parts, 644 s.
- Here, in the container of the stage `toolchain` of 20 processors, 2027-01-01, the fifteen checks cut anew, each once with three workers, three at a time, every test passed. While other sessions held the load average above 40, `ci-test`, `ci-engines` and `ci-firefox` took 953, 841 and 1,035 s by `Duration` and the first two parts of the lessons 521 to 784, which tell nothing of the runner; as the load fell, the third parts took 354 to 394 s and the fourth 392, 429 and 401 in Chromium, WebKit and Firefox.
- The time is waits. In three files played here in WebKit — two walks and a share of `sums`, 2027-01-01, a count in `template/harness.ts` not kept — `quiet` was called 188 times and took 80 of the files' 85 s: 425 ms a call, 300 of them its three pauses of 100 ms and the rest the widget's two frames before each.

## 6. State graphs of the kind `line`

### 6.1. The open line and the ring at the limits of `cells`

**The measurement.** `just graphs 5 line`, `scripts/graphs.ts` with the kind `line`, on 2026-12-04, on an AMD Ryzen AI 9 365 laptop in the devcontainer, with no other agent or run on the machine, the load average 1.7 as it ran: the median of five runs in a row of each scene's whole state graph, by the built package, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. The limits are those `kinds/line/index.ts` sets, the values of `cells`': 3 000 states and work of 6 000 000. The scenes are the course's largest of posts and the largest of each operation within the limit of states, on the open line and on the ring, and of the three together; past it, posts on twelve places and the three on the longest line.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| posts, 11 places — the task `gaps-12-d5-4` | 2,048 | 962,571 | 19.7 | 14.2 | 42.0 | 22.0 | 101.9 |
| posts, a ring of 11 places | 2,048 | 962,571 | 16.8 | 10.3 | 30.0 | 17.0 | 78.6 |
| cuts, 13 places | 2,048 | 1,080,331 | 19.2 | 13.7 | 29.0 | 24.0 | 105.3 |
| cuts, a ring of 11 places | 2,048 | 1,075,211 | 21.1 | 11.7 | 28.0 | 22.0 | 89.7 |
| a jumper by 1 both ways, 101 places | 101 | 16,950 | 0.7 | 0.3 | 0.0 | 0.0 | 2.3 |
| a jumper by 1 both ways, a ring of 101 places | 101 | 16,950 | 0.6 | 0.2 | 0.0 | 0.0 | 2.2 |
| posts, cuts and a jumper, 5 places | 1,280 | 756,740 | 15.3 | 7.0 | 14.0 | 13.0 | 58.6 |
| posts, cuts and a jumper, a ring of 4 places | 1,024 | 605,184 | 9.1 | 5.4 | 11.0 | 10.0 | 48.0 |
| posts, 12 places | past the limit of states | — | 22.3 | 13.5 | 30.0 | 26.0 | 100.5 |
| posts, cuts and a jumper, 101 places | past the limit of states | — | 3.5 | 2.4 | 6.0 | 4.0 | 15.5 |

- The slowest graph within the limits takes 0.11 s on the stand-in for a phone, a tenth of the second a hint has; the slowest scene past them stops in 0.10 s. Firefox and WebKit time by the whole millisecond, so a graph of the jumper reads 0.
- A state of the line carries a few numbers, so its largest graphs within the limit of states take about a sixth of the work, 0.96 to 1.08 million; a long line with many posts given, whose every state lists and keys them, would reach the limit of work first, as a sheet of `cells` does. A unit of work takes 77 to 106 ns on the stand-in over the scenes of half a million and more, as the course's paint of `cells` takes, so a graph within the limit of work of 6 000 000 ends within about 0.64 s there: the values of `cells`' limits keep a graph of the line within the second.
- The ring costs what the open line does: posts on a ring of eleven places are the open line's graph, and a ring's cuts on eleven places are the open line's on eleven inner places.

### 6.2. Rows filled from the row of options, at the kind's own limits

**The measurement.** `just graphs 5 line`, `scripts/graphs.ts` with the kind `line`, on 2026-12-05, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, with no run of this repository beside it but the host under a load of other work, the load average 10.8 as it started and 12.2 as it ended: the median of five runs in a row of each scene's whole state graph, by the built package, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. The limits are those `kinds/line/index.ts` sets: 5 000 states and work of 10 000 000. The scenes are the course's largest of posts; the largest of each operation within the limit of states, on the open line and on the ring, and of the three together; the rows the lesson of patterns fills from the box — the fourth step of its key and the task of its own stage, six empty places and a box of three, the second again with IDs of things as long as they may be, 12 characters —; past the limit of states, posts on thirteen places, a row of seven places to fill and the three operations on the longest line.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| posts, 11 places — the task `gaps-12-d5-4` | 2,048 | 962,571 | 38.5 | 28.2 | 35.0 | 33.0 | 125.2 |
| posts, 12 places | 4,096 | 2,136,076 | 68.0 | 40.4 | 74.0 | 66.0 | 198.3 |
| posts, a ring of 12 places | 4,096 | 2,136,076 | 76.4 | 31.0 | 70.0 | 61.0 | 200.8 |
| cuts, 14 places | 4,096 | 2,393,100 | 86.9 | 40.2 | 80.0 | 66.0 | 219.3 |
| cuts, a ring of 12 places | 4,096 | 2,381,836 | 78.2 | 42.6 | 82.0 | 67.0 | 244.5 |
| a jumper by 1 both ways, 101 places | 101 | 16,950 | 0.6 | 0.4 | 1.0 | 1.0 | 3.0 |
| a jumper by 1 both ways, a ring of 101 places | 101 | 16,950 | 0.4 | 0.2 | 1.0 | 1.0 | 2.2 |
| posts, cuts and a jumper, 5 places | 1,280 | 756,740 | 21.7 | 10.8 | 20.0 | 21.0 | 88.7 |
| posts, cuts and a jumper, a ring of 4 places | 1,024 | 605,184 | 18.8 | 11.6 | 15.0 | 17.0 | 55.1 |
| fill, 4 places of 12 — the key's notebook | 256 | 281,660 | 12.5 | 7.8 | 7.0 | 9.0 | 33.7 |
| fill, 6 places of 12 — the lesson's own task | 4,096 | 7,700,754 | 248.5 | 130.5 | 175.0 | 225.0 | 774.5 |
| fill, 6 places of 12, IDs of 12 characters | 4,096 | 9,573,138 | 204.9 | 140.0 | 186.0 | 214.0 | 813.6 |
| posts, 13 places | past the limit of states | — | 55.2 | 25.0 | 57.0 | 69.0 | 236.1 |
| fill, 7 places of 12 | past the limit of states | — | 87.5 | 48.5 | 81.0 | 102.0 | 321.6 |
| posts, cuts and a jumper, 101 places | past the limit of states | — | 9.8 | 4.7 | 13.0 | 10.0 | 32.7 |

- A row to fill has every way of filling it as a state, so the lesson's own task, 4,096 states, takes 7.7 million of work, past both limits of `cells`, 3 000 and 6 000 000, and 9.6 million where its things' IDs are 12 characters long; it ends in 0.77 and 0.81 s on the stand-in, the slowest graph within the limits. The fourth step of the key, 256 states, takes 0.03 s.
- A unit of work takes 85 to 101 ns on the stand-in over the scenes of two million and more, so a graph at the limit of work of 10 000 000 would end in about 0.85 to 1.01 s there under this load. The host's load of other work slowed the run: the course's largest scene of posts took 125 ms on the stand-in where 6.1, at a load of 1.7, took 102, a fifth less, so on a quiet machine the limit of work ends in about 0.7 to 0.85 s. The lesson's largest row, its own task with IDs of 12 characters, takes 0.81 s under this load.
- Twelve free places, posts or cuts, open or a ring, are 4,096 states and about 2.1 to 2.4 million of work, 0.20 to 0.24 s on the stand-in; past the limit of states, a scene stops within 0.32 s.

## 7. The solver on phones

### 7.1. Both kinds' graphs on an Android phone and an iPhone

**The measurement.** On 2026-12-04, the scenes of `just graphs` for `cells` and for `line` — `scenes` of `scripts/graphs.ts` —, each scene's whole state graph built by `stateGraph` of `cores/search.ts` five times in a row, the median kept, as `just graphs` does, with a pause of 30 ms before each run. The page is one file of HTML: the package built by `just build` from `main` at 7047b1b, its search and both kinds bundled by Rolldown into one script, the scenes inline; the author opened it in each phone's own browser, from a private page of claude.ai, with nothing else open. The laptop's column is the same page in Playwright's headless Chromium 158.0.8127.18 on the AMD Ryzen AI 9 365 laptop of the earlier measurements, at full speed. The phones, as their browsers name themselves: an Android 10 phone of 8 cores in Chrome 158, whose browser names no model; an iPhone on iOS 18.7 in Safari 27.2.1, which reports 4 cores whatever the phone has.

| Kind | Scene | States | Laptop, Chromium, ms | Android, Chrome, ms | iPhone, Safari, ms |
|---|---|---|---|---|---|
| `cells` | fold, 4 × 4 — the task `grid-56-d5-2` | 36 | 1.2 | 22.0 | 3 |
| `cells` | paint, 4 × 4 — the task `grid-56-d3-5` | 2,048 | 53.7 | 129.2 | 32 |
| `cells` | fold, 6 × 6 | 576 | 25.3 | 97.6 | 16 |
| `cells` | fold, 7 × 7 | past the limit of work | 80.0 | 239.1 | 48 |
| `cells` | fold, 8 × 8 | past the limit of states | 79.5 | 227.2 | 49 |
| `cells` | paper, 6 × 6 | past the limit of work | 131.7 | 347.8 | 76 |
| `cells` | path right and down, 6 × 6 | 923 | 5.0 | 32.9 | 5 |
| `cells` | path across the sides, 4 × 4 | 2,305 | 10.5 | 58.2 | 13 |
| `cells` | cut along sides, 2 × 4 | 1,024 | 10.1 | 91.9 | 11 |
| `cells` | cut along lines, 6 × 7 | 2,048 | 60.1 | 173.8 | 39 |
| `cells` | cut along parts, 2 × 5 | 650 | 8.1 | 52.5 | 6 |
| `cells` | dominoes, 4 × 4 less two corners | 2,328 | 29.8 | 102.0 | 22 |
| `cells` | a figure of four cells, 4 × 4 — the task `grid-56-d5-3` | 114 | 1.1 | 22.7 | 1 |
| `cells` | counter by ±1 and ±26, 26 × 26 | 676 | 3.5 | 59.1 | 7 |
| `cells` | sieve of 11 widths, 26 × 26 | 2,048 | 14.4 | 55.4 | 17 |
| `cells` | fold, 9 × 9 | past the limit of states | 44.4 | 168.6 | 36 |
| `cells` | paper, 8 × 8 | past the limit of work | 66.4 | 270.2 | 58 |
| `cells` | paint, 26 × 26 | past the limit of states | 4.8 | 45.1 | 6 |
| `cells` | path across the sides, 5 × 5 | past the limit of states | 11.2 | 62.5 | 19 |
| `cells` | tear, 5 × 8 — the stamps of `gaps-56-d3-1` | past the limit of states | 23.7 | 111.5 | 21 |
| `cells` | cut along lines, 26 × 26 | past the limit of states | 70.4 | 157.6 | 34 |
| `cells` | dominoes, 4 × 4 | past the limit of states | 18.4 | 89.0 | 17 |
| `cells` | fold, 26 × 26, a number in every cell | past the limit of work | 38.3 | 175.9 | 35 |
| `cells` | paper, 26 × 26 | past the limit of work | 29.8 | 117.4 | 24 |
| `cells` | figures of six cells, 26 × 26 | past the limit of work | 2.5 | 42.5 | 2 |
| `cells` | paint, 26 × 26, a number in every cell, 11 cells unpainted | past the limit of work | 49.2 | 256.1 | 46 |
| `line` | posts, 11 places — the task `gaps-12-d5-4` | 2,048 | 13.9 | 49.1 | 13 |
| `line` | posts, a ring of 11 places | 2,048 | 10.8 | 58.7 | 16 |
| `line` | cuts, 13 places | 2,048 | 16.7 | 80.5 | 18 |
| `line` | cuts, a ring of 11 places | 2,048 | 12.8 | 71.6 | 17 |
| `line` | a jumper by 1 both ways, 101 places | 101 | 0.7 | 12.7 | 1 |
| `line` | a jumper by 1 both ways, a ring of 101 places | 101 | 0.4 | 10.4 | 1 |
| `line` | posts, cuts and a jumper, 5 places | 1,280 | 8.3 | 51.0 | 27 |
| `line` | posts, cuts and a jumper, a ring of 4 places | 1,024 | 6.5 | 51.1 | 13 |
| `line` | posts, 12 places | past the limit of states | 15.1 | 71.9 | 20 |
| `line` | posts, cuts and a jumper, 101 places | past the limit of states | 3.2 | 22.4 | 5 |

- Every graph ends within the second on both phones: the slowest, paper of 6 × 6 past the limit of work, takes 0.35 s on the Android phone and 0.08 s on the iPhone. Of `line`, the slowest is 0.08 s on the Android phone.
- Over the nine graphs of 40 ms and more on the laptop, the Android phone is 2.2 to 5.2 times slower than the laptop — paint of the task's 4 × 4 2.4 times, paper of 6 × 6 2.6 times, paint of 26 × 26 with a number in every cell 5.2 times —, and the iPhone 1.1 to 2.1 times faster. The stand-in for a phone, the laptop's Chromium slowed six times, is so slower than both on every graph, though by little on the Android phone's slowest ratio: the second it is held to is not twice the margin there, but every graph measured still ends within a third of the second on that phone.
- On the Android phone a small graph takes far longer than its share: a fold of 4 × 4, 1.2 ms on the laptop, takes 22.0 there. The pause before each run lets the phone's processor slow down, and a hint asked for after a learner's pause starts the same way, so the time is the learner's.
- Safari times by the whole millisecond, so its graphs of a few milliseconds are rough.

## 8. The type of `cards`

### 8.1. The widest characters of the system's faces in the three engines

**The measurement.** On 2026-12-04, in the devcontainer, each of Playwright's Chromium, WebKit and Firefox at the versions `package-lock.json` pins measured each character of a class by `measureText` of a canvas at 100 px in `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`, the faces of `drawing/cards/style.css`, at the weights 600 and 700 of a card's lines; the widest of each class at either weight is kept, in its type's size.

| Class | Characters | Chromium | WebKit | Firefox |
|---|---|---|---|---|
| space | the space | 0.30 | 0.30 | 0.32 |
| narrow | `iljtfr.,:;'!\|()[]-` | 0.32 | 0.32 | 0.34 |
| Latin lower case | the others | 0.54 | 0.54 | 0.56 |
| wide Latin | `mwMW@%&` | 0.82 | 0.82 | 0.84 |
| Latin upper case and digits | the others and `?` | 0.66 | 0.66 | 0.68 |
| Cyrillic lower case | `а`–`я`, `ё` | 0.82 | 0.82 | 0.84 |
| Cyrillic upper case | the others | 0.77 | 0.77 | 0.79 |
| wide Cyrillic | `ЖМШЩЫЮФ` | 0.97 | 0.97 | 0.99 |
| others | `—…«»✓✗` | 1.00 | 1.00 | 1.02 |

- Chromium and WebKit find the same faces and widths; Firefox is about 0.02 wider in every class.
- A device's own faces, at a card's sizes too: measurements 8.2.

### 8.2. The widest characters at a card's sizes, in the engines and on an iPhone, an iPad and an Android phone

**The measurement.** The page that `just type-page` writes, from `TYPE_CLASSES` of `drawing/cards/picture.ts` and the faces of `drawing/cards/style.css`, measures every character of each class at the weights 600 and 700, at 100 px and at each size a card's lines are laid at, 10, 11.5, 12 and 15 px, laid in a span of the document, as a card's lines are, and by `measureText` of a canvas, as the measurement in the engines did, and keeps the widest of each class in its type's size by either at any size; a device opens it from a private page of claude.ai. On 2026-12-05: in the devcontainer, the same page in Playwright's three engines at the versions `package-lock.json` pins; and the author's three devices, as their browsers name themselves — an iPhone on iOS 18.7 in the app of Claude 1.261204.19, its screen 390 × 844 CSS px at 3 px a CSS px; an iPad on iPadOS 27.2.1 in Chrome 158 for iOS, whose agent names the iPhone's AppleWebKit 605.1.15, 820 × 1180 at 2; and an Android 10 phone in Chrome 158, which names no model, 393 × 873 at 2.75. On every device a class's width laid and drawn is within 0.002, and the table gives the wider, with the class's widest character; the iPad gives the iPhone's numbers class by class.

| Class | Container, widest of the three | iPhone and iPad | Android | Reckoned before | Reckoned now |
|---|---|---|---|---|---|
| space | 0.321, Firefox | 0.278 | 0.249 | 0.34 | 0.34 |
| narrow | 0.340 `t`, Firefox | 0.497 `-` | 0.355 `r` | 0.36 | 0.52 |
| Latin lower case | 0.560 `a`, Firefox | 0.664 `b` | 0.569 `o` | 0.58 | 0.68 |
| wide Latin | 0.840 `m`, Firefox | 1.048 `%` | 0.898 `@` | 0.86 | 1.07 |
| Latin upper case and digits | 0.681 `D`, Firefox | 0.798 `O` | 0.712 `H` | 0.70 | 0.82 |
| Cyrillic lower case | 0.840 `ф`, Firefox | 0.930 `щ` | 0.872 `щ` | 0.86 | 0.95 |
| Cyrillic upper case | 0.792 `О`, Firefox | 0.836 `Ц` | 0.767 `Ъ` | 0.82 | 0.86 |
| wide Cyrillic | 0.992 `Ю`, Firefox | 1.077 `Ю` | 1.000 `Щ` | 1.00 | 1.10 |
| others | 1.043 `✓`, Chromium | 0.967 `…` | 0.830 `✓` | 1.04 | 1.12 |
| past the basic plane | 1.300 `🍎`, Firefox | 1.478 `🍎` | 1.245 `🍎` | 1.30 | 1.50 |

- At 100 px alone the container gives the widths of the measurement in the engines; at a card's sizes `✓` in Chromium passes the reckoning of 1.04, and `🍎` in Firefox reaches its 1.30.
- Apple's devices are the widest: eight classes of ten pass the reckoning before, the narrow by 0.14 and wide Latin by 0.19. Their first face named, `system-ui`, is the system's own, so nothing is put in its place, and its letters are wider than the container's and Android's faces; the page keeps only the widest of the sizes, so which size gives it is not measured. The Android phone passes in three classes, by 0.04 at most.
- Each class is now reckoned a little past the widest of the three engines and the three devices, as before; "others", which reckons every character no class lists, stays wider than every letter.

### 8.3. The words of the lessons' tasks to recognise on a phone's panel

**The measurement.** On 2026-12-22 a script, not kept, laid the stage of recognition of the 30 lessons of each of `olympiad-tasks-1` and `olympiad-tasks-2`, as they stood in `modules` on the branch of epic E54, three cards of tasks a lesson, by `layout` of `drawing/cards/layout.ts` in Node, and counted the words of a task broken across lines; and in Playwright's three engines at the versions `package-lock.json` pins it measured each Cyrillic lower-case letter as the page of measurements 8.2 does. A scene is a lesson in one language, 60 in each.

| Panel, CSS px | Russian, side by side: scenes with a word broken, words | Russian now | English, either way |
|---|---|---|---|
| 298, a lesson on a phone of 390 | 58, 270 | 0 | 0 |
| 390 | 25, 32 | 0 | 0 |
| 600 | 22, 29 | 0 | 0 |
| 754 | 2, 2 | 0 | 0 |
| 1024 | 0 | 0 | 0 |

- **The letters.** `ж`, `м`, `ф`, `ш`, `щ`, `ы` and `ю` are 0.71 to 0.84 of the type's size at their widest, in Firefox; every other is 0.62 at most, where the class reckons all of them 0.95. The devices of measurements 8.2 gave the class's widest letter alone, so how wide the other letters are on Apple's is not measured.
- **Side by side with those letters reckoned apart**, at 298: at 0.64, the container's own widths, 27 scenes still break a word, 34 words; at 0.77, with the most that Apple's face passed the container's in a class of letters, 42 scenes, 79 words.
- **The panel's height** at 298, the Russian scenes: side by side 210 at the median and 376 at most, 10 scenes past 290; now 239 and 359, 4 past 290.
- In the three engines every line of the 120 scenes, at 298 and at 754, lies within its card.

## 9. State graphs of the kind `cards`

### 9.1. Taps that choose one or many, up to the limit of states

**The measurement.** `just graphs 5 cards`, `scripts/graphs.ts` with the kind `cards`, on 2026-12-04, on the AMD Ryzen AI 9 365 laptop in the devcontainer, with no other run of the epic on the machine, the load average 3.4 as it began: the median of five runs in a row of each scene's whole state graph, by the built package, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. The limits are those `kinds/cards/index.ts` sets, the values of `cells`': 3 000 states and work of 6 000 000. The scenes are the lesson's riddle, one choice of five creatures or an option; its fork with taps that choose many of six; eleven cards a tap chooses many of, the most within the limit of states; and twelve, past it.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the riddle, one of five or an option | 7 | 3,372 | 0.3 | 0.2 | 1.0 | 0.0 | 1.3 |
| the fork, many of six | 64 | 33,798 | 1.3 | 0.7 | 2.0 | 1.0 | 3.5 |
| many of eleven | 2,048 | 2,207,755 | 52.4 | 30.9 | 35.0 | 28.0 | 98.1 |
| many of twelve | past the limit of states | — | 42.6 | 24.6 | 47.0 | 26.0 | 93.2 |

- The lesson's scenes take a few milliseconds even on the stand-in for a phone; the largest graph within the limit, eleven cards chosen many at a time, takes 0.10 s there, a tenth of the second a hint has, and twelve stop at the limit as fast.
- A set of choices costs more work than a state of the line: the graph of eleven takes 2.2 million units, about a third of the limit of work, so the limit of states, not of work, bounds a scene of cards.
- The panel has no motion: a tap lays it anew once, so no frame was measured.
- Firefox and WebKit time by the whole millisecond, so their small graphs read 0 or 1.

## 10. The core of constraints

### 10.1. Every solution, the derivation and the answer, at the core's limit of work

**The measurement.** `just constraints`, `scripts/constraints.ts`, on 2026-12-05, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, with no other run of the epic on the machine, the host's load average about 3.7 and the container's 3.1 as the first run began, 1.7 at the end of the second: the median of five runs in a row of each call on each problem — `solve` for every solution, `derive` by steps and `tell`, the answer to the problem's question — in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. Node runs the core's source and each browser the same source bundled into one module. The problems are eight tasks of the course's topics of ordering, who has what and rows and columns, the largest of each kind of clue ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), each answering as its key does; then larger than any of them: names on places with one clue, squares of 5 × 5 and 6 × 6 with a few numbers given and with one solution, and eight names on seven places, a contradiction the search finds only at the last name. Two runs one after the other: the first with a limit of work of 200,000,000, to time a unit of work; the second with the limit of 15,000,000 that `cores/constraints.ts` sets, below.

The second run, at the core's limit:

| Scene | Call | Ends | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|---|
| ordering-bus-queue-places | solve | one | 856 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 |
| ordering-bus-queue-places | derive | solved | 462 | 0.2 | 0.1 | 0.0 | 0.0 | 1.0 |
| ordering-bus-queue-places | tell | told | 1,318 | 0.1 | 0.1 | 0.0 | 0.0 | 1.3 |
| ordering-swing-queue-gus | solve | one | 212 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| ordering-swing-queue-gus | derive | solved | 234 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| ordering-swing-queue-gus | tell | told | 446 | 0.1 | 0.0 | 0.0 | 0.0 | 0.9 |
| ordering-ship-queue-undecided | solve | many | 524 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| ordering-ship-queue-undecided | derive | open | 678 | 0.1 | 0.1 | 0.0 | 0.0 | 0.7 |
| ordering-ship-queue-undecided | tell | untold | 504 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| who-has-what-four-islands-bisi | solve | one | 220 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| who-has-what-four-islands-bisi | derive | solved | 499 | 0.1 | 0.1 | 0.0 | 0.0 | 0.5 |
| who-has-what-four-islands-bisi | tell | told | 719 | 0.1 | 0.1 | 0.0 | 0.0 | 0.2 |
| who-has-what-houses-one-to-four | solve | one | 280 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| who-has-what-houses-one-to-four | derive | solved | 255 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| who-has-what-houses-one-to-four | tell | told | 535 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| rows-and-columns-shapes-four | solve | one | 4,592 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| rows-and-columns-shapes-four | derive | solved | 4,121 | 0.4 | 0.3 | 1.0 | 1.0 | 2.4 |
| rows-and-columns-shapes-four | tell | told | 8,713 | 0.5 | 0.3 | 1.0 | 0.0 | 2.2 |
| rows-and-columns-pond-four | solve | one | 744 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| rows-and-columns-pond-four | derive | solved | 1,926 | 0.2 | 0.1 | 0.0 | 0.0 | 0.9 |
| rows-and-columns-pond-four | tell | told | 2,670 | 0.2 | 0.1 | 0.0 | 0.0 | 1.4 |
| rows-and-columns-frame-five-column | solve | one | 423 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| rows-and-columns-frame-five-column | derive | solved | 559 | 0.1 | 0.1 | 0.0 | 0.0 | 0.8 |
| rows-and-columns-frame-five-column | tell | told | 982 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| 6 names on 6 places, one in front of another | solve | many | 26,160 | 0.3 | 0.2 | 0.0 | 0.0 | 1.4 |
| 6 names on 6 places, one in front of another | derive | open | 15,453 | 0.4 | 0.3 | 0.0 | 0.0 | 1.3 |
| 6 names on 6 places, one in front of another | tell | untold | 372 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 8 names on 8 places, one in front of another | solve | many | 2,494,504 | 12.1 | 6.6 | 23.0 | 13.0 | 52.2 |
| 8 names on 8 places, one in front of another | derive | open | 570,752 | 3.5 | 1.2 | 3.0 | 3.0 | 11.7 |
| 8 names on 8 places, one in front of another | tell | untold | 780 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a square of 5 × 5, 4 numbers given | solve | many | 719,190 | 1.9 | 1.1 | 3.0 | 2.0 | 9.3 |
| a square of 5 × 5, 4 numbers given | derive | open | 275,238 | 2.2 | 1.3 | 3.0 | 4.0 | 12.0 |
| a square of 5 × 5, 4 numbers given | tell | untold | 3,235 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a square of 6 × 6, 5 numbers given | solve | past the limit | 15,000,007 | 29.0 | 17.8 | 50.0 | 41.0 | 110.0 |
| a square of 6 × 6, 5 numbers given | derive | past the limit | 15,000,009 | 27.7 | 31.3 | 66.0 | 62.0 | 140.0 |
| a square of 6 × 6, 5 numbers given | tell | untold | 117,741 | 0.2 | 0.3 | 0.0 | 0.0 | 0.7 |
| a square of 5 × 5, 10 numbers given, one solution | solve | one | 5,220 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a square of 5 × 5, 10 numbers given, one solution | derive | solved | 8,361 | 0.3 | 0.6 | 1.0 | 1.0 | 1.6 |
| a square of 5 × 5, 10 numbers given, one solution | tell | told | 13,581 | 0.3 | 0.6 | 1.0 | 1.0 | 1.8 |
| a square of 6 × 6, 14 numbers given, one solution | solve | one | 67,806 | 0.1 | 0.2 | 0.0 | 0.0 | 0.5 |
| a square of 6 × 6, 14 numbers given, one solution | derive | solved | 34,557 | 1.1 | 1.9 | 2.0 | 2.0 | 5.7 |
| a square of 6 × 6, 14 numbers given, one solution | tell | told | 102,363 | 1.2 | 2.2 | 2.0 | 3.0 | 5.7 |
| 8 names on 7 places | solve | none | 863,044 | 1.8 | 3.5 | 4.0 | 4.0 | 9.7 |
| 8 names on 7 places | derive | contradiction | 95,893 | 0.8 | 1.5 | 2.0 | 1.0 | 4.2 |
| 8 names on 7 places | tell | none | 958,937 | 2.6 | 5.1 | 7.0 | 6.0 | 14.0 |

The first run, at 200,000,000, gave every other row the same end and work, at times within a few milliseconds of these; the square of 6 × 6 with five numbers given:

| Scene | Call | Ends | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|---|
| a square of 6 × 6, 5 numbers given | solve | past the limit | 200,000,005 | 271.6 | 362.4 | 664.0 | 410.0 | 1429.4 |
| a square of 6 × 6, 5 numbers given | derive | open | 37,995,149 | 65.0 | 82.1 | 107.0 | 142.0 | 337.2 |
| a square of 6 × 6, 5 numbers given | tell | untold | 117,741 | 0.2 | 0.2 | 0.0 | 0.0 | 1.2 |

- The course's tasks take at most 8,713 units of work, the square of four's answer, under 3 ms on the stand-in for a phone: a small part of the limit and of the second a hint has.
- A unit of work takes 7 to 21 ns on the stand-in over the calls of half a million units and more — a search, a derivation and an answer —, 44 ns over the derivation of the square of 5 × 5, 275,238 units, and at most 56 ns over the calls of 100,000 units and more, the answer of the square of 6 × 6 with one solution; under that it is the call's fixed cost, a fraction of a millisecond. At 56 ns a unit, the limit of 15,000,000 ends within 0.84 s on the stand-in; at the limit itself the search ends in 0.11 s and the derivation in 0.14 s there.
- Only the square of 6 × 6 with five numbers given passes the limit, searched for every solution or derived by steps, and it stops at the same work in Node and in each engine; its answer, two solutions that differ, takes 117,741 units, since two solutions are found without listing all. A derivation of it to the end took 38 million units and 0.34 s on the stand-in, and every solution of it passes even 200 million.
- No problem measured asks for propagation: the course's tasks are four names and squares of three and four, and the largest problems a kind would show end within the limit's second.
- Firefox and WebKit time by the whole millisecond, so their small calls read 0 or 1.

## 11. State graphs of the kind `balance`

### 11.1. Moves on level balances, at the limits of `cells`

**The measurement.** `just graphs 5 balance`, `scripts/graphs.ts` with the kind `balance`, on 2026-12-05, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, with no other agent or run on the machine, the load average 3.7 as it began and 4.1 as it ended: the median of five runs in a row of each scene's whole state graph, by the built package, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. The limits are those `kinds/balance/index.ts` sets, the values of `cells`': 3 000 states and work of 6 000 000. The scenes are the course's two largest of moves on level balances; a tap among ten options, the most; swaps through five balances, each a thing alone against two lighter ones; one balance with three things of nine on both pans, taken off one at a time, and beside it a balance of three more, at the limit of states; past it, four things of nine, and swaps through six balances; past the limit of work, six balances of four things of nine with IDs of 12 characters.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the task `balance-teapot-cups-spoons` | 11 | 3,280 | 1.2 | 0.8 | 2.0 | 1.0 | 4.7 |
| the task `balance-potato-onions` | 8 | 3,117 | 0.8 | 0.3 | 1.0 | 0.0 | 2.5 |
| a tap among ten options | 11 | 8,670 | 0.3 | 0.2 | 0.0 | 1.0 | 2.2 |
| swaps through five balances | 64 | 102,384 | 6.0 | 3.0 | 6.0 | 3.0 | 31.4 |
| off, three things of nine | 999 | 681,516 | 28.3 | 11.1 | 25.0 | 15.0 | 91.7 |
| off, three things of nine and one of three | 2,997 | 4,141,944 | 87.0 | 42.1 | 86.0 | 112.0 | 421.3 |
| off, four things of nine | past the limit of states | — | 60.3 | 25.4 | 71.0 | 56.0 | 291.7 |
| swaps through six balances | past the limit of states | — | 117.1 | 46.1 | 141.0 | 87.0 | 728.4 |
| off, six balances of four things of nine, IDs of 12 characters | past the limit of work | — | 98.2 | 33.8 | 77.0 | 49.0 | 375.1 |

- The course's scenes take a few milliseconds even on the stand-in for a phone: its largest, `teapot-cups-spoons`, has 11 states and takes 4.7 ms there.
- The largest graph within the limits, 2,997 states and 4.1 million of work, takes 0.42 s on the stand-in, about 102 ns a unit of work, so a graph at the limit of work of 6 000 000 ends in about 0.61 s there: the values of `cells`' keep a graph of balances within the second a hint has.
- Swaps through six balances stop at the limit of states in 0.73 s on the stand-in, the slowest scene: each of their states lists swaps of several things into several balances, so the search lays many states before it stops. A scene past the limit of work stops in 0.38 s.
- Firefox and WebKit time by the whole millisecond, so their small graphs read 0 to 2.

## 12. State graphs of the kind `dots`

### 12.1. The read of a scene's figures and squares, and the graphs at the limits of `line`

**The measurement.** `just graphs 5 dots`, `scripts/graphs.ts` with the kind `dots`, on 2026-12-07, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, the only heavy run under the lock the host's agents share but the host under other agents' tests in Node, the load average 28.5 as it began and 20.8 as it ended: the median of five runs in a row of each scene's whole state graph, by the built package, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. A scene's graph begins with its reading, so a scene that plays nothing times the read alone: as a scene with a goal of figures or squares is read, the count walks every set of its pieces. The limits are those `kinds/dots/index.ts` sets, the values of `line`'s: 5 000 states and work of 10 000 000. The scenes are the lesson of figure counting's riddle; the topic's most cut drawing, nine pieces, beside its box of five and with copies; twelve pieces, the most the count reads, as a strip of cells and as twelve cells of sticks, with nothing played, and the strip shaded with no box, the most a drawing plays within the limits; the key of the lesson of sticks; a row that grows by twelve empty places, and by nine beside a box of four; past the limit of states, the strip shaded beside a box of three and a row that grows by fifteen places.

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the riddle, by the choice — `dots-lesson-riddle` | 4 | 921 | 0.9 | 0.5 | 1.0 | 1.0 | 2.6 |
| nine pieces beside a box of five — the task `figure-counting-squares-inside-squares` | 3,072 | 4,150,356 | 101.1 | 64.3 | 120.0 | 75.0 | 256.9 |
| nine pieces with copies, no box | 2,048 | 1,995,606 | 64.0 | 33.3 | 77.0 | 49.0 | 180.5 |
| twelve pieces, a strip, the count alone | 1 | 0 | 56.9 | 29.1 | 77.0 | 42.0 | 154.6 |
| twelve cells of sticks, the count of squares alone | 1 | 0 | 53.9 | 30.2 | 80.0 | 40.0 | 160.9 |
| twelve pieces shaded, a strip, no box | 4,096 | 4,399,116 | 146.6 | 69.9 | 168.0 | 123.0 | 455.7 |
| the key of sticks, six empty places — `matchsticks-lesson-key` | 64 | 19,014 | 0.7 | 0.5 | 1.0 | 1.0 | 3.2 |
| a row grown by twelve empty places | 4,096 | 3,170,316 | 52.5 | 38.1 | 67.0 | 59.0 | 220.4 |
| nine empty places beside a box of four | 2,560 | 2,801,729 | 40.5 | 28.9 | 65.0 | 42.0 | 160.5 |
| twelve pieces shaded beside a box — `dots-limit` | past the limit of states | — | 86.5 | 57.5 | 139.0 | 100.0 | 338.9 |
| a row grown by fifteen empty places | past the limit of states | — | 38.7 | 25.1 | 72.0 | 40.0 | 153.4 |

- The read of twelve pieces, 4,096 sets, takes 0.15 to 0.16 s on the stand-in, a strip of cells and squares of sticks alike; the work the table counts is the graph's, and leaves the read out. The topic's most cut drawing, nine pieces, reads in a fraction of it: its whole graph beside a box of five, 3,072 states, takes 0.26 s.
- The slowest graph within the limits is twelve pieces shaded with no box, 4,096 states and 4.4 million of work, 0.46 s on the stand-in under this load; a graph of `dots` passes the limit of states long before the limit of work, about a thousand of work a state. The largest row of `line` within the same limits took 0.81 s under a lighter load (measurements 6.2), so the kind's scenes take less than `line`'s rows and keep its limits.
- The rows of sticks take less than the drawings: a row that grows by twelve empty places, 4,096 states, 0.22 s; the lesson's key, 64 states, 3 ms. Past the limit of states, a scene stops within 0.34 s.
- A first run of the same scenes, but for the strip shaded with no box, at a load of 16.5 to 12.6 gave the same within a tenth: 0.26 s for the nine pieces beside their box and 0.15 s for the read of twelve.

### 12.2. A text of digits on a phone's panel and on an iPad's

**The measurement.** On 2026-12-07, in the devcontainer, `layout` of `drawing/dots/layout.ts` laid by Node, through Vitest, a text of each length the kind reads, as a scene that plays `move`, at a phone's panel of 298 CSS px, at a phone's whole width of 390 and at the test host's 640, an iPad's: the step of a digit, the text's width with its bands, a stick's length and whether every place's band holds a finger's 24 CSS px, so that a stick is a target. The texts are the lesson's and the topic's longest, a sum of five symbols, and those of six to eight, numbers and sums alike. The engines' tests of `drawing/dots/engines.test.ts` read the reported boxes of the one digit and of the sum of five at 298 as the same.

| Text | Symbols: digits + signs | 298 and 390: step, width, stick | Taps | 640: step, width, stick | Taps |
|---|---|---|---|---|---|
| `2`, the fork | 1 + 0 | 88, 112, 80 | yes | 144, 168, 136 | yes |
| `19`, a task | 2 + 0 | 88, 233, 80 | yes | 144, 350, 136 | yes |
| `4+5=6`, a task | 3 + 2 | 40, 272, 32 | yes | 84, 492, 76 | yes |
| `1+2+3` | 3 + 2 | 40, 272, 32 | yes | 84, 492, 76 | yes |
| `1234` | 4 + 0 | 40, 268, 32 | yes | 92, 492, 84 | yes |
| `12+8` | 3 + 1 | 48, 269, 40 | yes | 104, 498, 96 | yes |
| `12345` | 5 + 0 | 32, 269, 25.6 | no | 68, 487, 60 | yes |
| `12+34` | 4 + 1 | 36, 274, 28.8 | no | 76, 491, 68 | yes |
| `1+2+34` | 4 + 2 | 32, 272, 25.6 | no | 64, 486, 56 | yes |
| `12+8=20` | 5 + 2 | 24, 245, 19.2 | no | 52, 494, 44 | yes |
| `1234567` | 7 + 0 | 24, 283, 19.2 | no | 44, 502, 36 | yes |
| `12+18=30` | 6 + 2 | 20, 238, 16 | no | 40, 476, 32 | yes |
| `12345678` | 8 + 0 | 20, 270, 16 | no | 36, 486, 28.8 | no |

- At 390 a phone's panel lays a text as at 298: the room for a drawing, 260 wide and a band's half at each side, is the narrower bound at both.
- On a phone a text keeps its taps up to four digits, or three digits beside two signs: no text of six symbols does, and a sum of five does only with three digits. Every scene of the lesson and of the topic — at most five symbols, three of them digits — keeps them, the sum of five at a step of 40, its bands exactly 24.
- On an iPad every text the kind reads keeps its taps but a number of eight digits; a sum of eight symbols does at a step of 40.
- A text that does not keep its taps is laid whole within the panel, at a step down to 20 on a phone, its sticks 16 long, and marked with the pen alone.

## 13. The core of games

### 13.1. A bag's whole game, its proof and the bag's answer, at the core's limits

**The measurement.** `just games`, `scripts/games.ts`, on 2026-12-07, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, the only run on the machine, under the lock that holds one heavy run at a time, the load average 0.5 as the first run began and 0.8 at the end of the second: the median of five runs in a row of each bag's game — its whole graph, its proof and the bag's answer to the first draw — in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. Node and each browser run the same module: a bag of balls of the script's own, `scripts/bag.ts`, bundled with the core. The bags are the twenty tasks of the course's topic of being sure to get ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), each proving its task's key; the largest bag a scene of grade 1 holds, three colours of eight, 24 balls, with two goals it meets and one it never does, which the bag keeps to the last ball; then bags of more colours and balls than any scene. Two runs one after the other: the first with limits of 1,000,000 states and 100,000,000 units of work, to time a unit of work; the second with the limits of 20,000 states and 15,000,000 units that `cores/games.ts` sets, below.

The second run, at the core's limits:

| Bag | Ends | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|---|
| sure-to-get-basket-green-game | 7 | 35 | 7,647 | 0.2 | 0.2 | 1.0 | 0.0 | 1.3 |
| sure-to-get-basket-pink-and-grey | 5 | 25 | 5,146 | 0.1 | 0.2 | 0.0 | 0.0 | 0.8 |
| sure-to-get-basket-red-and-yellow | 11 | 105 | 30,290 | 0.7 | 0.5 | 1.0 | 1.0 | 2.1 |
| sure-to-get-basket-three-green-bibs | 13 | 175 | 55,011 | 0.6 | 0.6 | 1.0 | 1.0 | 2.3 |
| sure-to-get-basket-two-black | 6 | 20 | 4,128 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-basket-yellow-for-dog | 2 | 12 | 2,186 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-box-green-and-yellow | 7 | 28 | 5,951 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-box-pair-for-catch | 3 | 25 | 5,350 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-box-stops-at-match | 3 | 24 | 4,891 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-box-three-colours-pair | 4 | 64 | 17,780 | 0.2 | 0.1 | 0.0 | 0.0 | 0.2 |
| sure-to-get-box-two-different-colours | 4 | 12 | 2,317 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-box-two-red-never | unreachable | 14 | 2,560 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-drawer-black-sock | 5 | 20 | 4,048 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| sure-to-get-jar-orange-pumpkin | 9 | 36 | 7,777 | 0.1 | 0.0 | 0.0 | 0.0 | 0.6 |
| sure-to-get-jar-three-colours-each | 10 | 84 | 23,588 | 0.3 | 0.2 | 0.0 | 0.0 | 1.1 |
| sure-to-get-jar-two-green | 9 | 72 | 19,845 | 0.1 | 0.2 | 0.0 | 0.0 | 0.8 |
| sure-to-get-pot-of-pencils | 10 | 30 | 6,295 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| sure-to-get-tin-pink-button | 4 | 36 | 8,978 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| sure-to-get-tin-three-sweets | 5 | 49 | 10,682 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| sure-to-get-toy-box-two-pink | 7 | 40 | 10,301 | 0.1 | 0.1 | 0.0 | 0.0 | 0.0 |
| 3 colours of 8, 1 of each | 17 | 729 | 237,658 | 2.2 | 1.5 | 4.0 | 2.0 | 7.6 |
| 3 colours of 8, 3 of one | 7 | 729 | 237,658 | 2.4 | 1.3 | 4.0 | 2.0 | 8.7 |
| 3 colours of 8, 9 red, never | unreachable | 729 | 237,658 | 2.6 | 1.2 | 3.0 | 1.0 | 6.9 |
| 4 colours of 8, 9 red, never | unreachable | 6,561 | 2,949,296 | 24.5 | 15.6 | 57.0 | 22.0 | 93.1 |
| 6 colours of 4, 5 red, never | unreachable | 15,625 | 10,059,382 | 90.1 | 55.3 | 166.0 | 76.0 | 339.8 |
| 4 colours of 12, 13 red, never | past the limit of states | — | 8,976,909 | 68.6 | 40.2 | 123.0 | 49.0 | 250.6 |
| 9 colours of 2, 3 red, never | past the limit of work | — | 15,000,242 | 157.1 | 92.2 | 278.0 | 127.0 | 586.3 |

The first run gave every bag within the limits the same end, states and work, at times within a few milliseconds of these; the two bags past them:

| Bag | Ends | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|---|
| 4 colours of 12, 13 red, never | unreachable | 28,561 | 13,522,540 | 114.4 | 64.4 | 192.0 | 90.0 | 366.3 |
| 9 colours of 2, 3 red, never | unreachable | 19,683 | 16,846,471 | 176.4 | 108.6 | 312.0 | 157.0 | 644.9 |

- The course's bags take at most 175 states and 55,011 units of work, the three green bibs among fourteen, 2.3 ms on the stand-in for a phone; the bag of three colours of eight, 729 states and 237,658 units whatever its goal, at most 15 ms there. The largest bag a scene holds, four colours of six, takes 2,401 states and 1,017,490 units, not timed: at the slowest unit below, 64 ms there.
- A unit of work takes 27 to 63 ns on the stand-in over the games of 100,000 units and more, the slowest the bag of three colours of eight that never meets its goal, 15.0 ms in the first run and 6.9 ms in the second, where a small game's fixed cost weighs; over the games of a million units and more, 27 to 38 ns. At 63 ns a unit, the limit of 15,000,000 ends within 0.95 s on the stand-in; at the limit itself the bag of nine colours of two stops in 0.59 s there.
- The largest game measured within the limit of work is six colours of four, 15,625 states, 0.34 s on the stand-in; the limit of 20,000 states stops four colours of twelve, 28,561 states, at 8,976,909 units, in 0.25 s there.
- Every bag ends at the same states and work in Node and in each engine, which `scripts/games.engines.test.ts` holds.
- Firefox and WebKit time by the whole millisecond, so their small games read 0 or 1.

## 14. State graphs and showings of the kind `sums`

### 14.1. The number figure's graphs and the solver's showings, at the limits of `line`

**The measurement.** `just graphs 5 sums`, `scripts/graphs.ts` with the kind `sums`, on 2026-12-23, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, beside light work of other sessions on its twenty threads, the load average 3.6 as it began and 3.3 as it ended: the median of five runs in a row of each scene's whole state graph, by the built package, and of each of the solver's showings the scene has, by the kind's build, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. A graph's time holds the reading of the scene, its goal's key answered on the core of constraints among it. The limits are those `kinds/sums/index.ts` sets, the values of `line`'s: 5 000 states and work of 10 000 000; the core of constraints' one limit of work, 15 000 000. The scenes are the lesson's riddle, key and fork; six tasks of the topic `number-puzzles` ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), a wall, a cross with a pool, a triangle with a sum at each side, a board's score, three darts thrown and four boards compared; then the largest of each figure a scene holds: a wall of three rows whose "?" the derivation finds by ten tries, beside a box of ten; a wall of three rows with the top alone given, which settles no brick; a triangle of six circles and a cross of five, the "?" and every other circle empty beside a pool of ten; four boards of four darts compared; four darts thrown into three rings beside six options. A showing's row: `show_steps` and `show_answer` lay the places counted, `show_totals` the totals, `suppose` each number of the box supposed on the "?" from the start, the move timed with what it lays. The key's row of the graphs was measured again on 2026-12-14, the same way, once its scene took no choice of a card, beside other runs on the machine, the load average 5.4 as it began and 5.8 as it ended; its showings read nothing that changed.

The graphs:

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the riddle — `sums-riddle` | 19 | 11,725 | 2.0 | 2.8 | 5.0 | 3.0 | 13.7 |
| the key — `sums-key` | 19 | 29,372 | 1.3 | 2.3 | 3.0 | 2.0 | 9.4 |
| the fork — `sums-fork` | 16 | 9,063 | 1.0 | 0.8 | 0.0 | 1.0 | 2.3 |
| the task `number-puzzles-priya-wall` | 55 | 68,986 | 1.6 | 2.5 | 2.0 | 2.0 | 9.9 |
| the task `number-puzzles-cross-cards` | 16 | 9,063 | 0.2 | 0.4 | 0.0 | 1.0 | 1.8 |
| the task `number-puzzles-triangle-own-sums` | 41 | 41,513 | 0.7 | 1.1 | 2.0 | 2.0 | 5.4 |
| the task `number-puzzles-mei-four-darts` | 6 | 2,295 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| the task `number-puzzles-tariq-three-darts` | 120 | 78,468 | 1.2 | 1.5 | 2.0 | 1.0 | 9.2 |
| the task `number-puzzles-most-points` | 1 | 0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| a wall of three rows, the "?" by ten tries, a box of ten | 131 | 270,718 | 5.7 | 9.5 | 8.0 | 7.0 | 41.6 |
| a wall of three rows, the top alone given | 1 | 0 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| a triangle of six circles, the "?" beside a pool of ten | 121 | 234,680 | 3.8 | 5.1 | 5.0 | 4.0 | 29.5 |
| a cross of five circles, the "?" beside a pool of ten | 121 | 234,680 | 3.5 | 5.8 | 5.0 | 4.0 | 25.0 |
| a wall of four rows, the "?" by ten tries, a box of ten | 131 | 270,718 | 8.6 | 10.3 | 17.0 | 11.0 | 64.6 |
| a wall of four rows, the top alone given | 1 | 0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a triangle of four circles on a side, the "?" beside a pool of ten | 121 | 234,680 | 3.6 | 5.8 | 6.0 | 4.0 | 25.9 |
| a cross of arms of two, the "?" beside a pool of ten | 121 | 234,680 | 3.6 | 5.8 | 5.0 | 5.0 | 28.1 |
| a magic square, the "?" beside a pool of ten | 121 | 234,680 | 3.9 | 5.8 | 6.0 | 6.0 | 27.8 |
| a column filled to its hundreds — `sums-column-hundreds` | 11 | 9,710 | 0.3 | 0.4 | 1.0 | 0.0 | 1.7 |
| a column of three operands, the "?" beside a box of ten | 131 | 267,890 | 5.3 | 6.7 | 6.0 | 6.0 | 30.7 |
| four boards of four darts compared | 1 | 0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four darts thrown into three rings, six options | 245 | 185,355 | 2.7 | 3.4 | 3.0 | 3.0 | 16.3 |

The showings:

| Scene | Showing | Laid | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the riddle — `sums-riddle` | show_steps | 3 | 1.6 | 1.3 | 3.0 | 2.0 | 3.3 |
| the riddle — `sums-riddle` | show_answer | 3 | 0.9 | 0.7 | 1.0 | 1.0 | 2.7 |
| the riddle — `sums-riddle` | suppose | 3 | 0.1 | 0.1 | 0.0 | 0.0 | 0.8 |
| the key — `sums-key` | show_steps | 3 | 0.6 | 0.6 | 2.0 | 1.0 | 1.8 |
| the key — `sums-key` | show_answer | 3 | 0.5 | 0.5 | 1.0 | 0.0 | 1.5 |
| the key — `sums-key` | suppose | 9 | 0.2 | 0.2 | 0.0 | 0.0 | 0.9 |
| the fork — `sums-fork` | show_steps | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| the fork — `sums-fork` | show_answer | 3 | 0.0 | 0.1 | 0.0 | 0.0 | 0.0 |
| the fork — `sums-fork` | suppose | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| the task `number-puzzles-priya-wall` | show_steps | 3 | 0.1 | 0.1 | 0.0 | 0.0 | 0.3 |
| the task `number-puzzles-priya-wall` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-priya-wall` | suppose | 6 | 0.1 | 0.1 | 0.0 | 0.0 | 0.2 |
| the task `number-puzzles-cross-cards` | show_steps | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-cross-cards` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-cross-cards` | suppose | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| the task `number-puzzles-triangle-own-sums` | show_steps | 1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-triangle-own-sums` | show_answer | 1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-triangle-own-sums` | suppose | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `number-puzzles-tariq-three-darts` | show_totals | 7 | 0.2 | 0.2 | 0.0 | 0.0 | 1.1 |
| a wall of three rows, the "?" by ten tries, a box of ten | show_steps | 3 | 0.9 | 1.0 | 3.0 | 2.0 | 4.1 |
| a wall of three rows, the "?" by ten tries, a box of ten | show_answer | 3 | 0.8 | 0.7 | 1.0 | 1.0 | 2.5 |
| a wall of three rows, the "?" by ten tries, a box of ten | suppose | 10 | 0.2 | 0.1 | 0.0 | 0.0 | 0.9 |
| a wall of three rows, the top alone given | show_steps | 0 | 15.4 | 13.3 | 31.0 | 27.0 | 55.8 |
| a wall of three rows, the top alone given | show_answer | 0 | 15.3 | 13.9 | 32.0 | 24.0 | 57.4 |
| a triangle of six circles, the "?" beside a pool of ten | show_steps | 0 | 4.5 | 3.5 | 4.0 | 4.0 | 12.6 |
| a triangle of six circles, the "?" beside a pool of ten | show_answer | 0 | 3.1 | 2.6 | 4.0 | 3.0 | 10.1 |
| a triangle of six circles, the "?" beside a pool of ten | suppose | 10 | 0.2 | 0.1 | 0.0 | 0.0 | 1.0 |
| a cross of five circles, the "?" beside a pool of ten | show_steps | 0 | 1.1 | 1.0 | 2.0 | 1.0 | 5.4 |
| a cross of five circles, the "?" beside a pool of ten | show_answer | 0 | 1.1 | 1.0 | 2.0 | 1.0 | 4.8 |
| a cross of five circles, the "?" beside a pool of ten | suppose | 10 | 0.1 | 0.1 | 0.0 | 0.0 | 0.1 |
| a wall of four rows, the "?" by ten tries, a box of ten | show_steps | 6 | 5.3 | 5.4 | 10.0 | 6.0 | 16.8 |
| a wall of four rows, the "?" by ten tries, a box of ten | show_answer | 6 | 5.1 | 4.2 | 10.0 | 6.0 | 16.1 |
| a wall of four rows, the "?" by ten tries, a box of ten | suppose | 10 | 0.3 | 0.3 | 0.0 | 0.0 | 1.2 |
| a wall of four rows, the top alone given | show_steps | 0 | 79.2 | 66.1 | 142.0 | 135.0 | 263.3 |
| a wall of four rows, the top alone given | show_answer | 0 | 71.3 | 67.1 | 142.0 | 137.0 | 266.4 |
| a triangle of four circles on a side, the "?" beside a pool of ten | show_steps | 0 | 61.7 | 52.1 | 94.0 | 71.0 | 213.8 |
| a triangle of four circles on a side, the "?" beside a pool of ten | show_answer | 0 | 63.1 | 51.9 | 93.0 | 68.0 | 218.5 |
| a triangle of four circles on a side, the "?" beside a pool of ten | suppose | 10 | 0.2 | 0.2 | 0.0 | 0.0 | 0.7 |
| a cross of arms of two, the "?" beside a pool of ten | show_steps | 0 | 168.6 | 168.2 | 283.0 | 234.0 | 650.6 |
| a cross of arms of two, the "?" beside a pool of ten | show_answer | 0 | 195.0 | 164.2 | 262.0 | 245.0 | 634.3 |
| a cross of arms of two, the "?" beside a pool of ten | suppose | 10 | 0.3 | 0.2 | 0.0 | 0.0 | 1.0 |
| a magic square, the "?" beside a pool of ten | show_steps | 1 | 21.1 | 18.6 | 19.0 | 20.0 | 66.6 |
| a magic square, the "?" beside a pool of ten | show_answer | 1 | 21.0 | 18.9 | 19.0 | 19.0 | 71.3 |
| a magic square, the "?" beside a pool of ten | suppose | 10 | 0.2 | 0.2 | 0.0 | 0.0 | 1.0 |
| a column filled to its hundreds — `sums-column-hundreds` | show_steps | 5 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| a column filled to its hundreds — `sums-column-hundreds` | show_answer | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a column of three operands, the "?" beside a box of ten | show_steps | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a column of three operands, the "?" beside a box of ten | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a column of three operands, the "?" beside a box of ten | suppose | 10 | 0.1 | 0.2 | 0.0 | 0.0 | 0.8 |
| four darts thrown into three rings, six options | show_totals | 9 | 0.1 | 0.1 | 0.0 | 0.0 | 0.6 |

- The course's scenes take at most 120 states and 78,468 units of work, Tariq's three darts, and at most 13.7 ms on the stand-in for a phone, the riddle, its reading and key among it; the largest graph a scene holds, a wall whose "?" ten tries find beside a box of ten, 131 states and 270,718 units, under 3% of the limit of work, 64.6 ms there with four rows and 41.6 with three. Grade 2's other figures — a triangle of four on a side, a cross of arms of two, a magic square, a column of three operands — take 25.9 to 30.7 ms. No scene the schema takes passes the kind's limits: four darts thrown beside six options, the most states, 245.
- The course's showings take at most 3.3 ms on the stand-in, the riddle's `show_steps`, whose derivation tries the "?" from 0 before 5 holds; `show_totals` of four darts thrown, 0.6 ms.
- A showing takes longest on a figure with so little given that its derivation settles nothing and lays nothing: on the stand-in, a cross of arms of two beside a pool of ten 651 ms, a wall of four rows with the top alone given 266, a triangle of four on a side 219, a wall of three rows with the top alone given 57. Where something is settled it is short: the wall of four rows by ten tries 17 ms, the magic square 71. Each is within the second a hint has, the cross at two thirds of it.
- Firefox and WebKit time by the whole millisecond, so their small calls read 0 to 5.

## 15. State graphs and showings of the kind `cipher`

### 15.1. The code key's graphs and the solver's showings, at the limits of `line`

**The measurement.** `just graphs 5 cipher`, `scripts/graphs.ts` with the kind `cipher`, on 2026-12-07, on the AMD Ryzen AI 9 365 laptop of 6.1 in the devcontainer, the only run on the machine, under the lock that holds one heavy run at a time, the load average 3.1 as it began and 2.9 as it ended: the median of five runs in a row of each scene's whole state graph, by the built package, and of each of the solver's showings the scene has, by the kind's build, in Node 24.21.0 and, by Playwright 1.65.0, in Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 and Chromium with its processor slowed six times, the stand-in for a phone. A graph's time holds the reading of the scene, its goal's key answered on the core of constraints among it. The limits are those `kinds/cipher/index.ts` sets, the values of `line`'s: 5 000 states and work of 10 000 000; the core of constraints' one limit of work, 15 000 000. The scenes are the lesson's riddle, steps 2, 3 and 4 of its key and its fork with POT supposed; six tasks of the topic `ciphers` ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), a note to read, a key of six lines, a smudge, a code to mend, a word to write and the signs of a word counted; then the largest of each goal on a note or a word a scene holds: a key of six lines, each a code of three signs, a note of four codes of three signs, a word of four and both rows of slots, beside a box of six words read, each code smudged or one to mend, or of six strips of four codes of three signs that write the word. A showing's row: `show_lookup` lays the pairs of a code or a letter and its lines, `show_answer` the pairs of one line, `suppose` each word of the box supposed under the note from the start, the move timed with what it lays.

The graphs:

| Scene | States | Work | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the lesson's `cipher-riddle` | 7 | 2,634 | 0.5 | 0.3 | 2.0 | 1.0 | 2.2 |
| the lesson's `cipher-key-read` | 16 | 2,948 | 0.7 | 0.4 | 1.0 | 1.0 | 2.8 |
| the lesson's `cipher-key-encode` | 64 | 34,860 | 2.8 | 1.8 | 4.0 | 2.0 | 8.1 |
| the lesson's `cipher-key-write` | 1,024 | 1,032,064 | 55.5 | 25.7 | 56.0 | 39.0 | 151.2 |
| the lesson's `cipher-fork-pot` | 7 | 2,634 | 0.2 | 0.1 | 0.0 | 0.0 | 0.4 |
| the task `ciphers-note-hen` | 11 | 7,096 | 0.3 | 0.1 | 0.0 | 0.0 | 0.1 |
| the task `ciphers-six-line-moon` | 11 | 7,166 | 0.3 | 0.1 | 0.0 | 0.0 | 0.7 |
| the task `ciphers-smudge-ship-pairs` | 11 | 7,166 | 0.3 | 0.1 | 0.0 | 0.0 | 0.9 |
| the task `ciphers-mend-lamp` | 11 | 7,166 | 0.3 | 0.1 | 0.0 | 0.0 | 0.7 |
| the task `ciphers-label-bus` | 6 | 2,345 | 0.1 | 0.1 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-bell-shapes` | 1 | 0 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs to read, a box of six words | 1,798 | 2,656,852 | 98.9 | 40.0 | 82.0 | 89.0 | 242.9 |
| four codes of three signs, each smudged, a box of six words | 230 | 260,711 | 8.3 | 4.1 | 9.0 | 9.0 | 25.3 |
| four codes of three signs, one to mend, a box of six words | 902 | 1,219,928 | 38.6 | 19.6 | 38.0 | 42.0 | 116.1 |
| a word of four to write, six strips of four codes of three signs | 1,792 | 2,596,480 | 78.6 | 39.0 | 81.0 | 90.0 | 234.4 |

The row of the lesson's `cipher-key-write` is an upper bound: its box takes no tap, `"choose": false`, so its graph holds 256 states, a quarter of the row's, as `scripts/graphs.test.ts` holds.

The showings:

| Scene | Showing | Laid | Node, ms | Chromium, ms | Firefox, ms | WebKit, ms | Chromium 6× slower, ms |
|---|---|---|---|---|---|---|---|
| the lesson's `cipher-riddle` | show_lookup | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-riddle` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-riddle` | suppose | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.4 |
| the lesson's `cipher-key-read` | show_lookup | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-key-read` | show_answer | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| the lesson's `cipher-key-encode` | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| the lesson's `cipher-key-encode` | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-key-write` | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| the lesson's `cipher-key-write` | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-fork-pot` | show_lookup | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-fork-pot` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the lesson's `cipher-fork-pot` | suppose | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-note-hen` | show_lookup | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-note-hen` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-note-hen` | suppose | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-six-line-moon` | show_lookup | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-six-line-moon` | show_answer | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-six-line-moon` | suppose | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-smudge-ship-pairs` | show_lookup | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-smudge-ship-pairs` | show_answer | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-smudge-ship-pairs` | suppose | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-mend-lamp` | show_lookup | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-mend-lamp` | show_answer | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-mend-lamp` | suppose | 5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-label-bus` | show_lookup | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-label-bus` | show_answer | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-bell-shapes` | show_lookup | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| the task `ciphers-bell-shapes` | show_answer | 4 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs to read, a box of six words | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs to read, a box of six words | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs to read, a box of six words | suppose | 6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| four codes of three signs, each smudged, a box of six words | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs, each smudged, a box of six words | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs, each smudged, a box of six words | suppose | 6 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs, one to mend, a box of six words | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| four codes of three signs, one to mend, a box of six words | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| four codes of three signs, one to mend, a box of six words | suppose | 6 | 0.0 | 0.1 | 0.0 | 0.0 | 0.1 |
| a word of four to write, six strips of four codes of three signs | show_lookup | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| a word of four to write, six strips of four codes of three signs | show_answer | 8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |

- The course's scenes take at most 1,024 states and 1,032,064 units of work, step 4 of the key, its four slots under the note and four under the word beside three strips, 151.2 ms on the stand-in for a phone; the topic's tasks, at most 11 states, under 1 ms there. The largest graph a scene holds, a note of four codes of three signs read beside six words with both rows of slots, 1,798 states and 2,656,852 units, about a quarter of the limit of work, 242.9 ms there. No scene the schema takes passes the kind's limits.
- Each showing, the largest's among them, takes at most 0.4 ms on the stand-in, the riddle's suppositions; `show_lookup` and `show_answer` read the note and the word by the core's derivation, a few tens of units of work each.
- Firefox and WebKit time by the whole millisecond, so their small calls read 0 to 2.

## 16. State graphs of the kind `solids`

### 16.1. Grade 2's buildings, the plan given and a large grid, at the limits of `line`

**The measurement.** A temporary Vitest file in Node 24.21.0, on 2026-12-22, on the machine of 6.1 in the devcontainer, with other sessions' runs on it, the load average 30 to 85: `stateGraph` of `cores/search.ts` on each scene, the median of five runs in a row, by the kind's source. The limits are those `kinds/solids/index.ts` sets, the values of `line`'s: 5 000 states and work of 10 000 000. The scenes are the new vectors of grade 2, `solids-plan-given`, `solids-three-rows` and `solids-three-rows-count`; the plan given of `solids-plan-given` with four grids to paint, from the left, the front, the right and behind, each of 3 columns by 5 squares, its goal still the view from the left; a building in depth of twenty cubes, three rows, two towers of five, with a grid from the left to paint and its goal; a row of five towers two high, a grid of ten squares beside two pictures; grade 1's plan of `solids-cubes-plan`, its cards 1, 2 and 3 a tower's height; and that plan with its back left tower five high, which makes the card 5 a height too.

| Scene | States | Work | Node, ms |
|---|---|---|---|
| `solids-plan-given`, a grid of 3 by 5 toward its view | 52 | 29,707 | 10.8 |
| `solids-three-rows` | 6 | 3,065 | 0.7 |
| `solids-three-rows-count` | 6 | 3,085 | 3.3 |
| the plan given, four grids of 3 by 5 | 52 | 36,643 | 7.1 |
| twenty cubes in depth, a grid of 3 by 5 toward its view | 30 | 11,876 | 2.8 |
| a row of five towers two high, a grid of ten squares | 3,072 | 5,210,148 | 725.4 |
| `solids-cubes-plan`, five squares, cards 1, 2 and 3 | 1,024 | 2,407,695 | 538.4 |
| that plan with a tower of five, cards 1, 2, 3 and 5 | 3,125 | 9,975,020 | 1,733.7 |

- A grid past nine squares whose every painting passes the limit adds a state for each square its view fills, one chain, so grade 2's scenes stay under 60 states whatever grids they hold; a grid of nine squares or fewer, or a larger one whose every painting keeps within the limit, keeps a state for every painting, as grade 1's.
- A plan of five squares with four heights among its cards is 5^5 = 3,125 states and work within 0.3% of the limit: a sixth square, or a fifth height among the cards, passes it and the scene is refused as beyond the limit. Grade 1's plans, whose towers are four high at most, take no card past 4.

### 16.2. A block of cubes and a net

**The measurement.** As 16.1, on 2026-12-24, the load average 140: `stateGraph` on each scene, the median of five runs in a row. The scenes are the vectors of grade 3's lessons of views and of nets with the two that play every move, `solids-block-cases` and `solids-net-cases`; a block of 3 by 3 by 4 with four cuts, its three upper layers lifted, beside six cards, the most cuts and layers a scene holds; and the net of a cross, its middle on the table, beside its six squares, the net with the most states: `kinds/solids/net.test.ts` counts every shape of six squares from every square, 24 states at most.

| Scene | States | Work | Node, ms |
|---|---|---|---|
| `views-3-key`, one layer, five cards | 12 | 8,316 | 24.5 |
| `views-3-fork`, two tunnels, three cards | 16 | 9,660 | 9.7 |
| `views-3-by-layers`, two layers, four cards | 20 | 13,926 | 11.9 |
| `views-3-most-cubes` | 5 | 2,048 | 0.5 |
| `nets-3-key`, five squares to choose | 120 | 179,674 | 78.3 |
| `nets-3-fork`, five squares to choose | 108 | 161,040 | 83.6 |
| `nets-3-which-cube` | 6 | 3,065 | 0.5 |
| `solids-block-cases` | 32 | 21,980 | 4.3 |
| `solids-net-cases` | 12 | 9,612 | 4.0 |
| a block of four cuts and three layers, six cards | 896 | 1,564,680 | 827.8 |
| the cross, six squares to choose | 168 | 248,340 | 124.0 |

- The cuts and the layers multiply, 16 by 8, and a net's folds do not pass 24, each beside every option and none: the largest is under a fifth of the states and a sixth of the work the limits allow.
- The times are of a loaded machine; even so every scene ends within a second.

### 16.3. A painted block, a track and a tower of dice

**The measurement.** As 16.1, on 2026-12-25, the load average 125, but by a script of Node's own with the kind's source: `stateGraph` on each scene, the median of five runs in a row, and the work the least limit under which the graph is laid. The scenes are the vectors of grade 4's lessons of views and of nets with two of the kind's cases; a painted block of 3 by 4 by 3 whose two upper layers lift, beside six cards; and a die on seven squares with three flat faces of it and a supposition of dots, beside six cards, the most of a track.

| Scene | States | Work | Node, ms |
|---|---|---|---|
| `views-4-box`, sawn or whole, four cards | 10 | 5,735 | 4.3 |
| `views-4-key`, four cards and a supposition | 10 | 6,565 | 7.1 |
| `views-4-fork`, four cards and a supposition | 10 | 6,545 | 1.0 |
| `solids-paint-lift`, two layers, two cards | 12 | 5,564 | 2.1 |
| `nets-4-riddle`, two squares, four cards | 10 | 5,660 | 1.8 |
| `nets-4-key`, four squares, four cards, dots of a flat face supposed; its three other questions alike | 140 | 238,372 | 10.9 |
| `nets-4-fork`, three squares, four cards and a supposition of the die | 15 | 10,336 | 0.5 |
| `nets-4-prints`, six squares, four cards | 30 | 19,380 | 11.4 |
| `nets-4-tower-faces-that-touch`, five cards | 6 | 3,085 | 0.5 |
| `nets-4-foam-die-five-rolls`, six squares, five cards | 36 | 27,160 | 13.6 |
| `solids-track-cases`, six squares, dots of a flat face supposed | 126 | 181,308 | 369.6 |
| the painted block with two layers, six cards | 28 | 25,912 | 14.2 |
| seven squares, three flat faces, a supposition, six cards | 343 | 696,192 | 201.8 |

- A tint and a die supposed add no state: with them listed as moves `views-4-fork` had 310 states and 1.6 million units of work.
- The largest is under a tenth of the states and of the work the limits allow.
- The times are of a loaded machine, and scatter more than the scenes differ; the key, the fork, the tower and the foam die of `nets` were measured at a load average of 65.

### 16.4. A cube by its bare cubes, a building by its views, a tank and two blocks

**The measurement.** As 16.3, on 2026-12-28, the load average 83, but by a temporary Vitest file. The scenes are the vectors of the topics `views` and `volume` of grade 5; and every pair of a front view and a view from the left of four columns each, up to four cubes high with a tower of four in both, 361 pairs up to the order of the columns, whose views allow more than sixty buildings of the fewest cubes, beside six cards.

| Scene | States | Work | Node, ms |
|---|---|---|---|
| `views-5-key`, wrapped and sawn or not, four cards | 15 | 12,432 | 1.9 |
| `views-5-fork`, the fewest, three cards | 28 | 16,605 | 10.8 |
| `views-5-fork-most`, three cards | 60 | 32,509 | 8.1 |
| `views-5-three-views-built`, a step's goal | 16 | 3,885 | 3.7 |
| `views-5-floor-of-four`, three cards | 44 | 26,488 | 22.0 |
| `views-5-block-of-64-sawn`, three cards | 8 | 4,192 | 11.3 |
| `volume-5-key-layer`, four cards | 20 | 15,360 | 30.0 |
| `volume-5-key-stone`, three cards | 16 | 10,260 | 1.5 |
| `volume-5-fork-fits`, two blocks, three cards | 16 | 10,960 | 3.6 |
| `volume-5-bricks`, two layers, four cards | 15 | 8,912 | 4.2 |
| the floors of four by four, the fewest, the largest | 175 | 186,702 | 179.8 |
| a floor of four by four four high, the most, six cards | 455 | 487,142 | 585.9 |

- The most buildings of the fewest cubes that two views allow on that floor is 224, and reading them takes 8 ms at most; the graph follows one, so its states are the cubes of that building and one more, times the options and none.
- The largest is the most cubes of a full floor, 64 put one at a time: under a tenth of the states and a twentieth of the work the limits allow.
- The times are of a loaded machine.
