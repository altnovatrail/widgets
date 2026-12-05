# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.27.4: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

Language: rules and tables in English, terse, for the session; the bodies of tasks in table 1 and in `run/TASKS.md` in Russian — the author writes and reviews them.

## Rules

A task starts with «Выполни задачу T01 из RUN.md» in a new session in the devcontainer. One task — one session: the hook `UserPromptSubmit` of [.claude/settings.json](.claude/settings.json) — `spec/tools/session/` — stops «Выполни задачу T…» or «планируй T…» of another task in the same session and names `/clear`; the same task passes.

1. Do only the named task; touch other tasks' files only where it requires.
2. Read first: [CLAUDE.md](CLAUDE.md) with the rules it imports (RULES.md of `spec/`), the task — in table 1, or only its own body of `run/TASKS.md` (its opening says how) —, what it names — its own and spec's —, [docs/decisions.md](docs/decisions.md).
   - Conflict with the documents or something missing — stop and ask; never guess.
   - A gap in the component itself — a point of what is still to decide in [docs/architecture.md](docs/architecture.md). A gap across repositories — a row of [run/QUESTIONS.md](run/QUESTIONS.md) whose question opens with the mark «В реестр spec»: spec's session finds it on `main`, and it gets its О-, П- or Т- number once the author decides it there.
   - From `run/DEBT.md` and `run/QUESTIONS.md` take only the rows the task and its sections name and those `grep -n` finds by the paths and parts it changes.
3. **Devcontainer only.** If `NOVATRAIL_DEVCONTAINER` is not `1`, stop before the first edit and ask to reopen in the container; "only documents" is no reason to go on. If `spec/` is empty, ask for `git submodule update --init`. Exception: a cloud session the author started for the task runs the checks it can reach, and its report names each one that did not run.
4. Outside this repository — editing `spec` or other repositories, their settings, anything that costs money — only after a warning (what, where, cost) and the author's confirmation. `spec/` is read only here; a task of its own moves it to a new tag.
   - Exception, no confirmation: the task's checks — browser: Playwright in the devcontainer, custom-token sign-in of a stand-in user on the dev project; AI: the `tutor` stub in `api` dev mode. A real AI call only where the task checks the model's words: dev key under the author's spend limit at the provider, within the task's ceiling, or with confirmation where it has none; «Сделано» names the provider, the calls and the cost.
   - Nothing on devices: engines are Chromium, WebKit and Firefox in CI; what only a device shows — pen, device voices, VoiceOver and TalkBack, the home screen — stays a row of [run/DEBT.md](run/DEBT.md) until the author decides otherwise.
5. A fact no run checks — a law, terms, a price, a page with no version — from the primary source, with quote and date read, as a record of [docs/sources.md](docs/sources.md), kept by its opening; documentation or code at a version or commit — a link beside the claim; NovaTrail's and MathTrail's files — git at a commit. What is not confirmed is not stated: it becomes an open question.
6. End with the checks of what the task changed. Documents: `just -f spec/justfile docs-check-repo` — relative links lead to existing files and headings; the rule of citations of `spec/RULES.md` holds; each О-, П-, Т- and each record of spec cited — `sources 2.3 spec`, `measurements 1.4 spec` — exists in `spec/` at its tag, and own records exist, but for records cited in the archives `docs/plan/`, which keep citing a removed one; R numbers in the headings of the log have no gaps or repeats and the log's opening names the next free one; numbers В in [run/QUESTIONS.md](run/QUESTIONS.md) and Д in [run/DEBT.md](run/DEBT.md) do not repeat and the next free one is above each. If the tag of `spec` is older than this check, check the same by hand.

   Code: `just ci` green once, before the review — in the background, a few minutes. Then `/code-review high`, one round: fix the findings, do not rerun. After the review's fixes, not the whole `just ci` again: `just ci-lint` and the test files the fixes touch, `node_modules/.bin/vitest run <file>…`, a file of the engines in the engines it plays by `ENGINES`; the full `just ci` runs once more on the epic's branch after the task's merge, and CI runs it on the pull request. A small change may skip the review even if «Как проверить» names it.
7. Do not commit: the author commits after review. A run of spec's orchestrator, «Сделай эпик E…», is the author's word otherwise: its executor works by the contract `spec/tools/orchestrator/executor.md` — commits, pushes and opens the pull request, never merges.
8. End with a short report in Russian: what was done, files, how to check, what the review found or why there was none, what is open and what goes «в реестр spec».
9. When done: table 1 `[ ]` → `[x]`; append to the body «Сделано (дата)» — one line, what was done and its pull request, which says how it was checked; where the author commits after review, the report says it. What stays open is rows, not text: a question for the author, of [run/QUESTIONS.md](run/QUESTIONS.md); what is put off, of [run/DEBT.md](run/DEBT.md).
   - Then move the body verbatim, relative links fixed, to the epic archive `docs/plan/<epic>.md`, with a gist sentence — an unheaded list item at the start of the receiving section: «T01 — сделана <дата>: <итог одной фразой>». Neither stays here, and a search by heading finds one body, in the archive.
   - A task outside an epic leaves `run/TASKS.md` for the current epic's archive, section «Задачи вне эпика, сделанные за его время»; with no current epic, to the last done epic's archive, section «Задачи вне эпика, сделанные после него».
10. Language, by `spec/RULES.md`: this plan and `run/` in English, the bodies of tasks, the epic archives `docs/plan/` and the reports in Russian; `docs/` in English; README, CLAUDE.md, AGENTS.md, code, comments, schema descriptions, prompts and normative texts for authors in English; commit messages and a pull request's title and description in English and terse, for the session, never a copy of the report.
11. A task larger than one review (≈ 30–60 minutes of reading): propose a split before starting.
12. Before a new task, close the findings on the previous one, once SonarCloud, CodeQL and Scorecard run here; an allowed departure from rule 1. SonarCloud sees merged code: its verdict on the previous task is in [New Code](https://sonarcloud.io/summary/new_code?id=altnovatrail_widgets); CodeQL and Scorecard — the Security tab, `gh api 'repos/altnovatrail/widgets/code-scanning/alerts?state=open'`. Fix in code first; "false positive" is the last resort, with the reason in words; what a change cannot close stays open — shared reasons in spec's log, own ones in this log. Never skip silently. Report these fixes in a separate paragraph: the author commits them apart from the task.

**Statuses:** `[ ]` not started; `[x]` done, the executor marks it; `[-]` not done — the author's decision, reason in the task; `[?]` deferred — the author's decision, reason and when to return in the task. A task that fails the author's review returns to `[ ]` with what to fix.

**Who:** «Claude» — the executor does it, the author reviews; «Claude, проверяю я» — texts the author reads line by line; «я + Claude» — the author does some steps: decisions, sign-ins, GitHub settings, confirmations by rule 4.

**Plan:** «да» — plan mode first: decisions missing from the documents, or larger than one review (rule 11); «—» — run at once.

**Task body** (Russian): «Цель», «Сделать», «Как проверить», «Разделы»; as needed «Не делать», «Решить при планировании», «Мой шаг», «Стоимость», «Риски»; from planning «Почему», «Решено автором (дата)», «Выяснилось при планировании»; when done «Сделано (дата)» (rule 9).

**Citations** — by `spec/RULES.md`: a task's number and a dated line stand only here, in `run/` and in `docs/plan/`; outside them a text cites no decision and no section, and only a fact no run checks, or a measurement, cites its record — `sources 1.1` or `measurements 1.1`, spec's `sources 2.3 spec`. spec's open questions — «Т-22», «П-7», «О-2» — stand anywhere: the repository keeps no registers. A task — «T03», from another repository «T03 widgets»; one not here is in `run/TASKS.md` or an archive: `grep -n '^#### T03\.' RUN.md run/TASKS.md docs/plan/*.md`. Task numbers are global and never reused: take the one free when writing it down.

## Epics

- **Table 1** is the current epic: its tasks in detail, run one at a time.
- **Next epic.** Once table 1 is all checked, the author picks the next epic from [run/EPICS.md](run/EPICS.md) and splits it with Claude in plan mode into tasks of one review each, into table 1 and this file. Budgets (R44): the split measures the files and sections the tasks will grow, as `docs-check-repo` does — a section its own text to the next heading —, and splits each within a fifth of its limit along its parts before the tasks run; a task whose addition would pass a limit splits the text instead of raising it; a raise is only for a text that cannot be split — one table, one entry, one row.
- **An epic led by one session** (R45): a subagent a task, each in its own worktree from the epic's branch, its brief a file and its own folder in the session's scratchpad; the executor rebases its one commit onto the epic's branch, resolves the conflicts and takes the next free R, В, Д and schema minor there, then reports in at most 15 lines; the orchestrator merges `--ff-only`, sends the executor back to rebase when the branch has moved, reads a check by its status and the end of its log, and keeps the epic's state — tasks running by agent, merged by commit, what waits for the author — in a file of its scratchpad.
- **A done epic** goes to `docs/plan/<epic>.md`: bodies and gist sentences are there already (rule 9); move its description and table of tasks verbatim; questions and debt stay in `run/`; until the next epic, table 1 reads «Current epic — none» and names it as the last done epic; measure the epic's sessions — `just -f spec/justfile tokens-report --since <first day of the epic> --row` — as a row of the table of measurements of `docs/measurements.md`, which the first measurement starts, by the model of `spec/docs/measurements.md`; a new analysis once the measurement passes spec's threshold for one. Never read an archive whole: take the task cited.


## Table 1. Current epic — E6. Виды для уроков 1 класса

**Результат:**
- widgets на spec v0.27.2: ответы spec на В21–В24 — в коде и документах;
- долги Д29, Д31, Д32, Д33 закрыты;
- `line` для урока `patterns` (spec `draft/lesson-patterns/`): вещи на местах — бусины, фигуры, карточки чисел, набор картинок, — «?» и пустые места, коробка Пипа, ход `fill`, цели темы — повторяющаяся часть, вещь на «?», сколько таких, шаг ряда, — части с рамками, включая промежутки между местами, ручки `fill`, `show_period`, `show_answer`, урок на тестовом хосте, на iPad и на 390 CSS px;
- дальше виды в порядке уроков E38 spec: остаток `line` (`ordering`, `alternation`), что `cells` должен урокам, `cards` для `count-objects` и `dominoes`, затем `balance`, `solids`, `expr`, `logic`, `dots`, `cycle`, `bars`, `tree`, `boxes`, с ядрами ограничений и игр, когда виду они нужны; режимы сверх инвентаря — в частях своих видов; новые виды — числовая фигура и ключ шифра — после ответа spec на В26;
- выпуск со всеми видами, который закрепит `modules`.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [x] | T79 | Переход на spec v0.27.2: В21–В24 | Claude | — | — |
| [x] | T80 | Д31, Д33: полоса `cells` — место слов и лист только для просмотра | Claude | да | T79 |
| [x] | T81 | Д32: сцена `cells` с полимино и прямоугольником | Claude | да | T79 |
| [x] | T82 | Д29: ширина знаков `cards` на iPad и телефоне | я + Claude | — | T79 |
| [x] | T83 | `line` в слое: вещи на местах, коробка Пипа, ход `fill` | Claude | да | T79 |
| [x] | T84 | `line` в слое: цели темы `patterns` и векторы её задач | Claude | да | T83 |
| [x] | T85 | `line`: рисунок вещей — бусины, фигуры, карточки, картинки | Claude | да | T83 |
| [x] | T86 | `line`: ряд с вещами на листе — части с рамками, касание, кольцо, телефон, движки | Claude | да | T84, T85 |
| [x] | T87 | `line`: ручки урока и урок `patterns` на тестовом хосте | Claude | да | T86 |
| [x] | T88 | Итог части `line` для `patterns`: документы и страница автора | Claude | да | T80–T87 |
| [x] | T119 | Ядро ограничений: переменные, области, ограничения, все решения | Claude | да | T79 |
| [x] | T120 | Ядро ограничений: вывод по шагам и форма ключа | Claude | да | T119 |
| [x] | T121 | Ядро ограничений: пределы работы и замер | Claude | да | T120 |
| [x] | T122 | `line` в слое: имена на местах по условиям — очередь и цепочка сравнений на ядре ограничений | Claude | да | T84, T121 |
| [x] | T123 | `line` в слое: очередь, что меняется — уходит, встаёт в конец, обгоняет | Claude | да | T122 |
| [x] | T124 | `line` в слое: счёт мест — чередование, прыгун через одно место, число мест как вопрос | Claude | да | T84 |
| [x] | T125 | Шестерни: режим `line` или нет; таблицы классов и тем `line` для `ordering` и `alternation` | Claude | да | T123, T124 |
| [x] | T140 | Переход на spec v0.27.4: брифы уроков 1 класса, В3, В25–В29 | Claude | — | T79 |
| [x] | T141 | `line` для урока `patterns`: буквы тетради и ход `suppose` — слой, рисунок, ручки, урок на тестовом хосте | Claude | да | T88, T140 |
| [x] | T143 | `line` в слое: вещь `untold` коробки и ход `suppose {queue}` — Д35 | Claude | да | T125, T141 |
| [x] | T144 | `line`: панель очереди — имя под картинкой, перед очереди, «It cannot be told», догадка, телефон, движки | Claude | да | T143 |
| [x] | T145 | `line`: `change` касанием и его ручка — Д36 | Claude | да | T144 |
| [ ] | T146 | `line`: показы решателя очереди, ручки и урок `ordering` на тестовом хосте | Claude | да | T145 |
| [ ] | T147 | `line` в слое: буквы и цвета шестерён, ход `suppose {ways}` | Claude | да | T143 |
| [ ] | T148 | `line`: рисунок шестерён и панель путей | Claude | да | T147 |
| [ ] | T149 | `line`: `turn` касанием и клавишами, догадка путей, телефон, движки | Claude | да | T148 |
| [ ] | T150 | `line`: ручки шестерён, `show_answer` и урок `alternation` на тестовом хосте | Claude | да | T149 |
| [x] | T126 | `cells` в слое: вещи в клетках, ответ — вещь; место по ряду и столбцу, рядом, между, n-е с края | Claude | да | T81 |
| [x] | T127 | `cells` в слое: счёт вещей и номер места с края; право и лево того, кто смотрит на нас | Claude | да | T126 |
| [x] | T128 | `cells` в слое: полоса стрелок — фигура идёт по ней, рамка повтора; где она встанет | Claude | да | T126 |
| [x] | T129 | `cells` в слое: варианты задачи — какая полоса ведёт к цели; комнаты с проходами и камни | Claude | да | T128 |
| [x] | T130 | `cells` в слое: фигуры набора — какая закроет дыру, какие две закроют доску, сколько одинаковых | Claude | да | T129 |
| [x] | T131 | `cells` в слое: части по линиям — сколько, самая большая, сколько соседей у части | Claude | да | T126 |
| [ ] | T132 | `cells` в слое: части одной формы — какой разрез верный, сколькими способами; фигура не как другие | Claude | да | T129, T131 |
| [ ] | T133 | `cells` в слое: четверти клетки — танграм и площади частей квадрата | Claude | да | T129 |
| [ ] | T134 | `cells` в слое: карточка — поворот и зеркало | Claude | да | T133 |
| [ ] | T135 | `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells` | Claude | да | T130, T132, T134 |
| [ ] | T142 | `cells` в слое: латинский квадрат и пересечение ряда и столбца — тема `rows-and-columns` | Claude | да | T135, T140 |
| [ ] | T93 | `cells`: рисунок и ручки для уроков | Claude | да | T80, T142 |
| [ ] | T94 | `cards` для уроков `count-objects` и `dominoes` | Claude | да | T79, T140 |
| [x] | T136 | `balance` в слое: весы с вещами на чашах — какая вещь самая тяжёлая или лёгкая | Claude | да | T79 |
| [x] | T137 | `balance` в слое: ровные весы — сколько одних вещей весят как другая; шар не как другие | Claude | да | T136 |
| [x] | T138 | `balance` в слое: ряды фигур — фигура стоит за число, ряд — ровные весы | Claude | да | T137 |
| [x] | T139 | `balance` в слое: фигура с обеих сторон ряда и сумма на «?»; таблицы `balance` | Claude | да | T138 |
| [ ] | T160 | `balance` в слое: слова сцены, ряд цепочки `order`, ход `suppose {thing}` — урок `balance` | Claude | да | T139, T140 |
| [ ] | T161 | `balance`: картинки вещей тем в модуле картинок `line` | Claude | да | T139 |
| [ ] | T162 | `balance`: рисунок весов, вариантов и ряда цепочки | Claude | да | T160 |
| [ ] | T163 | `balance`: панель, части с рамками, касание, телефон, бандл и движки | Claude | да | T161, T162 |
| [ ] | T164 | `balance`: ручки, показы и урок `balance` на тестовом хосте | Claude | да | T163 |
| [ ] | T165 | `balance` в слое: коробка чисел, `swap`, `take`, `suppose` и цели рядов — урок `shape-sums` | Claude | да | T160 |
| [ ] | T166 | `balance`: панель рядов, коробка чисел, касание, телефон, движки | Claude | да | T163, T165 |
| [ ] | T167 | `balance`: ручки, показы и урок `shape-sums` на тестовом хосте | Claude | да | T164, T166 |
| [ ] | T151 | `solids` в слое: постройка из кубиков, её виды и коробка Пипа | Claude | да | T140 |
| [ ] | T152 | `solids` в слое: ход `look`, сторона и постройка по видам | Claude | да | T151 |
| [ ] | T153 | `solids` в слое: счёт кубиков со скрытым, план и `fill`, стена и `add` | Claude | да | T151 |
| [ ] | T154 | `solids` в слое: кубик с точками, грани и ход `suppose`; таблицы `solids` | Claude | да | T153 |
| [ ] | T155 | `solids`: рисунок постройки, видов и коробки | Claude | да | T152 |
| [ ] | T156 | `solids`: рисунок плана, стены, кубика и граней | Claude | да | T154, T155 |
| [ ] | T157 | `solids`: панель, части с рамками, касание, телефон, бандл и движки | Claude | да | T156 |
| [ ] | T158 | `solids`: ручки, показы и урок `views` на тестовом хосте | Claude | да | T157 |
| [ ] | T159 | `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте | Claude | да | T158 |
| [ ] | T99 | `expr` в слое: карточки правил — тема `rules` | Claude | да | T79 |
| [ ] | T100 | `expr`: рисунок, бандл, ручки, тестовый хост | Claude | да | T99, T140 |
| [ ] | T101 | `logic` в слое: кто что имеет — тема `who-has-what` | Claude | да | T121 |
| [ ] | T102 | `logic`: рисунок, бандл, ручки, тестовый хост | Claude | да | T101, T140 |
| [ ] | T103 | `dots` в слое: фигуры на рисунке и спички — темы `figure-counting`, `matchsticks` | Claude | да | T79 |
| [ ] | T104 | `dots`: рисунок, бандл, ручки, тестовый хост | Claude | да | T103, T140 |
| [ ] | T105 | `cycle` в слое: циферблат и календарь — темы `clocks`, `calendar` | Claude | да | T79 |
| [ ] | T106 | `cycle`: рисунок, бандл, ручки, тестовый хост | Claude | да | T105, T140 |
| [ ] | T107 | `bars` в слое: головы и ноги, пары — темы `legs-and-ears`, `compare-groups` | Claude | да | T79 |
| [ ] | T108 | `bars`: рисунок, бандл, ручки, тестовый хост | Claude | да | T107, T140 |
| [ ] | T109 | `tree` в слое: выбор по шагам — темы `coins`, `enumeration` | Claude | да | T79 |
| [ ] | T110 | `tree`: рисунок, бандл, ручки, тестовый хост | Claude | да | T109, T140 |
| [ ] | T111 | Ядро игр и противника | Claude | да | T79 |
| [ ] | T112 | `boxes` в слое: вещи по коробкам, мешок противника — тема `sure-to-get` | Claude | да | T111 |
| [ ] | T113 | `boxes`: рисунок, бандл, ручки, тестовый хост | Claude | да | T112, T140 |
| [ ] | T114 | `sums`, числовая фигура, в слое — тема `number-puzzles` | Claude | да | T140 |
| [ ] | T115 | `sums`: рисунок, бандл, ручки, тестовый хост | Claude | да | T114, T140 |
| [ ] | T116 | `cipher`, ключ шифра, в слое — тема `ciphers` | Claude | да | T140 |
| [ ] | T117 | `cipher`: рисунок, бандл, ручки, тестовый хост | Claude | да | T116, T140 |
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T167 |

**Почему такой порядок.** T79 первой: она ставит spec v0.27.2, на котором стоят бриф урока `patterns` и решение spec об уроке на листе. Долги T80–T82 не трогают `line` и идут рядом с частью `line`. Часть `line` для `patterns` (T83–T88) — первая, потому что урок `patterns` второй в списке E38 и у него единственного есть бриф. Её задачи разделены, как у видов E8 и E9: слой — правила, схема, решатель, векторы; рисунок — вещи, панель, касание, движки; ручки и тестовый хост — отдельно. Дальше части идут в порядке, который E38 spec даёт widgets: остаток `line`, `cells`, `cards`, затем новые виды по числу тем. Ядро ограничений нужно `ordering` и `logic`, поэтому оно стоит до них; ядро игр и противника — до `boxes`. Числовая фигура `sums` и ключ шифра `cipher` — в конце: это новые виды, и E38 spec ставит их последними. Слой каждого вида строится сейчас, по эталонным задачам своих тем; его рисунок, части, ручки и тестовый хост ждут брифа урока на теге spec (в столбце «Зависит от» — «бриф»).

## Epic E6. Виды для уроков 1 класса

**Почему эпик такой.** E38 spec ставит уроки `olympiad-tasks-1` по ярусам графа навыков: в ярусе сначала темы на видах, которые widgets уже построил, потом новые виды по числу тем. По этому порядку widgets строит после `cards` остаток `line`, затем `cells`, `balance`, `solids`, `expr`, `logic`, `dots`, `cycle`, `bars`, `tree`, `boxes`; `moves` и `venn` в 1 классе не нужны. Бриф урока `patterns` (spec `draft/lesson-patterns/README.md`, «What this lesson needs that is not there yet» и «Where the work falls») называет первую часть: `line` с вещами, коробкой Пипа, `fill`, целями темы и показами решателя, части с ID, панель на iPad и на 390 CSS px. Инвентарь из 14 видов составлен по `olympiad-math`. Задачи 1 класса — 30 тем, 609 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)) — просят видов и режимов сверх него: это строка В26 «В реестр spec».

**Решено автором (2026-12-05):**
- в эпик входит всё: `line` для `patterns`, остальные виды в порядке E38 spec и все долги таблицы 4;
- вещи `line` в первой части — бусины цвета, фигуры с цветом, карточки чисел и, сверх брифа, набор картинок для вещей тем (игрушки, гирлянда, оркестр, одежда, животные);
- цель «шаг ряда» входит: число на «?» в ряду карточек чисел или плиток с точками по шагу +n или −n — пять задач темы `patterns`, которые бриф не называет;
- слой вида строится сейчас, по эталонным задачам его тем, без брифа; рисунок, части, ручки и тестовый хост ждут брифа урока на теге spec;
- режимы сверх инвентаря — очередь `line`, вещи в клетках, латинский квадрат и поворот карточки `cells`, равенства `balance`, постройка `solids` и другие — строятся в частях своих видов; два новых вида — числовая фигура и ключ шифра — частями в конце, после ответа spec на В26;
- части после `line` для `patterns` расписаны крупно, задачами с планом «да»: при старте каждая дробится на задачи одного ревью (правило 11);
- одна ветка `e6`, слияние в `main` одним PR в конце эпика; эпик ведёт сессия-оркестратор, как E7.

**Основа:** spec v0.27.2 — решение об уроке на листе для любого вида (последнее в `docs/decisions.md` spec), строка E38 в `run/EPICS.md` (порядок уроков и видов), бриф и макет `draft/lesson-patterns/`, карточка `widgets` в `docs/architecture.md`; задачи `olympiad-tasks-1` по ссылке выше; docs/architecture.md 3.12–3.14 (`line`), 3.9–3.11 (`cells`), 3.15–3.17 (`cards`); R49–R54 (`line`), R56 (форма ключа), R58–R62 (`cards`); Д29, Д31–Д33; В26.

**Бриф как условие.** Задача рисунка с «бриф» в «Зависит от» начинается, только когда бриф её урока лежит в spec на теге. Тогда перед ней идёт своя задача «Переход на spec v…» (по RULES.md, тег — задачей), с номером, свободным на момент записи. Нет брифа — оркестратор берёт следующий слой и называет автору нужные брифы.

**Крупная задача** (T89–T117) при старте дробится по правилу 11 в плане: исполнитель пишет задачи одного ревью со свободными номерами в таблицу 1 и тела сюда, а строка крупной задачи уходит — её дробление отмечается в «Сделано» первой из новых. Для нового вида дробление — как у `line` и `cards`: слой; картинка и панель; ручки; тестовый хост; итог части.

**Бюджеты (R44).** Лимиты: 24 КБ на раздел, 6 КБ на правило, 96 КБ на RUN.md. При развёртывании: 3.10 docs/architecture.md (19,9 КБ, выше четырёх пятых) разделён подзаголовком перед «The table of numbers» — 10,5 и 8,8 КБ; `.claude/rules/drawing.md` (5,1 КБ) разделён: о движках и выборке — `.claude/rules/engines.md`. 3.12 (11,4 КБ) и 3.14 (9,7 КБ) часть `line` не растит больше чем на 4 КБ каждый: вещи на местах, коробка, `fill` и цели темы `patterns` — новым разделом в конце docs/architecture.md. Каждый новый вид — своими разделами в конце (вид; операции и цели; рисунок и ручки), как `line` и `cards`. RUN.md — 64 КБ после развёртывания, ниже четырёх пятых, и убывает: тело сделанной задачи уходит в архив.

**Как эпик выполняется** (слово автора, 2026-12-05): как E7 — одна сессия-оркестратор; на задачу — агент в своём worktree, один коммит, перебазирование на `e6` со свободными R, В, Д и малой версией схемы (R45); две задачи одновременно, где «Зависит от» позволяет; оркестратор сливает `--ff-only`, ведёт учёт по правилу 9, гоняет проверки и пушит после зелёного; черновик PR — с коммита планирования. «Мой шаг» и решения без автора собираются к концу части. Когда все задачи без брифа сделаны, оркестратор останавливается и пишет автору сводку и список нужных брифов. Архив, замер, PR из черновика и мерж — по слову автора.

**Не входит:** чтение отметок пера и его векторы — `canvas` и spec; шаг, который ожидает состояния, и урок из нескольких сегментов `interactive` в формате — spec; уроки и их сцены — `modules`; плитки, что поворачиваются, и задачи, которые исследование оставило листу; `moves` и `venn`; выбор вида за spec — В26 решает spec.

#### T146. `line`: показы решателя очереди, ручки и урок `ordering` на тестовом хосте

- **Цель:** ИИ видит решение очереди, урок `ordering` — на тестовом хосте.
- **Сделать:**
  - `show_answer` и `show_step {n}` класса `solve` — по брифу, «The solver's showings», со свидетеля ядра ограничений; подсветки «Hints»;
  - тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка тремя вариантами `view`, Сам, Шкатулка; состояния — JSON брифа;
  - docs/architecture.md — раздел ручек и урока очереди в конце; таблица тем 1 класса в 3.12; запись R.
- **Решить при планировании:** `show_step` за последним шагом, на `untold` и на шаге с пробой.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `ordering` на странице автора.
- **Разделы:** бриф `ordering`; docs/architecture.md 3.7, 3.12, 3.21–3.23; R53, R54, R71; `.claude/rules/template.md`.
- **Выяснилось при планировании (решено исполнителем; запись R93):** `show_step {n}` считает шаги свидетеля как они есть: проба — один шаг (имя зачёркнуто на пробном месте, оставшиеся места обведены, полоса называет имя, которому проба не оставляет места), её внутренние шаги не нумеруются и не кладутся. За последним шагом — отказ `no-step`, ничего не кладётся (не последний шаг вместо него: ИИ описал бы не тот шаг). На `untold`, на истории с очередью без «?» и на цели не `order` — отказ `no-steps`: у ответа нет вывода, два ряда свидетеля кладёт `show_answer`. `show_answer` на `order` кладёт очередь после истории (на очереди, данной сценой) или имена, которые решают условия (на «?» при истории — очередь до неё: её ученик и заполняет) (по выводу ядра до конца — где условия решают только ответ, кладутся лишь имена с одним местом), и рамку ответа в коробке; место, где имя уже стоит, не трогает. Д41: метки смены — обгон: место имени и место перед ним; уход: место имени; встать в конец: первое пустое место и вещь коробки; позднее звено лучшего пути читается из состояния, к которому ведёт предыдущее (общие метки решателя дают виду состояние, откуда ход сыгран). Урок `ordering` на тестовом хосте — своим файлом `template/line-ordering.engines.test.ts`; общие действия хоста (подсказка, счёт нарисованного, касания) — в `scenarios`.
- **Сделано (2026-12-05):** `show_answer` и `show_step {n}` очереди (`drawing/line/told.ts`), метки смен на пути решателя (Д41 закрыт), урок `ordering` и задача Сам на тестовом хосте, раздел 3.36, запись R93; ветка `e6`; `just ci`, `docs-check-repo`, `/code-review high`, урок в трёх движках, снимки показов в обеих темах на 640 и 390.

#### T147. `line` в слое: буквы и цвета шестерён, ход `suppose {ways}`

- **Цель:** слой шестерён `line` даёт уроку `alternation` то, что бриф просит от правил.
- **Сделать:**
  - `looks` шестерён — цвет и буква места, по брифу, пункт 1;
  - `suppose {ways}` — форма хода `suppose` по T143, первая шестерня, что нарушает правило, — по брифу, «The fork's move»;
  - схема — следующая малая версия; векторы — сцены урока (Загадка и Шкатулка, Ключ, Развилка с тремя вариантами, состояние шага 4), задачи Сам с буквами и цветами, отказы;
  - docs/architecture.md 3.26; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; варианты Развилки ломаются на шестерне 2, на 4 и нигде.
- **Разделы:** бриф `draft/lesson-alternation/` («The mechanics», «What this lesson needs» 1, 3, 5); docs/architecture.md 3.20, 3.26; R78, R86; `.claude/rules/layer.md`.

#### T148. `line`: рисунок шестерён и панель путей

- **Цель:** каждая сцена шестерён `line` рисуется по брифу `alternation` в обеих темах.
- **Сделать:**
  - модуль без DOM: зубчатые колёса через шаг, шестерня `apart`, стрелка или кнопка ведущей, `looks`, «?» цели `way`, столбец — по брифу, «The widget»;
  - панель путей и части — по брифу, «The widget», «The parts»; знак отметки `turns` на ступице;
  - подписи на английском и русском; тесты в Node;
  - docs/architecture.md — раздел панели шестерён в конце; запись R.
- **Решить при планировании:** зубья по размеру шестерни; место колец отметок.
- **Как проверить:** `just ci`; `docs-check-repo`; `just look --kind=line` в обеих темах.
- **Мой шаг:** шестерни Ключа, Развилки и столбец — на странице автора.
- **Разделы:** бриф `alternation`; docs/architecture.md 3.14, 3.26; R52, R78; `.claude/rules/drawing.md`.

#### T149. `line`: `turn` касанием и клавишами, догадка путей, телефон, движки

- **Цель:** ученик отмечает пути касанием и клавишами, Развилка показывает догадку — на iPad и на 390 CSS px.
- **Сделать:**
  - касание и клавиши `turn` — по брифу, «Moves»; догадка `supposed` путей — «The fork's move»;
  - телефон — размеры брифа, «The phone»; цели 24 × 24 — тест в Node;
  - `turn` и `gears` уходят из `UNDRAWN` и `UNDRAWN_MEMBERS`; движки и выборка;
  - раздел панели шестерён; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; шаг 4 Ключа касаниями даёт состояние брифа; `just look --kind=line` в обеих темах, обоих положениях, на `--phone`.
- **Мой шаг:** отметить пути касаниями на телефоне на странице автора.
- **Разделы:** бриф `alternation`; docs/architecture.md 3.14, 3.20, 3.26; R52, R70; `.claude/rules/drawing.md`, `.claude/rules/engines.md`.

#### T150. `line`: ручки шестерён, `show_answer` и урок `alternation` на тестовом хосте

- **Цель:** ИИ отмечает и показывает пути шестерён, урок `alternation` — на тестовом хосте.
- **Сделать:**
  - ручки класса `solve`: `turn {at, way}`, `suppose {ways}`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints», ряды шестерён и панель путей;
  - тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка тремя вариантами `view`, Сам, Шкатулка; состояние шага 4 — JSON брифа;
  - docs/architecture.md — раздел ручек и урока шестерён в конце; таблица тем 1 класса в 3.12; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `alternation` на странице автора.
- **Разделы:** бриф `alternation`; docs/architecture.md 3.7, 3.12, 3.21, 3.26; R53, R54, R71; `.claude/rules/template.md`.

#### T132. `cells` в слое: части одной формы — какой разрез верный, сколькими способами; фигура не как другие

- **Цель:** `cells` сравнивает части и фигуры по форме с точностью до поворота и доказывает ключи: какой разрез даёт части одной формы, сколько в них клеток, сколькими способами разрезать, какая фигура не как другие.
- **Сделать:**
  - форма с точностью до поворота и, где задача позволяет, переворота; вещи в частях («в каждой по клубнике»);
  - разрез-вариант — стороны (T129); три части одной формы — сколько клеток; `cut_ways` по форме, а не по числу клеток;
  - векторы — 13 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)): `cutting-…` `arch-biscuit-share`, `cake-strawberry-each`, `four-rabbits-field`, `garden-carrot-tulip`, `play-mat-split`, `tile-steps-three`, `two-matching-parts`, `paper-three-parts`, `ways-zigzag-shape`; `pieces-…` `big-corners-odd-one`, `five-cups-odd-one`, `five-squares-odd`, `four-squares-own-shape`; отказы;
  - замер: способы `ways-zigzag-shape` (10 клеток в 4×4) — за пределом работы `cut` по сторонам (в пределах — 2×4); время на стенде телефона — подраздел measurements 2;
  - docs/architecture.md — «The cut» и раздел T131 не больше 1 КБ каждый; строки `cutting`, `pieces`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `just graphs`; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.9 (пределы), 3.10 («The cut», «The polyomino»), разделы T129, T131; R34, R47; measurements 2.
- **Решить при планировании:** счёт способов — граф разрезов с поднятым и замеренным пределом или перебор разбиений на части одной формы; рекомендация — перебор: он растёт с клетками, а граф — со сторонами.

#### T133. `cells` в слое: четверти клетки — танграм и площади частей квадрата

- **Цель:** `cells` делит клетку диагоналями на четыре треугольника и доказывает ключи задач танграма — какая фигура закроет дыру силуэта — и задач, какого цвета на квадрате больше.
- **Сделать:**
  - краска и фигуры по четвертям; фигуры танграма — квадрат, три треугольника, параллелограмм — наборы четвертей с поворотом на четверть; силуэт с дырой, ответ — фигура (T129);
  - площадь цвета — число четвертей; ответ — цвет или «the same»;
  - векторы — 7 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)): `pieces-…` `bird-head`, `boat-bow`, `rabbit-ear`, `rocket-nose`; `cutting-…` `card-green-or-yellow`, `flag-yellow-blue`, `tile-red-blue`; отказы;
  - замер: силуэт 4×4 с набором танграма в пределах вида — `just graphs`, подраздел measurements 2;
  - docs/architecture.md — новый раздел в конце; строки `pieces`, `cutting`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `just graphs`; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.9, 3.10 («The polyomino», «The goals of a figure»), раздел T129; R34, R47.
- **Решить при планировании:** четверти — вершины в узлах, стороны по линиям и диагоналям клеток — или многоугольники на решётке узлов; по описаниям картинок четверти держат четыре силуэта и два квадрата цветов, но не `cutting-tile-red-blue`: её сторона от середины верхнего края к нижнему углу — не диагональ клетки; рекомендация — четверти, а ей — многоугольник, если он не дороже, иначе лист; вариант, повёрнутый на восьмую, на силуэт не кладётся.

#### T134. `cells` в слое: карточка — поворот и зеркало

- **Цель:** `cells` поворачивает карточку по часовой стрелке на четверть и на половину, отражает её в зеркале у края и доказывает ключи этих задач `mirror-and-turn`.
- **Сделать:**
  - карточка из частей — четверти, половины, девять клеток, треугольники диагоналей (T133); точки и знаки в углу, у края, в середине; знак, что меняется в зеркале («a sun, mirrored»);
  - ходы: поворот на четверть по часовой, зеркало у края; ответ — картинка, варианты T129;
  - векторы — 8 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `mirror-and-turn-…`: `diagonal-card-half-turn`, `four-part-card-mirror`, `green-corner-bottom-mirror`, `half-turn-dot`, `mirror-below-card`, `nine-squares-mirror`, `quarter-turn-green-corner`, `sun-card-quarter-turn`; отказы;
  - docs/architecture.md — новый раздел в конце; строка `mirror-and-turn`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.9 (узлы и стороны), 3.10 («The goals of symmetry»), разделы T129, T133; R32.
- **Решить при планировании:** карточка — весь лист, поворот и зеркало — операция листа, точки — метки узлов и сторон, или вещь из частей; рекомендация — лист: метки есть, и `quarter_turn_symmetric` читает тот же поворот.

#### T135. `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells`

- **Цель:** `cells` доказывает ключи задач `mirror-and-turn`, где листы лежат друг на друге; таблицы классов и тем `cells` сведены для пяти тем.
- **Сделать:**
  - прозрачные карточки: краска по слоям, видна верхняя, половина клетки — четверти T133; стопка: по «лежит на» и «под» — какой лист положен n-м; сложенный лист — `paper` со сгибами задачи, как есть, и дырка-знак — звезда, сердце, ромб, — что отражается при раскрытии; ответ — картинка, варианты T129;
  - векторы — 12 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `mirror-and-turn-…`: `clear-cards-half-square`, `glass-cards-red-blue`, `three-clear-cards`, `two-blue-cards`, `five-sheets-second`, `labelled-pile-first`, `pile-fourth-sheet`, `pile-top-sheet`, `fold-star-hole`, `fold-two-holes`, `strip-heart-diamond`, `two-folds-one-hole`; отказы;
  - таблица классов 3.9 — что закрыли T126–T135, не больше 1 КБ прироста; таблица тем — «что ждёт» без сделанного; «Not the kind's» — что осталось листу; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.9, 3.10 («Paper»), 3.22, разделы T126–T134; R13, R73.
- **Решить при планировании:** стопка — ядро ограничений (места укладки, «лежит на» — ограничение, ключ — лист на месте n, вывод по шагам, как цепочка сравнений `line`) или листы, что ученик кладёт, пока вид не совпадёт; рекомендация — ядро: листы — круги и ромбы не по клеткам, а «под всеми — первый» и есть решение.

#### T142. `cells` в слое: латинский квадрат и пересечение ряда и столбца — тема `rows-and-columns`

- **Цель:** `cells` доказывает ключи задач `rows-and-columns`: латинский квадрат — каждая вещь один раз в каждом ряду и столбце, что стоит на «?», — на ядре ограничений, и вещь там, где ряд одной вещи встречает столбец другой.
- **Сделать:**
  - лист: `asked` — пустая клетка «?»; `frames` — рамки суммы на цифрах, `{"id", "cells", "sum"}`; цифры 1–4 как вещи — карточки чисел из вещей `line`; операция `fill {at, thing}` из коробки Пипа и ход `candidates {cell}`, члены состояния `filled` и `candidates_at`, как в брифе;
  - цель `latin` на ядре ограничений: переменная на каждую пустую клетку и «?», `distinct` каждого ряда и столбца с данными вещами, `sum` каждой рамки; ключ — часть вещи на «?», `["thing-balloon"]`, или число для цифр; свидетель — вывод по шагам ядра; лист без заполнения или с двумя, что расходятся на «?», — отказ;
  - пересечение — пятая форма `thing_at`, `{"row_of", "column_of"}`, со сцены без поиска, каждая из двух вещей — на одной клетке;
  - векторы — 21 задача ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `rows-and-columns-…`: квадраты вещей `bugs-middle-right`, `farm-four`, `four-fruit-gap`, `fruit-fill-first`, `heart-in-corner`, `moon-square-triangle`, `pond-four`, `shapes-four`, `sun-cloud-star`, `toys-bottom-row`; цифры `digits-four-corner`, `digits-middle`, `digits-two-steps`; рамки `frame-five-column`, `frame-of-five`, `frame-of-six-four`, `frame-row-left`; пересечения `clothes-meet`, `duck-snail-meet`, `garden-meet`, `vehicles-meet`; сцены брифа — загадка, Ключ, Развилка; отказы;
  - схема — следующая малая версия; docs/architecture.md — новый раздел в конце, строка `rows-and-columns` в таблице тем `cells`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** spec v0.27.4: `draft/lesson-rows-and-columns/README.md` («The mechanics», «What this lesson needs» 1, 2, 5–7), `draft/lesson-positions/README.md`; docs/architecture.md 3.9, 3.22, 3.27, раздел T126; R73, R74, R79.
- **Решить при планировании:** `fill` и коробка Пипа — общие с `line` (часть ядра или `cores/`) или свои у `cells`; рекомендация — общая коробка, если код `line` её отдаёт без вида. Не умещается в одно ревью — раздробить по правилу 11: квадрат вещей и цифр, затем рамки, `candidates` и пересечение.

#### T93. `cells`: рисунок и ручки для уроков

- **Цель:** холст, части с рамками, ручки и сценарии хоста для уроков тем `cells` — по их брифам.
- **Сделать:** крупно, дробится при старте; части, на которые ложится отметка (клетка, ряд, столбец, фигура), — с рамками для чтения отметок на листе; для `rows-and-columns` — квадрат T142 на плоской панели, `fill` и `candidates` по касанию, их ручки и показы `show_lines`, `show_candidates`, `show_answer`.
- **Разделы:** брифы уроков; docs/architecture.md 3.11; R65.

#### T94. `cards` для уроков `count-objects` и `dominoes`

- **Цель:** то, что нужно урокам `count-objects` и `dominoes` от `cards`, — по их брифам; E38 spec ставит `cards` для них под вопросом.
- **Сделать:** крупно, дробится при старте: подтвердить вид по брифу; переворот домино — режим `cards` или лист.
- **Разделы:** брифы уроков; docs/architecture.md 3.15–3.17; R58–R62.

#### T160. `balance` в слое: слова сцены, ряд цепочки `order`, ход `suppose {thing}` — урок `balance`

- **Цель:** слой `balance` даёт уроку `balance` то, что бриф просит от правил.
- **Дробление T96 (2026-12-05):** по брифам `draft/lesson-balance/` и `draft/lesson-shape-sums/` на spec v0.27.4 — цепочкой на урок, как очередь и шестерни `line`: слой, рисунок, панель с бандлом, ручки и урок; `balance` — T160–T164, ряды — T165–T167 на бандле T163; картинки — T161 сбоку. Новое — разделами в конце docs/architecture.md; правила `template.md` и `layer.md` — 4,7 и 4,6 из 6 КБ.
- **Сделать:** по брифу `balance`, «What this lesson needs»: `words` сцены и `name` вещи, в формах `line` (пункт 2); `order {places}`, ход `order {at, thing}`, отказы `no-place`, `no-thing`, состояние `order`, цель `{"order": "heaviest-first"}` (3); `suppose {thing}` и весы, что её ломают, — в слое (4); схема — малая версия; векторы — сцены урока, состояние шага 4, Сам со словами, отказы; раздел урока в конце docs/architecture.md; запись R.
- **Решить при планировании:** `order` рядом с `which` или своей сценой; Развилка — две сцены, как у очереди.
- **Как проверить:** `just ci`; `docs-check-repo`; Развилка ломает весы 1 и 2, ничего и ничего.
- **Разделы:** бриф `balance`; docs/architecture.md 3.28; R75, R80, R87; `.claude/rules/layer.md`.

#### T161. `balance`: картинки вещей тем в модуле картинок `line`

- **Цель:** каждая вещь задач `balance` рисуется, как вещи `line`, в обеих темах.
- **Сделать:** 35 картинок `balancePictures` сверх набора `line` — в модуле картинок `line`; токены обеих тем; тесты в Node; docs/architecture.md 3.18, 3.28; запись R.
- **Решить при планировании:** один набор `line` и `balance` (рекомендация) или два.
- **Как проверить:** `just ci`; `docs-check-repo`; снимки страницей скретчпада в трёх движках, обе темы, как T70.
- **Разделы:** R69, R80; `.claude/rules/drawing.md`.

#### T162. `balance`: рисунок весов, вариантов и ряда цепочки

- **Цель:** сцена `balance` с вариантами рисуется по брифу `balance` в обеих темах.
- **Сделать:** модуль без DOM — по брифу, «The widget», «The parts»: стойка с номером, коромысло с наклоном, чаши и вещи строками, варианты таблетками, место ряда цепочки с «>»; подписи на английском и русском; тесты в Node; раздел рисунка `balance` в конце docs/architecture.md; запись R.
- **Решить при планировании:** сцены с `moves` и `odd` — те же весы без касания (рекомендация) или вне рисунка.
- **Как проверить:** как T161, iPad и 306 px.
- **Разделы:** бриф `balance`; R59, R69, R70; `.claude/rules/drawing.md`.

#### T163. `balance`: панель, части с рамками, касание, телефон, бандл и движки

- **Цель:** `balance` играется касанием одной панелью на iPad и на 390 CSS px в трёх движках; бандл в выпуске.
- **Сделать:** по брифу `balance`: раскладка без сдвигов, части с рамками, касание и клавиши `choose`, `order`, `suppose` («Moves»), размеры «The phone», цели 36 × 36 — тест в Node; `main.ts`, стиль, бандл и его файл, камера; движки, доли, выборка, ряды чисел — в `UNDRAWN` до T166; раздел T162; запись R.
- **Решить при планировании:** касание вещи на чаше — ничего (рекомендация) или её вариант.
- **Как проверить:** `just ci`; `docs-check-repo`; шаг 4 Ключа касаниями даёт состояние брифа; `just look --kind=balance` в обеих темах, обоих положениях, на `--phone`.
- **Мой шаг:** Ключ и Развилка на телефоне на странице автора.
- **Разделы:** бриф `balance`; R60, R70; `.claude/rules/drawing.md`, `engines.md`, `release.md`.

#### T164. `balance`: ручки, показы и урок `balance` на тестовом хосте

- **Цель:** ИИ играет и показывает весы, урок `balance` — на тестовом хосте.
- **Сделать:** ручки класса `solve` `choose`, `order`, `suppose`, `show_steps`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»; тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка, Сам, Шкатулка, состояние шага 4 — JSON брифа; раздел ручек и урока в конце docs/architecture.md, «Not the kind's yet» 3.28; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `balance` на странице автора.
- **Разделы:** бриф `balance`; docs/architecture.md 3.7; R53, R54, R61, R62; `.claude/rules/template.md`.

#### T165. `balance` в слое: коробка чисел, `swap`, `take`, `suppose` и цели рядов — урок `shape-sums`

- **Цель:** слой рядов `balance` даёт уроку `shape-sums` то, что бриф просит от правил.
- **Сделать:** по брифу `shape-sums`, «What this lesson needs»: `box`, части `number-<n>`, `choose` числа (пункт 2); `swap {shape, number}`, отказы `no-shape`, `not-in-box`, состояние `values` (3); `take {thing, row}` и `suppose {take, from, row}` — снятое, наклон, кольцо «=» в слое (4); цели `value`, `row-value`, `values` и свидетель (3, 5); схема — малая версия; векторы — сцены урока, состояния шагов 2 и 4, Сам с коробкой, отказы; раздел урока T160; запись R.
- **Решить при планировании:** `swap` брифа рядом с `swap` ровных весов — форма по членам или другое имя; `take` — `off` вещи или свой ход; `value`, `row-value` — цель `weight` с ответом в коробке (рекомендация) или свои.
- **Как проверить:** `just ci`; `docs-check-repo`; ключ задач Сам равен ключу модуля; Развилка: квадрат слева — наклон вправо, с обеих — ровно, 9 справа — влево.
- **Разделы:** бриф `shape-sums`; docs/architecture.md 3.30, 3.31; R83, R84, R87, R92; `.claude/rules/layer.md`.

#### T166. `balance`: панель рядов, коробка чисел, касание, телефон, движки

- **Цель:** ряды `shape-sums` рисуются и играются касанием по брифу на iPad и на 390 CSS px.
- **Сделать:** по брифу `shape-sums`, «The widget», «The parts», «The rows keep their layout»: ряд как в условии с «+», «=», «?» и номером, коромысло под ним, число в фигуре, снятое бледно и зачёркнуто, наклон догадки, коробка чисел; касание `choose`, `swap` и вариантов Развилки; размеры «The phone», цели 28 × 28 — тест в Node; ряды уходят из `UNDRAWN`; движки, доли, выборка; раздел T162; запись R.
- **Решить при планировании:** что делает сцену рядами для рисунка — числа на чашах или `box`.
- **Как проверить:** как T163, шаг 4 Ключа рядов.
- **Мой шаг:** Ключ и Развилка рядов на телефоне на странице автора.
- **Разделы:** бриф `shape-sums`; R70, R84; `.claude/rules/drawing.md`, `engines.md`.

#### T167. `balance`: ручки, показы и урок `shape-sums` на тестовом хосте

- **Цель:** ИИ играет и показывает ряды, урок `shape-sums` — на тестовом хосте.
- **Сделать:** ручки `swap`, `take`, `suppose`, `show_values`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»; тестовый хост: этапы урока, состояния шагов 2 и 4 — JSON брифа; раздел ручек T164, «Not the kind's yet» 3.31; запись R.
- **Как проверить:** как T164.
- **Мой шаг:** пройти урок `shape-sums` на странице автора.
- **Разделы:** бриф `shape-sums`; R53, R54; `.claude/rules/template.md`.

#### T151. `solids` в слое: постройка из кубиков, её виды и коробка Пипа

- **Цель:** новый вид `solids` в слое доказывает ключи задач `views`, где ответ — картинка постройки с одной стороны.
- **Дробление T97 и T98 (2026-12-05):** по брифам на spec v0.27.4; слой — по тому, на чём стоит ответ, как T136–T139 (T151–T154); рисунок, панель, ручки и уроки — как у `cards` (T155–T159). Развёртки и кубика на пути нет: их не просит ни одна задача 1 класса (бриф `cubes-and-dice`, пункт 6).
- **Сделать:**
  - `kinds/solids/`, сцена без реестра, как `balance`: `building`, `views`, `box`, `words`, `room`; `paint`, `choose`; состояние — по брифу `views`, пункты 1–3; схема 1.0; пакет;
  - цель `{"view": <сторона>}` со сцены без поиска; ключ — часть `["box-d"]`; свидетель — башня каждого столбца;
  - векторы — 13 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `views-…`: `bird-looks-down`, `kai-towers-from-above`, `lone-tower-at-back`, `low-middle-front`, `right-side-two-rows`, `row-from-the-front`, `steps-from-behind`, `tall-one-at-back`, `two-rows-from-above`, `two-rows-from-behind`, `two-rows-walk-behind`, `two-towers-front`, `walk-to-left-side`; сцены брифа; отказы;
  - docs/architecture.md — раздел вида в конце с таблицей тем; запись R.
- **Решить при планировании:** пределы — брифа `views` или сразу задач `cubes-and-dice` (5 мест, башня 4, 10 кубиков); рекомендация — одни на обе темы. Карточки чисел — вещи `line` (R67).
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** `draft/lesson-views/`, `draft/lesson-cubes-and-dice/`; docs/architecture.md 1, 3.3, 3.28; R56, R67, R80, R87; `.claude/rules/layer.md`.

#### T152. `solids` в слое: ход `look`, сторона и постройка по видам

- **Цель:** `solids` доказывает ключи задач `views`, где ответ — сторона вида или постройка; Развилка — ходы `look`.
- **Сделать:**
  - `look {from}` класса `solve` и цели `side`, `building` — по брифу `views`, пункты 2, 3;
  - векторы — 8 задач (по ссылке T151), `views-…`: `felipe-draws-nells-towers`, `flat-picture-front`, `hana-draws-a-side`, `which-side-drawn`, `building-from-two-sides`, `front-and-above-cubes`, `front-and-left-two-rows`, `front-and-right-cubes`; Развилка; отказы;
  - схема — следующая малая версия; раздел T151; запись R.
- **Решить при планировании:** постройка варианта передом влево — член вещи или только рисунок; рекомендация — член.
- **Как проверить:** как T151.
- **Разделы:** бриф `views`; раздел T151; R53.

#### T153. `solids` в слое: счёт кубиков со скрытым, план и `fill`, стена и `add`

- **Цель:** `solids` доказывает ключи задач `cubes-and-dice` о постройке: сколько кубиков, скрытый тоже, и сколько добавить до стены.
- **Сделать:**
  - `ground`, скрытый кубик, цель `count`, план, `fill`, цель `plan`, стена `complete` и `add` — по брифу `cubes-and-dice`, пункты 1–3;
  - векторы — 11 задач (по ссылке T151), `cubes-and-dice-…`: `five-squares-hidden`, `hidden-cube`, `tower-behind`, `kofi-three-towers`, `row-of-towers`, `hill-of-five`, `zara-and-leo`, `wall-of-four`, `wall-one-longer`, `long-low-wall`, `five-high-wall`; сцены брифа; отказы;
  - схема — следующая малая версия; раздел T151; запись R.
- **Решить при планировании:** две постройки (`zara-and-leo`, `long-low-wall`) — список построек или образец стены; рекомендация — список.
- **Как проверить:** как T151.
- **Разделы:** бриф `cubes-and-dice`; раздел T151.

#### T154. `solids` в слое: кубик с точками, грани и ход `suppose`; таблицы `solids`

- **Цель:** `solids` доказывает ключи задач о кубике; Развилка — ходы `suppose`.
- **Сделать:**
  - `dice`, плоские грани, цели `opposite`, `seen`, `hidden`, `suppose` — по брифу `cubes-and-dice`, пункты 4, 5;
  - векторы — 9 задач (по ссылке T151), `cubes-and-dice-…`: `die-back-face`, `die-bottom`, `walk-to-left-side`, `hidden-faces`, `pedro-adds-hidden`, `jun-dice-on-mat`, `omar-sees-dots`, `two-dice-seen`, `two-dice-on-top`; Развилка; отказы;
  - схема — следующая малая версия; таблица тем — без сделанного; «Not the kind's» — развёртка и путь; запись R.
- **Как проверить:** как T151.
- **Разделы:** бриф `cubes-and-dice`; раздел T151.

#### T155. `solids`: рисунок постройки, видов и коробки

- **Цель:** постройка, сетки видов и коробка `solids` рисуются по брифу `views` в обеих темах.
- **Сделать:** модуль без DOM — по брифу, «The widget», «The parts», «The phone»; постройка после `look`; подписи на английском и русском; тесты в Node; раздел рисунка в конце docs/architecture.md; запись R.
- **Решить при планировании:** глубина — плоский SVG, как картинки модуля, или камера `cells` (R46); рекомендация — SVG: поворот — ход `look`, части не сдвигаются под отметками.
- **Как проверить:** `just ci`; `docs-check-repo`; снимки страницей скретчпада в трёх движках, как T70.
- **Разделы:** бриф `views`; R46, R59, R69; `.claude/rules/drawing.md`.

#### T156. `solids`: рисунок плана, стены, кубика и граней

- **Цель:** план, стена, кубик и плоские грани `solids` рисуются по брифу `cubes-and-dice` в обеих темах.
- **Сделать:** модуль без DOM — по брифу, «The widget», «The parts», «The phone»; тесты в Node; раздел T155; запись R.
- **Как проверить:** как T155.
- **Разделы:** бриф `cubes-and-dice`; раздел T155; `.claude/rules/drawing.md`.

#### T157. `solids`: панель, части с рамками, касание, телефон, бандл и движки

- **Цель:** `solids` играется касанием одной панелью на iPad и на 390 CSS px в трёх движках; бандл в выпуске.
- **Сделать:**
  - раскладка с местом под `room`; части по брифам; касание и клавиши `paint`, `choose`, `fill`, `add`; цели 24 × 24 — тест в Node;
  - `main.ts`, стиль, бандл и его файл; движки, доли векторов, выборка; раздел T155; запись R.
- **Решить при планировании:** середина видимых граней — у части в протоколе только рамка (В33); рекомендация — пока рамка.
- **Как проверить:** `just ci`; `docs-check-repo`; `just look --kind=solids` в обеих темах, обоих положениях, на `--phone`.
- **Мой шаг:** постройки, виды и план на телефоне на странице автора.
- **Разделы:** брифы `views`, `cubes-and-dice`; R42, R60, R70; `.claude/rules/drawing.md`, `.claude/rules/engines.md`, `.claude/rules/release.md`.

#### T158. `solids`: ручки, показы и урок `views` на тестовом хосте

- **Цель:** ИИ играет и показывает виды, урок `views` — на тестовом хосте.
- **Сделать:**
  - ручки `paint`, `choose`, `look`, `show_answer`, `show_makers` — по брифу `views`, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояния шагов 2 и 4; раздел ручек в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках.
- **Мой шаг:** пройти урок `views` на странице автора.
- **Разделы:** бриф `views`; docs/architecture.md 3.7; R53, R54, R61, R62; `.claude/rules/template.md`.

#### T159. `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте

- **Цель:** ИИ играет и показывает счёт и кубик, урок `cubes-and-dice` — на тестовом хосте.
- **Сделать:**
  - ручки `fill`, `add`, `suppose`, `show_hidden`, `show_count`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояние шага 4; раздел T158; запись R.
- **Как проверить:** как T158.
- **Мой шаг:** пройти урок `cubes-and-dice` на странице автора.
- **Разделы:** бриф `cubes-and-dice`; раздел T158; R53, R54; `.claude/rules/template.md`.

#### T99. `expr` в слое: карточки правил — тема `rules`

- **Цель:** новый вид `expr` в слое — карточки выражения и цепочка действий; переписывание по карточкам правил темы `rules` (около трети её задач).
- **Сделать:** крупно, дробится при старте; ядро точной арифметики; векторы задач темы.
- **Разделы:** инвентарь видов docs/architecture.md; R48.

#### T100. `expr`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `expr` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T101. `logic` в слое: кто что имеет — тема `who-has-what`

- **Цель:** новый вид `logic` в слое на ядре ограничений.
- **Сделать:** крупно, дробится при старте: таблица истинности, места в ряду; векторы задач темы. Тема `rows-and-columns` — латинский квадрат `cells`, T142, по виду её темы у spec.
- **Разделы:** инвентарь видов docs/architecture.md; бриф `draft/lesson-who-has-what/` spec; ядро T119–T121.

#### T102. `logic`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `logic` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T103. `dots` в слое: фигуры на рисунке и спички — темы `figure-counting`, `matchsticks`

- **Цель:** новый вид `dots` в слое: граф, фигуры на рисунке, спички.
- **Сделать:** крупно, дробится при старте: счёт фигур на ядре перебора; перекладывание спичек; спички семисегментных цифр — режим `dots` или нет, решить; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md; R26 (ядро перебора).

#### T104. `dots`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `dots` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T105. `cycle` в слое: циферблат и календарь — темы `clocks`, `calendar`

- **Цель:** новый вид `cycle` в слое: циферблат, колесо дней и месяцев, страница месяца, круг по модулю n.
- **Сделать:** крупно, дробится при старте; остаток ядра арифметики, как кольцо `line`; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md; R48, R51.

#### T106. `cycle`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `cycle` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T107. `bars` в слое: головы и ноги, пары — темы `legs-and-ears`, `compare-groups`

- **Цель:** новый вид `bars` в слое: полосы из частей, остаток как новое целое.
- **Сделать:** крупно, дробится при старте: головы и ноги (`legs-and-ears`, около пятой части), пары один к одному (`compare-groups`, около пятой части); прыгун с двумя шагами — `line` или `bars`, решить; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md.

#### T108. `bars`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `bars` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T109. `tree` в слое: выбор по шагам — темы `coins`, `enumeration`

- **Цель:** новый вид `tree` в слое: выбор шаг за шагом, листья, склеенные по смыслу.
- **Сделать:** крупно, дробится при старте: монеты (`coins`, около трети задач); маршруты `enumeration` — `tree` или `dots`, решить; ядро перебора; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md; R26 (ядро перебора).

#### T110. `tree`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `tree` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T111. Ядро игр и противника

- **Цель:** общее ядро решателя для игры с противником и исхода, который выбирает противник: первый потребитель — `boxes` (мешок противника), затем `balance` и `moves`.
- **Сделать:** крупно, дробится при старте: минимакс по графу состояний, пределы работы; docs/architecture.md 3.3; запись R; замер.
- **Разделы:** docs/architecture.md 3.3; R47.

#### T112. `boxes` в слое: вещи по коробкам, мешок противника — тема `sure-to-get`

- **Цель:** новый вид `boxes` в слое: вещи по коробкам и мешок, из которого противник даёт худшее.
- **Сделать:** крупно, дробится при старте; ядро игр и противника; векторы задач темы.
- **Разделы:** инвентарь видов docs/architecture.md; ядро T111.

#### T113. `boxes`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `boxes` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока.

#### T114. `sums`, числовая фигура, в слое — тема `number-puzzles`

- **Цель:** новый вид `sums`, числовая фигура — стена из кирпичей, магический крест и треугольник, мишень, — в слое; вся тема `number-puzzles`.
- **Сделать:** крупно, дробится при старте: вид `sums` в инвентаре docs/architecture.md есть; числа в местах фигуры по её суммам — ядро ограничений, не вид; векторы задач темы.
- **Разделы:** инвентарь видов docs/architecture.md; бриф `draft/lesson-number-puzzles/` spec; ядро T119–T121.

#### T115. `sums`: рисунок, бандл, ручки, тестовый хост

- **Цель:** числовая фигура `sums` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф `draft/lesson-number-puzzles/` spec.

#### T116. `cipher`, ключ шифра, в слое — тема `ciphers`

- **Цель:** новый вид `cipher`, ключ шифра — знаки и их значения, ключ, что заполняют, запись по ключу, — в слое; вся тема `ciphers`.
- **Сделать:** крупно, дробится при старте: вид `cipher` в инвентаре docs/architecture.md есть, не режим `cards`; знак на место по правилу — ядро ограничений; векторы задач темы.
- **Разделы:** инвентарь видов docs/architecture.md; бриф `draft/lesson-ciphers/` spec; ядро T119–T121.

#### T117. `cipher`: рисунок, бандл, ручки, тестовый хост

- **Цель:** ключ шифра `cipher` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф `draft/lesson-ciphers/` spec.

#### T118. Итог эпика: документы, карточка, пробный выпуск

- **Цель:** E6 собран: документы сходятся, выпуск со всеми видами собирается.
- **Сделать:** docs/architecture.md — инвентарь видов и что осталось решать; что меняет карточку `widgets` spec — строки «В реестр spec»; README; `just release-files` — бандлы всех видов и пакет; сводка автору.
- **Как проверить:** `just ci`; `docs-check-repo`; файлы выпуска собираются.
- **Разделы:** docs/architecture.md 1, 2, инвентарь; `.claude/rules/release.md`.
