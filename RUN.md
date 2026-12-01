# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.24.1: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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

   Then `/code-review high`, one round: fix the findings, do not rerun. A small change may skip the review even if «Как проверить» names it.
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
- **Next epic.** Once table 1 is all checked, the author picks the next epic from [run/EPICS.md](run/EPICS.md) and splits it with Claude in plan mode into tasks of one review each, into table 1 and this file.
- **A done epic** goes to `docs/plan/<epic>.md`: bodies and gist sentences are there already (rule 9); move its description and table of tasks verbatim; questions and debt stay in `run/`; until the next epic, table 1 reads «Current epic — none» and names it as the last done epic; measure the epic's sessions — `just -f spec/justfile tokens-report --since <first day of the epic> --row` — as a row of the table of measurements of `docs/measurements.md`, which the first measurement starts, by the model of `spec/docs/measurements.md`; a new analysis once the measurement passes spec's threshold for one. Never read an archive whole: take the task cited.

## Table 1. Current epic — E1. Детализация

**Результат:**
- каждый пункт «Решить при детализации» из карточки в `spec/docs/architecture.md` решён: в [docs/decisions.md](docs/decisions.md) — запись с тем, почему и что отвергнуто, а решённое — в устройство [docs/architecture.md](docs/architecture.md);
- вопросы, которые выходят за этот репозиторий, переданы «в реестр spec» ([run/QUESTIONS.md](run/QUESTIONS.md));
- следующий эпик — первый код или ещё что-то — предложен в [run/EPICS.md](run/EPICS.md).

Кода в эпике нет.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T01 | Протокол виджета: сторона виджета | Claude, проверяю я | да | — |
| [ ] | T02 | Можно ли верить состоянию виджета (Т-24) | Claude, проверяю я | да | T01, T04 |
| [ ] | T03 | Отзыв вредной версии виджета | Claude, проверяю я | да | T01 |
| [ ] | T04 | Решатель вида: интерфейс и векторы сцен | Claude, проверяю я | да | — |
| [ ] | T05 | Что виджет берёт из сегмента `interactive` | Claude, проверяю я | да | T04 |
| [ ] | T06 | Ручки и их права | Claude, проверяю я | да | T01 |
| [ ] | T07 | Итог детализации | Claude, проверяю я | нет | T01–T06 |

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|

**Почему такой порядок.** T01 и T04 ни от чего не зависят и задают остальное. От T01 — что виджет шлёт и принимает — зависят отзыв версии (T03) и то, где описаны ручки (T06). От T04 — как вызывается решатель — зависит урок с разбором (T05): разбор читает граф состояний решателя. T02 стоит после обоих: повторить состояние на сервере можно только там, где сервер может выполнить правила вида, а решатель живёт здесь, на TypeScript. T07 сводит всё.

## Epic E1. Детализация

**Почему эпик такой.** Репозиторий заведён раньше своего кода: детализация начинается с документов. Пункты «Решить при детализации» из карточки — то, с чего начинается работа здесь.

**Не входит:** код, CI и релизы — их порядок задаст следующий эпик.

#### T01. Протокол виджета: сторона виджета

- **Цель:** решено, что виджет шлёт и принимает через свой порт: канал, версия состояния в каждом сообщении, части для пометок тьютора, состояние и события вместо вердикта, собственное зерно виджета, тесты соответствия и тестовый хост в `template/`.
- **Сделать:**
  - варианты — с тем, что решено в spec о песочнице и канале, и с прототипом виджетов автора: какие сообщения нужны оболочке и видам;
  - рекомендация; решение автора — запись в docs/decisions.md;
  - всё, что меняет протокол, — строкой «В реестр spec» к эпику E5 spec: протокол живёт в spec;
  - пункт 2.1 в docs/architecture.md — решённым в устройство.
- **Решить при планировании:** какие сообщения нужны первому виду и что ждёт эпика E5 spec.
- **Как проверить:** в docs/architecture.md описаны сообщения виджета и тестовый хост; в run/QUESTIONS.md — строки «В реестр spec».
- **Разделы:** карточка widgets в spec; Т-24; 2.1.

#### T02. Можно ли верить состоянию виджета (Т-24)

- **Цель:** решено, какое состояние читает проверка модуля: присланное виджетом или повторённое на сервере по зерну и событиям.
- **Сделать:**
  - варианты — что каждый требует от `api`, `module-kit` и от вида; чего стоит повтор на сервере для вида с физикой;
  - рекомендация; решение автора — запись в docs/decisions.md;
  - ответ общий для нескольких репозиториев — строкой «В реестр spec» к Т-24;
  - пункт 2.2 — решённым в устройство.
- **Решить при планировании:** нужен ли повтор уже для первых уроков, где вердикт даёт лист, а не виджет.
- **Как проверить:** в docs/architecture.md сказано, откуда проверка берёт состояние; в run/QUESTIONS.md — строка к Т-24.
- **Разделы:** карточка widgets в spec; Т-24, Т-44; 2.2.

#### T03. Отзыв вредной версии виджета

- **Цель:** решено, как версия виджета, признанная вредной, перестаёт доходить до учеников.
- **Сделать:**
  - варианты — отзыв через версию модуля, отметка отзыва у выпуска `widgets`, и что видит ученик посреди попытки;
  - рекомендация; решение автора — запись в docs/decisions.md;
  - причина «опасный бандл» в формате — строкой «В реестр spec»;
  - пункт 2.3 — решённым в устройство.
- **Решить при планировании:** что происходит с начатой попыткой на отозванной версии.
- **Как проверить:** в docs/architecture.md описан путь отзыва от выпуска до устройства.
- **Разделы:** карточка widgets в spec; 2.3.

#### T04. Решатель вида: интерфейс и векторы сцен

- **Цель:** решено, как сборка модуля и устройство вызывают решатель вида и какие векторы сцен держат его равным предикату проверки модуля.
- **Решено в spec (R184 spec):** решатель — на TypeScript здесь, один код при сборке и на устройстве, он же доказывает ответ сцены при сборке; проверка — предикат Starlark модуля; сцена вида — своя схема, `picture-kit` не используется.
- **Сделать:**
  - варианты вызова при сборке модуля — пакет, команда — с прототипами автора (сгибы, кубик, весы): что каждый требует от `modules`;
  - векторы сцен вида: их форма и как их проходят и решатель, и предикат модуля;
  - рекомендация; решение автора — запись в docs/decisions.md;
  - что меняет `modules` или формат — строкой «В реестр spec»;
  - пункт 2.4 — решённым в устройство.
- **Решить при планировании:** где лежат векторы сцен — здесь или в модуле.
- **Как проверить:** в docs/architecture.md описаны вызов решателя и векторы сцен.
- **Разделы:** карточка widgets в spec; R184 spec; Т-24; 2.4.

#### T05. Что виджет берёт из сегмента `interactive`

- **Цель:** решено, что виджет получает из сегмента урока — вид, версию, сцену, разбор с развилками, класс задачи — и что разбор хранит в уроке, а что виджет считает сам.
- **Решено в spec (R185 spec):** сегмент `interactive`, каталог классов `classes.yaml` и поле задачи `class` — в младшей версии формата вместе с первым интерактивным уроком; уроки своих модулей — после первого среза и до беты.
- **Сделать:**
  - варианты — с прототипом разбора «Сгибы и краска» (класс → инструменты → решение) и с обзором 19 навыков олимпиадного модуля;
  - рекомендация; решение автора — запись в docs/decisions.md;
  - поля сегмента и каталога, нужные виджету, — строкой «В реестр spec»: формат живёт в spec;
  - пункт 2.5 — решённым в устройство.
- **Решить при планировании:** что разбор хранит в уроке, а что виджет считает сам по графу решателя.
- **Как проверить:** в docs/architecture.md описано, что виджет берёт из урока; в run/QUESTIONS.md — строка «В реестр spec» с полями.
- **Разделы:** карточка widgets в spec; R185 spec; Т-42; 2.5.

#### T06. Ручки и их права

- **Цель:** решено, где описаны ручки, которые может вызывать ИИ, и права каждого режима: в протоколе виджета или только в оболочке.
- **Сделать:**
  - варианты — с тем, как слова и действия модели приходят с сервера после проверки на утечку ответа, и с ручками прототипов (подсветить, камера, шаг разбора, ход, решить);
  - рекомендация; решение автора — запись в docs/decisions.md;
  - если ручки входят в протокол — строкой «В реестр spec»;
  - пункт 2.6 — решённым в устройство.
- **Решить при планировании:** какие ручки есть у оболочки, какие у вида, и одна ли реплика модели или цикл с устройством.
- **Как проверить:** в docs/architecture.md перечислены ручки оболочки и права режимов.
- **Разделы:** карточка widgets в spec; 2.6.

#### T07. Итог детализации

- **Цель:** docs/architecture.md читается целиком как устройство `widgets`, вопросы «в реестр spec» переданы, следующий эпик предложен.
- **Сделать:**
  - docs/architecture.md — прочесть целиком, пункты 2.x ушли в устройство;
  - run/QUESTIONS.md — строки «В реестр spec» на месте;
  - run/EPICS.md — следующий эпик уточнён по решениям E1.
- **Как проверить:** в docs/architecture.md нет пунктов без решения, кроме ждущих spec.
- **Разделы:** карточка widgets в spec; весь docs/architecture.md.
