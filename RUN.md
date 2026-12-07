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
| [ ] | T205 | `cells`: ручки, показы и урок `pieces` на тестовом хосте | Claude | да | T202, T204 |
| [x] | T206 | `cells` в слое: `lay_on` части листа и сцены урока `cutting` | Claude | да | T203 |
| [ ] | T207 | `cells`: панель `cutting` — варианты разрезов, разрез касанием, буквы частей, движки | Claude | да | T199, T204, T206 |
| [ ] | T208 | `cells`: ручки, показы и урок `cutting` на тестовом хосте | Claude | да | T205, T207 |
| [x] | T209 | `cells` в слое: поворот на четверти, зеркало сцены — урок `mirror-and-turn` | Claude | да | T194 |
| [ ] | T210 | `cells`: панель `mirror-and-turn` — карточка, зеркало, ⟳, варианты-карточки, дыра-звезда, движки | Claude | да | T207, T209 |
| [ ] | T211 | `cells`: ручки, показы и урок `mirror-and-turn` на тестовом хосте | Claude | да | T208, T210 |
| [ ] | T212 | `cells`: панель квадрата — «?», рамки сумм, коробка, `fill` и `candidates` касанием, движки | Claude | да | T197, T199 |
| [ ] | T213 | `cells`: ручки, показы и урок `rows-and-columns` на тестовом хосте | Claude | да | T198, T212 |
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
| [ ] | T222 | `dots`: панель линий — части с `outline`, касание, телефон, бандл, движки | Claude | да | T221 |
| [ ] | T223 | `dots`: панель резинок — колышки, резинки, что кладёт `check`, телефон, движки | Claude | да | T222 |
| [ ] | T224 | `dots`: ручки, показы и урок `figure-counting` на тестовом хосте | Claude | да | T223 |
| [x] | T225 | `dots` в слое: числа ряда `tally` (В45); замер чтения сцены (Д52) | Claude | да | T193 |
| [ ] | T226 | `dots`: панель палочек — пустые места, клетки, `lay` касанием, числа ряда, телефон, движки | Claude | да | T223, T225 |
| [ ] | T227 | Панель одного SVG: выбранная часть, нажатие и контур фокуса — Д60, Д56, Д58 | Claude | да | T215 |
| [ ] | T228 | `dots`: панель цифр — `move` двумя касаниями, коробка сумм, телефон, движки | Claude | да | T226, T227 |
| [ ] | T229 | `dots`: ручки, показы и урок `matchsticks` на тестовом хосте | Claude | да | T224, T228 |
| [x] | T216 | `cycle` в слое: циферблат, `choose`, цели `read` и `which` — урок `clocks` | Claude | да | T140 |
| [x] | T217 | `cycle` в слое: `hop`, цели `later` и `earlier` — Ключ и Развилка `clocks` | Claude | да | T216 |
| [x] | T218 | `cycle` в слое: цели `how-long` и `next` | Claude | да | T217 |
| [x] | T219 | `cycle` в слое: колесо дней, цели `after` и `before` — урок `calendar` | Claude | да | T217 |
| [x] | T220 | `cycle` в слое: страница месяца и полоса, цели `weekday` и `date-after`; таблица тем | Claude | да | T218, T219 |
| [ ] | T230 | `cycle`: рисунок циферблата — часы в рядах, лицо, стрелки, «?», рамки частей, место кнопок, след прыжков | Claude | да | T220, T215 |
| [ ] | T231 | `cycle`: панель циферблата — `choose` касанием, кнопки `hop`, ход стрелок, телефон, бандл, движки | Claude | да | T227, T230 |
| [ ] | T232 | `cycle`: ручки, показы и урок `clocks` на тестовом хосте | Claude | да | T231 |
| [ ] | T233 | `cycle`: рисунок колеса дней — дни, листки, колышек, кнопки, кольца номеров, полоса счёта | Claude | да | T230 |
| [ ] | T234 | `cycle`: панель колеса — `choose` дня, `hop` и «+7», ход колышка, телефон, движки | Claude | да | T231, T233 |
| [ ] | T235 | `cycle`: звезда и конверт в наборе картинок — Д64 | Claude | да | T220 |
| [ ] | T236 | `cycle`: рисунок страницы месяца и полосы дат — сетка, заголовки, метки, кляксы, «?», колышек | Claude | да | T233, T235 |
| [ ] | T237 | `cycle`: панель страницы и полосы — `hop` по датам, «+7» рядом ниже, телефон, движки | Claude | да | T234, T236 |
| [ ] | T238 | `cycle`: ручки, показы и урок `calendar` на тестовом хосте | Claude | да | T232, T237 |
| [ ] | T107 | `bars` в слое: головы и ноги, пары — темы `legs-and-ears`, `compare-groups` | Claude | да | T79 |
| [ ] | T108 | `bars`: рисунок, бандл, ручки, тестовый хост | Claude | да | T107, T140, T215 |
| [ ] | T109 | `tree` в слое: выбор по шагам — темы `coins`, `enumeration` | Claude | да | T79 |
| [ ] | T110 | `tree`: рисунок, бандл, ручки, тестовый хост | Claude | да | T109, T140, T215 |
| [ ] | T111 | Ядро игр и противника | Claude | да | T79 |
| [ ] | T112 | `boxes` в слое: вещи по коробкам, мешок противника — тема `sure-to-get` | Claude | да | T111 |
| [ ] | T113 | `boxes`: рисунок, бандл, ручки, тестовый хост | Claude | да | T112, T140, T215 |
| [ ] | T114 | `sums`, числовая фигура, в слое — тема `number-puzzles` | Claude | да | T140 |
| [ ] | T115 | `sums`: рисунок, бандл, ручки, тестовый хост | Claude | да | T114, T140, T215 |
| [ ] | T116 | `cipher`, ключ шифра, в слое — тема `ciphers` | Claude | да | T140 |
| [ ] | T117 | `cipher`: рисунок, бандл, ручки, тестовый хост | Claude | да | T116, T140, T215 |
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117, T119–T238 |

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

#### T205. `cells`: ручки, показы и урок `pieces` на тестовом хосте

- **Цель:** ИИ кладёт и показывает фигуру, урок `pieces` — на тестовом хосте.
- **Сделать:** `polyomino_lay` и `polyomino_lift` на плоской панели, ручки `lay_on` и выбора фигуры; показы `show_answer`, `show_cover` — «The solver's showings»; `highlight` фигуры набора; тестовый хост, как T198; раздел; запись R.
- **Как проверить:** как T198.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `pieces`; раздел T202; `.claude/rules/template.md`.
- **Выяснилось при планировании (решено исполнителем; запись R168):** ручка `lay_on {piece, on}` — только форма фигуры (часть листа — T208, Д67); решатель отвечает при наложенной фигуре как без неё (`showing: true`, Д57); `show_answer` обводит фигуры ключа вокруг слота, `show_cover {piece?}` кладёт фигуру бледно на дыру, не меняя состояния; шаг урока отпускает выбранную фигуру (Д60), части говорят показы (Д62). Схема вида не меняется.
- **Сделано (2026-12-07):** ручки `lay_on`, `show_cover`, `show_answer` фигур, урок `pieces` на тестовом хосте (`template/cells-pieces.engines.test.ts`); ветка `e6`; проверено `just ci-lint`, тестами Node, тестами задачи в трёх движках, `docs-check-repo` — полный `just ci` идёт на `e6` после слияния.

#### T207. `cells`: панель `cutting` — варианты разрезов, разрез касанием, буквы частей, движки

- **Цель:** сцены `cutting` рисуются и играются касанием на плоской панели в трёх движках.
- **Сделать:** по брифу, «The widget», «The parts», «Moves», «The phone», пункты 2–4: вариант — малая копия листа с разрезом, частями тоном, вещами и буквой, часть `option-<id>`, касание выбирает; разрез на листе — щель, касание у стороны режет, стороны — части; буква части — вещь в клетке; стены и дыры листа; `lay_on` части; варианты разрезов уходят из `UNDRAWN_SCENE` (Д50); тесты в Node, движки, выборка; раздел; запись R.
- **Как проверить:** как T197.
- **Разделы:** бриф `cutting`; раздел T204; R35; Д37, Д50; `.claude/rules/drawing.md`, `engines.md`.

#### T208. `cells`: ручки, показы и урок `cutting` на тестовом хосте

- **Цель:** ИИ режет и показывает части, урок `cutting` — на тестовом хосте.
- **Сделать:** `cut` на плоской панели, `lay_on` части, выбор варианта; показы `show_parts`, `show_answer` — «The solver's showings», без счёта; `highlight` варианта и буквы; тестовый хост, как T198; раздел; запись R.
- **Как проверить:** как T198.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `cutting`; раздел T205; `.claude/rules/template.md`.

#### T210. `cells`: панель `mirror-and-turn` — карточка, зеркало, ⟳, варианты-карточки, дыра-звезда, движки

- **Цель:** сцены `mirror-and-turn` рисуются и играются касанием на плоской панели в трёх движках.
- **Сделать:** по брифу, «The widget», «The parts», «Moves», «The phone», пункты 3, 4, 8: карточка с цветами, точкой и знаком, как лежит по состоянию; зеркало; ⟳; поворот и переворот за время хода фигуры; варианты — малые карточки с буквой, `option-<id>`, касание выбирает; дыры-фигуры на раскрытом листе и на вариантах `mirror-and-turn-fold-star-hole`; `card` и знаки уходят из `UNDRAWN`; тесты в Node, движки, выборка; раздел; запись R; Д47, Д51.
- **Решить при планировании:** лист `fold-star-hole` — бумага на столе или на плоской панели.
- **Как проверить:** как T197.
- **Разделы:** бриф `mirror-and-turn`; раздел T207; R115, R132; Д47, Д51; `.claude/rules/drawing.md`, `engines.md`.

#### T211. `cells`: ручки, показы и урок `mirror-and-turn` на тестовом хосте

- **Цель:** ИИ поворачивает и отражает карточку, урок `mirror-and-turn` — на тестовом хосте.
- **Сделать:** ручки поворота и зеркала — по ходам T209, выбор варианта; показы `show_answer`, `show_result` — «The solver's showings»; `highlight` клетки, точки, картинки, зеркала и ⟳; тестовый хост, как T198; раздел; запись R; Д47.
- **Как проверить:** как T198.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `mirror-and-turn`; раздел T208; Д47; `.claude/rules/template.md`.

#### T212. `cells`: панель квадрата — «?», рамки сумм, коробка, `fill` и `candidates` касанием, движки

- **Цель:** квадрат `rows-and-columns` рисуется и играется касанием на плоской панели в трёх движках.
- **Сделать:** по брифу, «The widget», «The parts», «Moves», «The fork's move», «The phone»: «?», рамка суммы, цифры — карточки чисел; коробка Пипа под квадратом, как коробка стрелок; касание клетки, потом вещи коробки — `fill`; `candidates` — вещь бледно или оставшиеся мелко; пересечение — `choose`; `fill`, `candidates`, `asked`, `frames` уходят из списков `UNDRAWN`; тесты в Node, движки, выборка; раздел; запись R; Д54.
- **Как проверить:** как T197; сцены `riddle`, `key`, `fork`.
- **Разделы:** бриф `rows-and-columns`; docs/architecture.md 3.66; разделы T196, T197; R137; Д54; В40; `.claude/rules/drawing.md`, `engines.md`.

#### T213. `cells`: ручки, показы и урок `rows-and-columns` на тестовом хосте

- **Цель:** ИИ заполняет квадрат и показывает вывод, урок `rows-and-columns` — на тестовом хосте.
- **Сделать:** ручки `fill`, `candidates`; показы `show_lines`, `show_candidates`, `show_answer` — свои у вида, из свидетеля `latin` и `leftAt` (Д54), «The solver's showings»; `highlight` клетки и ряда клеток; тестовый хост, как T198; раздел; запись R; В40 — что остаётся spec.
- **Как проверить:** как T198.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `rows-and-columns`; docs/architecture.md 3.66; раздел T198; R137; Д54; В40; `.claude/rules/template.md`.

#### T222. `dots`: панель линий — части с `outline`, касание, телефон, бандл, движки

- **Цель:** сцены линий и бумаги в клетку рисуются и играются касанием в бандле `dots`, в трёх движках.
- **Сделать:** `dotsDrawing.ts` на `PanelDrawing`, `widget.ts`, `main.ts`, `style.css` — контур фокуса снят и с `svg:focus` (Д58 не повторять); касания: кусок — `pick`, число — `choose`, пустая копия — `keep`, копия — `drop`; отказы — на полосе; курсор клавиш; части с `outline`; телефон; бандл в выпуске; `sample.ts`: сцены резинок, палочек и цифр — в `UNDRAWN_SCENE`, ходы без ручки — в `UNHANDLED`, до своих задач; движки, доли векторов по весу; общее с другими панелями — в `drawing/panel.ts` и `drawing/play.engines.ts`; раздел; запись R.
- **Как проверить:** `just ci-lint`; `just build`, `scripts/bundle.test.ts`, `scripts/release.test.ts`; тесты в Node; файлы движков `drawing/dots/` и `template/engines.test.ts` в трёх движках: каждый вектор линий и бумаги касанием до его состояния, цель касания 24 CSS px и больше; `just look` в обеих темах и на `--phone` — `dots-lesson-riddle`, `dots-lesson-key-copies`, `figure-counting-two-lines-cross`; `docs-check-repo`.
- **Разделы:** бриф `figure-counting`; раздел T221; R116, R142, R144, R155; Д58; `.claude/rules/drawing.md`, `engines.md`.

#### T223. `dots`: панель резинок — колышки, резинки, что кладёт `check`, телефон, движки

- **Цель:** сцены резинок на колышках и на точечной бумаге рисуются и играются в трёх движках.
- **Сделать:** по брифу `figure-counting`, «The widget», «The parts», «The fork's move», «The phone»: колышки или точки по `look`, резинки цветом, части `band-<id>` с `outline` и стороны `band-<id>:<n>`; что кладёт `check` — по `checks` слоя: длины сторон, квадрат в прямом углу, кольцо на том, что ломает квадрат; вариант Развилки — по `view`, в долях — `byHandle`; коробка и `choose`; сцены резинок уходят из `UNDRAWN_SCENE`; тесты в Node, движки, выборка; раздел; запись R.
- **Решить при планировании:** делает ли касание резинки ход `check` — слой оставил это рисунку; шаги наклонной стороны, «1 across, 1 down», — знаками и числами или словами `text.ts`: панель не знает языка урока.
- **Как проверить:** как T222; сцены `dots-lesson-fork` — каждый вариант, `figure-counting-bands-leaning-squares`.
- **Разделы:** бриф `figure-counting`; docs/architecture.md 3.67; раздел T222; R138; В41; `.claude/rules/drawing.md`, `engines.md`.

#### T224. `dots`: ручки, показы и урок `figure-counting` на тестовом хосте

- **Цель:** ИИ играет и показывает счёт фигур, урок `figure-counting` — на тестовом хосте.
- **Сделать:** `dots.handles.json` и `drawing/dots/handles.ts`: ходы `pick`, `keep`, `drop`, `check`, `choose`; показы `show_figures {size}` и `show_answer` — «The solver's showings», из свидетеля ключа, на `ShowingPanelDrawing`; тест файла ручек держит, что нет показа расстояния, исхода хода и лучшего пути (Д53 — закрыть); часть под показом говорит показ (Д62 не повторять); `highlight` частей подсказок, «Hints»; ходы уходят из `UNHANDLED`; урок в `template/dots.engines.test.ts` на `scenarios`: Загадка `dots-lesson-riddle`, Ключ с копиями шага 4 касанием до состояния брифа, Развилка `dots-lesson-fork` по `view`, Сам `figure-counting-house-wall-line`, Шкатулка; раздел; запись R.
- **Решить при планировании:** класс ручки каждого хода; что показы кладут на сцене без копий, без коробки и на резинках.
- **Как проверить:** `just ci-lint`; `drawing/dots/handles.test.ts` — каждый вектор через ручки, права режимов; `template/dots.engines.test.ts` и `drawing/dots/engines.test.ts` в трёх движках; `docs-check-repo`.
- **Мой шаг:** пройти урок на странице автора, `just author 8040 dots`, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `figure-counting`; docs/architecture.md 3.7, 3.64, 3.80; разделы T222, T223; R135, R158; Д53, Д62; В39; `.claude/rules/template.md`.

#### T226. `dots`: панель палочек — пустые места, клетки, `lay` касанием, числа ряда, телефон, движки

- **Цель:** сцены палочек на решётке рисуются и играются касанием в трёх движках.
- **Сделать:** по брифу `matchsticks`, «The widget», «The parts», «Moves», «The tally», «The phone»: палочки с головкой, пустые места пунктиром, без точек; части — палочка и место по имени, рамка — полоса, и клетка `cell-<x>.<y>`, рамка внутрь; касание в двух полосах — ближней палочке; касание пустого места — `lay`; числа ряда — по `tallyAt`, не части; коробка и `choose`; сцены палочек уходят из `UNDRAWN_SCENE`; тесты в Node, движки, выборка; раздел; запись R.
- **Решить при планировании:** решётка шире, чем телефон кладёт с целью 24 CSS px, — до 13 точек в ряд: мельче и без `lay`, как кусок без `pick`, или иначе.
- **Как проверить:** как T222; сцены `matchsticks-lesson-riddle`, `matchsticks-lesson-key`, `matchsticks-lesson-key-notebook` — шаг 4 с числами, `matchsticks-parking-row-six`.
- **Разделы:** бриф `matchsticks`; docs/architecture.md 3.71; разделы T222, T225; R145; `.claude/rules/drawing.md`, `engines.md`.

#### T227. Панель одного SVG: выбранная часть, нажатие и контур фокуса — Д60, Д56, Д58

- **Цель:** выбранную часть и нажатие держит `PanelDrawing`; ошибок, которых у `logic` уже нет, нет и у других панелей.
- **Сделать:** по строкам долга. Д60: выбранная часть, её касание и шаг урока, что её отпускает, — в `drawing/panelDrawing.ts`, попадание — в `drawing/panel.ts`; пять панелей — на них, обе ошибки — тестом в движках у каждой; `flat.engines.test.ts` — на общие шаги `drawing/play.engines.ts`; `spec` шести видов — через `specIn`. Д56: нажатие главной кнопкой, отмена своего указателя, уход с панели. Д58: `svg:focus` в видах и `focusOutline` после клика. Закрытые строки — удалить; запись о `PanelDrawing` переписать на месте.
- **Решить при планировании:** одно ли это ревью; если нет — Д56 и Д58 уходят задачей со свободным номером (правило 11), T228 ждёт только Д60.
- **Как проверить:** `just ci-lint`; тесты в Node `drawing/`; `engines.test.ts` панелей и `flat.engines.test.ts` в трёх движках; `docs-check-repo`.
- **Разделы:** Д56, Д58, Д60; R144; `.claude/rules/drawing.md`, `engines.md`. Правит `drawing/cells/flatDrawing.ts` — не рядом с задачей панели `cells`.

#### T228. `dots`: панель цифр — `move` двумя касаниями, коробка сумм, телефон, движки

- **Цель:** число и сумма из палочек рисуются и играются касанием в трёх движках.
- **Сделать:** по брифу `matchsticks`, «The widget», «The parts», «Moves», «The phone»: символы `s<n>` и места `s<n>:<имя>` по `symbolsAt` и `layoutAt` слоя; касание палочки поднимает её, пустые места её числа — пунктиром, касание места — `move`, касание поднятой кладёт её назад без хода; поднятая палочка — выбранная часть `PanelDrawing`; коробка чисел или сумм; Д65 — закрыть: текст в 6–8 символов измерить на 390 CSS px, предел `maxSymbols` — по тому, что панель кладёт с целью 24 px, или длинный текст мельче, где сцена не играет палочек; сцены цифр уходят из `UNDRAWN_SCENE`; тесты в Node, движки, выборка; раздел; запись R.
- **Решить при планировании:** `lay` на тексте — касанием или только вариантом Развилки и ручкой; кольца вариантов Развилки — рисунок состояния или подсветка урока, как кольцо резинки; сумма в коробке — шрифтом или палочками; ниже ли `maxSymbols` и как тогда меняется схема.
- **Как проверить:** как T222; сцены `matchsticks-lesson-fork`, `matchsticks-lesson-fork-five`, `matchsticks-two-plus-five-fix`; замер Д65 — строкой `docs/measurements.md`.
- **Разделы:** бриф `matchsticks`; docs/architecture.md 3.84; разделы T226, T227; R162; Д65; В56; `.claude/rules/drawing.md`, `engines.md`.

#### T229. `dots`: ручки, показы и урок `matchsticks` на тестовом хосте

- **Цель:** ИИ кладёт и двигает палочки и показывает решение, урок `matchsticks` — на тестовом хосте.
- **Сделать:** ручки `lay {at}` и `move {from, to}`; показы `show_shared`, `show_squares`, `show_move`, `show_answer` — «The solver's showings», из свидетелей ключей; тест файла ручек из T224 держит и их; `reach` без доказательства за пределом работы (Д66) — показ отказан, не пуст; часть под показом говорит показ (Д62); `highlight` частей подсказок, «Hints»; ходы уходят из `UNHANDLED`; урок в `template/dots-matchsticks.engines.test.ts`: Загадка `matchsticks-lesson-riddle`, Ключ `matchsticks-lesson-key`, шаг 4 — `matchsticks-lesson-key-notebook` касанием до `laid` брифа, с числами ряда, Развилка `matchsticks-lesson-fork` по `view` и `matchsticks-lesson-fork-five` — одна палочка до состояния брифа, Сам `matchsticks-row-of-four-shared-gone`, Шкатулка; раздел; запись R.
- **Решить при планировании:** на каких сценах показ отказан — `show_shared` и `show_squares` на тексте, `show_move` на решётке.
- **Как проверить:** как T224, с `template/dots-matchsticks.engines.test.ts`.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа и обе части Развилки — и на телефоне.
- **Разделы:** бриф `matchsticks`; docs/architecture.md 3.71, 3.84; разделы T224, T226, T228; Д53, Д62, Д66; В45, В56; `.claude/rules/template.md`.

#### T230. `cycle`: рисунок циферблата — часы в рядах, лицо, стрелки, «?», рамки частей, место кнопок, след прыжков

- **Дробление T106 (2026-12-07):** по брифам `clocks` и `calendar` на spec v0.29.0, как `dots`: рисунок без DOM, панель с бандлом и движками, ручки и урок — циферблат (T230–T232), колесо (T233, T234), страница и полоса (T236, T237), урок `calendar` (T238); звезда и конверт, Д64 (T235), — до страницы. Панель ждёт T227, чтобы не повторить Д56, Д58 и Д60; ход стрелок и колышка — общий, Д61. Д63 не строим. Новое — разделами в конце docs/architecture.md; `drawing.md` (5,5 из 6 КБ) и `template.md` (4,7) не растить; RUN.md — 83 из 96 КБ, убывает с архивом.
- **Цель:** циферблат раскладывается и рисуется без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу `clocks`, «The widget», «The parts», «The clocks keep their layout», «The phone»: `drawing/cycle/` — часы по `rows`, большие и ряды до пяти; лица `numbers`, `quarters`, `ticks`, своё лицо часов; обод, стрелки, «?», `swapped`, подпись; рамки: часы, час, промежуток — повёрнутый `outline`, как у кольца `line`, общим расчётом с `drawing/line/layout.ts`, — стрелки, кнопки; место кнопок с первого шага; след по `hops` — старт бледно, номера прыжков у обода; тесты в Node — каждый вектор циферблата, рамки не пересекаются, цель касания; раздел; запись R.
- **Решить при планировании:** место кнопок на шагах 1–3 Ключа — член сцены, как `notebook` `line`, или кнопки, скрытые до шага 4; пять часов в ряд и четыре ряда на телефоне; рамки на малых часах выбора.
- **Как проверить:** `just ci-lint`; тесты в Node `drawing/cycle/`; `docs-check-repo`.
- **Разделы:** бриф `clocks`; docs/architecture.md 3.75, 3.77, 3.81; R152, R154, R159; В48, В50, В54; `.claude/rules/drawing.md`.

#### T231. `cycle`: панель циферблата — `choose` касанием, кнопки `hop`, ход стрелок, телефон, бандл, движки

- **Цель:** циферблат рисуется и играется касанием в бандле `cycle`, в трёх движках.
- **Сделать:** по брифу `clocks`, «Moves», «Motion»: `cycleDrawing.ts` на `PanelDrawing` после T227, `widget.ts`, `main.ts`, `style.css`; касание часов выбора — `choose`; «◀ 1», «1 ▶» — `hop`; отказы — на полосе; курсор клавиш; части с `outline`; ход 420 мс — общий в `drawing/panelDrawing.ts`, рамка — где встанет, `settled()` в конце, при reduced motion — сразу; Д61 переписать, `drawing/cells/` не трогать; телефон; бандл в выпуске; `sample.ts`: колесо, страница и полоса — в `UNDRAWN_SCENE`, ходы — в `UNHANDLED`, до своих задач; движки, доли векторов; раздел; запись R.
- **Как проверить:** `just ci-lint`; `just build`, `scripts/bundle.test.ts`, `scripts/release.test.ts`; тесты в Node; файлы движков `drawing/cycle/` и `template/engines.test.ts` в трёх движках — каждый вектор циферблата касанием до состояния, цель 24 CSS px, ход; `just look` в обеих темах и на `--phone` — `cycle-lesson-riddle`, `cycle-lesson-key`, `clocks-train-set-off-ticks`, `clocks-lamb-feeds-row`; `docs-check-repo`.
- **Разделы:** бриф `clocks`; раздел T230; R144; Д56, Д58, Д60, Д61; `.claude/rules/drawing.md`, `engines.md`.

#### T232. `cycle`: ручки, показы и урок `clocks` на тестовом хосте

- **Цель:** ИИ крутит и выбирает часы и показывает решение, урок `clocks` — на тестовом хосте.
- **Сделать:** `kinds/cycle/cycle.handles.json`, `drawing/cycle/handles.ts` через `specIn`: ходы `hop {clock, by}`, `choose {clock}`; показы `show_best_path` и `show_answer` — «The solver's showings», по свидетелю, на `ShowingPanelDrawing`; часть под показом говорит показ (Д62); `highlight` частей «Hints»; урок в `template/cycle-clocks.engines.test.ts` на `scenarios`: Загадка `cycle-lesson-riddle`, Ключ `cycle-lesson-key` — шаг 4 касанием до `{"hops": {"A": 4}, "chosen": null}`, Развилка `cycle-lesson-fork` по `view`, Сам `clocks-seeds-water-later`, Шкатулка; раздел; запись R.
- **Решить при планировании:** класс ручки каждого хода; одна ручка `hop` на все режимы или своя у режима — T238 только расширяет; что кладут показы на `read`, `which`, `how-long`, `next`.
- **Как проверить:** `just ci-lint`; `drawing/cycle/handles.test.ts` — каждый вектор через ручки, права режимов; `template/cycle-clocks.engines.test.ts` и файлы движков `drawing/cycle/` в трёх движках; `docs-check-repo`.
- **Мой шаг:** пройти урок на странице автора, `just author 8040 cycle`, шаг 4 Ключа и Развилку — и на телефоне.
- **Разделы:** бриф `clocks`; разделы T230, T231; R154, R159; Д60, Д62; В50, В54; `.claude/rules/template.md`.

#### T233. `cycle`: рисунок колеса дней — дни, листки, колышек, кнопки, кольца номеров, полоса счёта

- **Цель:** колесо дней раскладывается и рисуется без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу `calendar`, «The widget», «The parts», «The wheel keeps its layout», «The phone»: семь дней по кругу, листки с тегом и датой, колышек, кнопки; промежуток — общим кодом T230; номера прыжков от `today` — круг за кругом дальше от колеса; полоса счёта `count-<n>`; даты при `dates`; место кнопок и полосы — как решит T230; тесты в Node — каждый вектор колеса; раздел; запись R.
- **Решить при планировании:** третий круг — до 20 прыжков; номера и полоса при прыжках назад.
- **Как проверить:** как T230.
- **Разделы:** бриф `calendar`; docs/architecture.md 3.79; раздел T230; R157; В52; `.claude/rules/drawing.md`.

#### T234. `cycle`: панель колеса — `choose` дня, `hop` и «+7», ход колышка, телефон, движки

- **Цель:** колесо дней рисуется и играется касанием в бандле `cycle`, в трёх движках.
- **Сделать:** по брифу `calendar`, «Moves», «Motion»: касание дня — `choose`; «−1», «+1», «+7» — `hop`; колышек — по дуге, «+7» — круг одним ходом, на общем ходе T231; сцены колеса уходят из `UNDRAWN_SCENE`; тесты в Node, движки; раздел; запись R.
- **Как проверить:** как T231; `cycle-wheel-key` — десять «+1» и «+7» с тремя «+1», `cycle-wheel-fork`, `calendar-trip-second-sheet`.
- **Разделы:** бриф `calendar`; разделы T231, T233; R157; `.claude/rules/drawing.md`, `engines.md`.

#### T235. `cycle`: звезда и конверт в наборе картинок — Д64

- **Цель:** звезда и конверт — картинки набора; векторы двух задач `calendar` метят ими даты.
- **Сделать:** по строке Д64, как T199: фигуры в `drawing/line/pictures.ts`, имена в `kinds/line/things.ts`, схемы, что берут набор, — малой версией; метки в двух векторах; Д64 — удалить; 3.83 — без «What waits».
- **Как проверить:** `just ci-lint`; тесты в Node `kinds/`, `drawing/line/`; `just build`, `scripts/package.test.ts`, `scripts/graphs.test.ts`; `docs-check-repo`.
- **Разделы:** Д64; docs/architecture.md 3.83; `.claude/rules/layer.md`.

#### T236. `cycle`: рисунок страницы месяца и полосы дат — сетка, заголовки, метки, кляксы, «?», колышек

- **Цель:** страница месяца и полоса дат раскладываются и рисуются без DOM — на iPad и на 390 CSS px.
- **Сделать:** по брифу `calendar`, «A month's page», «The phone»: столбцы под именами дней и «?», даты рядами недель, метки картинкой или цветом, кляксы, «?» даты, колышек и след по `hops`, кнопки; полоса — одним рядом на iPad, по семь на телефоне; тесты в Node — каждый вектор страницы и полосы; раздел; запись R.
- **Решить при планировании:** след прыжков на странице; место кнопок.
- **Как проверить:** как T230.
- **Разделы:** бриф `calendar`; docs/architecture.md 3.83; разделы T233, T235; R161; В55; `.claude/rules/drawing.md`.

#### T237. `cycle`: панель страницы и полосы — `hop` по датам, «+7» рядом ниже, телефон, движки

- **Цель:** страница и полоса рисуются и играются касанием в бандле `cycle`, в трёх движках.
- **Сделать:** по брифу `calendar`, «A month's page», «Motion»: «−1», «+1», «+7» — `hop`, на общем ходе T231; `choose` нет; сцены страницы и полосы уходят из `UNDRAWN_SCENE`; тесты в Node, движки; раздел; запись R.
- **Как проверить:** как T231; `calendar-fish-feed-one-row`, `calendar-hidden-names-twentieth`, `calendar-kite-fair-date`.
- **Разделы:** бриф `calendar`; разделы T234, T236; R161; `.claude/rules/drawing.md`, `engines.md`.

#### T238. `cycle`: ручки, показы и урок `calendar` на тестовом хосте

- **Цель:** ИИ водит колышек и показывает решение, урок `calendar` — на тестовом хосте.
- **Сделать:** ручки `hop {by}`, `choose {day}` — по форме T232; показы `show_best_path`, `show_answer` — «The solver's showings», на странице и заголовок столбца; Д62, «Hints» — как T232; урок в `template/cycle-calendar.engines.test.ts`: Загадка `cycle-wheel-riddle`, Ключ `cycle-wheel-key` — шаг 4 до `{"hops": 10, "chosen": null}` обоими путями, Развилка `cycle-wheel-fork` по `view`, Сам `calendar-play-twelve-days` и `calendar-fish-feed-one-row`, Шкатулка; раздел; запись R.
- **Решить при планировании:** что кладёт `show_best_path` на `weekday` и на сцене без колышка.
- **Как проверить:** как T232, с `template/cycle-calendar.engines.test.ts`.
- **Мой шаг:** пройти урок на странице автора, шаг 4 Ключа обоими путями и Развилку — и на телефоне.
- **Разделы:** бриф `calendar`; docs/architecture.md 3.79, 3.83; разделы T232, T234, T237; R157, R161; Д62; В52, В55; `.claude/rules/template.md`.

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
