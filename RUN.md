# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.30.0: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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
| [x] | T135 | `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells` | Claude | да | T130, T132, T134 |
| [x] | T142 | `cells` в слое: латинский квадрат и пересечение ряда и столбца — тема `rows-and-columns` | Claude | да | T135, T140 |
| [x] | T194 | `cells` в слое: плоский вид, полоса для заполнения, счёт от края — урок `positions` | Claude | да | T142 |
| [x] | T195 | `cells`: картинки уроков `positions` и `paths` в модуле картинок `line` | Claude | да | T185 |
| [x] | T196 | `cells`: рисунок плоской панели — лист, вещи в клетках, полоса, коробка стрелок | Claude | да | T194, T215 |
| [x] | T197 | `cells`: плоская панель в бандле — части с рамками, касание, телефон, движки | Claude | да | T195, T196 |
| [x] | T198 | `cells`: ручки, показы и урок `positions` на тестовом хосте | Claude | да | T197 |
| [x] | T199 | `cells`: остальные картинки `morePictures` — уроки `cutting`, `rows-and-columns` | Claude | да | T195 |
| [x] | T200 | `cells` в слое: ходок картинкой и сцены урока `paths` | Claude | да | T194 |
| [x] | T201 | `cells`: панель `paths` — ходок, камни, комнаты, варианты полос, касание, движки | Claude | да | T197, T200 |
| [x] | T202 | `cells`: ручки, показы и урок `paths` на тестовом хосте | Claude | да | T198, T201 |
| [x] | T203 | `cells` в слое: плитка под фигурой, ход `lay_on`, выбор фигуры набора — урок `pieces` | Claude | да | T194 |
| [x] | T204 | `cells`: панель `pieces` — набор под доской, поворот и укладка касанием, движки | Claude | да | T201, T203 |
| [x] | T205 | `cells`: ручки, показы и урок `pieces` на тестовом хосте | Claude | да | T202, T204 |
| [x] | T206 | `cells` в слое: `lay_on` части листа и сцены урока `cutting` | Claude | да | T203 |
| [x] | T207 | `cells`: панель `cutting` — варианты разрезов, разрез касанием, буквы частей, движки | Claude | да | T199, T204, T206 |
| [x] | T208 | `cells`: ручки, показы и урок `cutting` на тестовом хосте | Claude | да | T205, T207 |
| [x] | T209 | `cells` в слое: поворот на четверти, зеркало сцены — урок `mirror-and-turn` | Claude | да | T194 |
| [x] | T210 | `cells`: панель `mirror-and-turn` — карточка, зеркало, ⟳, варианты-карточки, дыра-звезда, движки | Claude | да | T207, T209 |
| [x] | T211 | `cells`: ручки, показы и урок `mirror-and-turn` на тестовом хосте | Claude | да | T208, T210 |
| [x] | T212 | `cells`: панель квадрата — «?», рамки сумм, коробка, `fill` и `candidates` касанием, движки | Claude | да | T197, T199 |
| [x] | T213 | `cells`: ручки, показы и урок `rows-and-columns` на тестовом хосте | Claude | да | T198, T212 |
| [x] | T214 | Движки укладываются в предел задания CI | Claude | да | T178 |
| [x] | T215 | Один каркас рисунка вида: повторы SonarCloud | Claude | да | T178 |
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
| [x] | T158 | `solids`: ручки, показы и урок `views` на тестовом хосте | Claude | да | T157 |
| [x] | T159 | `solids`: ручки, показы и урок `cubes-and-dice` на тестовом хосте | Claude | да | T158 |
| [x] | T175 | `expr` в слое: цепочка — `fill`, `choose`, `suppose`, цели машин — урок `rules` | Claude | да | T140 |
| [x] | T176 | `expr` в слое: карточки правил с `put`, прогулка по стрелкам с `hop` | Claude | да | T175 |
| [x] | T177 | `expr`: рисунок и панель цепочки, касание, телефон, бандл, движки | Claude | да | T176, T180 |
| [x] | T178 | `expr`: ручки, показы и урок `rules` на тестовом хосте | Claude | да | T177 |
| [x] | T181 | `logic` в слое: таблица — кто что имеет, `choose`, `fill`, слова коробки, цель `match` — урок `who-has-what` | Claude | да | T121, T140 |
| [x] | T182 | `logic` в слое: ряд мест — улики соседей общим кодом с `line`, цели `at` и `place-of` | Claude | да | T181 |
| [x] | T183 | `logic` в слое: ход `suppose {pairs}` — выведенное и кольца первой улики — Развилка | Claude | да | T182 |
| [x] | T184 | `logic` в слое: существа `cards` по признакам, улика `sign`; таблицы `logic` | Claude | да | T181 |
| [x] | T185 | `logic`: картинки вещей темы в модуле картинок `line`; хвост, четыре ноги и красный цвет существ `cards` | Claude | да | T181, T184 |
| [x] | T186 | `logic`: рисунок таблицы, ряда мест, строки пар и коробки | Claude | да | T183, T185, T215 |
| [x] | T187 | `logic`: панель, части с рамками, касание, телефон, бандл, движки | Claude | да | T180, T186 |
| [x] | T188 | `logic`: ручки, показы и урок `who-has-what` на тестовом хосте | Claude | да | T187 |
| [x] | T189 | `dots` в слое: точки и линии, куски, фигуры, `pick`, цель `count` — урок `figure-counting` | Claude | да | T79 |
| [x] | T190 | `dots` в слое: копии `keep` и `drop`, бумага в клетку — шаг 4 Ключа | Claude | да | T189 |
| [x] | T191 | `dots` в слое: колышки и точечная бумага, резинки, ход `check` — Развилка `figure-counting` | Claude | да | T189 |
| [x] | T192 | `dots` в слое: палочки на решётке — `lay`, счёт палочек, ряда и целых квадратов — урок `matchsticks` | Claude | да | T189 |
| [x] | T193 | `dots` в слое: цифры и знаки из палочек, `move`, цели `move-one` и `reach`; таблица тем `dots` | Claude | да | T190, T191, T192 |
| [x] | T221 | `dots`: рисунок линий — куски с контуром, отрезки, коробка, линия копий | Claude | да | T193, T180, T215 |
| [x] | T222 | `dots`: панель линий — части с `outline`, касание, телефон, бандл, движки | Claude | да | T221 |
| [x] | T223 | `dots`: панель резинок — колышки, резинки, что кладёт `check`, телефон, движки | Claude | да | T222 |
| [x] | T224 | `dots`: ручки, показы и урок `figure-counting` на тестовом хосте | Claude | да | T223 |
| [x] | T225 | `dots` в слое: числа ряда `tally` (В45); замер чтения сцены (Д52) | Claude | да | T193 |
| [x] | T226 | `dots`: панель палочек — пустые места, клетки, `lay` касанием, числа ряда, телефон, движки | Claude | да | T223, T225 |
| [x] | T227 | Панель одного SVG: выбранная часть, нажатие и контур фокуса — Д60, Д56, Д58 | Claude | да | T215 |
| [x] | T228 | `dots`: панель цифр — `move` двумя касаниями, коробка сумм, телефон, движки | Claude | да | T226, T227 |
| [x] | T229 | `dots`: ручки, показы и урок `matchsticks` на тестовом хосте | Claude | да | T224, T228 |
| [x] | T216 | `cycle` в слое: циферблат, `choose`, цели `read` и `which` — урок `clocks` | Claude | да | T140 |
| [x] | T217 | `cycle` в слое: `hop`, цели `later` и `earlier` — Ключ и Развилка `clocks` | Claude | да | T216 |
| [x] | T218 | `cycle` в слое: цели `how-long` и `next` | Claude | да | T217 |
| [x] | T219 | `cycle` в слое: колесо дней, цели `after` и `before` — урок `calendar` | Claude | да | T217 |
| [x] | T220 | `cycle` в слое: страница месяца и полоса, цели `weekday` и `date-after`; таблица тем | Claude | да | T218, T219 |
| [x] | T230 | `cycle`: рисунок циферблата — часы в рядах, лицо, стрелки, «?», рамки частей, место кнопок, след прыжков | Claude | да | T220, T215 |
| [x] | T231 | `cycle`: панель циферблата — `choose` касанием, кнопки `hop`, ход стрелок, телефон, бандл, движки | Claude | да | T227, T230 |
| [x] | T232 | `cycle`: ручки, показы и урок `clocks` на тестовом хосте | Claude | да | T231 |
| [x] | T233 | `cycle`: рисунок колеса дней — дни, листки, колышек, кнопки, кольца номеров, полоса счёта | Claude | да | T230 |
| [x] | T234 | `cycle`: панель колеса — `choose` дня, `hop` и «+7», ход колышка, телефон, движки | Claude | да | T231, T233 |
| [x] | T235 | `cycle`: звезда и конверт в наборе картинок — Д64 | Claude | да | T220 |
| [x] | T236 | `cycle`: рисунок страницы месяца и полосы дат — сетка, заголовки, метки, кляксы, «?», колышек | Claude | да | T233, T235 |
| [x] | T237 | `cycle`: панель страницы и полосы — `hop` по датам, «+7» рядом ниже, телефон, движки | Claude | да | T234, T236 |
| [x] | T238 | `cycle`: ручки, показы и урок `calendar` на тестовом хосте | Claude | да | T232, T237 |
| [x] | T239 | Переход на spec v0.30.0 | Claude | — | — |
| [x] | T240 | `bars` в слое: вещи с частями, группы, `choose`, цели `parts` и `most-parts` | Claude | да | T79 |
| [x] | T241 | `bars` в слое: полоса целого, забор, `add`, цель `reach` — урок `legs-and-ears` | Claude | да | T240 |
| [x] | T242 | `bars` в слое: головы за забором, `grow`, цель `heads` — Развилка `legs-and-ears` | Claude | да | T241 |
| [x] | T243 | `bars` в слое: ряды один к одному, цели `difference`, `most`, `fewest` | Claude | да | T240 |
| [x] | T244 | `bars` в слое: `move`, `after`, цель `same` — урок `compare-groups`; таблица тем | Claude | да | T241, T243 |
| [x] | T245 | `bars`: картинки вещей тем, держатели, фигуры ноги, колеса и уха | Claude | да | T240 |
| [x] | T246 | `bars`: рисунок частей — вещи с полосками, держатели, забор и головы, полоса целого, кнопки, варианты | Claude | да | T242, T245 |
| [x] | T247 | `bars`: панель частей — `add`, `grow`, `choose` касанием, заполнение полосы, телефон, бандл, движки | Claude | да | T246 |
| [x] | T248 | `bars`: ручки, показы и урок `legs-and-ears` на тестовом хосте | Claude | да | T247 |
| [x] | T249 | `bars`: рисунок рядов — `aligned` и `spread`, по видам, тинты, места ушедших | Claude | да | T244, T246 |
| [x] | T250 | `bars`: панель рядов — `move` двумя касаниями, `add`, телефон, движки | Claude | да | T247, T249 |
| [x] | T251 | `bars`: ручки `move`, показы и урок `compare-groups` на тестовом хосте | Claude | да | T248, T250 |
| [x] | T252 | `tree` в слое: уровни, `grow`, `choose`, цели `count` и `grown` | Claude | да | T239 |
| [x] | T253 | `tree` в слое: одна группа, склеенные листья, `grow-all` | Claude | да | T252 |
| [x] | T254 | `tree` в слое: правила, цель `missing` — урок `enumeration` | Claude | да | T253 |
| [x] | T255 | `tree` в слое: маршруты `roads` | Claude | да | T254 |
| [x] | T256 | `tree` в слое: монеты, `take`, цель `fewest` — урок `coins` | Claude | да | T252 |
| [x] | T257 | `tree` в слое: полоса, скрытая монета, `guess`, `missing` | Claude | да | T256 |
| [x] | T258 | `tree` в слое: цели монет без поиска | Claude | да | T257 |
| [x] | T259 | `tree`: картинки тем, монета, держатели, табличка имени | Claude | да | T256 |
| [x] | T260 | `tree`: рисунок путей | Claude | да | T255, T259 |
| [x] | T261 | `tree`: панель путей, бандл, движки | Claude | да | T260 |
| [ ] | T262 | `tree`: ручки, показы и урок `enumeration` на тестовом хосте | Claude | да | T261 |
| [ ] | T263 | `tree`: рисунок монет | Claude | да | T258, T260 |
| [ ] | T264 | `tree`: панель монет, движки | Claude | да | T261, T263 |
| [ ] | T265 | `tree`: ручки, показы и урок `coins` на тестовом хосте | Claude | да | T262, T264 |
| [x] | T266 | Ядро игр и противника: ход, ответы, цена игры, ответ противника | Claude | да | T79 |
| [x] | T267 | Ядро игр и противника: пределы работы и замер | Claude | да | T266 |
| [x] | T268 | `boxes` в слое: мешок, шары, `out`, `choose`, цель `unlucky` | Claude | да | T79 |
| [x] | T269 | `boxes` в слое: `draw`, цель `sure` на ядре игр — тема `sure-to-get` | Claude | да | T267, T268 |
| [ ] | T270 | `boxes`: картинки мешка, шары, коробки | Claude | да | T268, T140, T215 |
| [ ] | T271 | `boxes`: рисунок — мешок, стол, кнопка, варианты | Claude | да | T269, T270 |
| [ ] | T272 | `boxes`: панель, бандл, движки | Claude | да | T271 |
| [ ] | T273 | `boxes`: ручки, показы и урок `sure-to-get` на тестовом хосте | Claude | да | T272 |
| [x] | T274 | `sums` в слое: стена, коробка Пипа, `fill`, `choose`, цели `value` и `fill` | Claude | да | T121, T140 |
| [x] | T275 | `sums` в слое: треугольник и крест, суммы линий, пул `once`, `suppose` | Claude | да | T274 |
| [ ] | T276 | `sums` в слое: мишени, `throw`, цели `score`, `impossible`, `most`, `fewest`; таблица тем | Claude | да | T274 |
| [ ] | T277 | `sums` в слое: что читают показы, пределы и замер | Claude | да | T275, T276 |
| [ ] | T278 | `sums`: рисунок стены, фигур и коробки | Claude | да | T275, T215, T227 |
| [ ] | T279 | `sums`: панель стены и фигур, бандл, движки | Claude | да | T278 |
| [ ] | T280 | `sums`: ручки, показы и урок `number-puzzles` на тестовом хосте | Claude | да | T277, T279 |
| [ ] | T281 | `sums`: рисунок мишеней и строк итогов | Claude | да | T276, T278 |
| [ ] | T282 | `sums`: панель мишеней, `throw` касанием, движки | Claude | да | T279, T281 |
| [ ] | T283 | `sums`: ручки мишеней, `show_totals`, сцены мишеней на тестовом хосте | Claude | да | T280, T282 |
| [ ] | T284 | `cipher` в слое: знаки, ключ, запись, коробка Пипа, `fill`, `choose`, цели `decode`, `read`, `write` | Claude | да | T140, T275 |
| [ ] | T285 | `cipher` в слое: цели `encode` и `length` | Claude | да | T284 |
| [ ] | T286 | `cipher` в слое: смазанный знак, `suppose`, цели `could-be` и `mend` | Claude | да | T284 |
| [ ] | T287 | `cipher` в слое: что читают показы, пределы и замер | Claude | да | T285, T286 |
| [ ] | T288 | `cipher`: знаки — стрелки, цифры, точки, тире, клякса | Claude | да | T284, T215 |
| [ ] | T289 | `cipher`: рисунок ключа, записи, слотов и коробки | Claude | да | T286, T288, T227 |
| [ ] | T290 | `cipher`: панель, бандл, движки | Claude | да | T289 |
| [ ] | T291 | `cipher`: ручки, показы и урок `ciphers` на тестовом хосте | Claude | да | T287, T290 |
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T291 |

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

**Решено автором (2026-12-06), до конца эпика:**
- ревью задачи — `/code-review medium`, не `high`: ревью брало около трети расхода токенов эпика;
- исполнитель не гоняет полный `just ci`: до ревью — `just ci-lint`, тесты Node затронутых частей и свои файлы движков в трёх движках; полный `just ci` идёт на `e6` после слияния, красное возвращается исполнителю.

**Основа:** spec v0.27.2 — решение об уроке на листе для любого вида (последнее в `docs/decisions.md` spec), строка E38 в `run/EPICS.md` (порядок уроков и видов), бриф и макет `draft/lesson-patterns/`, карточка `widgets` в `docs/architecture.md`; задачи `olympiad-tasks-1` по ссылке выше; docs/architecture.md 3.12–3.14 (`line`), 3.9–3.11 (`cells`), 3.15–3.17 (`cards`); R49–R54 (`line`), R56 (форма ключа), R58–R62 (`cards`); Д29, Д31–Д33; В26.

**Бриф как условие.** Задача рисунка с «бриф» в «Зависит от» начинается, только когда бриф её урока лежит в spec на теге. Тогда перед ней идёт своя задача «Переход на spec v…» (по RULES.md, тег — задачей), с номером, свободным на момент записи. Нет брифа — оркестратор берёт следующий слой и называет автору нужные брифы.

**Крупная задача** (T89–T117) при старте дробится по правилу 11 в плане: исполнитель пишет задачи одного ревью со свободными номерами в таблицу 1 и тела сюда, а строка крупной задачи уходит — её дробление отмечается в «Сделано» первой из новых. Для нового вида дробление — как у `line` и `cards`: слой; картинка и панель; ручки; тестовый хост; итог части.

**Бюджеты (R44).** Лимиты: 24 КБ на раздел, 6 КБ на правило, 96 КБ на RUN.md. При развёртывании: 3.10 docs/architecture.md (19,9 КБ, выше четырёх пятых) разделён подзаголовком перед «The table of numbers» — 10,5 и 8,8 КБ; `.claude/rules/drawing.md` (5,1 КБ) разделён: о движках и выборке — `.claude/rules/engines.md`. 3.12 (11,4 КБ) и 3.14 (9,7 КБ) часть `line` не растит больше чем на 4 КБ каждый: вещи на местах, коробка, `fill` и цели темы `patterns` — новым разделом в конце docs/architecture.md. Каждый новый вид — своими разделами в конце (вид; операции и цели; рисунок и ручки), как `line` и `cards`. RUN.md — 64 КБ после развёртывания, ниже четырёх пятых, и убывает: тело сделанной задачи уходит в архив.

**Как эпик выполняется** (слово автора, 2026-12-05): как E7 — одна сессия-оркестратор; на задачу — агент в своём worktree, один коммит, перебазирование на `e6` со свободными R, В, Д и малой версией схемы (R45); две задачи одновременно, где «Зависит от» позволяет; оркестратор сливает `--ff-only`, ведёт учёт по правилу 9, гоняет проверки и пушит после зелёного; черновик PR — с коммита планирования. «Мой шаг» и решения без автора собираются к концу части. Когда все задачи без брифа сделаны, оркестратор останавливается и пишет автору сводку и список нужных брифов. Архив, замер, PR из черновика и мерж — по слову автора.

**Не входит:** чтение отметок пера и его векторы — `canvas` и spec; шаг, который ожидает состояния, и урок из нескольких сегментов `interactive` в формате — spec; уроки и их сцены — `modules`; плитки, что поворачиваются, и задачи, которые исследование оставило листу; `moves` и `venn`; выбор вида за spec — В26 решает spec.

#### T262. `tree`: ручки, показы и урок `enumeration` на тестовом хосте

- **Цель:** ИИ растит дерево и показывает пути; урок на тестовом хосте.
- **Сделать:** `kinds/tree/tree.handles.json`, `drawing/tree/handles.ts`: ходы; `show_ways`, `show_answer`; «Hints»; урок в `template/tree-ways.engines.test.ts`: Загадка, Ключ 1–4, Развилка, Сам, Узнай на `cards`, Шкатулка; раздел; запись R.
- **Как проверить:** `just ci-lint`; `drawing/tree/handles.test.ts`; урок и движки `drawing/tree/`; `docs-check-repo`.
- **Мой шаг:** урок в `just author 8040 tree` — и на телефоне.
- **Разделы:** разделы T260, T261; R54, R175.
- **Выяснилось при планировании (решено исполнителем; запись R218):** ручка `grow_all` (протокол — snake_case); показы читают дерево в порядке состояния, `other-order` там, где его нет; узел вне состояния — без части, рамка по его клетке; ряд соседних узлов — одна обводка.
- **Сделано (2026-12-07):** ручки и показы `tree`, урок на тестовом хосте, `UNHANDLED` пуст, `UNTAPPED` снят; ветка `e6`; `ci-lint`, тесты Node, движки `drawing/tree/` и урок в трёх движках (полный `just ci` — на `e6` после слияния).

#### T263. `tree`: рисунок монет

- **Цель:** режим монет раскладывается без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу `coins`, «The widget», «The panel keeps its layout», «The phone»: полка с ценниками, монеты в держателях, полоса, лоток, кольцо взятой, «?», варианты; тесты в Node; раздел; запись R.
- **Как проверить:** как T260.
- **Разделы:** разделы T256–T260.

#### T264. `tree`: панель монет, движки

- **Цель:** монеты играются касанием, в трёх движках.
- **Сделать:** касание монеты или вида — `take`, `guess`, держателя или варианта — `choose`; монеты уходят из `UNDRAWN`; тесты, движки; раздел; запись R.
- **Как проверить:** как T261; Ключ 2 и Развилка касаниями.
- **Разделы:** разделы T261, T263.

#### T265. `tree`: ручки, показы и урок `coins` на тестовом хосте

- **Цель:** ИИ берёт монеты и показывает оплаты; урок на тестовом хосте.
- **Сделать:** ручки по форме T262; `show_count`, `show_ways`, `show_answer`; «Hints»; урок в `template/tree-coins.engines.test.ts`; раздел; запись R.
- **Как проверить:** как T262.
- **Мой шаг:** урок на странице автора — и на телефоне.
- **Разделы:** разделы T262, T264.

#### T270. `boxes`: картинки мешка, шары, коробки

- **Цель:** банка, коробка, корзина, шары одиннадцати цветов со знаками и коробки со слотами — в обеих темах.
- **Сделать:** по брифу, «The widget»: шар — как бусина `line`, знаки `brown`, `black`, `gray` — новые; место вынутого — пунктирное кольцо; коробка — поднос пунктирных слотов со знаком цвета; кнопка; тесты в Node; запись R.
- **Решить при планировании:** новые знаки отличимы не только оттенком; мешки — `drawing/boxes/` или общий набор.
- **Как проверить:** `just ci-lint`; тесты в Node; снимки в обеих темах; `docs-check-repo`.
- **Разделы:** бриф; раздел T268; 3.18; `.claude/rules/drawing.md` (5,6 КБ из 6 — не растить).
- **Дробление T113 (2026-12-07):** как `bars` и `tree`: картинки (T270), раскладка (T271), панель и движки (T272), ручки и урок (T273); бриф — в spec v0.30.0 `spec/`, перехода на тег не нужно.

#### T271. `boxes`: рисунок — мешок, стол, кнопка, варианты

- **Цель:** панель `boxes` раскладывается без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу, «The widget», «The phone»: `drawing/boxes/` — ряды мешка, стол, кнопка, варианты, размеры брифа; вынутый шар — кольцо в ряду и шар в слоте; части с рамками и подписями; тесты в Node — рамки, цели касания от 24 × 26; раздел; запись R.
- **Как проверить:** `just ci-lint`; тесты в Node `drawing/boxes/` без `*engines*`; `docs-check-repo`.
- **Разделы:** бриф; разделы T268–T270.

#### T272. `boxes`: панель, бандл, движки

- **Цель:** `boxes` играется касанием в бандле, в трёх движках.
- **Сделать:** `PanelDrawing`, как `bars`: ряд — `out`, кнопка или мешок — `draw`, вариант — `choose`; `main.ts`, стиль, бандл; движки, выборка, `UNDRAWN`; раздел; запись R.
- **Как проверить:** `just ci-lint`; тесты Node; движки `drawing/boxes/`; шаги 2 и 4 Ключа касаниями; `just look --kind=boxes`, обе темы, оба положения, `--phone`; `docs-check-repo`.
- **Разделы:** раздел T271; `.claude/rules/engines.md`, `release.md`.

#### T273. `boxes`: ручки, показы и урок `sure-to-get` на тестовом хосте

- **Цель:** ИИ вынимает шары и показывает несчастливую горсть; урок на тестовом хосте.
- **Сделать:** `kinds/boxes/boxes.handles.json`, `drawing/boxes/handles.ts`: `out`, `draw`, `choose`, `show_unlucky`, `show_answer` (при «never» — коробка, которой не хватает); «Hints» — `highlight`; урок в `template/boxes.engines.test.ts`: этапы брифа, кроме Узнай; раздел; запись R.
- **Как проверить:** `just ci-lint`; `drawing/boxes/handles.test.ts`, `kinds/boxes/kind.test.ts`, `scripts/show-imports.test.ts`; урок и движки `drawing/boxes/`; `docs-check-repo`.
- **Мой шаг:** урок в `just author` — и на телефоне.
- **Разделы:** бриф; разделы T271, T272; `.claude/rules/template.md`.

#### T276. `sums` в слое: мишени, `throw`, цели `score`, `impossible`, `most`, `fewest`; таблица тем

- **Цель:** мишени в слое; ключи всех 20 задач темы равны ключам модуля.
- **Сделать:** по брифу: `targets` — 1–4 доски, 2–3 кольца, до 4 дротиков, `label`; `options`; `throw {board, ring}`; цели `score`, `impossible` (дротик — переменная, `sum` ядра; ровно один вариант, иначе отказ), `most`, `fewest` (ключ — часть `board-…`, ничья — отказ); части досок; малая версия схемы; векторы: 8 мишеней темы; таблица тем; раздел; запись R.
- **Как проверить:** как T274.
- **Разделы:** разделы T274, T275; бриф.

#### T277. `sums` в слое: что читают показы, пределы и замер

- **Цель:** показы решателя читают слой; вид укладывается в пределы телефона.
- **Сделать:** по брифу, «The solver's showings», «Limits»: порядок `show_steps` — шаги `derive`, линия или пара с одним пустым местом первой; числа `show_answer`; итоги `show_totals`, малые первыми; пределы брифа — тестами, замер — как у `balance`, в docs/measurements.md; раздел; запись R.
- **Как проверить:** как T274; `scripts/show-imports.test.ts`.
- **Мой шаг:** замер — по сигналу оркестратора.
- **Разделы:** разделы T274–T276; ядро T121; показы в слое — как T269.

#### T278. `sums`: рисунок стены, фигур и коробки

- **Цель:** стена, треугольник и крест раскладываются без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу, «The widget», «The parts», «The phone»: `drawing/sums/` — кирпичи, «?», пустые места, круги, линия — часть с `outline` полосы вдоль стороны, ярлык суммы; коробка, как у `line`, потраченная карта бледная; тесты в Node — рамки, цели касания от 24 × 24; раздел; запись R.
- **Решить при планировании:** девять карт в две строки на 298 px.
- **Как проверить:** `just ci-lint`; тесты в Node `drawing/sums/` без `*engines*`; `docs-check-repo`.
- **Разделы:** бриф; разделы T274, T275.

#### T279. `sums`: панель стены и фигур, бандл, движки

- **Цель:** стена и фигуры играются касанием в бандле `sums`, в трёх движках.
- **Сделать:** `PanelDrawing`, как `boxes`: место, затем карта — `fill`; карта без места — `choose`; `suppose` — без касания; `main.ts`, стиль, бандл; движки, выборка, `UNDRAWN`; раздел; запись R.
- **Как проверить:** `just ci-lint`; тесты Node; движки `drawing/sums/`; шаги 2 и 4 Ключа касаниями; `just look --kind=sums`, обе темы, оба положения, `--phone`; `docs-check-repo`.
- **Разделы:** раздел T278; `.claude/rules/engines.md`, `release.md`.

#### T280. `sums`: ручки, показы и урок `number-puzzles` на тестовом хосте

- **Цель:** ИИ заполняет фигуру и показывает шаги; урок на тестовом хосте.
- **Сделать:** `kinds/sums/sums.handles.json`, `drawing/sums/handles.ts`: `fill`, `choose`, `suppose`, `show_steps`, `show_answer`; «Hints» — `highlight`; урок в `template/sums.engines.test.ts`: этапы брифа, кроме Узнай; раздел; запись R.
- **Как проверить:** `just ci-lint`; `drawing/sums/handles.test.ts`, `kinds/sums/kind.test.ts`, `scripts/show-imports.test.ts`; урок и движки `drawing/sums/`; `docs-check-repo`.
- **Мой шаг:** урок в `just author` — и на телефоне.
- **Разделы:** бриф; разделы T277, T279.

#### T281. `sums`: рисунок мишеней и строк итогов

- **Цель:** доски раскладываются без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу, «What this lesson needs» 2: кольца, дротики, итог, подпись, четыре доски в две строки; строки `show_totals` под доской; тесты в Node; раздел; запись R.
- **Как проверить:** как T278.
- **Разделы:** разделы T276–T278.

#### T282. `sums`: панель мишеней, `throw` касанием, движки

- **Цель:** мишени играются касанием, в трёх движках.
- **Сделать:** касание кольца — `throw`, доски или варианта — `choose`; мишени уходят из `UNDRAWN`; тесты, движки; раздел; запись R.
- **Как проверить:** как T279; `impossible` задачи темы касаниями.
- **Разделы:** разделы T279, T281.

#### T283. `sums`: ручки мишеней, `show_totals`, сцены мишеней на тестовом хосте

- **Цель:** ИИ бросает дротики и показывает итоги; сцены мишеней на тестовом хосте.
- **Сделать:** ручки по форме T280: `throw`, `show_totals`; сцены задач темы `impossible` и `most` в `template/sums.engines.test.ts`; раздел; запись R.
- **Как проверить:** как T280.
- **Мой шаг:** мишени на странице автора — и на телефоне.
- **Разделы:** разделы T280, T282.

#### T284. `cipher` в слое: знаки, ключ, запись, коробка Пипа, `fill`, `choose`, цели `decode`, `read`, `write`

- **Цель:** новый вид `cipher`, ключ шифра, в слое: запись читается по ключу.
- **Дробление T116 и T117 (2026-12-07):** по брифу `draft/lesson-ciphers/` (spec v0.30.0, перехода не нужно), 21 задача темы: 6 на чтение, 4 на запись, 4 на счёт знаков, 4 со смазанным знаком, 3 на починку; слой — по целям (T284–T287); рисунок — как `boxes` и `sums` (T288–T291); итог части — T118. Новое — разделами в конце docs/architecture.md; `drawing.md`, `template.md` не растить.
- **Сделать:** `kinds/cipher/`, сцена без реестра, по брифу, «What this lesson needs» 1, «The parts», «Moves»: `signs`, `key`, `note`, `word`, `read`, `write`, `box`, отказы с путями; знак на место по правилу — ядро ограничений, не вид: код записи — переменная, строки ключа — область, `in` по знакам; два прочтения — отказ `decode`; `fill {at, line}`, `choose {thing}`, состояние и части брифа; цели `decode`, `read`, `write`; схема 1.0, таблица видов, пакет; векторы: Загадка, шаги 2 и 4 Ключа, 6 задач на чтение (ссылка — в описании эпика), отказы; раздел вида, инвентарь; запись R.
- **Не делать:** `fill` строки ключа — его не просит ни одна задача 1 класса.
- **Решить при планировании:** знаки, общие с `line`, — общий код или свои.
- **Как проверить:** `just ci-lint`; `vitest run kinds/cipher kinds/vectors.test.ts`; `just build && vitest run scripts/package.test.ts scripts/graphs.test.ts`; `docs-check-repo`.
- **Разделы:** бриф; инвентарь видов; разделы ядра ограничений, `sums`; `.claude/rules/layer.md`, `cores.md`.

#### T285. `cipher` в слое: цели `encode` и `length`

- **Цель:** ключи задач на запись и счёт знаков равны ключам модуля.
- **Сделать:** по брифу: `encode` — полоса коробки, что пишет `word`, не одна — отказ; `length`, с `of` и без; малая версия схемы; векторы: шаг 3 Ключа с ловушками, 4 задачи на запись, 4 на счёт; раздел; запись R.
- **Решить при планировании:** на каком ядре обе цели (правило `cores.md`).
- **Как проверить:** как T284.
- **Разделы:** раздел T284; бриф.

#### T286. `cipher` в слое: смазанный знак, `suppose`, цели `could-be` и `mend`

- **Цель:** Развилка играется в слое; ключи задач со смазанным и неверным знаком равны ключам модуля.
- **Сделать:** по брифу: `"?"` — знак без ограничения; `suppose {thing}` — коды слова бледно, кольцо первого несовпадения, снимается следующим ходом; `could-be`, `mend` — ровно одно слово коробки, иначе отказ; починка — ослабление кода на один знак ядром, не перебор вида; малая версия схемы; векторы: три варианта Развилки, 4 задачи со смазанным знаком, 3 на починку; раздел; запись R.
- **Решить при планировании:** починка — ограничение или функция ядра (с тестами) или `force`.
- **Как проверить:** как T284.
- **Разделы:** раздел T284; `pool` и `force` ядра (T275); бриф.

#### T287. `cipher` в слое: что читают показы, пределы и замер

- **Цель:** показы решателя читают слой; вид укладывается в пределы телефона.
- **Сделать:** по брифу, «The solver's showings», «Limits»: вывод — код за кодом со строкой ключа, для `show_lookup` и подсказок; что кладёт `show_answer`; пределы брифа — тестами; замер — как у `balance`, в docs/measurements.md; раздел; запись R.
- **Как проверить:** как T284; `scripts/show-imports.test.ts`.
- **Мой шаг:** замер — по сигналу оркестратора.
- **Разделы:** разделы T284–T286; как T277.

#### T288. `cipher`: знаки — стрелки, цифры, точки, тире, клякса

- **Цель:** знаки ключа рисуются в обеих темах; фигуры разных цветов различимы не только оттенком.
- **Сделать:** по брифу, «What this lesson needs» 2: фигура с цветом — вещь `line`; новые — стрелка, цифра, точка, тире, клякса смазанного знака; тесты в Node; запись R.
- **Решить при планировании:** новые знаки — в наборе `line` или в `drawing/cipher/`.
- **Как проверить:** `just ci-lint`; тесты в Node; снимки в обеих темах; `docs-check-repo`.
- **Разделы:** бриф; раздел T284; `.claude/rules/drawing.md`.

#### T289. `cipher`: рисунок ключа, записи, слотов и коробки

- **Цель:** панель `cipher` раскладывается без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу, «The widget», «The parts», «The panel keeps its layout», «The phone»: `drawing/cipher/` — ключ в один или два столбца, запись, клякса, слоты, слово, коробка слов и полос; места — с шага 1; части с рамками и подписями; тесты в Node — рамки, цели касания от 24 × 24; раздел; запись R.
- **Решить при планировании:** запись в 4 кода по 3 знака и три полосы на 298 px.
- **Как проверить:** `just ci-lint`; тесты в Node `drawing/cipher/` без `*engines*`; `docs-check-repo`.
- **Разделы:** бриф; разделы T284–T288.

#### T290. `cipher`: панель, бандл, движки

- **Цель:** `cipher` играется касанием в бандле, в трёх движках.
- **Сделать:** `PanelDrawing`, как `sums`: слот, затем строка — `fill`; слово или полоса — `choose`; `main.ts`, стиль, бандл; движки, выборка, `UNDRAWN`; раздел; запись R.
- **Как проверить:** `just ci-lint`; тесты Node; движки `drawing/cipher/`; шаги 2 и 4 Ключа касаниями; `just look --kind=cipher`, обе темы, оба положения, `--phone`; `docs-check-repo`.
- **Разделы:** раздел T289; `.claude/rules/engines.md`, `release.md`.

#### T291. `cipher`: ручки, показы и урок `ciphers` на тестовом хосте

- **Цель:** ИИ заполняет слоты и показывает знаки в ключе; урок на тестовом хосте.
- **Сделать:** `kinds/cipher/cipher.handles.json`, `drawing/cipher/handles.ts`: `fill`, `choose`, `suppose`, `show_lookup`, `show_answer`; «Hints» — `highlight`; урок в `template/cipher.engines.test.ts`: этапы брифа, кроме Узнай; раздел; запись R.
- **Как проверить:** `just ci-lint`; `drawing/cipher/handles.test.ts`, `kinds/cipher/kind.test.ts`, `scripts/show-imports.test.ts`; урок и движки `drawing/cipher/`; `docs-check-repo`.
- **Мой шаг:** урок в `just author` — и на телефоне.
- **Разделы:** бриф; разделы T287, T290; `.claude/rules/template.md`.

#### T118. Итог эпика: документы, карточка, пробный выпуск

- **Цель:** E6 собран: документы сходятся, выпуск со всеми видами собирается.
- **Сделать:** docs/architecture.md — инвентарь видов и что осталось решать; что меняет карточку `widgets` spec — строки «В реестр spec»; README; `just release-files` — бандлы всех видов и пакет; сводка автору.
- **Как проверить:** `just ci`; `docs-check-repo`; файлы выпуска собираются.
- **Разделы:** docs/architecture.md 1, 2, инвентарь; `.claude/rules/release.md`.
