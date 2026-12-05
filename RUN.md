# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.27.2: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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
| [ ] | T82 | Д29: ширина знаков `cards` на iPad и телефоне | я + Claude | — | T79 |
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
| [ ] | T91 | `line`: рисунок и ручки очереди, порядка и чередования | Claude | да | T88, T125, бриф |
| [ ] | T126 | `cells` в слое: вещи в клетках, ответ — вещь; место по ряду и столбцу, рядом, между, n-е с края | Claude | да | T81 |
| [ ] | T127 | `cells` в слое: счёт вещей и номер места с края; право и лево того, кто смотрит на нас | Claude | да | T126 |
| [ ] | T128 | `cells` в слое: полоса стрелок — фигура идёт по ней, рамка повтора; где она встанет | Claude | да | T126 |
| [ ] | T129 | `cells` в слое: варианты задачи — какая полоса ведёт к цели; комнаты с проходами и камни | Claude | да | T128 |
| [ ] | T130 | `cells` в слое: фигуры набора — какая закроет дыру, какие две закроют доску, сколько одинаковых | Claude | да | T129 |
| [ ] | T131 | `cells` в слое: части по линиям — сколько, самая большая, сколько соседей у части | Claude | да | T126 |
| [ ] | T132 | `cells` в слое: части одной формы — какой разрез верный, сколькими способами; фигура не как другие | Claude | да | T129, T131 |
| [ ] | T133 | `cells` в слое: четверти клетки — танграм и площади частей квадрата | Claude | да | T129 |
| [ ] | T134 | `cells` в слое: карточка — поворот и зеркало | Claude | да | T133 |
| [ ] | T135 | `cells` в слое: листы друг на друге — прозрачные карточки, стопка, сложенный и пробитый лист; таблицы `cells` | Claude | да | T130, T132, T134 |
| [ ] | T93 | `cells`: рисунок и ручки для уроков | Claude | да | T80, T135, бриф |
| [ ] | T94 | `cards` для уроков `count-objects` и `dominoes` | Claude | да | T79, бриф |
| [ ] | T136 | `balance` в слое: весы с вещами на чашах — какая вещь самая тяжёлая или лёгкая | Claude | да | T79 |
| [ ] | T137 | `balance` в слое: ровные весы — сколько одних вещей весят как другая; шар не как другие | Claude | да | T136 |
| [ ] | T138 | `balance` в слое: ряды фигур — фигура стоит за число, ряд — ровные весы | Claude | да | T137 |
| [ ] | T139 | `balance` в слое: фигура с обеих сторон ряда и сумма на «?»; таблицы `balance` | Claude | да | T138 |
| [ ] | T96 | `balance`: рисунок, бандл, ручки, тестовый хост | Claude | да | T139, бриф |
| [ ] | T97 | `solids` в слое: постройка из кубиков и её виды, развёртка и кубик — темы `views`, `cubes-and-dice` | Claude | да | T79 |
| [ ] | T98 | `solids`: рисунок, бандл, ручки, тестовый хост | Claude | да | T97, бриф |
| [ ] | T99 | `expr` в слое: карточки правил — тема `rules` | Claude | да | T79 |
| [ ] | T100 | `expr`: рисунок, бандл, ручки, тестовый хост | Claude | да | T99, бриф |
| [ ] | T101 | `logic` в слое: кто что имеет, ряды и столбцы — темы `who-has-what`, `rows-and-columns` | Claude | да | T121 |
| [ ] | T102 | `logic`: рисунок, бандл, ручки, тестовый хост | Claude | да | T101, бриф |
| [ ] | T103 | `dots` в слое: фигуры на рисунке и спички — темы `figure-counting`, `matchsticks` | Claude | да | T79 |
| [ ] | T104 | `dots`: рисунок, бандл, ручки, тестовый хост | Claude | да | T103, бриф |
| [ ] | T105 | `cycle` в слое: циферблат и календарь — темы `clocks`, `calendar` | Claude | да | T79 |
| [ ] | T106 | `cycle`: рисунок, бандл, ручки, тестовый хост | Claude | да | T105, бриф |
| [ ] | T107 | `bars` в слое: головы и ноги, пары — темы `legs-and-ears`, `compare-groups` | Claude | да | T79 |
| [ ] | T108 | `bars`: рисунок, бандл, ручки, тестовый хост | Claude | да | T107, бриф |
| [ ] | T109 | `tree` в слое: выбор по шагам — темы `coins`, `enumeration` | Claude | да | T79 |
| [ ] | T110 | `tree`: рисунок, бандл, ручки, тестовый хост | Claude | да | T109, бриф |
| [ ] | T111 | Ядро игр и противника | Claude | да | T79 |
| [ ] | T112 | `boxes` в слое: вещи по коробкам, мешок противника — тема `sure-to-get` | Claude | да | T111 |
| [ ] | T113 | `boxes`: рисунок, бандл, ручки, тестовый хост | Claude | да | T112, бриф |
| [ ] | T114 | Числовая фигура в слое — тема `number-puzzles` | Claude | да | В26 |
| [ ] | T115 | Числовая фигура: рисунок, бандл, ручки, тестовый хост | Claude | да | T114, бриф |
| [ ] | T116 | Ключ шифра в слое — тема `ciphers` | Claude | да | В26 |
| [ ] | T117 | Ключ шифра: рисунок, бандл, ручки, тестовый хост | Claude | да | T116, бриф |
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T125 |

**Почему такой порядок.** T79 первой: она ставит spec v0.27.2, на котором стоят бриф урока `patterns` и решение spec об уроке на листе. Долги T80–T82 не трогают `line` и идут рядом с частью `line`. Часть `line` для `patterns` (T83–T88) — первая, потому что урок `patterns` второй в списке E38 и у него единственного есть бриф. Её задачи разделены, как у видов E8 и E9: слой — правила, схема, решатель, векторы; рисунок — вещи, панель, касание, движки; ручки и тестовый хост — отдельно. Дальше части идут в порядке, который E38 spec даёт widgets: остаток `line`, `cells`, `cards`, затем новые виды по числу тем. Ядро ограничений нужно `ordering` и `logic`, поэтому оно стоит до них; ядро игр и противника — до `boxes`. Числовая фигура и ключ шифра — в конце: они ждут ответа spec на В26. Слой каждого вида строится сейчас, по эталонным задачам своих тем; его рисунок, части, ручки и тестовый хост ждут брифа урока на теге spec (в столбце «Зависит от» — «бриф»).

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

#### T82. Д29: ширина знаков `cards` на iPad и телефоне

- **Цель:** ширина знаков, по которой переносятся текст задачи и слова карточки, проверена на iPad и телефоне.
- **Сделать:** страница замера, как у measurements 7.1, — классы знаков `drawing/cards/picture.ts` в системных шрифтах устройства; Claude готовит её на странице автора; числа — новым подразделом measurements 8; класс, который на устройстве шире расчёта, поднять в `picture.ts` с тестом; строку Д29 удалить.
- **Мой шаг:** открыть страницу на iPad и телефоне, прислать числа или снимок.
- **Как проверить:** `just ci`; новый подраздел measurements 8 — числа трёх устройств против расчёта.
- **Разделы:** docs/architecture.md 3.16; measurements 7.1, 8.1; R59; Д29.
- **Выяснилось при планировании (решено исполнителем; запись R72):** классы знаков — один список `TYPE_CLASSES` в `picture.ts`, по нему считает `advance` и мерит страница; страница — один файл HTML из `scripts/type-page.ts` (`just type-page <file>`), меряет каждый знак в span документа и на canvas, при 100 px и при каждом кегле строк карточки (10, 11,5, 12, 15 px) — на этих кеглях уже в контейнере `✓` в Chromium (1,043) шире расчёта 1,04, а эмодзи в Firefox достигает 1,30, поэтому «others» поднят до 1,08 и знаки вне базовой плоскости до 1,34 (measurements 8.2); на устройство — с приватной страницы claude.ai, как в measurements 7.1: страница автора слушает только loopback контейнера, а открыть её в сеть — отвергнуто; `just author` отдаёт её и на `/type`; тест в трёх движках держит каждый класс в пределах расчёта.
- **Готово к шагу автора (2026-12-05):** страница готова, ветка `e6`; открыть на iPad, телефоне Android и iPhone приватную страницу https://claude.ai/artifact/X44gpgxNdqfkYPiKe6aSeB (или `just type-page <file>` и опубликовать файл; на ноутбуке — `just author 8040 cards`, http://localhost:8040/type); прислать с каждого устройства текст под таблицей или снимок страницы — ширину самого широкого знака каждого класса «Laid» и «Drawn» против «Reckoned», строку браузера и экрана; дальше — столбцы устройств в measurements 8.2, класс шире расчёта поднять в `picture.ts` с тестом, строку Д29 удалить. Проверено: `just ci`, `docs-check-repo`.

#### T91. `line`: рисунок и ручки очереди, порядка и чередования

- **Цель:** панель, части, ручки и сценарии тестового хоста для уроков `ordering` и `alternation` — по их брифам.
- **Сделать:** крупно, дробится при старте; перед ней — переход на тег spec с брифами.
- **Разделы:** брифы уроков; docs/architecture.md 3.14, 3.23–3.26; R52–R54, R78.

#### T126. `cells` в слое: вещи в клетках, ответ — вещь; место по ряду и столбцу, рядом, между, n-е с края

- **Цель:** `cells` держит вещи в клетках и доказывает ключи задач темы `positions`, где ответ — вещь на месте, названном по ряду и столбцу, по соседству, «между» или n-м с края.
- **Сделать:**
  - вещи в клетках — член листа: картинка с именем, где оно есть, буква клетки; ответ — вещь: ключ — часть вещи, как часть коробки `line` (`["box-bus"]`);
  - цель «какая вещь»: ряд и столбец, сразу слева, справа, выше, ниже, между двумя вещами, n-я слева или справа, два отношения подряд («just above the teddy, then just right»);
  - векторы — 10 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `positions-…`: клетки `fruit-box-top-middle`, `picnic-between`, `stickers-between-column`, `toy-box-up-right`, `veg-bed-row-two`, `windows-below-owl`; ряды `fruit-shelf-left`, `farm-third-right`, `sea-sixth-right`, `washing-third-left`; отказы;
  - docs/architecture.md — новый раздел в конце (вещи в клетках) с таблицей тем 1 класса `cells`, пять тем: не в 3.9 (14,3 КБ; таблица и строки следующих задач подвели бы его к четырём пятым лимита); запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.3 («The form of a key»), 3.9, 3.18; R09, R56, R67; В26.
- **Решить при планировании:**
  - ряды `positions` (13 из 21): лист 1×N `cells` — урок на одном виде, как ставит E38 spec, — или `line` с вещами и счётом с краёв, как читает В26; рекомендация — 1×N; если `line` — ряды уходят в таблицу тем `line` и T91;
  - картинки: общий с `line` список (`kinds/line/things.ts`) или свой; рекомендация — общий: один рисунок;
  - ответ: ход выбора клетки (как `choose`) и цель-отношение или ключ со сцены без поиска, как у `pattern`; рекомендация — выбор клетки: граф даёт подсказку.
- **Дробление T92 (2026-12-05):** 102 задачи пяти тем разделены по тому, на чём стоит ответ, по 7–14 векторов, как T122–T124: вещи в клетках (T126); счёт и сторона того, кто смотрит на нас (T127); полоса стрелок (T128); варианты задачи «какой из A–E» и лабиринт (T129); фигуры набора (T130); части по линиям (T131); части одной формы (T132); четверти клетки (T133); поворот и зеркало карточки (T134); листы друг на друге и сведение таблиц (T135). Вещи — первыми: на них стоят буквы клеток, камни, клубника в частях; варианты — до фигур, разрезов, карточек и листов. T93 зависит от T135.
- **Выяснилось при планировании (решено исполнителем; запись R79):**
  - ряды `positions` — лист 1×N `cells`: урок темы на одном виде; «n-я с края» и «сразу слева» в ряду — формы той же цели, что в сетке, а не счёт мест `line`; В26 поправлена;
  - картинки — общий с `line` вид вещи: `readLook` и `lookForms` из `kinds/line/things.ts` с набором картинок вида; `cells` добавляет букву клетки и картинки сверх набора `line` (`morePictures`, ~60: фрукты, еда, наклейки, игрушки, овощи, животные, одежда). Нарисовать их сейчас значило бы рисовать до брифа урока, а набор `line` держит только нарисованное; поэтому до рисунка (T93) у `cells` набор шире, затем `line` берёт его — Д37;
  - ответ — ход `choose {cell}`: состояние хранит клетку (касание — по месту; одна вещь может лежать в двух клетках), граф — звезда, подсказка ведёт к клетке ответа; ключ — часть вещи `["thing-<id>"]`, со сцены без поиска (`parts`), поэтому стоит и на листе только для просмотра; цель `thing_at` — одна из четырёх форм: `cell`, `from`+`go` (1–4 шага), `between` (через одну клетку в ряду или столбце), `nth`+`end` (лист в один ряд или столбец, считаются вещи, пустые клетки и дыры — нет);
  - рисунок вещей и касания ждёт брифа: `UNDRAWN`/`UNDRAWN_MEMBERS` в `drawing/cells/sample.ts`, как у `line`; схема `cells` — 3.6.
- **Сделано (2026-12-05):** вещи в клетках (`things`, `holds`), касание `choose`, цель `thing_at` с ключом-частью вещи, схема 3.6, 10 векторов задач `positions` и 5 своих, раздел 3.27 с таблицей тем `cells`, R79, Д37; ветка `e6`; проверено: `just ci` — зелёный, кроме тестов движков `line` по таймауту при нагрузке хоста ~58, отдельно зелёные; `docs-check-repo`; `/code-review high` — четыре замечания исправлены (`uniqueItems` у `between`, лишние ошибки чтения вещей, путь, что кончается на своей вещи).

#### T127. `cells` в слое: счёт вещей и номер места с края; право и лево того, кто смотрит на нас

- **Цель:** `cells` доказывает ключи задач `positions`, где ответ — число вещей, номер места с края или сосед со стороны того, кто смотрит на нас.
- **Сделать:**
  - счёт вещей между двумя, слева от вещи, выше в её столбце, пустые не в счёт; номер места слева или справа — ключ число;
  - «справа от Лены», что смотрит на нас, — наша левая; ключ — вещь (T126);
  - векторы — 8 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `positions-…`: `birds-between-owl-hen`, `slide-left-of-panda`, `cupboard-above-crown`, `row-hedgehog-from-right`, `rug-tractor-place`, `children-face-lena`, `song-mo-right-hand`, `stage-zuri-left`; отказы;
  - раздел T126 — не больше 1 КБ прироста; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** раздел T126; R26, R27.
- **Решить при планировании:**
  - «смотрит на нас»: член вещи (`"faces": "us"`) или параметр цели; рекомендация — член вещи: его же покажет рисунок;
  - счёт: ученик отмечает вещи, цель-счёт на ядре перебора, как `cells_beside`, или число со сцены; рекомендация — отметки: так велит решение задачи.

#### T128. `cells` в слое: полоса стрелок — фигура идёт по ней, рамка повтора; где она встанет

- **Цель:** `cells` доказывает ключи задач, где фигура идёт по полосе стрелок, — `paths` и ходы `positions`, — и ученик проигрывает полосу на листе.
- **Сделать:**
  - полоса — член сцены: стрелки и рамка «повтори n раз»; ход — следующая стрелка, фигура шагает; за край листа — отказ;
  - цель — где фигура встанет; ключ — вещь или буква клетки (T126);
  - векторы — 9 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)): `paths-…` `bee-flower-strip`, `crab-eight-arrows`, `hedgehog-arrows`, `owl-seven-arrows`, `robot-frame-three-times`, `snail-down-left-down`; `positions-…` `ladybird-plants`, `shelf-two-left-of-robot`, `map-left-down-down`; отказы;
  - docs/architecture.md — новый раздел в конце; строки таблицы тем; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.10 (`step`), раздел T126; R12.
- **Решить при планировании:** полоса — член операции `step` или своя операция, где ученик ещё и кладёт стрелки; рамка — развёрнута при чтении или круг рамки в состоянии; рекомендация — своя операция с развёрнутой полосой: T129 сравнивает полосы, одно состояние — одно место на полосе.

#### T129. `cells` в слое: варианты задачи — какая полоса ведёт к цели; комнаты с проходами и камни

- **Цель:** у `cells` — варианты задачи, общая форма вопроса «какой из A–E» для полос, фигур, разрезов, карточек и листов; вид доказывает ключи `paths` о полосах-вариантах, о вещи, до которой дойти, и о кратчайшем пути.
- **Сделать:**
  - варианты — член сцены: у каждого ID и что он задаёт операции (здесь — полоса T128); ключ — часть варианта, `["option-e"]`; полоса в камень или стену — отказ;
  - камень — вещь, на которую не ступить; комната с проходами — стены на сторонах без прохода;
  - вещь, до которой дойти, — как `step_reach`; кратчайший путь — `step_on`, как есть, — сверить;
  - векторы — 14 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `paths-…`: варианты `bear-honey-up-then-frame`, `duck-bread-strip`, `horse-walls-program`, `panda-ball-safe-strip`, `turtle-strawberry-program`; дойти `dog-rock-hedge`, `frog-toy-rooms`, `hen-corn-maze`, `rabbit-rooms`; кратчайший `fox-grapes-two-ways`, `goat-apple-rock-bar`, `monkey-banana-rock-ring`, `mouse-round-rocks`, `penguin-open-board`; отказы;
  - docs/architecture.md — новый раздел в конце (варианты задачи); строка `paths`; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.3 («The interface of a kind»), 3.10, 3.15, разделы T126, T128; R12, R56, R58.
- **Решить при планировании:**
  - вариант: ход «попробовать» в графе и цель «вариант, который…» или ключ со сцены без поиска, как у `cards`, а проба — показ; рекомендация — без поиска: варианты — пять сцен, а не ходы одного графа;
  - камень: вещь-препятствие или дыра; рекомендация — вещь: дыра рисуется вырезом.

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

#### T93. `cells`: рисунок и ручки для уроков

- **Цель:** холст, части с рамками, ручки и сценарии хоста для уроков тем `cells` — по их брифам.
- **Сделать:** крупно, дробится при старте; части, на которые ложится отметка (клетка, ряд, столбец, фигура), — с рамками для чтения отметок на листе.
- **Разделы:** брифы уроков; docs/architecture.md 3.11; R65.

#### T94. `cards` для уроков `count-objects` и `dominoes`

- **Цель:** то, что нужно урокам `count-objects` и `dominoes` от `cards`, — по их брифам; E38 spec ставит `cards` для них под вопросом.
- **Сделать:** крупно, дробится при старте: подтвердить вид по брифу; переворот домино — режим `cards` или лист.
- **Разделы:** брифы уроков; docs/architecture.md 3.15–3.17; R58–R62.

#### T136. `balance` в слое: весы с вещами на чашах — какая вещь самая тяжёлая или лёгкая

- **Цель:** новый вид `balance` в слое — сцена, схема, чтение, цель «какая вещь» — доказывает ключи задач темы `balance`, где ответ — самая тяжёлая или лёгкая вещь или «It cannot be told».
- **Сделать:**
  - `kinds/balance/`: весы — две чаши с вещами и их числом и наклон, `left`, `right` или `level`; вещь — картинка; варианты задачи — части; схема 1.0 с `$defs/key`; пакет, прогон векторов;
  - цель — самая тяжёлая или лёгкая вещь, ответ — выбор вещи или варианта; ключ — часть или `untold`; наклоны, которым не отвечает ни один набор весов, — отказ при чтении;
  - векторы — 12 задач ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), `balance-…`: одни весы `eggs-pie`, `hat-boot`, `pear-apple`, `rocket-doll`; цепочка `band-drum`, `cat-rabbit-mouse`, `desk-paperclip`, `peach-lemon`, `pencil-crayons`, `toys-order`; нельзя сказать `gift-or-teddy`, `open-lightest`; отказы;
  - docs/architecture.md — новый раздел в конце (вид `balance`) с таблицей тем `balance` и `shape-sums`; `.claude/rules/layer.md` (4,6 КБ) не растить; запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.3, 3.18, 3.22, 3.23; R56, R58, R67, R73–R75; В26.
- **Решить при планировании:**
  - вывод: веса — переменные ядра ограничений, малые целые, с новым ограничением суммы с коэффициентами, — или шаги вида по весам; шаги ядра — отказы значений веса, которых ребёнок не пишет; рекомендация — шаги вида, как в решениях («Balance 1: the guitar is heavier than the trumpet»; чаша тяжелее каждой своей вещи; через вещь на двух весах), а свидетель «It cannot be told» — два набора весов от ядра; что не дают ни шаги, ни свидетель в пределе работы, — отказ;
  - картинки: общий с `line` список (`kinds/line/things.ts`) или свой; рекомендация — общий: один рисунок.
- **Дробление T95 (2026-12-05):** 40 задач двух тем разделены по тому, на чём стоит ответ, по 8–12 векторов, как T122–T124: вид и порядок по весам (T136); ровные весы — сколько одних вещей весят как другая, и шар не как другие (T137); ряды фигур как ровные весы — одна фигура и цепочка рядов (T138); вычеркнуть с обеих сторон, сумма на «?» и таблицы (T139). `shape-sums` — на `balance`, как читает В26: решения задач сами говорят «as on a level balance». Противник, выбирающий исход, не нужен: задачи 1 класса дают взвешивания, а не просят их выбрать, — T111 ни одна не ждёт. T96 зависит от T139.

#### T137. `balance` в слое: ровные весы — сколько одних вещей весят как другая; шар не как другие

- **Цель:** `balance` доказывает ключи задач, где ответ — сколько одних вещей весят как другая, и задач о шаре тяжелее или легче похожих; ученик меняет ровные весы, как решение задачи.
- **Сделать:**
  - ходы на ровных весах: снять одинаковое с обеих чаш («Take one carrot off each pan»), положить вместо вещи то, что весит как она по другим ровным весам, поделить обе чаши поровну; ход, после которого весы не ровные, — отказ;
  - цель — вещь одна на чаше против вещей одного вида; ключ — их число; набор на чаше («two books and one notebook») — весы с «?»;
  - шар: похожие вещи одного веса, кроме одной, что тяжелее или легче; ключ — шар;
  - векторы — 8 задач (по ссылке T136), `balance-…`: `carrots-rabbit`, `pineapples-strawberries`, `teapot-cups-spoons`, `basket-apples`, `potato-onions`, `books-notebooks`; шар `four-red-balls`, `light-green-ball`; отказы;
  - замер: пределы состояний и работы вида на стенде телефона — `just graphs`, новый раздел measurements;
  - docs/architecture.md — новый раздел в конце (ходы и цели `balance`); запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `just graphs`; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.3, раздел T136; R47, R49 («The limits»), R56, R74; measurements 6.2.
- **Решить при планировании:**
  - сколько: ходы на ядре поиска — кратчайший путь подсказывает, как решение, — или вес вещи на ядре точной арифметики, ключ со сцены без поиска; рекомендация — ходы: их показывает урок;
  - шар: на ядре ограничений — переменная «какой шар другой», каждые весы — `in` или `out` их чаш, шаги как в решении («A and B weigh the same, and neither is the heavy ball»), — или свой перебор; рекомендация — ядро.

#### T138. `balance` в слое: ряды фигур — фигура стоит за число, ряд — ровные весы

- **Цель:** `balance` доказывает ключи задач темы `shape-sums`, где ряды «… = …» из фигур и чисел дают число фигуры: в ряду одна фигура или цепочка рядов.
- **Сделать:**
  - ряд — ровные весы, число — гиря своего веса; фигура — форма с цветом, как вещь `line`; «?» — то, что спрошено;
  - ходы T137 на ряду и ещё — поставить число вместо фигуры, которую уже нашли; шаги — с ряда, где неизвестна одна фигура («Start at the third row»);
  - векторы — 12 задач (по ссылке T136), `shape-sums-…`: один ряд `fourteen-two-circles`, `heart-and-two`, `stars-three-and-seven`, `three-squares`, `two-squares`; цепочка `circle-from-three-rows`, `circle-is-square-and-five`, `fives-and-heart`, `square-circle-star`, `star-is-a-sum`, `start-from-triangles`, `triangle-then-star`; отказы — ряды без одного числа фигуры, дробь;
  - самая большая сцена — в пределах T137, `just graphs`;
  - docs/architecture.md — новый раздел в конце (ряды фигур); запись R.
- **Как проверить:** `just ci`; ключ каждого вектора равен ключу задачи модуля; `just graphs`; `docs-check-repo`.
- **Разделы:** разделы T136, T137; R56, R67; В26.
- **Решить при планировании:** ряд — ровные весы с гирями и ходами T137 или уравнение на ядре точной арифметики, ключ со сцены без поиска; рекомендация — весы: вид один, и решения задач идут ходами весов.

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

#### T101. `logic` в слое: кто что имеет, ряды и столбцы — темы `who-has-what`, `rows-and-columns`

- **Цель:** новый вид `logic` в слое на ядре ограничений.
- **Сделать:** крупно, дробится при старте: таблица истинности, места в ряду, латинский квадрат (`rows-and-columns`) — режим `logic` или `cells`, решить; векторы задач тем.
- **Разделы:** инвентарь видов docs/architecture.md; ядро T119–T121.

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

#### T114. Числовая фигура в слое — тема `number-puzzles`

- **Цель:** новый вид числовой фигуры — стена из кирпичей, магический крест и треугольник, мишень — в слое; вся тема `number-puzzles`.
- **Сделать:** крупно, дробится при старте, когда spec ответит на В26 и ответ будет на теге: имя вида, его место в инвентаре, ядро ограничений.
- **Разделы:** В26; ядро T119–T121.

#### T115. Числовая фигура: рисунок, бандл, ручки, тестовый хост

- **Цель:** числовая фигура на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока; В26.

#### T116. Ключ шифра в слое — тема `ciphers`

- **Цель:** новый вид ключа шифра — знаки и их значения, запись по ключу — в слое; вся тема `ciphers`.
- **Сделать:** крупно, дробится при старте, когда spec ответит на В26: свой вид или режим `cards`.
- **Разделы:** В26.

#### T117. Ключ шифра: рисунок, бандл, ручки, тестовый хост

- **Цель:** ключ шифра на листе урока — по его брифу.
- **Сделать:** крупно, дробится при старте.
- **Разделы:** бриф урока; В26.

#### T118. Итог эпика: документы, карточка, пробный выпуск

- **Цель:** E6 собран: документы сходятся, выпуск со всеми видами собирается.
- **Сделать:** docs/architecture.md — инвентарь видов и что осталось решать; что меняет карточку `widgets` spec — строки «В реестр spec»; README; `just release-files` — бандлы всех видов и пакет; сводка автору.
- **Как проверить:** `just ci`; `docs-check-repo`; файлы выпуска собираются.
- **Разделы:** docs/architecture.md 1, 2, инвентарь; `.claude/rules/release.md`.
