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
| [x] | T132 | `cells` в слое: части одной формы — какой разрез верный, сколькими способами; фигура не как другие | Claude | да | T129, T131 |
| [x] | T133 | `cells` в слое: четверти клетки — танграм и площади частей квадрата | Claude | да | T129 |
| [x] | T134 | `cells` в слое: карточка — поворот и зеркало | Claude | да | T133 |
| [ ] | T135 | `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells` | Claude | да | T130, T132, T134 |
| [ ] | T142 | `cells` в слое: латинский квадрат и пересечение ряда и столбца — тема `rows-and-columns` | Claude | да | T135, T140 |
| [ ] | T93 | `cells`: рисунок и ручки для уроков | Claude | да | T80, T142 |
| [x] | T168 | `cards` в слое: вещи с картинками, цели счёта, номера, `count` — урок `count-objects` | Claude | да | T140 |
| [x] | T169 | `cards` в слое: плитки, цепочка, кольцо, цели плиток, `place`, `turn`, `try` — урок `dominoes` | Claude | да | T168 |
| [x] | T170 | `cards`: картинки вещей темы `count-objects` в модуле картинок `line` | Claude | да | T161, T168 |
| [x] | T171 | `cards`: панель счёта — держатели, вещи, номера, касание, телефон, движки | Claude | да | T169, T170 |
| [x] | T172 | `cards`: панель плиток — домино, стыки, касание, телефон, движки | Claude | да | T171 |
| [x] | T173 | `cards`: ручки, показы и урок `count-objects` на тестовом хосте | Claude | да | T171 |
| [x] | T174 | `cards`: ручки, показы и урок `dominoes` на тестовом хосте | Claude | да | T172, T173 |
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
| [x] | T166 | `balance`: панель рядов, коробка чисел, касание, телефон, движки | Claude | да | T163, T165 |
| [x] | T167 | `balance`: ручки, показы и урок `shape-sums` на тестовом хосте | Claude | да | T164, T166 |
| [x] | T151 | `solids` в слое: постройка из кубиков, её виды и коробка Пипа | Claude | да | T140 |
| [x] | T152 | `solids` в слое: ход `look`, сторона и постройка по видам | Claude | да | T151 |
| [x] | T153 | `solids` в слое: счёт кубиков со скрытым, план и `fill`, стена и `add` | Claude | да | T151 |
| [x] | T154 | `solids` в слое: кубик с точками, грани и ход `suppose`; таблицы `solids` | Claude | да | T153 |
| [x] | T155 | `solids`: рисунок постройки, видов и коробки | Claude | да | T152 |
| [x] | T156 | `solids`: рисунок плана, стены, кубика и граней | Claude | да | T154, T155 |
| [x] | T157 | `solids`: панель, части с рамками, касание, телефон, бандл и движки | Claude | да | T156, T180 |
| [ ] | T158 | `solids`: ручки, показы и урок `views` на тестовом хосте | Claude | да | T157 |
| [ ] | T159 | `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте | Claude | да | T158 |
| [x] | T175 | `expr` в слое: цепочка — `fill`, `choose`, `suppose`, цели машин — урок `rules` | Claude | да | T140 |
| [x] | T176 | `expr` в слое: карточки правил с `put`, прогулка по стрелкам с `hop` | Claude | да | T175 |
| [x] | T177 | `expr`: рисунок и панель цепочки, касание, телефон, бандл, движки | Claude | да | T176, T180 |
| [ ] | T178 | `expr`: ручки, показы и урок `rules` на тестовом хосте | Claude | да | T177 |
| [x] | T181 | `logic` в слое: таблица — кто что имеет, `choose`, `fill`, слова коробки, цель `match` — урок `who-has-what` | Claude | да | T121, T140 |
| [x] | T182 | `logic` в слое: ряд мест — улики соседей общим кодом с `line`, цели `at` и `place-of` | Claude | да | T181 |
| [x] | T183 | `logic` в слое: ход `suppose {pairs}` — выведенное и кольца первой улики — Развилка | Claude | да | T182 |
| [x] | T184 | `logic` в слое: существа `cards` по признакам, улика `sign`; таблицы `logic` | Claude | да | T181 |
| [ ] | T185 | `logic`: картинки вещей темы в модуле картинок `line`; хвост, четыре ноги и красный цвет существ `cards` | Claude | да | T181, T184 |
| [ ] | T186 | `logic`: рисунок таблицы, ряда мест, строки пар и коробки | Claude | да | T183, T185 |
| [ ] | T187 | `logic`: панель, части с рамками, касание, телефон, бандл, движки | Claude | да | T180, T186 |
| [ ] | T188 | `logic`: ручки, показы и урок `who-has-what` на тестовом хосте | Claude | да | T187 |
| [ ] | T189 | `dots` в слое: точки и линии, куски, фигуры, `pick`, цель `count` — урок `figure-counting` | Claude | да | T79 |
| [ ] | T190 | `dots` в слое: копии `keep` и `drop`, бумага в клетку — шаг 4 Ключа | Claude | да | T189 |
| [ ] | T191 | `dots` в слое: колышки и точечная бумага, резинки, ход `check` — Развилка `figure-counting` | Claude | да | T189 |
| [ ] | T192 | `dots` в слое: палочки на решётке — `lay`, счёт палочек, ряда и целых квадратов — урок `matchsticks` | Claude | да | T189 |
| [ ] | T193 | `dots` в слое: цифры и знаки из палочек, `move`, цели `move-one` и `reach`; таблица тем `dots` | Claude | да | T190, T191, T192 |
| [ ] | T104 | `dots`: рисунок, бандл, ручки, тестовый хост | Claude | да | T193, T180 |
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
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T193 |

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

#### T158. `solids`: ручки, показы и урок `views` на тестовом хосте

- **Цель:** ИИ играет и показывает виды, урок `views` — на тестовом хосте.
- **Сделать:**
  - ручки `paint`, `choose`, `look`, `show_answer`, `show_makers` — по брифу `views`, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояния шагов 2 и 4; раздел ручек в конце docs/architecture.md; запись R;
  - бриф `views` на spec v0.29.0: постройка Ключа — задний ряд 1, 1 и 0, передний 3, 0 и 1, низкая башня сзади слева видна углом верха; коробка — `a` 1, 1 и 3, `b` 3, 1 и 1; шаг 2 — столбцы 3, 1 и 1; петля шага 1 вокруг `back-1` читается по его `outline`; векторы `solids-lesson-key` и `solids-lesson-key-from-above` уже так.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках.
- **Мой шаг:** пройти урок `views` на странице автора.
- **Разделы:** бриф `views`; docs/architecture.md 3.7; R53, R54, R61, R62; `.claude/rules/template.md`.
- **Выяснилось при планировании (решено исполнителем; запись R131):** все пять ручек — класса `solve`; `show_makers` обводит башню-создателя столбца по её видимым граням (`outline`), а не рамкой: рамки башен в глубину перекрываются, и рамка высокой башни ключа захватила бы низкую за ней; сторона `from` у `show_makers` необязательна — без неё берётся сторона цели, а шаги 1 ключа и развилка называют свою; `show_answer` обводит вещь ответа на любой цели с вещью (картинка, сторона, постройка, карточка числа), вид цели `view` закрашивает бледно-зелёным в сетках этой стороны; на плане — `no-thing`, показы плана и счёта — T159; показы одной версии складываются и уходят со следующей версией, как у `balance`; подсказка шага 2 — три клетки столбца 2 сетки спереди одним `highlight`; движки играют `look` ручкой, развилка вошла в выборку, `solids-lesson-key` вышел из неё.
- **Сделано (2026-12-06):** ручки `paint`, `choose`, `look`, `show_answer`, `show_makers` (`drawing/solids/handles.ts`, `answer.ts`), показы на панели — обводка создателей по граням, бледные башни, бледно-зелёные клетки ответа, кольцо ответа в ячейке; урок `views` и задача Сам на тестовом хосте (`template/solids.engines.test.ts`), `look` в движках ручкой; ветка `e6`; проверено: `just ci` (единственный сбой — таймаут `building.test.ts` под нагрузкой, на `e6` уже поднят), `docs-check-repo`, `/code-review high`, снимки показов в обеих темах на 640 и 390 CSS px.

#### T159. `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте

- **Цель:** ИИ играет и показывает счёт и кубик, урок `cubes-and-dice` — на тестовом хосте.
- **Сделать:**
  - ручки `fill`, `add`, `suppose`, `show_hidden`, `show_count`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»;
  - тестовый хост: этапы урока, состояние шага 4; раздел T158; запись R;
  - бриф `cubes-and-dice` на spec v0.29.0: кубик Развилки — 6 сверху, 4 спереди, 5 справа, рука настоящего кубика; неверный круг вокруг 5 — «That is the right face…», вокруг 2 — «2 goes with the right face…»; зачёркивание кубика читается по его `outline`; пять кубиков темы, нарисованных зеркально, `modules` перерисует, рука не читается; вектор `solids-dice-fork` уже так.
- **Как проверить:** как T158.
- **Мой шаг:** пройти урок `cubes-and-dice` на странице автора.
- **Разделы:** бриф `cubes-and-dice`; раздел T158; R53, R54; `.claude/rules/template.md`.

#### T178. `expr`: ручки, показы и урок `rules` на тестовом хосте

- **Цель:** ИИ играет и показывает цепочку, урок `rules` — на тестовом хосте.
- **Сделать:** ручки `fill`, `choose`, `suppose`, `show_run`, `show_turned`, `show_answer` — по брифу, «The solver's showings»; подсветки «Hints»; тестовый хост: Загадка, Ключ 1–4 с подсказками, Развилка, Сам, Шкатулка, состояние шага 4 — JSON брифа; раздел ручек и урока в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; сценарии урока в трёх движках; снимки показов.
- **Мой шаг:** пройти урок `rules` на странице автора.
- **Разделы:** бриф `rules`; docs/architecture.md 3.7; R53, R54, R61, R62, R104; `.claude/rules/template.md`.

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

#### T189. `dots` в слое: точки и линии, куски, фигуры, `pick`, цель `count` — урок `figure-counting`

- **Цель:** новый вид `dots` в слое: точки и прямые линии, куски, на которые линии режут рисунок, фигуры из кусков и их счёт на ядре перебора — ключи 11 задач линий темы `figure-counting` и сцены урока.
- **Дробление T103 (2026-12-06):** по брифам `figure-counting` и `matchsticks` на spec v0.29.0, 40 задач — по тому, на чём стоит ответ, как `balance` и `logic`: линии и счёт фигур (T189); копии и бумага в клетку (T190); резинки и `check` (T191); палочки на решётке (T192); цифры из палочек и таблица тем (T193). Палочки — вторая часть `dots`, как в обоих брифах: целый квадрат — фигура из кусков, что режут палочки. T190–T192 ждут только T189; T104 — T193. Новое — разделами в конце docs/architecture.md; `layer.md` (4,7 из 6 КБ) не растить.
- **Сделать:**
  - `kinds/dots/`, сцена без реестра, по брифу, «The scene», «Pieces», «Moves», «The goal»: `points` по именам в целых координатах 0–24, `lines` через две точки и больше; пересечение не в общей точке, точка на линии не в её списке, кривая линия — отказ;
  - куски — области между линиями, точной арифметикой `cores/arith.ts`, номера слева направо, затем сверху вниз; контур куска — многоугольник для `outline` T104; фигура — куски, чей контур — один треугольник или квадрат, повёрнутый тоже;
  - `choose {number}` из коробки Пипа, целые 0–12, и `pick {piece}`, состояние `chosen` и `picked`; цель `count {"of": "triangle" | "square"}`, ключ — число (R26), свидетель — фигуры по размеру, затем по первому куску; схема 1.0; пакет;
  - векторы — 11 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `figure-counting-…`: `square-corner-line`, `house-wall-line`, `line-across`, `long-shape-middle-line`, `middles-joined`, `triangle-cut-two-ways`, `two-lines-cross`, `v-and-middle-line`, `four-cells-long-line`, `turned-square`, `squares-inside-squares`; флаг Загадки (8), Ключ (6); отказы;
  - раздел вида в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; номера кусков сцен урока — как в брифе; `docs-check-repo`.
- **Разделы:** бриф `figure-counting`; docs/architecture.md 3.3; R26, R48, R56, R116.
- **Решить при планировании:**
  - счёт: `counted` ядра перебора над графом `pick` (2ⁿ наборов кусков) или фигуры со сцены без поиска, как `thing_count` `cells`; рекомендация — ядро, как велят бриф и R26, если самая дробная сцена темы в пределе вида; как ключ обходит ходы T190, что множат граф, — решить здесь;
  - номер куска: середина вписанного круга брифа не рациональна; рекомендация — центроид точной арифметикой, если порядок кусков сцен брифа и задач тот же; середина для отметок — дело `canvas`;
  - коробка чисел — `box-<n>` брифа, как у `line`, или `number-<n>` `balance` (R109); рекомендация — `box-<n>`, код общий, если отдаётся без вида.

#### T190. `dots` в слое: копии `keep` и `drop`, бумага в клетку — шаг 4 Ключа

- **Цель:** `dots` хранит фигуры копиями, как тетрадь, и доказывает ключи задач, где фигура вырезана из бумаги в клетку.
- **Сделать:**
  - по брифу `figure-counting`, «Moves»: `keep` — копия из выбранных кусков, куски отпускаются, отказы `none-picked`, `kept`; `drop {copy}`; состояние `kept`, списки отсортированы; копия, что не фигура, хранится тоже; цель встречена и копиями — все фигуры спрошенного вида и ничего больше; шаг 4 Ключа — состояние брифа;
  - бумага в клетку — линии сторон клеток, место без клетки — не кусок;
  - векторы — 5 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `figure-counting-…`: `cells-tall-shape`, `green-strip`, `paper-boot`, `paper-cross`, `tiles-wide-top`; шаг 4 Ключа, копия кусков 1 и 3; отказы;
  - схема — следующая малая версия; раздел T189 — не больше 2 КБ прироста; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; шаг 4 Ключа даёт состояние брифа; `docs-check-repo`.
- **Разделы:** бриф `figure-counting`; раздел T189; R26, R56.
- **Решить при планировании:** бумага — член сцены, сетка с местами без клетки, которую вид читает в линии, или линии пишет автор; рекомендация — член сцены: задачи дают сетку, а дыра среди клеток у одних линий стала бы куском.

#### T191. `dots` в слое: колышки и точечная бумага, резинки, ход `check` — Развилка `figure-counting`

- **Цель:** `dots` доказывает ключи задач, где фигуры — резинки на колышках или на точечной бумаге, и играет ход Развилки `check`.
- **Сделать:**
  - по брифу `figure-counting`, «The scene», «The fork's move»: `lattice` `{"across", "down", "look"}` и `bands` `{"id", "color", "corners"}`, углы на точках решётки, резинки не касаются; отказы при чтении;
  - ход `check {bands}`, состояние `checked`; что он кладёт — стороны в шагах, прямые углы, первая сторона или угол, что ломает квадрат, — для рисунка T104;
  - цель `count {"of": "square" | "triangle", "in": "bands"}` — сколько резинок — фигура спрошенного вида, квадрат на углу тоже;
  - векторы — 4 задачи ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `figure-counting-…`: `band-triangles`, `bands-leaning-squares`, `bands-two-squares`, `dot-paper-triangles`; Развилка и три её варианта; отказы;
  - схема — следующая малая версия; раздел T189 или новый в конце; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; варианты Развилки дают состояния брифа; `docs-check-repo`.
- **Разделы:** бриф `figure-counting`; раздел T189; R56, R107.
- **Решить при планировании:** стороны и углы `check` — функция слоя без DOM, которую кладёт рисунок (рекомендация, как предположение кубика `solids`), или счёт рисунка по сцене; угол резинки на прямой стороне — угол фигуры или нет.

#### T192. `dots` в слое: палочки на решётке — `lay`, счёт палочек, ряда и целых квадратов — урок `matchsticks`

- **Цель:** `dots` доказывает ключи задач `matchsticks`, где палочки лежат на сторонах решётки: сколько палочек, сколько их в ряду из n квадратов, сколько квадратов целы; сцены урока.
- **Сделать:**
  - по брифу `matchsticks`, «The scene», «Moves», «The goals»: точки `2.1`, места `2.0-2.1`, `sticks` и `empty`, место в обоих — отказ; клетки — части `cell-1.0`;
  - `lay {at}`, отказы `taken`, `no-place`, состояние `laid`; `choose`;
  - цели `count`: `{"of": "sticks"}`; `{"of": "sticks", "row": n}` — 3n + 1, встречена и рядом палочек; `{"of": "square"}` — квадраты, все стороны которых лежат, малые и большие;
  - векторы — 12 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `matchsticks-…`: `corner-of-three`, `corner-shared-gone`, `outer-stick-gone`, `pair-left-side-gone`, `row-end-stick-gone`, `row-of-four-shared-gone`, `tee-shape`, `tee-stick-blown`, `zigzag-squares`, `pair-of-squares-sticks`, `one-square-to-five`, `parking-row-six`; Загадка (3), Ключ (13) и его шаг 4; отказы;
  - схема — следующая малая версия; раздел палочек в конце docs/architecture.md; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; шаг 4 Ключа даёт состояние брифа; `docs-check-repo`.
- **Разделы:** бриф `matchsticks`; раздел T189; R26, R56.
- **Решить при планировании:**
  - целые квадраты — фигуры из кусков T189, где палочки — линии (пустое место сливает клетки или оставляет клетку открытой), или свой счёт по сторонам; рекомендация — куски T189, как велит бриф, если ключи 9 задач совпадают;
  - `one-square-to-five` и `parking-row-six` рисуют меньше квадратов, чем спрашивают: рекомендация — ключ 3n + 1 со сцены без поиска, встречен выбором числа.

#### T193. `dots` в слое: цифры и знаки из палочек, `move`, цели `move-one` и `reach`; таблица тем `dots`

- **Цель:** `dots` доказывает ключи задач `matchsticks`, где палочки — цифры и знаки электронных часов, и играет Развилку урока; таблица тем `dots` сведена.
- **Сделать:**
  - по брифу `matchsticks`, «The scene», «Moves», «The goals»: `text` — цифры и + − =, места `s1:top`, `s2:across`, `s4:upper` и другие; цифра — по таблице темы, иное — «не цифра»;
  - `move {from, to}` внутри числа, отказ `other-number`; `lay` на цифрах — вариант `not-one-move`; состояние `symbols` и `moves`;
  - цели: `count {"of": "sticks"}` на цифрах; `move-one` — число или сумма коробки, `{"id", "sum"}`, достижимые одной палочкой; два достижимых числа коробки или ключ только ходом между числами — отказ сцены; коробка — ключ и ловушки задачи (у `zero-new-digit` достижима и 9, её в коробке нет); `reach {text}` — меньше всего ходов;
  - векторы — 8 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `matchsticks-…`: `five-to-new-digit`, `nineteen-new-number`, `thirteen-new-number`, `zero-new-digit`, `sum-answer-fix`, `two-plus-five-fix`, `shirt-number`, `twenty-count`; Развилка, обе части; отказы;
  - схема — следующая малая версия; таблица тем `dots` — 40 задач, что ждёт листа; раздел T192; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; Развилка даёт состояния брифа; `docs-check-repo`.
- **Разделы:** бриф `matchsticks`, «What this lesson needs» 2; разделы T189, T192; R56, R58.
- **Решить при планировании:**
  - цифры — режим `dots`, свой вид или знаки `cipher` (T116); рекомендация брифа — режим `dots`: одна палочка, один ход, одна панель;
  - ключ `move-one` — часть коробки `["box-9"]` по брифу, а у задачи — число или вариант; рекомендация — часть, как у `line` и `cards`, вектор сверяет её вещь с ключом задачи.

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
