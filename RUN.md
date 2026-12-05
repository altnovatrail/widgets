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
| [ ] | T143 | `line` в слое: вещь `untold` коробки и ход `suppose {queue}` — Д35 | Claude | да | T125, T141 |
| [ ] | T144 | `line`: панель очереди — имя под картинкой, перед очереди, «It cannot be told», догадка, телефон, движки | Claude | да | T143 |
| [ ] | T145 | `line`: `change` касанием и его ручка — Д36 | Claude | да | T144 |
| [ ] | T146 | `line`: показы решателя очереди, ручки и урок `ordering` на тестовом хосте | Claude | да | T145 |
| [ ] | T147 | `line` в слое: буквы и цвета шестерён, ход `suppose {ways}` | Claude | да | T143 |
| [ ] | T148 | `line`: рисунок шестерён и панель путей | Claude | да | T147 |
| [ ] | T149 | `line`: `turn` касанием и клавишами, догадка путей, телефон, движки | Claude | да | T148 |
| [ ] | T150 | `line`: ручки шестерён, `show_answer` и урок `alternation` на тестовом хосте | Claude | да | T149 |
| [x] | T126 | `cells` в слое: вещи в клетках, ответ — вещь; место по ряду и столбцу, рядом, между, n-е с края | Claude | да | T81 |
| [x] | T127 | `cells` в слое: счёт вещей и номер места с края; право и лево того, кто смотрит на нас | Claude | да | T126 |
| [x] | T128 | `cells` в слое: полоса стрелок — фигура идёт по ней, рамка повтора; где она встанет | Claude | да | T126 |
| [x] | T129 | `cells` в слое: варианты задачи — какая полоса ведёт к цели; комнаты с проходами и камни | Claude | да | T128 |
| [ ] | T130 | `cells` в слое: фигуры набора — какая закроет дыру, какие две закроют доску, сколько одинаковых | Claude | да | T129 |
| [ ] | T131 | `cells` в слое: части по линиям — сколько, самая большая, сколько соседей у части | Claude | да | T126 |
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
| [ ] | T139 | `balance` в слое: фигура с обеих сторон ряда и сумма на «?»; таблицы `balance` | Claude | да | T138 |
| [ ] | T96 | `balance`: рисунок, бандл, ручки, тестовый хост | Claude | да | T139, T140 |
| [ ] | T97 | `solids` в слое: постройка из кубиков и её виды, развёртка и кубик — темы `views`, `cubes-and-dice` | Claude | да | T79 |
| [ ] | T98 | `solids`: рисунок, бандл, ручки, тестовый хост | Claude | да | T97, T140 |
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
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T150 |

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

#### T143. `line` в слое: вещь `untold` коробки и ход `suppose {queue}` — Д35

- **Цель:** слой очереди `line` даёт уроку `ordering` то, что бриф просит от правил: вариант «It cannot be told» касанием и ход Развилки.
- **Сделать:**
  - вещь `untold` коробки Пипа — по брифу, «"It cannot be told"» и пункт 1: `choose` её выбирает, `fill` отказывает, цель `order` засчитывает её только при ключе `untold`;
  - `suppose {queue}` — форма хода `suppose` и члена `supposed`, первая нарушенная подсказка и её места;
  - схема — следующая малая версия; векторы — сцены урока (Загадка и Шкатулка, Ключ, Развилка с тремя вариантами, состояния шага 4 и Шкатулки), `ordering-youngest-open` и `ordering-ship-queue-undecided` касанием `untold`, отказы;
  - docs/architecture.md 3.20, 3.23; Д35 — оставить ячейку рисунка; запись R.
- **Решить при планировании:** форма хода по сцене, чтобы T147 добавил `{ways}` без новой операции; нарушенная подсказка в слое (рекомендация) или в рисунке; Развилке нужны ключ `untold` и `show_answer`, а сцена с `suppose` — без цели.
- **Как проверить:** `just ci`; `docs-check-repo`; варианты Развилки нарушают ничего, ничего и подсказку Ema–Kai.
- **Разделы:** бриф `draft/lesson-ordering/` («The mechanics», «What this lesson needs» 1, 4, 6); docs/architecture.md 3.20, 3.23, 3.24; R75, R76, R86; Д35; `.claude/rules/layer.md`; T141 в `docs/plan/E6.md` — образец.
- **Дробление T91 (2026-12-05):** очередь `ordering` (T143–T146) и шестерни `alternation` (T147–T150), каждая — слой, панель, касание и движки, ручки и урок, как `line` для `patterns`; шестерни ждут формы `suppose` из T143, дальше цепочки параллельны; README и выпуск — T118, таблица тем в 3.12 — T146 и T150; панели и уроки — новыми разделами в конце docs/architecture.md.
- **Выяснилось при планировании (решено исполнителем; запись R87):**
  - `untold` — вещь коробки, но не член `things`: линия читает её отдельно (`untold` линии — слова), так что ни место, ни часть, ни подсказка, ни история её не возьмут; ID `untold` закреплён за ней, `words` — только у неё; на месте — отказ чтения, в `things` без коробки — отказ; схема говорит всё это;
  - цель `order`: выбранная `untold` — ответ при любом остальном состоянии: встречает `untold` и только она, при сказанном ключе не встречает ничего (даже рядом с верной очередью на «?»); ключ `untold` требует `untold` в коробке, иначе ни одно состояние его не встретит;
  - форма `suppose` — по линии (`formOf`): очередь, где подсказки ставят имена линии, а те дают очередь со спрятанными на «?» именами, иначе часть (ряд картинок с именами без подсказок — часть); у состояния читается только форма линии; ход чужой формы — отказ своей формы; `{queue}` — спрятанные имена по разу, сколько «?», от переда; отказы `no-queue`, `not-hidden`; первая нарушенная подсказка и её места — в слое (`queueSupposition`), рисунок только кольцует; T147 добавит `{ways}` третьей формой;
  - Развилка — две сцены одной линии: развилка без цели (догадки), ответ — с целью `order`, ключ `untold`, там же `show_answer`; отвергнута догадка рядом с целью (поиск оболочки пришлось бы учить пропускать `supposed`) — строка В31 «В реестр spec» для брифа и урока;
  - ячейка `untold` и рисунок догадки очереди — T144, ручка `{queue}` — T146: векторы с `untold` до того вне движков (`UNDRAWN_THINGS`), Д35 переписан на рисунок;
  - `untold` занимает одну из десяти ячеек коробки; `fill` требует в коробке вещь помимо неё;
  - схема `line` — 1.11.
- **Сделано (2026-12-05):** вещь `untold` коробки, её отказ в `fill` и цель `order`, ход `suppose {queue}` с первой нарушенной подсказкой, схема 1.11, векторы урока `ordering` (Загадка, Шкатулка, Ключ, Развилка и её ответ) и задач `ordering-youngest-open`, `ordering-ship-queue-undecided` касанием `untold`, отказы, docs/architecture.md 3.20, 3.23, R75, R86, R87, Д35, В31; ветка `e6`; проверено `just ci`, `docs-check-repo`, `/code-review high`.

#### T144. `line`: панель очереди — имя под картинкой, перед очереди, «It cannot be told», догадка, телефон, движки

- **Цель:** панель очереди `line` урока `ordering` по брифу — на iPad и на 390 CSS px.
- **Сделать:**
  - очередь, части и ячейка `untold` — по брифу, «The widget», «The parts», «"It cannot be told"»: имя под картинкой, без номеров мест, переднее место `"0"`; строку Д35 удалить;
  - догадка `supposed` очереди — по брифу, «The fork's move»;
  - телефон — размеры брифа, «The phone»; цели 24 × 24 — тест в Node;
  - движки: векторы очередей без истории — в долях и выборке;
  - docs/architecture.md — раздел панели очереди в конце; запись R.
- **Решить при планировании:** что делает линию очередью для рисунка — именованные вещи (рекомендация); имя шире слота.
- **Как проверить:** `just ci`; `docs-check-repo`; `just look --kind=line` в обеих темах, обоих положениях, на `--phone`.
- **Мой шаг:** Ключ, Развилка и Сам на телефоне — на странице автора.
- **Разделы:** бриф `ordering`; docs/architecture.md 3.14, 3.20, 3.23; R52, R70; Д35; `.claude/rules/drawing.md`, `.claude/rules/engines.md`.

#### T145. `line`: `change` касанием и его ручка — Д36

- **Цель:** ученик и ИИ играют смены очереди — Шкатулка урока `ordering`.
- **Сделать:**
  - касание, кнопка ухода и клавиши — по брифу, «Moves», и строке Д36; полоса — только слова отказа по коду;
  - ручка `change {passes | leaves | joins}` класса `solve`;
  - `story` и `change` уходят из `UNDRAWN` и `UNDRAWN_MEMBERS`; движки, выборка, тест ручек;
  - раздел панели очереди; запись R; строку Д36 удалить.
- **Решить при планировании:** касание имени на сцене с `fill` и `change`.
- **Как проверить:** `just ci`; `docs-check-repo`; два обгона Шкатулки касаниями дают состояние брифа.
- **Мой шаг:** сыграть Шкатулку на странице автора.
- **Разделы:** бриф `ordering`; docs/architecture.md 3.14, 3.24, раздел панели очереди; R53, R76; Д36; `.claude/rules/drawing.md`, `.claude/rules/engines.md`.

#### T146. `line`: показы решателя очереди, ручки и урок `ordering` на тестовом хосте

- **Цель:** ИИ видит решение очереди, урок `ordering` — на тестовом хосте.
- **Сделать:**
  - `show_answer` и `show_step {n}` класса `solve` — по брифу, «The solver's showings», со свидетеля ядра ограничений; ручка `suppose {queue}`; подсветки «Hints»;
  - тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка тремя вариантами `view`, Сам, Шкатулка; состояния — JSON брифа;
  - docs/architecture.md — раздел ручек и урока очереди в конце; таблица тем 1 класса в 3.12; запись R.
- **Решить при планировании:** `show_step` за последним шагом, на `untold` и на шаге с пробой.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `ordering` на странице автора.
- **Разделы:** бриф `ordering`; docs/architecture.md 3.7, 3.12, 3.21–3.23; R53, R54, R71; `.claude/rules/template.md`.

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

#### T130. `cells` в слое: фигуры набора — какая закроет дыру, какие две закроют доску, сколько одинаковых

- **Цель:** `cells` доказывает ключи задач `pieces` о фигурах из клеток: какая из набора закроет дыру, какие две — доску, сколько одинаковых её покроют.
- **Сделать:**
  - набор — фигуры `polyomino` с буквами, каждая один раз, с поворотом;
  - дыра — свободные клетки среди плиток (краска), доска — клетки сцены, вне неё — дыры; ответ — фигура или пара (T129);
  - сколько одинаковых — `polyomino_cover`, как есть, — сверить;
  - векторы — 12 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `pieces-…`: дыра `garden-path-hole`, `picture-t-gap`, `play-mat-five-hole`, `wall-zigzag-hole`; пара `box-lid-pair`, `robot-pair`, `square-of-nine-pair`, `table-pair`; сколько `corner-tiles-rug`, `dominoes-cut-corner`, `long-l-on-strip`, `stickers-line-of-three`; отказы;
  - docs/architecture.md — новый раздел в конце или «The polyomino» не больше 1 КБ; строка `pieces`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.10 («The polyomino»), раздел T129; R34, R47.
- **Решить при планировании:** «какая» и «какая пара» — варианты T129 или цель покрытия набором, ключ — фигуры, что легли; рекомендация — покрытие: ученик кладёт фигуры, ответ — легшие.

#### T131. `cells` в слое: части по линиям — сколько, самая большая, сколько соседей у части

- **Цель:** `cells` доказывает ключи задач `cutting`, где лист уже разрезан: сколько частей, сколько клеток в самой большой, сколько частей касаются данной по стороне.
- **Сделать:**
  - число частей листа со стенами для просмотра — `parts`, как есть, — сверить; самая большая часть — цель-мера;
  - части с буквами и число частей, что касаются данной по стороне;
  - векторы — 9 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `cutting-…`: `chocolate-bar-pieces`, `fudge-square-pieces`, `garden-fence-beds`, `stamps-tear`, `sticker-sheet-biggest`, `toffee-tray-biggest`, `quilt-biggest-patch`, `cake-touch-part-b`, `farm-fields-touch`; отказы;
  - docs/architecture.md — «The cut» не больше 1 КБ или новый раздел в конце; строка `cutting`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.10 («The cut»), раздел T126; R26, R27.
- **Решить при планировании:** буква части — вещь в её клетке (T126) или член сцены; рекомендация — вещь: разрез её не теряет.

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

#### T139. `balance` в слое: фигура с обеих сторон ряда и сумма на «?»; таблицы `balance`

- **Цель:** `balance` доказывает ключи задач `shape-sums`, где одну фигуру вычёркивают с обеих сторон ряда или «?» — сумма фигур и чисел; таблицы классов и тем `balance` сведены.
- **Сделать:**
  - фигура с обеих сторон — ход «снять одинаковое» T137 на ряду; «?» — весы с «?» T137: ключ — число суммы;
  - векторы — 8 задач (по ссылке T136), `shape-sums-…`: вычеркнуть `circle-on-both-sides`, `heart-beside-circle`, `three-triangles-and-ten`, `star-cross-out`; сумма на «?» `circles-and-stars`, `star-plus-five`, `three-stars-from-ten`, `two-squares-of-stars`; отказы;
  - таблица тем раздела T136 — «что ждёт» без сделанного; «Not the kind's» — противник, выбирающий исход, задачи взвешиваний `olympiad-math`, 1 классу не нужен; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** разделы T136–T138; R56.
- **Решить при планировании:** что первым — снять фигуру с обеих сторон или ряд, где неизвестна одна фигура; решения идут обоими путями (`circle-on-both-sides` снимает первым, `heart-beside-circle` — вторым); рекомендация — кратчайший путь ядра поиска с порядком ходов при равной длине, сверенный с решениями.

#### T96. `balance`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `balance` на листе урока — по его брифу; бандл в выпуске.
- **Сделать:** крупно, дробится при старте: картинка, панель, части с рамками, касание; бандл и файл бандла; ручки; сценарии хоста; страница автора.
- **Разделы:** бриф урока; `.claude/rules/drawing.md`, `.claude/rules/release.md`.

#### T97. `solids` в слое: постройка из кубиков и её виды, развёртка и кубик — темы `views`, `cubes-and-dice`

- **Цель:** новый вид `solids` в слое.
- **Сделать:** крупно, дробится при старте: постройка из кубиков и её виды спереди, сбоку, сверху (`views`); развёртка куба и кубик, катящийся по пути, точки на гранях (`cubes-and-dice`); векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md.

#### T98. `solids`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `solids` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте; объём — камера и поворот, как у `cells` (R46).
- **Разделы:** бриф урока; R46.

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
