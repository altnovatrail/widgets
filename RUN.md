# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.29.0: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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
| [x] | T179 | Переход на spec v0.28.1: E41 spec, долг spec Д334 — `.github` v0.1.38 | Claude | — | T140 |
| [x] | T180 | Переход на spec v0.29.0: протокол 1.2 с `outline` части, ответы на В11, В16, В18–В20, В30–В36 | Claude | — | T179 |
| [x] | T141 | `line` для урока `patterns`: буквы тетради и ход `suppose` — слой, рисунок, ручки, урок на тестовом хосте | Claude | да | T88, T140 |
| [x] | T143 | `line` в слое: вещь `untold` коробки и ход `suppose {queue}` — Д35 | Claude | да | T125, T141 |
| [x] | T144 | `line`: панель очереди — имя под картинкой, перед очереди, «It cannot be told», догадка, телефон, движки | Claude | да | T143 |
| [x] | T145 | `line`: `change` касанием и его ручка — Д36 | Claude | да | T144 |
| [x] | T146 | `line`: показы решателя очереди, ручки и урок `ordering` на тестовом хосте | Claude | да | T145 |
| [x] | T147 | `line` в слое: буквы и цвета шестерён, ход `suppose {ways}` | Claude | да | T143 |
| [x] | T148 | `line`: рисунок шестерён и панель путей | Claude | да | T147 |
| [x] | T149 | `line`: `turn` касанием и клавишами, догадка путей, телефон, движки | Claude | да | T148 |
| [x] | T150 | `line`: ручки шестерён, `show_answer` и урок `alternation` на тестовом хосте | Claude | да | T149 |
| [x] | T126 | `cells` в слое: вещи в клетках, ответ — вещь; место по ряду и столбцу, рядом, между, n-е с края | Claude | да | T81 |
| [x] | T127 | `cells` в слое: счёт вещей и номер места с края; право и лево того, кто смотрит на нас | Claude | да | T126 |
| [x] | T128 | `cells` в слое: полоса стрелок — фигура идёт по ней, рамка повтора; где она встанет | Claude | да | T126 |
| [x] | T129 | `cells` в слое: варианты задачи — какая полоса ведёт к цели; комнаты с проходами и камни | Claude | да | T128 |
| [x] | T130 | `cells` в слое: фигуры набора — какая закроет дыру, какие две закроют доску, сколько одинаковых | Claude | да | T129 |
| [x] | T131 | `cells` в слое: части по линиям — сколько, самая большая, сколько соседей у части | Claude | да | T126 |
| [ ] | T132 | `cells` в слое: части одной формы — какой разрез верный, сколькими способами; фигура не как другие | Claude | да | T129, T131 |
| [x] | T133 | `cells` в слое: четверти клетки — танграм и площади частей квадрата | Claude | да | T129 |
| [x] | T134 | `cells` в слое: карточка — поворот и зеркало | Claude | да | T133 |
| [ ] | T135 | `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells` | Claude | да | T130, T132, T134 |
| [ ] | T142 | `cells` в слое: латинский квадрат и пересечение ряда и столбца — тема `rows-and-columns` | Claude | да | T135, T140 |
| [ ] | T93 | `cells`: рисунок и ручки для уроков | Claude | да | T80, T142 |
| [x] | T168 | `cards` в слое: вещи с картинками, цели счёта, номера, `count` — урок `count-objects` | Claude | да | T140 |
| [x] | T169 | `cards` в слое: плитки, цепочка, кольцо, цели плиток, `place`, `turn`, `try` — урок `dominoes` | Claude | да | T168 |
| [x] | T170 | `cards`: картинки вещей темы `count-objects` в модуле картинок `line` | Claude | да | T161, T168 |
| [ ] | T171 | `cards`: панель счёта — держатели, вещи, номера, касание, телефон, движки | Claude | да | T169, T170 |
| [ ] | T172 | `cards`: панель плиток — домино, стыки, касание, телефон, движки | Claude | да | T171 |
| [ ] | T173 | `cards`: ручки, показы и урок `count-objects` на тестовом хосте | Claude | да | T171 |
| [ ] | T174 | `cards`: ручки, показы и урок `dominoes` на тестовом хосте | Claude | да | T172, T173 |
| [x] | T136 | `balance` в слое: весы с вещами на чашах — какая вещь самая тяжёлая или лёгкая | Claude | да | T79 |
| [x] | T137 | `balance` в слое: ровные весы — сколько одних вещей весят как другая; шар не как другие | Claude | да | T136 |
| [x] | T138 | `balance` в слое: ряды фигур — фигура стоит за число, ряд — ровные весы | Claude | да | T137 |
| [x] | T139 | `balance` в слое: фигура с обеих сторон ряда и сумма на «?»; таблицы `balance` | Claude | да | T138 |
| [x] | T160 | `balance` в слое: слова сцены, ряд цепочки `order`, ход `suppose {thing}` — урок `balance` | Claude | да | T139, T140 |
| [x] | T161 | `balance`: картинки вещей тем в модуле картинок `line` | Claude | да | T139 |
| [x] | T162 | `balance`: рисунок весов, вариантов и ряда цепочки | Claude | да | T160 |
| [x] | T163 | `balance`: панель, части с рамками, касание, телефон, бандл и движки | Claude | да | T161, T162 |
| [x] | T164 | `balance`: ручки, показы и урок `balance` на тестовом хосте | Claude | да | T163 |
| [x] | T165 | `balance` в слое: коробка чисел, `swap`, `take`, `suppose` и цели рядов — урок `shape-sums` | Claude | да | T160 |
| [ ] | T166 | `balance`: панель рядов, коробка чисел, касание, телефон, движки | Claude | да | T163, T165 |
| [ ] | T167 | `balance`: ручки, показы и урок `shape-sums` на тестовом хосте | Claude | да | T164, T166 |
| [x] | T151 | `solids` в слое: постройка из кубиков, её виды и коробка Пипа | Claude | да | T140 |
| [x] | T152 | `solids` в слое: ход `look`, сторона и постройка по видам | Claude | да | T151 |
| [x] | T153 | `solids` в слое: счёт кубиков со скрытым, план и `fill`, стена и `add` | Claude | да | T151 |
| [x] | T154 | `solids` в слое: кубик с точками, грани и ход `suppose`; таблицы `solids` | Claude | да | T153 |
| [x] | T155 | `solids`: рисунок постройки, видов и коробки | Claude | да | T152 |
| [x] | T156 | `solids`: рисунок плана, стены, кубика и граней | Claude | да | T154, T155 |
| [ ] | T157 | `solids`: панель, части с рамками, касание, телефон, бандл и движки | Claude | да | T156, T180 |
| [ ] | T158 | `solids`: ручки, показы и урок `views` на тестовом хосте | Claude | да | T157 |
| [ ] | T159 | `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте | Claude | да | T158 |
| [x] | T175 | `expr` в слое: цепочка — `fill`, `choose`, `suppose`, цели машин — урок `rules` | Claude | да | T140 |
| [x] | T176 | `expr` в слое: карточки правил с `put`, прогулка по стрелкам с `hop` | Claude | да | T175 |
| [ ] | T177 | `expr`: рисунок и панель цепочки, касание, телефон, бандл, движки | Claude | да | T176, T180 |
| [ ] | T178 | `expr`: ручки, показы и урок `rules` на тестовом хосте | Claude | да | T177 |
| [ ] | T181 | `logic` в слое: таблица — кто что имеет, `choose`, `fill`, слова коробки, цель `match` — урок `who-has-what` | Claude | да | T121, T140 |
| [ ] | T182 | `logic` в слое: ряд мест — улики соседей общим кодом с `line`, цели `at` и `place-of` | Claude | да | T181 |
| [ ] | T183 | `logic` в слое: ход `suppose {pairs}` — выведенное и кольца первой улики — Развилка | Claude | да | T182 |
| [ ] | T184 | `logic` в слое: существа `cards` по признакам, улика `sign`; таблицы `logic` | Claude | да | T181 |
| [ ] | T185 | `logic`: картинки вещей темы в модуле картинок `line`; хвост, четыре ноги и красный цвет существ `cards` | Claude | да | T181, T184 |
| [ ] | T186 | `logic`: рисунок таблицы, ряда мест, строки пар и коробки | Claude | да | T183, T185 |
| [ ] | T187 | `logic`: панель, части с рамками, касание, телефон, бандл, движки | Claude | да | T180, T186 |
| [ ] | T188 | `logic`: ручки, показы и урок `who-has-what` на тестовом хосте | Claude | да | T187 |
| [ ] | T103 | `dots` в слое: фигуры на рисунке и спички — темы `figure-counting`, `matchsticks` | Claude | да | T79 |
| [ ] | T104 | `dots`: рисунок, бандл, ручки, тестовый хост | Claude | да | T103, T180 |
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
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T188 |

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
- **Разделы:** spec v0.28.1: `draft/lesson-rows-and-columns/README.md` («The mechanics», «What this lesson needs» 1, 2, 5–7), `draft/lesson-positions/README.md`; docs/architecture.md 3.9, 3.22, 3.27, раздел T126; R73, R74, R79.
- **Решить при планировании:** `fill` и коробка Пипа — общие с `line` (часть ядра или `cores/`) или свои у `cells`; рекомендация — общая коробка, если код `line` её отдаёт без вида. Не умещается в одно ревью — раздробить по правилу 11: квадрат вещей и цифр, затем рамки, `candidates` и пересечение.

#### T93. `cells`: рисунок и ручки для уроков

- **Цель:** холст, части с рамками, ручки и сценарии хоста для уроков тем `cells` — по их брифам.
- **Сделать:** крупно, дробится при старте; части, на которые ложится отметка (клетка, ряд, столбец, фигура), — с рамками для чтения отметок на листе; для `rows-and-columns` — квадрат T142 на плоской панели, `fill` и `candidates` по касанию, их ручки и показы `show_lines`, `show_candidates`, `show_answer`.
- **Разделы:** брифы уроков; docs/architecture.md 3.11; R65.

#### T171. `cards`: панель счёта — держатели, вещи, номера, касание, телефон, движки

- **Цель:** сцены счёта рисуются и играются касанием на iPad и на 390 CSS px в трёх движках.
- **Сделать:** по брифу `count-objects`, «The mechanics»: группы рядом, держатель фоном, вещь без ID, номер в углу, блёклая; части с рамками; касание `choose` и `count`; размеры «The phone» — тест в Node; движки, доли, выборка; раздел рисунка в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; шаг 4 Ключа касаниями; `just look --kind=cards`, обе темы, оба положения, `--phone`.
- **Мой шаг:** Ключ и Развилка на телефоне на странице автора.
- **Разделы:** docs/architecture.md 3.16, 3.17; R59, R60; `.claude/rules/drawing.md`, `engines.md`.
- **Выяснилось при планировании (решено исполнителем; запись R118):** группа из одних вещей — держатель, не полоса примеров: держатели рядом, пока в строке каждого не меньше трёх вещей, иначе следующей строкой; ширина держателя — по его вещам, не равные доли; на телефоне зазор между держателями 3 и поля 2 — так бриф получает 4 и 3 вещи в строке на листе 306; номер — синяя пилюля в правом верхнем углу внутри карточки; выбранная вещь — кольцо без ярлыка «мой выбор», «Пип показывает» на вещи — только пунктир; вариант, чей счёт положен, — выбран; подпись вещи — значение первого признака сцены; пилюля варианта на телефоне не уже 44 для всех сцен; курсор клавиш ходит и по вариантам счёта; ручки `count` не трогаю — T173.
- **Сделано (2026-12-06):** панель вещей `cards` — держатели, вещи по картинкам `line`, номера и блёклые, касание `choose` и `count`, клавиши, размеры телефона и iPad тестом в Node, векторы счёта в движках и выборке; ветка `e6`; `just ci`, `docs-check-repo`, code-review high, `just look --kind=cards` в обеих темах и на `--phone`.

#### T172. `cards`: панель плиток — домино, стыки, касание, телефон, движки

- **Цель:** сцены домино рисуются и играются касанием на iPad и на 390 CSS px в трёх движках.
- **Сделать:** по брифу `dominoes`, «The mechanics»: плитка, точки как на кубике, пропуск, облако; ряд, цепочка, кольцо; стыки с рамками; касание `choose`, `place`, `turn`, `try`; размеры «The phone» — тест в Node; движки; раздел T171; запись R.
- **Решить при планировании:** стыки и кольцо — общие с `line` (рекомендация) или свои.
- **Как проверить:** как T171.
- **Мой шаг:** Ключ и Развилка домино на телефоне.
- **Разделы:** docs/architecture.md 3.13, 3.20; R69; `.claude/rules/drawing.md`, `engines.md`.

#### T173. `cards`: ручки, показы и урок `count-objects` на тестовом хосте

- **Цель:** ИИ считает и показывает счёт, урок `count-objects` — на тестовом хосте.
- **Сделать:** ручка `count`, `show_answer` — по брифу, «The solver's showings»; подсказки «Hints»; тестовый хост: все этапы урока, состояние шага 4 — JSON брифа; раздел ручек и урока в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; урок в трёх движках; снимки показов.
- **Мой шаг:** пройти урок на странице автора.
- **Разделы:** docs/architecture.md 3.7; R61, R62; `.claude/rules/template.md`.

#### T174. `cards`: ручки, показы и урок `dominoes` на тестовом хосте

- **Цель:** ИИ кладёт, поворачивает и пробует плитки, урок `dominoes` — на тестовом хосте.
- **Сделать:** ручки `place`, `turn`, `try`, `show_answer`, подсказки — по брифу; тестовый хост, как T173; раздел T173, «Not the kind's yet» 3.15; запись R.
- **Как проверить:** как T173.
- **Мой шаг:** пройти урок на странице автора.
- **Разделы:** R61, R62; `.claude/rules/template.md`.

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

#### T157. `solids`: панель, части с рамками, касание, телефон, бандл и движки

- **Цель:** `solids` играется касанием одной панелью на iPad и на 390 CSS px в трёх движках; бандл в выпуске.
- **Сделать:**
  - раскладка с местом под `room`; части по брифам; касание и клавиши `paint`, `choose`, `fill`, `add`; цели 24 × 24 — тест в Node;
  - грани в глубину — `outline` у частей башен и кубиков: их видимые грани многоугольниками, протокол 1.2, рамка вокруг них, как `drawing/solids/building.ts` их уже считает; у кубика, которого не видно, части нет; оболочка шлёт `outline` как есть, тестовый хост проверяет каждое сообщение; касание сценария по такой части — в точку внутри её многоугольника, не в середину рамки (`template/harness.ts`);
  - `main.ts`, стиль, бандл и его файл; движки, доли векторов, выборка; раздел T155; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; `just look --kind=solids` в обеих темах, обоих положениях, на `--phone`.
- **Мой шаг:** постройки, виды и план на телефоне на странице автора.
- **Разделы:** брифы `views`, `cubes-and-dice`; R42, R60, R70; `.claude/rules/drawing.md`, `.claude/rules/engines.md`, `.claude/rules/release.md`.

#### T158. `solids`: ручки, показы и урок `views` на тестовом хосте

- **Цель:** ИИ играет и показывает виды, урок `views` — на тестовом хосте.
- **Сделать:**
  - ручки `paint`, `choose`, `look`, `show_answer`, `show_makers` — по брифу `views`, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояния шагов 2 и 4; раздел ручек в конце docs/architecture.md; запись R;
  - бриф `views` на spec v0.29.0: постройка Ключа — задний ряд 1, 1 и 0, передний 3, 0 и 1, низкая башня сзади слева видна углом верха; коробка — `a` 1, 1 и 3, `b` 3, 1 и 1; шаг 2 — столбцы 3, 1 и 1; петля шага 1 вокруг `back-1` читается по его `outline`; векторы `solids-lesson-key` и `solids-lesson-key-from-above` уже так.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках.
- **Мой шаг:** пройти урок `views` на странице автора.
- **Разделы:** бриф `views`; docs/architecture.md 3.7; R53, R54, R61, R62; `.claude/rules/template.md`.

#### T159. `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте

- **Цель:** ИИ играет и показывает счёт и кубик, урок `cubes-and-dice` — на тестовом хосте.
- **Сделать:**
  - ручки `fill`, `add`, `suppose`, `show_hidden`, `show_count`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояние шага 4; раздел T158; запись R;
  - бриф `cubes-and-dice` на spec v0.29.0: кубик Развилки — 6 сверху, 4 спереди, 5 справа, рука настоящего кубика; неверный круг вокруг 5 — «That is the right face…», вокруг 2 — «2 goes with the right face…»; зачёркивание кубика читается по его `outline`; пять кубиков темы, нарисованных зеркально, `modules` перерисует, рука не читается; вектор `solids-dice-fork` уже так.
- **Как проверить:** как T158.
- **Мой шаг:** пройти урок `cubes-and-dice` на странице автора.
- **Разделы:** бриф `cubes-and-dice`; раздел T158; R53, R54; `.claude/rules/template.md`.

#### T177. `expr`: рисунок и панель цепочки, касание, телефон, бандл, движки

- **Цель:** цепочка `expr` играется касанием одной панелью на iPad и на 390 CSS px в трёх движках; бандл в выпуске.
- **Сделать:** по брифу, «The widget», «The parts», «The panel keeps its layout», «The phone»: раскладка без DOM, части с рамками; касание `fill` и `choose`, цели 24 × 24 — тест в Node; `main.ts`, стиль, бандл и его файл; движки, доли, выборка; ряды и прогулка — в `UNDRAWN` и строкой Д; раздел рисунка в конце docs/architecture.md; запись R.
- **Решить при планировании:** карточки операций шага 4 Ключа — своя сцена той же раскладки, как Ключ `balance` (рекомендация), или член сцены.
- **Как проверить:** `just ci`; `docs-check-repo`; шаг 4 Ключа касаниями даёт состояние брифа; `just look --kind=expr`, обе темы, оба положения, `--phone`.
- **Мой шаг:** Ключ и Развилка на телефоне на странице автора.
- **Разделы:** бриф `rules`; R60, R70, R99, R101; `.claude/rules/drawing.md`, `engines.md`, `release.md`.

#### T178. `expr`: ручки, показы и урок `rules` на тестовом хосте

- **Цель:** ИИ играет и показывает цепочку, урок `rules` — на тестовом хосте.
- **Сделать:** ручки `fill`, `choose`, `suppose`, `show_run`, `show_turned`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»; тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка, Сам, Шкатулка, состояние шага 4 — JSON брифа; раздел ручек и урока в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `rules` на странице автора.
- **Разделы:** бриф `rules`; docs/architecture.md 3.7; R53, R54, R61, R62, R104; `.claude/rules/template.md`.

#### T181. `logic` в слое: таблица — кто что имеет, `choose`, `fill`, слова коробки, цель `match` — урок `who-has-what`

- **Цель:** новый вид `logic` в слое на ядре ограничений: имена и вещи один к одному, ключи 7 задач таблицы темы `who-has-what` и сцены урока.
- **Дробление T101 и T102 (2026-12-06):** по брифу `draft/lesson-who-has-what/` на spec v0.29.0; слой — по тому, на чём стоит ответ, как `cells` и `solids`: таблица (T181), ряд мест (T182), догадка Развилки (T183), существа (T184); дальше цепочкой, как `balance`: картинки и существа (T185), рисунок (T186), панель с бандлом (T187), ручки и урок (T188). Ряд мест — в `logic`, чтение улик — общее с `line` (бриф, пункт 5). Новое — разделами в конце docs/architecture.md; правила `layer.md`, `drawing.md`, `template.md` — 4,6, 4,1 и 4,7 из 6 КБ.
- **Сделать:** `kinds/logic/`, сцена без реестра — по брифу, «The scene», «Moves», «The goal», пункты 1–4: `who`, `what`, `given`, улики `has` и `not`, `table`, коробка Пипа со словами `untold` и `none`, `operations.fill {into}`; задача ядра — переменная на имя, `distinct` каждой пары, `in`, `out`; ходы `choose`, `fill {at, thing}` и отказы, состояние `pairs` и `chosen`; цель `match` `{"whose"}` и `{"what"}`, ключ — часть коробки или `untold`; схема 1.0; пакет; векторы — задачи ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)) `who-has-what-flowers-sofi`, `-hat-scarf-umbrella`, `-park-toys`, `-pets-no-mouse`, `-pets-parrot`, `-toys-pick`, `-treats-undecided` (untold), сцены урока — Загадка, Шкатулка, Ключ и его шаг 4, отказы; раздел вида в конце docs/architecture.md; запись R.
- **Решить при планировании:** картинка вещи сверяется с набором или нет; кекса и леденца нет ни у `line`, ни у `cells` — рекомендация: набор `cells` и свой список сверх него, как у `expr`, который T185 переносит в набор `line`.
- **Как проверить:** `just ci`; `docs-check-repo`; ключи задач модуля; шаг 4 Ключа даёт состояние брифа.
- **Разделы:** бриф `who-has-what`; docs/architecture.md 3.22, 3.23, 3.49; R56, R73–R75, R87, R111; `.claude/rules/layer.md`.

#### T182. `logic` в слое: ряд мест — улики соседей общим кодом с `line`, цели `at` и `place-of`

- **Цель:** `logic` ставит имена на места ряда по уликам и доказывает ключи 9 задач ряда темы `who-has-what`.
- **Сделать:** по брифу, «The scene», «The goal», пункт 5: `what` — ряд мест, `{"row": {…}}`, `given` на местах; улики `at`, `not-at`, `next-to`, `not-next-to` — ядру `in`, `out`, `adjacent`, `apart`, одним чтением с `line`; цели `{"at"}` — часть коробки, `{"place-of"}` — число, вариант — карточка числа, как `order {where}`; схема — малая версия; векторы — задачи (ссылка T181) `who-has-what-camp-tents`, `-castles-ravi`, `-four-houses-chain`, `-four-houses`, `-four-islands-bisi`, `-houses-one-to-four`, `-houses-right-end`, `-mountains-left-end`, `-tents-tariq-second`, отказы; новый раздел в конце docs/architecture.md; запись R.
- **Решить при планировании:** общее чтение — `kinds/line/clues.ts`, который `logic` импортирует, как `cells` — картинки `line` (рекомендация), или общий модуль; одна форма улик у двух видов или две записи одного чтения; соседи у `line` — нет, пока его задача не просит (рекомендация), или сразу.
- **Как проверить:** `just ci`; `docs-check-repo`; ключи задач модуля; вывод `tents-tariq-second` — с попыткой Asha в 3, как в решении задачи.
- **Разделы:** бриф `who-has-what`; раздел T181; docs/architecture.md 3.22, 3.23; R73–R75; `.claude/rules/layer.md`.

#### T183. `logic` в слое: ход `suppose {pairs}` — выведенное и кольца первой улики — Развилка

- **Цель:** вариант Развилки — ход: догадка, что из неё выводит ядро и какая улика ломается первой.
- **Сделать:** по брифу, «The fork's move»: `supposed` и отказы; пары, что ядро выводит из догадки; первая по порядку условия улика, что оставляет имя без места или что догадка ломает, её места или клетки, имя без места; Развилка брифа и её ответ, догадка на таблице; схема — малая версия; векторы; раздел T182; запись R.
- **Решить при планировании:** `suppose` вне графа, как `suppose {queue}` `line` (рекомендация, бриф так и говорит), или ход графа, как у `balance`; Развилка — одна сцена или две, как у очереди.
- **Как проверить:** `just ci`; `docs-check-repo`; варианты Развилки кольцуют 3 и 4, 1 и 3 с Teo без дома, ничего.
- **Разделы:** бриф `who-has-what`; разделы T181, T182; docs/architecture.md 3.23; R87, R95; `.claude/rules/layer.md`.

#### T184. `logic` в слое: существа `cards` по признакам, улика `sign`; таблицы `logic`

- **Цель:** `logic` сопоставляет имена карточкам существ и доказывает ключи 5 задач существ темы `who-has-what`.
- **Сделать:** по брифу, пункт 6: `what` — карточки `cards` в его формах и его чтением; улика `sign` — ядру `in` над карточками, что ей отвечают; схема — малая версия; векторы — задачи (ссылка T181) `who-has-what-creature-hat-stripes`, `-legs-colour`, `-names`, `-no-tail`, `-sela`, признаки по описаниям картинок, отказы; строки тем и классов и «Not the kind's yet» в разделе вида; запись R.
- **Решить при планировании:** улика — литерал или условие `cards` с `all` («stripes but no tail»; рекомендация — условие).
- **Как проверить:** `just ci`; `docs-check-repo`; ключи задач модуля.
- **Разделы:** бриф `who-has-what`; раздел T181; docs/architecture.md 3.15; R58, R100; `.claude/rules/layer.md`.

#### T185. `logic`: картинки вещей темы в модуле картинок `line`; хвост, четыре ноги и красный цвет существ `cards`

- **Цель:** каждая вещь и каждое существо задач `who-has-what` рисуется в обеих темах.
- **Сделать:** кекс и леденец — новые картинки набора `line` (бриф, пункт 7); зонт, замок, остров, гора, черепаха, тюльпан, подсолнух, йо-йо — из `morePictures` `cells` и списка `expr` в набор `line`, как R97, R113; существа `cards`: `tail`, четыре ноги, красный (пункт 6); токены обеих тем; тесты в Node; галерея; запись R.
- **Как проверить:** как T170; снимки существ задач темы.
- **Разделы:** бриф `who-has-what`; R59, R69, R97, R113; `.claude/rules/drawing.md`.

#### T186. `logic`: рисунок таблицы, ряда мест, строки пар и коробки

- **Цель:** сцена `logic` рисуется по брифу `who-has-what` в обеих темах, на iPad и на 306 px.
- **Сделать:** модуль без DOM, `drawing/logic/`, по брифу, «The widget», «The parts», «The phone»: ряд мест, таблица, строка пар, коробка Пипа; части с рамками и подписями; догадка бледно, кольца и строка; подписи на английском и русском; тесты в Node; раздел рисунка в конце docs/architecture.md; запись R.
- **Решить при планировании:** коробка и вещи — рисунка `line` (рекомендация) или свои; существа в шапке — картинка `cards` или малая карточка.
- **Как проверить:** как T162.
- **Разделы:** бриф `who-has-what`; разделы T181–T185; docs/architecture.md 3.16, 3.34; R60, R89, R99; `.claude/rules/drawing.md`.

#### T187. `logic`: панель, части с рамками, касание, телефон, бандл, движки

- **Цель:** `logic` играется касанием одной панелью на iPad и на 390 CSS px в трёх движках; бандл в выпуске.
- **Сделать:** по брифу, «Moves», «The phone»: касание `choose` и `fill`, клавиши, цели не меньше 24 × 24 — тест в Node; `main.ts`, стиль, бандл и его файл, камера; движки, доли, выборка; что не рисуется — в `UNDRAWN` и строкой Д; раздел T186; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; шаг 4 Ключа касаниями даёт состояние брифа; `just look --kind=logic`, обе темы, оба положения, `--phone`.
- **Мой шаг:** Ключ и Развилка на телефоне на странице автора.
- **Разделы:** бриф `who-has-what`; R60, R70, R101; `.claude/rules/drawing.md`, `engines.md`, `release.md`.

#### T188. `logic`: ручки, показы и урок `who-has-what` на тестовом хосте

- **Цель:** ИИ играет и показывает таблицу и ряд, урок `who-has-what` — на тестовом хосте.
- **Сделать:** ручки класса `solve` `choose`, `fill`, `suppose`, `show_step {n}`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»; тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка, Сам, Узнай на `cards`, Шкатулка, состояние шага 4 — JSON брифа; раздел ручек и урока в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `who-has-what` на странице автора.
- **Разделы:** бриф `who-has-what`; docs/architecture.md 3.7, 3.36; R53, R54, R61, R93, R104; `.claude/rules/template.md`.

#### T103. `dots` в слое: фигуры на рисунке и спички — темы `figure-counting`, `matchsticks`

- **Цель:** новый вид `dots` в слое: граф, фигуры на рисунке, спички.
- **Сделать:** крупно, дробится при старте: счёт фигур на ядре перебора; перекладывание спичек; спички семисегментных цифр — режим `dots` или нет, решить; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md; R26 (ядро перебора).

#### T104. `dots`: рисунок, бандл, ручки, тестовый хост

- **Цель:** `dots` на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте; кусок фигуры, который не прямоугольник, — треугольник, наклонная линия, — отдаёт `outline` части протокола 1.2: многоугольники в его рамке, середина — их центроид (бриф `figure-counting`, «A part with an outline»).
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
