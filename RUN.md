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
| [ ] | T119 | Ядро ограничений: переменные, области, ограничения, все решения | Claude | да | T79 |
| [ ] | T120 | Ядро ограничений: вывод по шагам и форма ключа | Claude | да | T119 |
| [ ] | T121 | Ядро ограничений: пределы работы и замер | Claude | да | T120 |
| [ ] | T90 | `line` в слое: очередь, порядок и чередование — темы `ordering`, `alternation` | Claude | да | T84, T121 |
| [ ] | T91 | `line`: рисунок и ручки очереди, порядка и чередования | Claude | да | T88, T90, бриф |
| [ ] | T92 | `cells` в слое: что нужно урокам — темы `positions`, `pieces`, `paths`, `cutting`, `mirror-and-turn` | Claude | да | T81 |
| [ ] | T93 | `cells`: рисунок и ручки для уроков | Claude | да | T80, T92, бриф |
| [ ] | T94 | `cards` для уроков `count-objects` и `dominoes` | Claude | да | T79, бриф |
| [ ] | T95 | `balance` в слое: чаши, гири, равенства — темы `balance`, `shape-sums` | Claude | да | T79 |
| [ ] | T96 | `balance`: рисунок, бандл, ручки, тестовый хост | Claude | да | T95, бриф |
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
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T121 |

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

#### T119. Ядро ограничений: переменные, области, ограничения, все решения

- **Цель:** общее ядро решателя в `cores/` находит все решения задачи на ограничения — или говорит, что решений нет или больше одного, — одинаково при сборке модуля и на устройстве. Потребители — `line` (имена по местам по сравнениям, T90) и `logic` (кто что имеет, ряды и столбцы, T101).
- **Сделать:**
  - модель: переменные с конечными областями малых целых чисел — место имени, вещь человека, число клетки — в порядке, который даёт вид; имена, места и вещи — дело вида, ядро видит только числа;
  - словарь ограничений — по задачам тем `ordering`, `who-has-what`, `rows-and-columns` ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)): значение из набора и не из него (Mei is at the right end, Kim is not first, Nell's creature wears a hat); все разные — имена по местам, ряд и столбец латинского квадрата; порядок двух (older, taller, stands behind); сразу перед (Leo stands just in front of Eva); соседи и не соседи (Ama is her neighbour, Ivo is not next to Ama, Zeki and Bisi live next to Anouk); сумма набора (the frame's two squares add up to 5); у каждого — проверка частичного присваивания, а не только полного;
  - поиск: перебор в фиксированном порядке переменных и значений — один результат при каждом запуске и в каждом движке; решения в порядке поиска, до двух или все до предела; ответ: решений нет, одно, больше одного; значение переменной, одно во всех решениях, или его нет;
  - поиск считает работу и останавливается за пределом, который даёт вызывающий, ответом «не решает»; что считать — решить здесь, значение предела и замер — T121;
  - чистота слоя: ядро — модуль `cores/` без DOM, часов и `Math.random`, его проверки — как у других ядер; в `.claude/rules/layer.md` — строка о ядре, не больше 0,5 КБ (правило 3,8 КБ, четыре пятых лимита — 4,8 КБ);
  - тесты `cores/*.test.ts` на сценах задач тем: `ordering-ages-third-oldest` (третий — Ike), `ordering-youngest-open` (нельзя сказать), `who-has-what-four-houses` (Lou во втором доме), `who-has-what-tents-tariq-second` (без пробы не решить), `who-has-what-treats-undecided`, `rows-and-columns-digits-four-corner`, `rows-and-columns-frame-of-six-four` — ответ равен ключу задачи модуля; противоречивая сцена — решений нет;
  - docs/architecture.md: ядро — новым разделом в конце; в 3.3 — только имя ядра среди общих ядер, не больше 0,6 КБ (3.3 — 17,1 КБ, четыре пятых лимита — 19,2 КБ, а T120 добавит туда форму ключа); запись R.
- **Как проверить:** `just ci`; ответы семи сцен равны ключам задач модуля; два запуска дают одни решения в одном порядке; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.3, 3.12 (строки таблицы классов «on the core of constraints»); R47, R48; `.claude/rules/layer.md`; карточка `widgets` в spec — пять общих ядер.
- **Решить при планировании:**
  - ядро поверх ядра поиска — частичное присваивание как состояние, значение как ход, решения считает ядро перечисления, предел и работа — его — или свой перебор с распространением: довод — число состояний частичных присваиваний и работа против простоты;
  - распространение при каждом шаге — единственное значение переменной, единственное место значения, согласованность пары — или только проверка; связано с выводом по шагам T120;
  - точка входа пакета — как у ядра точной арифметики: нет, пока сборка модуля не зовёт ядро сама.
- **Дробление T89 (2026-12-05):** ядро разделено на три задачи одного ревью: модель, ограничения и поиск всех решений (T119); вывод по шагам и форма ключа (T120); пределы работы и замер (T121). Так каждая задача читает одно: поиск — задачи тем; вывод — решения задач и подсказки; предел — замеры ядра поиска и стенд. T90 и T101 зависят от T121: их решателям нужны и ключ, и предел.
- **Выяснилось при планировании (решено исполнителем; запись R73):**
  - свой перебор в глубину, не поверх ядра поиска: при фиксированном порядке переменных к частичному присваиванию ведёт один путь, и слияние равных состояний ядра поиска ничего не даёт, а держать и ключевать весь граф частичных присваиваний по слоям — память без пользы;
  - без распространения, только проверка: каждое ограничение, которое уже может отказать, проверяется при значении своей последней переменной (`distinct` — против данных раньше, `sum` — по наименьшему и наибольшему, что добавят свободные); решения и их порядок с распространением те же, оно меняет лишь работу — его взвесит замер T121, а вывод T120 стоит на тех же проверках;
  - словарь — `in`, `out`, `distinct`, `less`, `next`, `adjacent`, `apart`, `sum`; данное — тоже ограничение, а не суженная область, чтобы шаг вывода мог назвать подсказку; кольца в задачах трёх тем нет — его нет и в словаре;
  - ответ: `solve` — первые два решения (нет, одно, больше одного) или все; `shared` — число, которое вид читает с каждого решения (значение переменной или переменная, у которой значение, — «кто третий»), если оно одно во всех;
  - работа — каждое пробованное значение 1 и каждая проверка числом переменных ограничения, до проверки; предел даёт вызывающий, у ядра своего нет; точки входа пакета нет; ядро — решатель для проверки показов (`scripts/show-imports.ts`).
- **Сделано (2026-12-05):** ядро `cores/constraints.ts` с тестами на сценах семи задач тем, раздел 3.22 и строка в 3.3 docs/architecture.md, строка в `.claude/rules/layer.md`, R73; ветка `e6`; проверено: `just ci`, `docs-check-repo`, `/code-review high`.

#### T120. Ядро ограничений: вывод по шагам и форма ключа

- **Цель:** к ответу ядро даёт свидетеля — цепочку выводов, как в решении задачи («Mei is in house 4. Ama is her neighbour, so Ama is in house 3…»), — для подсказок и показа решения, и форму ключа ответа по ограничениям, общую для `line` и `logic`.
- **Сделать:**
  - вывод: шаги в фиксированном порядке, каждый — переменная, значение, которое она получила или потеряла, и ограничения, из которых это следует; где одних выводов мало (техника `try`: `who-has-what-tents-tariq-second`, `who-has-what-four-islands-bisi`), — шаг пробы: значение, цепочка до противоречия, отказ от него;
  - «нельзя сказать» — свидетель: два решения, различные на спрошенной переменной (`ordering-ship-queue-undecided`: Fay, Ike, Dan и Dan, Fay, Ike); решений нет — шаги до противоречия;
  - форма ключа в `ProofJson` `cores/kind.ts` и в `cores/vector.schema.json`: значение, одно во всех решениях, или «нельзя сказать»; часть схемы вида для `$defs/key`, как `searchKeySchema`; проверка пакета в `scripts/package.ts` читает её;
  - тесты: цепочки шагов сцен T119; проба `who-has-what-tents-tariq-second`; два решения `ordering-ship-queue-undecided`;
  - docs/architecture.md: вывод — в раздел ядра; в 3.3 — форма ключа в «The proof as JSON», не больше 0,8 КБ; запись R.
- **Как проверить:** `just ci`; цепочка шагов `who-has-what-tents-tariq-second` идёт, как решение задачи модуля: Wren в палатке 1, Asha в 3 или 4, проба 3 — отказ, Asha в 4, Tariq во 2; `docs-check-repo`.
- **Разделы:** раздел ядра (T119); docs/architecture.md 3.3, 3.7 (подсказки и показ решения); R68 (ключ, прочитанный со сцены, `value`); `.claude/rules/layer.md`.
- **Решить при планировании:**
  - форма ключа: новое `asks` — значение или знак «нельзя сказать» — или `parts` и `value`, как есть, с особым ключом; как на неё ложится задача модуля с вариантом «It cannot be told»;
  - чем назван шаг для полосы решателя и подсказок — ID ограничения, который дал вид, — и что ядро оставляет виду: слова шага, порядок показа.

#### T121. Ядро ограничений: пределы работы и замер

- **Цель:** поиск и вывод ядра ограничений остановлены пределом работы — одним при сборке модуля и на устройстве, — и предел выбран замером на замене телефона, как у ядра поиска.
- **Сделать:**
  - предел: у ядра один или у каждого вида свой, как `limit` и `workLimit` видов на ядре поиска, — решить; значение — так, чтобы поиск и вывод в пределе кончались за секунду на замене телефона (Chromium с процессором, замедленным в 6 раз);
  - замер: скрипт по образцу `scripts/graphs.ts` (`just graphs`) или он сам — сцены задач тем `ordering`, `who-has-what`, `rows-and-columns` и большие: 6–8 имён на местах почти без условий, латинский квадрат 5 × 5 и 6 × 6 с несколькими данными, противоречие, найденное в конце перебора; Node, Chromium, Firefox, WebKit и замена телефона; числа — новым разделом docs/measurements.md;
  - тесты: сцена за пределом не решает одинаково в Node и в движках — счёт работы, не время; сцены курса — в пределе;
  - docs/architecture.md — предел в разделе ядра; запись R ядра дополнить пределом — в её месте, по правилам журнала.
- **Как проверить:** `just ci`; новый раздел docs/measurements.md — время каждой сцены на замене телефона против секунды; `docs-check-repo`.
- **Разделы:** раздел ядра (T119, T120); R47; measurements 2.4, 6.2; `scripts/graphs.ts`.

#### T90. `line` в слое: очередь, порядок и чередование — темы `ordering`, `alternation`

- **Цель:** `line` доказывает ключи задач тем `ordering` и `alternation`, которые ложатся в ряд или на кольцо.
- **Сделать:** крупно, дробится при старте: очередь — места, считанные с обоих концов; имена по местам по сравнениям, на ядре ограничений; чередование в ряду и по кругу; шестерни — режим `line` или нет, решить; векторы по задачам тем ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)); таблица классов `line`.
- **Разделы:** docs/architecture.md 3.12, 3.13, раздел вещей; R49, R51.

#### T91. `line`: рисунок и ручки очереди, порядка и чередования

- **Цель:** панель, части, ручки и сценарии тестового хоста для уроков `ordering` и `alternation` — по их брифам.
- **Сделать:** крупно, дробится при старте; перед ней — переход на тег spec с брифами.
- **Разделы:** брифы уроков; docs/architecture.md 3.14; R52–R54.

#### T92. `cells` в слое: что нужно урокам — темы `positions`, `pieces`, `paths`, `cutting`, `mirror-and-turn`

- **Цель:** `cells` доказывает ключи задач этих тем, где лист помогает.
- **Сделать:** крупно, дробится при старте: вещи в клетках и место из набора (`positions`), танграм (`pieces`, около пятой части), поворот и стопка листов (`mirror-and-turn`); что уже есть — сверить; векторы по задачам тем; таблица классов `cells`.
- **Разделы:** docs/architecture.md 3.9, 3.10; R26, R34, R47.

#### T93. `cells`: рисунок и ручки для уроков

- **Цель:** холст, части с рамками, ручки и сценарии хоста для уроков тем `cells` — по их брифам.
- **Сделать:** крупно, дробится при старте; части, на которые ложится отметка (клетка, ряд, столбец, фигура), — с рамками для чтения отметок на листе.
- **Разделы:** брифы уроков; docs/architecture.md 3.11; R65.

#### T94. `cards` для уроков `count-objects` и `dominoes`

- **Цель:** то, что нужно урокам `count-objects` и `dominoes` от `cards`, — по их брифам; E38 spec ставит `cards` для них под вопросом.
- **Сделать:** крупно, дробится при старте: подтвердить вид по брифу; переворот домино — режим `cards` или лист.
- **Разделы:** брифы уроков; docs/architecture.md 3.15–3.17; R58–R62.

#### T95. `balance` в слое: чаши, гири, равенства — темы `balance`, `shape-sums`

- **Цель:** новый вид `balance` в слое: схема сцены, ходы, состояние, цели, решатель на ядрах, векторы задач тем.
- **Сделать:** крупно, дробится при старте: чаши и гири; равенства фигур (`shape-sums`); противник, выбирающий исход, — если задачам 1 класса нужен, после T111; `kinds/balance/`; раздел вида в конце docs/architecture.md.
- **Разделы:** инвентарь видов docs/architecture.md; R49 как образец вида.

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
