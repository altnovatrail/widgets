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
| [ ] | T79 | Переход на spec v0.27.2: В21–В24 | Claude | — | — |
| [ ] | T80 | Д31, Д33: полоса `cells` — место слов и лист только для просмотра | Claude | да | T79 |
| [ ] | T81 | Д32: сцена `cells` с полимино и прямоугольником | Claude | да | T79 |
| [ ] | T82 | Д29: ширина знаков `cards` на iPad и телефоне | я + Claude | — | T79 |
| [ ] | T83 | `line` в слое: вещи на местах, коробка Пипа, ход `fill` | Claude | да | T79 |
| [ ] | T84 | `line` в слое: цели темы `patterns` и векторы её задач | Claude | да | T83 |
| [ ] | T85 | `line`: рисунок вещей — бусины, фигуры, карточки, картинки | Claude | да | T83 |
| [ ] | T86 | `line`: ряд с вещами на листе — части с рамками, касание, кольцо, телефон, движки | Claude | да | T84, T85 |
| [ ] | T87 | `line`: ручки урока и урок `patterns` на тестовом хосте | Claude | да | T86 |
| [ ] | T88 | Итог части `line` для `patterns`: документы и страница автора | Claude | да | T80–T87 |
| [ ] | T89 | Ядро ограничений | Claude | да | T79 |
| [ ] | T90 | `line` в слое: очередь, порядок и чередование — темы `ordering`, `alternation` | Claude | да | T84, T89 |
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
| [ ] | T101 | `logic` в слое: кто что имеет, ряды и столбцы — темы `who-has-what`, `rows-and-columns` | Claude | да | T89 |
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
| [ ] | T118 | Итог эпика: документы, карточка, пробный выпуск | Claude | да | T79–T117 |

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

#### T79. Переход на spec v0.27.2: В21–В24

- **Цель:** widgets на spec v0.27.2; ответы spec на В21–В24 — в коде и документах, строки удалены.
- **Сделать:**
  - подмодуль `spec/` — на тег v0.27.2; строки CLAUDE.md и RUN.md, где назван тег; если v0.27.2 выпускает `@altnovatrail/spec` и пакет нужен — через `release-verify-npm`, иначе пакет как есть;
  - В21: `spokenIn` в `template/harness.ts` — по `widget-protocol/README.md` v0.27.2: версию бандла получает `init` шага с пометкой `scene`, где `protocol` — старшая версия бандла и младшая не выше его; `init` другой старшей версии и черновика — как написан; случай младшей версии выше бандла не запускается; тесты; R57 — переписать на месте;
  - В22: слова `show_answer` в `kinds/cards/cards.handles.json` — по условию столбца, как в примере spec `widget-protocol/examples/handles/valid/cards.yaml`; сверить имена, классы, схемы и слова файла и примера; держать ли их равенство тестом там, где есть `spec/` (`ci-test` идёт без него), — решить;
  - В23: подсказка шага — один вызов ручки класса `show`; сверить docs/architecture.md 3.6 и тестовый хост;
  - В24: docs/architecture.md 3.15 — столбец на условие признака — сверить с карточкой `widgets` spec;
  - что ещё v0.27.2 меняет для widgets: карточка `widgets` (панель на листе, части с рамками, включая промежутки, только касание), глоссарий («walkthrough», «learner's mark», «place»), решение spec об уроке на листе — сверить docs/architecture.md 1 и 3.6, слова глоссария, без новых решений; что не наше — строка «В реестр spec»;
  - удалить строки В21–В24.
- **Как проверить:** `just ci`; `docs-check-repo`; `grep -n '^| В2[1-4] ' run/QUESTIONS.md` — пусто; случаи соответствия идут в трёх движках.
- **Разделы:** spec v0.27.2: `widget-protocol/README.md`, `widget-protocol/examples/handles/valid/cards.yaml`, решение spec об уроке на листе, карточка `widgets`; docs/architecture.md 1, 3.2, 3.6, 3.15, 3.17; R57, R58, R61, R62; В21–В24; `.claude/rules/template.md`.
- **Выяснилось при планировании (решено исполнителем; записи R57, R61):**
  - равенство `kinds/cards/cards.handles.json` и примера spec держит тест в Node `kinds/cards/kind.test.ts`, читая копию `widget-protocol/examples/handles/valid/cards.yaml`: копия есть в `ci-test` без `spec/`, а `ci-licenses` держит её равной spec побайтно; отвергнуто: тест, читающий `spec/` (его нет в `ci-test`), и файлы без проверки (разойдутся незаметно) — R61, на месте;
  - `spokenIn` возвращает `undefined` для случая младшей версии выше бандла; такой случай — пропущенный тест под своим именем в `template/cases.engines.test.ts`, не выброшенный молча; `init` без пометки `scene` — как написан — R57, на месте;
  - v0.27.2 решила и В8 (поля сегмента `interactive`, правила шлюза, проверка утечек — вариант (a)): строка удалена, docs/architecture.md 3 и 3.6 — без ссылок на неё;
  - «place» глоссария v0.27.2 расходится с «the widget's place» протокола — строка В27 «В реестр spec».
- **Сделано (2026-12-05):** spec на v0.27.2, копия протокола обновлена `just widget-protocol`; `spokenIn` по тексту протокола v0.27.2, слова `show_answer` по примеру spec и тест их равенства; docs/architecture.md 1, 3, 3.2, 3.6, 3.17, R57, R61, R62 — по карточке и решению spec об уроке на листе; В8, В21–В24 удалены, В27 открыта; ветка `e6`; проверено `just ci`, `docs-check-repo`, code-review.

#### T80. Д31, Д33: полоса `cells` — место слов и лист только для просмотра

- **Цель:** лист `cells` не сдвигается между касаниями, когда полоса говорит; лист только для просмотра говорит, что он такой.
- **Сделать:**
  - Д31: место слов полосы — строка, оставленная под слова всегда, или слова поверх холста, — чтобы высота виджета не менялась между двумя касаниями углов прямоугольника или фигуры; снимки и тесты движков меняются с этим;
  - Д33: на сцене без операции полоса говорит, что лист — для просмотра, а счёт — ученика, словами без числа; английский и русский;
  - docs/architecture.md 3.11; R65 или новая запись; строки Д31 и Д33 удалить.
- **Решить при планировании:** место слов — по снимкам на 390 и 640 CSS px, светлая и тёмная тема.
- **Как проверить:** `just ci`; тест движков: на 390 CSS px с длинными словами касание первого угла и второго ложится в ту же строку клеток; `just look <папка> --kind=cells --phone`.
- **Мой шаг:** посмотреть снимки полосы на телефоне.
- **Разделы:** docs/architecture.md 3.11; R65; Д31, Д33; `.claude/rules/drawing.md`, `.claude/rules/look.md`.

#### T81. Д32: сцена `cells` с полимино и прямоугольником

- **Цель:** автор модуля не может написать сцену, где ученик не может нарисовать прямоугольник.
- **Сделать:** по вариантам Д32 — вид отказывает паре `polyomino` и `rectangle` при чтении сцены; следующая малая версия схемы, если схема может это сказать; у прямоугольника свой жест — отдельно; вектор отказа; docs/architecture.md 3.10 (вторая половина); R64 или R65 — переписать на месте; строку Д32 удалить.
- **Решить при планировании:** вариант Д32. Рекомендация — отказ вида: ни у вектора, ни у задачи такой сцены нет, а жест нужен только ей.
- **Как проверить:** `just ci`; вектор отказа; `docs-check-repo`.
- **Разделы:** docs/architecture.md 3.10, 3.11; R64, R65; Д32; `.claude/rules/layer.md`.

#### T82. Д29: ширина знаков `cards` на iPad и телефоне

- **Цель:** ширина знаков, по которой переносятся текст задачи и слова карточки, проверена на iPad и телефоне.
- **Сделать:** страница замера, как у measurements 7.1, — классы знаков `drawing/cards/picture.ts` в системных шрифтах устройства; Claude готовит её на странице автора; числа — новым подразделом measurements 8; класс, который на устройстве шире расчёта, поднять в `picture.ts` с тестом; строку Д29 удалить.
- **Мой шаг:** открыть страницу на iPad и телефоне, прислать числа или снимок.
- **Как проверить:** `just ci`; новый подраздел measurements 8 — числа трёх устройств против расчёта.
- **Разделы:** docs/architecture.md 3.16; measurements 7.1, 8.1; R59; Д29.

#### T83. `line` в слое: вещи на местах, коробка Пипа, ход `fill`

- **Цель:** сцена `line` держит вещи на местах, «?» и пустые места и коробку Пипа; ход `fill` кладёт вещь коробки на место; состояние — один JSON на одну позицию. По брифу урока `patterns` (spec `draft/lesson-patterns/README.md`, «What this lesson needs», пункты 1, 2, 5).
- **Сделать:**
  - член линии следующей малой версии схемы: вещь на месте, данная сценой, место «?» и пустое место; на кольце так же;
  - словарь вещей: бусина цвета, фигура с цветом, карточка числа (цифрами или точками), картинка из набора (решено автором); набор картинок — по задачам тем `patterns`, `ordering`, `alternation`; у вещи коробки ID, по которому её часть `"box-<id>"`, как `"box-blue"`;
  - коробка Пипа: вещи, которые можно положить;
  - ход `fill {at, thing}`: кладёт вещь коробки на место, заменяет положенную раньше; отказ на месте с вещью сцены, на вещи не из коробки, на месте не из линии; ходы для перебора; член состояния;
  - касание вещи коробки без выбранного места (Загадка; шаг, что ожидает касания) — ход в состоянии, как `choose` у `cards`, или не ход — решить;
  - состояние: положенные вещи в каноническом порядке — одна позиция, один JSON (шаг 4 Ключа сравнивает состояние);
  - запас мест ряда — ряд на 12 мест с шага 1, места не двигаются, когда сцена растёт: член линии, который не меняет правил, или дело рисунка — решить;
  - пределы: ряд урока «Сам» (6 пустых мест, коробка из 3) даёт 4⁶ = 4 096 состояний, выше предела в 3 000; ключи целей темы читаются со сцены — решить и замерить в measurements 6;
  - векторы: сцены урока (Загадка, Ключ, Развилка на кольце, Сам, Шкатулка), отказы `fill`, состояние двух порядков ходов;
  - docs/architecture.md — новый раздел в конце, вещи на местах `line` (3.12 не растить); «Not the kind's yet»; запись R.
- **Как проверить:** `just ci`; `docs-check-repo`; два порядка одних ходов `fill` дают один JSON; `fill` на место с вещью сцены отказан.
- **Разделы:** spec `draft/lesson-patterns/README.md`, решение spec об уроке на листе; docs/architecture.md 3.3, 3.4, 3.12, 3.13; R49, R51, R56; `.claude/rules/layer.md`.

#### T84. `line` в слое: цели темы `patterns` и векторы её задач

- **Цель:** решатель `line` доказывает ключи задач темы `patterns`, которые лежат в ряд или на кольцо, — те же, что у задач модуля.
- **Сделать:**
  - цели (бриф, пункт 3): повторяющаяся часть из 1–4 вещей, целиком хотя бы дважды; вещь на «?» — в конце, в середине, на месте за рядом; сколько вещей одного вида на N местах; ряд, продолженный по части, — состояние, которого ждёт шаг 4 Ключа; на кольце так же;
  - шаг ряда (решено автором): число на «?» в ряду карточек чисел или плиток с точками по шагу +n или −n, «?» в начале, середине, конце;
  - форма ключа: вещь на «?» — отсортированные ID частей коробки, `["box-blue"]`, как у `cards`; число — целое; `$defs/key` схемы `line`; где задача просит число, а коробки нет, — решить;
  - решатель читает ключ со сцены или перебирает граф `fill` — решить по пределам T83;
  - сцену, где часть не повторяется дважды или подходят два правила, вид отказывает при чтении;
  - векторы — задачи темы `patterns` ([tasks at 0e6a341](https://github.com/altnovatrail/modules/tree/0e6a3416be369ae903d34961d933bdef166c190a/modules/olympiad-tasks-1/tasks)), что ложатся в ряд или на кольцо, — 14 из 20: 9 с повторяющейся частью (`bus-bicycle-tractor`, `party-garland`, `shapes-moon-gap`, `cards-one-three`, `cards-eleventh`, `bracelet-top-bead`, `blue-beads-twelve`, `toy-band-drums`, `washing-line-shirts`) и 5 с шагом (`cards-up-by-two`, `cards-first-hidden`, три `dots-*`); каждая доказывает ключ модуля; сцены урока; отказы;
  - плитки, что поворачиваются (`corner-missing-tile`, `diagonal-eighth-tile`, `wedge-goes-back`, `tiles-colour-half`), и выбор отрезка кольца (`ring-three-beads`, `ring-four-beads`) — не вида: «Not the kind's yet»;
  - таблица классов `line` (docs/architecture.md 3.12): строки «Alternation in a row and round a circle» и «Periodicity and cycles» — что закрыла тема `patterns`; раздел вещей T83; запись R.
- **Как проверить:** `just ci`; ключ каждого из 14 векторов равен ключу задачи модуля; `docs-check-repo`.
- **Разделы:** бриф `patterns`, пункты 3–4; docs/architecture.md 3.3, 3.12, 3.13, раздел вещей; R49, R56; `.claude/rules/layer.md`.

#### T85. `line`: рисунок вещей — бусины, фигуры, карточки, картинки

- **Цель:** каждая вещь словаря T83 рисуется в SVG, в светлой и тёмной теме, в размерах брифа.
- **Сделать:**
  - модуль без DOM в `drawing/line/` рисует вещь по её данным: бусина цвета; фигура с цветом (звезда, луна, сердце, ромб и другие из задач тем); карточка числа цифрами и точками; «?» и пустое место;
  - набор картинок (решено автором): плоские рисунки своими путями SVG, без шрифта и сети, лицензия проекта;
  - размеры: 30 px в ряду из 9 и 22 px в ряду из 12 на 390 CSS px, 32 px в коробке; цвета — токены вида; подпись места — что на нём стоит («red», «?», «empty»), в `text.ts` на английском и русском;
  - тесты в Node; снимки для автора.
- **Решить при планировании:** состав набора картинок — по задачам тем `patterns`, `ordering`, `alternation`; как различать бусины не только цветом.
- **Как проверить:** `just ci`; снимки вещей в обеих темах.
- **Мой шаг:** посмотреть набор вещей на странице автора.
- **Разделы:** бриф `patterns`, «The widget» и «The phone»; docs/architecture.md 3.14; R52; `.claude/rules/drawing.md`.

#### T86. `line`: ряд с вещами на листе — части с рамками, касание, кольцо, телефон, движки

- **Цель:** панель `line` урока `patterns` по брифу — вещи на местах, коробка Пипа, части с рамками, касание `fill`, iPad и телефон.
- **Сделать:**
  - ряд: вещи на местах, линия-волосок под рядом, номера мест мелко под ней, коробка под рядом — вещи в линию через волоски; кольцо — вещи по кругу, первая сверху, коробка под ним; у частей нет своей рамки на рисунке;
  - части с рамками: место `"3"`, промежуток соседних мест `"3-4"` (на кольце `"8-1"`) — рамка по центру между местами, высотой с вещь, шириной не меньше 12 CSS px, поверх краёв вещей, где промежуток уже; коробка `"box"` и вещь `"box-blue"`; как ID промежутков мест уживаются с промежутками столбов `"3-5"` и `"2-2"` — решить;
  - запас мест: ряд не двигается, когда сцена шага растёт до 12 мест;
  - касание: вещь коробки без выбранного места — выбор Загадки; место, затем вещь — `fill`; отмена оболочки снимает последний; клавиши — курсор по местам и коробке, Enter;
  - телефон 390 × 844: ряд из 9 по 30 px, из 12 по 22 px с целью 24 × 24 CSS px, кольцо 200 px в поперечнике, коробка по 32 px; цели — тест в Node;
  - движки: векторы с `fill` в долях и выборке, касание; `just look <папка> --kind=line --phone`;
  - docs/architecture.md 3.14 или раздел вещей — по замеру; R.
- **Как проверить:** `just ci`; движки; рамка каждого промежутка не уже 12 CSS px на 390 и 640.
- **Мой шаг:** страница автора — ряд, кольцо, телефон.
- **Разделы:** бриф `patterns`, «The widget», «The parts», «Moves», «The row keeps its layout», «The phone»; docs/architecture.md 3.14; R52; `.claude/rules/drawing.md`, `.claude/rules/engines.md`.

#### T87. `line`: ручки урока и урок `patterns` на тестовом хосте

- **Цель:** ручки `line` для урока и этапы урока `patterns` на тестовом хосте.
- **Сделать:**
  - ручки класса `solve`: `fill {at, thing}` — ход, как касание; `show_period` — обводит каждую копию повторяющейся части; `show_answer` — показывает спрошенную вещь или число; права ребёнка на задаче — как у других видов;
  - `highlight` на промежутке и на группе мест; `kinds/line/line.handles.json`; тест ручек на всех векторах;
  - тестовый хост: этапы урока — Загадка, Ключ 1–4 с подсказками из данных (место 1, промежуток `3-4`, место 7, места 9–12), Развилка на кольце, Сам, Шкатулка; состояние шага 4 — тот JSON, который пишет урок;
  - docs/architecture.md 3.14; R53, R54 — переписать на месте или новая запись.
- **Как проверить:** `just ci`; сценарии урока в трёх движках.
- **Разделы:** бриф `patterns`, «Hints», «The solver's showings»; docs/architecture.md 3.6, 3.7, 3.14; R53, R54; `.claude/rules/template.md`, `.claude/rules/drawing.md`.

#### T88. Итог части `line` для `patterns`: документы и страница автора

- **Цель:** часть `line` для `patterns` собрана, документы сходятся, автор смотрит её целиком.
- **Сделать:** docs/architecture.md — таблица классов `line` с темами `olympiad-tasks-1`, разделы вещей и ручек; `just release-files` локально — бандл `line` и пакет с вещами; README — где стоит widgets; строки «В реестр spec», что всплыли в части; сводка автору: что смотреть на странице автора и «Мой шаг» T80–T87.
- **Как проверить:** `just ci`; `docs-check-repo`; файлы выпуска собираются.
- **Мой шаг:** пройти этапы урока на странице автора.
- **Разделы:** docs/architecture.md 3.12–3.14, раздел вещей; `.claude/rules/release.md`.

#### T89. Ядро ограничений

- **Цель:** общее ядро решателя для задач на ограничения: порядок по сравнениям (`ordering`), кто что имеет и ряды и столбцы (`logic`).
- **Сделать:** крупно, дробится при старте: переменные, области, ограничения, поиск всех решений или проверка единственности, пределы работы; первый потребитель — T90; docs/architecture.md 3.3; запись R; замер.
- **Разделы:** docs/architecture.md 3.3; R47, R48; `.claude/rules/layer.md`.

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
- **Разделы:** инвентарь видов docs/architecture.md; ядро T89.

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
- **Разделы:** В26; ядро T89.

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
