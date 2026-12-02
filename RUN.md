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


## Table 1. Current epic — E4. Счёт, экстремумы и числовая таблица `cells`

**Результат:**
- долги закрыты первыми: тесты движков играют каждый вектор в Chromium и выборку в WebKit и Firefox, замер графов не падает по таймауту (Д18, Д15); язычки большого листа не налезают друг на друга, и наибольшая сторона листа для телефона записана (Д16, Д17);
- ядро перебора доказывает ключ — счёт, максимум или минимум — рядом с наименьшим числом ходов; форма такого ключа ушла «в реестр spec»;
- `cells` получает цели счёта на операциях, что уже есть, числовую таблицу, пути по сетке, узлы, стороны и разрезы, полимино — каждое с правилами, векторами, рисунком и ручками; классы `cells`, ждавшие ядра перебора, получают цель и ключ.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T29 | Д18, Д15: выборка сцен в WebKit и Firefox | Claude | — | — |
| [ ] | T30 | Д16, Д17: язычки большого листа и сторона для телефона | я + Claude | да | T29 |
| [ ] | T31 | Ядро перебора и ключ-счёт | Claude | да | — |
| [ ] | T32 | Счёт на операциях `cells`, что уже есть | Claude | да | T31 |
| [ ] | T33 | Числовая таблица: правила | Claude | да | T31 |
| [ ] | T34 | Числовая таблица: рисунок и ручки | я + Claude | да | T30, T33 |
| [ ] | T35 | Пути по сетке: правила | Claude | да | T31 |
| [ ] | T36 | Пути по сетке: рисунок и ручки | я + Claude | да | T30, T35 |
| [ ] | T37 | Узлы, стороны и разрезы: правила | Claude | да | T31 |
| [ ] | T38 | Узлы, стороны и разрезы: рисунок и ручки | я + Claude | да | T30, T37 |
| [ ] | T39 | Полимино: правила | Claude | да | T31, T37 |
| [ ] | T40 | Полимино: рисунок и ручки | я + Claude | да | T30, T39 |
| [ ] | T41 | Итог эпика: потолок, замер графов, документы | Claude | да | T29–T40 |

**Почему такой порядок.** Долги — первыми, по слову автора; T29 — самым первым: он сокращает локальный `just ci` с 15–20 минут для всех следующих задач. Ядро и форма ключа (T31) — раньше операций, которые на нём стоят; T32 держит ядро на операциях, что уже есть, раньше новых. Числовая таблица — первой из новых: она несёт шесть классов `number-divisibility`. Разрезы — раньше полимино: класс «разрезание на части» читает и разрез, и фигуру. Рисунок каждой группы — после её правил и после T30, который меняет язычки, на которых стоит рисунок. Итог — последним: он замеряет графы всех новых операций.

## Epic E4. Счёт, экстремумы и числовая таблица `cells`

**Почему эпик такой.** Строка E4 `run/EPICS.md`: из 16 классов `cells` ядро поиска доказывает ключ только пяти — наименьшее число ходов или «недостижимо»; остальные спрашивают счёт, максимум или минимум, и их сцены до сих пор без цели (R09). Автор при развёртывании (2026-12-02): в эпик входят долги Д16, Д17 и Д18 — Д16 по варианту (b), Д17 по варианту (a), — и Д15 в задаче Д18; новые операции — задачей правил и задачей рисунка с ручками, каждая в одно ревью. Одна ветка `e4` на весь эпик; черновик PR открыт с развёртывания, и CI идёт на каждом push.

**Не входит:** протокол spec (E5); следующие виды и их ядра (E6); одни и те же числа на двух ширинах и арифметика цифр — `cycle` и лист рукописи; шар `gaps-56-d5-1`; ключ «какие числа ходов возвращают коня» и «все жуки ходят разом» (`par-56-*`) — строкой долга, если T31 не даст их формы; T15 (Д1) — после E4 и только с согласия автора.

#### T29. Д18, Д15: выборка сцен в WebKit и Firefox

- **Решено автором (2026-12-02):** Д18 — в этом эпике, первым; Д15 — в той же задаче.
- **Цель:** локальный `just ci` идёт минуты, а не 15–20: каждый вектор — в Chromium, в WebKit и Firefox — выборка, которая всё равно рисует каждую вещь листа; замер графов не падает от нагрузки.
- **Сделать:**
  - `drawing/cells/engines.test.ts`: каждый вектор из обоих положений камеры — в Chromium, с замером времени кадра, как сейчас; в WebKit и Firefox — выборка векторов, которая рисует из каждого положения камеры хотя бы раз дыру, стену, фигуру и её ход, зеркало, поворот, слои бумаги, прокол и каждую цель;
  - тест, который держит, что выборка это покрывает, — так новая операция или цель без своего вектора в выборке роняет его;
  - Д15: `scripts/graphs.test.ts` — свой таймаут или замер вне прогона тестов движков, по замеру времени;
  - правило `.claude/rules/drawing.md` и устройство 3.8 — что идёт в каком движке; строки Д15 и Д18 удалить.
- **Не делать:** убирать из CI проверку «TypeScript / engines» или менять её обязательность.
- **Как проверить:** `just ci` зелёный, время до и после — в «Сделано»; тест покрытия выборки падает, если убрать из неё вектор с единственной вещью.
- **Разделы:** Д15, Д18; docs/architecture.md 3.8, 3.9; R21; `.claude/rules/drawing.md`, `.claude/rules/template.md`.

#### T30. Д16, Д17: язычки большого листа и сторона для телефона

- **Решено автором (2026-12-02):** Д16 — вариант (b): язычок только у каждой второй линии, по мере того как прореживаются подписи, остальные линии — протяжкой; Д17 — вариант (a): наибольшая сторона листа для телефонов — в руководстве формата модуля.
- **Цель:** язычки на листе больше 12 × 12 не налезают друг на друга и не закрывают край листа; автор модуля знает, какой лист ещё играется пальцем на телефоне.
- **Сделать:**
  - язычки прореживаются вместе с подписями рядов и столбцов — у каждой второй линии там, где подписи идут через одну; сгиб по линии без язычка — протяжкой, как сейчас; прозрачные кнопки для клавиатуры и экранного диктора остаются у каждой линии;
  - то же на бумаге в слоях — язычки у её края;
  - тесты в Node (`tablePlay`, `tableList`) и в движках; снимки `just look` листов 12 × 12, 14 × 14 и 26 × 26 из обоих положений;
  - Д17: наибольшая сторона листа, чьи клетки сверху на ширине телефона не меньше 24 × 24 CSS px, по measurements 4.1 — в устройстве 3.9; строка «В реестр spec» в `run/QUESTIONS.md`: эта сторона — в руководстве формата модуля для сцен `cells` перед учениками на телефонах;
  - устройство 3.9 (язычки), строки Д16 и Д17 удалить.
- **Мой шаг:** посмотреть язычки на `just author` и по `just look` и сказать, что поправить.
- **Решить при планировании:** как прореживать «на столе» и «сверху», где подписи идут по-разному; какая линия получает язычок на нечётном числе линий; нужен ли новый замер для Д17 или хватает measurements 4.1.
- **Как проверить:** `just ci`; на снимках 26 × 26 диски не пересекаются и край листа виден; каждая линия по-прежнему сгибается клавишами и протяжкой.
- **Разделы:** Д16, Д17; measurements 4.1; docs/architecture.md 3.9; R21; `.claude/rules/drawing.md`.

#### T31. Ядро перебора и ключ-счёт

- **Цель:** слой доказывает ключ, который есть счёт, максимум или минимум, со свидетелем, так же как ядро поиска доказывает наименьшее число ходов; форма такого ключа предложена spec.
- **Сделать:**
  - ядро перебора в `cores/` на графе состояний ядра поиска: счёт состояний, которые отвечают цели, — в том числе с точностью до симметрий, которые даёт сцена; счёт путей до цели; максимум и минимум меры, которую цель даёт состоянию, по достижимым состояниям;
  - новые формы `ProofJson` со свидетелем каждой; `cores/vector.schema.json` — следующая версия; интерфейс вида (`cores/kind.ts`) — как цель объявляет форму ключа и меру;
  - вход пакета и его проверка в `scripts/package.ts`;
  - показы решателя оболочки для такого ключа — что дают `show_distance`, `show_best_path`, `show_outcomes` и шаг урока на сцене со счётом;
  - строка «В реестр spec» к В8 в `run/QUESTIONS.md`: ключ сцены — счёт, максимум или минимум, их форма в сегменте `interactive` и в задаче;
  - запись журнала; устройство 3.3, 3.6.
- **Решить при планировании:** какие формы ключа и их свидетели; потолок перебора — тот же потолок вида или свой; счёт путей — по слоям графа или отдельным перебором; что видит ученик и тьютор при ключе-счёте; совместимость прежних векторов.
- **Не делать:** цели `cells` — T32 и дальше.
- **Как проверить:** `just ci`; тесты ядра на малых графах с ключами, посчитанными рукой; прежние векторы доказываются как были; покрытие ядра 100%.
- **Разделы:** docs/architecture.md 3.3, 3.6, 3.9; R02, R08, R09, R11; В3, В8; `cores/search.ts`, `cores/kind.ts`, `cores/vector.schema.json`.

#### T32. Счёт на операциях `cells`, что уже есть

- **Цель:** классы `cells`, чьи операции уже есть, а ключ — счёт или экстремум, получают цель и доказанный ключ.
- **Сделать:**
  - цели счёта: клетки, до которых доходит фигура (`grid-56-d1-1`, `grid-56-d4-4`, лабиринт `enum-34-d3-8`, `enum-56-d3-4`); дыры открытого листа после прокола (`paper`); периметр и площадь фигуры из меток; наибольший периметр фигуры из четырёх клеток;
  - векторы по этим задачам `olympiad-math` на `fd369b0`; следующая минорная версия схемы `cells`;
  - что рисунок показывает на такой цели — счёт в панели, отмеченное, что посчитано, — и ручки показа решателя;
  - устройство 3.9 — классы и цели; запись журнала.
- **Решить при планировании:** имена и параметры целей; мера наибольшего периметра — цель над краской или своя операция; что видно ученику до ответа.
- **Как проверить:** `just ci`; ключи векторов — ответы задач курса; `just graphs` — графы новых сцен в потолке.
- **Разделы:** docs/architecture.md 3.9, таблица классов; R09, R10; T31; задачи `olympiad-math` на `fd369b0`.

#### T33. Числовая таблица: правила

- **Цель:** `cells` ведёт числа в рядах ширины n — клетки, пронумерованные в порядке чтения, с метками и шагами по этому порядку, — для классов `number-divisibility`.
- **Сделать:**
  - режим листа или операция: ширина, первое и последнее число, клетки пронумерованы в порядке чтения; шаг вперёд или назад на k по порядку; метки на числах;
  - цели: число в клетке, счёт отмеченных в диапазоне, наименьшее оставшееся, наибольшая недостижимая сумма — по классам таблицы 3.9;
  - векторы по задачам `div-56-*`, что относятся к виду; следующая минорная версия схемы;
  - устройство 3.9 — числовая таблица и граница вида; запись журнала.
- **Решить при планировании:** форма сцены; режим листа или операция; какие задачи `div-56-*` не вида (`d1-1`, `d4-3`, `d3-3` — по таблице 3.9); как наибольшая недостижимая сумма ложится на ядро T31.
- **Как проверить:** `just ci`; ключи векторов — ответы задач курса; граф таблицы чисел до 100 в рядах по 4 — в потолке.
- **Разделы:** docs/architecture.md 3.9, «Not the kind's» и таблица классов; R09; T31; задачи `olympiad-math` на `fd369b0`.

#### T34. Числовая таблица: рисунок и ручки

- **Цель:** числовая таблица рисуется и играется в обоих положениях камеры, и ИИ зовёт её ходы ручками.
- **Сделать:**
  - числа в клетках, не мельче нижнего предела слов; метки; шаг по порядку касанием и клавишами; ход переходит на следующий ряд видно;
  - ручки хода, их файл и тесты по образцу ручек `cells`; векторы — через ручки и в движках;
  - устройство 3.9 — рисунок.
- **Мой шаг:** посмотреть рисунок на `just author` и по `just look` и сказать, что поправить.
- **Решить при планировании:** как видно шаг через конец ряда; где число, когда клетка несёт и метку.
- **Как проверить:** `just ci`; каждый вектор таблицы — касанием и через ручки; снимки в двух темах.
- **Разделы:** docs/architecture.md 3.7, 3.9; R21, R22; T30, T33; `.claude/rules/drawing.md`.

#### T35. Пути по сетке: правила

- **Цель:** `cells` ведёт путь от клетки к клетке, и ключ — число путей или экстремум маршрута — доказан.
- **Сделать:**
  - операция пути: шаги, которые разрешает сцена (вправо и вниз, или по сторонам), в обход дыр и стен, через заданную клетку; состояние — путь;
  - цели: путь до клетки; число путей; самый длинный замкнутый маршрут — если ядро T31 его держит, иначе строкой долга;
  - векторы по `enum-12-d3-5`, `enum-34-d4-3`, `enum-56-d3-3`, `enum-56-d3-5`, `par-56-*` с маршрутом; минорная версия схемы;
  - устройство 3.9; запись журнала.
- **Решить при планировании:** путь — операция или режим фигуры `step`; счёт путей — по графу состояний пути или по слоям графа клеток; потолок для путей на 6 × 6.
- **Как проверить:** `just ci`; ключи векторов — ответы задач курса; `just graphs` — в потолке.
- **Разделы:** docs/architecture.md 3.9, таблица классов; R09, R11, R12; T31; задачи `olympiad-math` на `fd369b0`.

#### T36. Пути по сетке: рисунок и ручки

- **Цель:** путь рисуется и ведётся в обоих положениях камеры, и ИИ зовёт его ходы ручками.
- **Сделать:**
  - линия пути по центрам клеток, её начало и конец; шаг касанием соседней клетки и протяжкой; отмена шага — отменой оболочки;
  - ручки хода, их файл и тесты; векторы через ручки и в движках;
  - устройство 3.9 — рисунок.
- **Мой шаг:** посмотреть рисунок на `just author` и по `just look` и сказать, что поправить.
- **Решить при планировании:** протяжка пути и протяжка сгиба на одной сцене; вид пути «на столе».
- **Как проверить:** `just ci`; каждый вектор путей — касанием и через ручки; снимки в двух темах.
- **Разделы:** docs/architecture.md 3.7, 3.9; R21, R22; T30, T35; `.claude/rules/drawing.md`.

#### T37. Узлы, стороны и разрезы: правила

- **Цель:** `cells` ведёт метки на узлах и сторонах сетки и разрез по сторонам клеток, с частями и областями, для классов «разрезание на части» и «сетки и области».
- **Сделать:**
  - узлы и стороны как места листа — их имена, как у клеток и линий; метка на узле или стороне; разрез по стороне клетки и по целой линии, разрыв листа;
  - части и области, на которые разрез делит лист, — как их читает цель;
  - цели: число частей, областей, узлов, сторон, разрывов; число способов разрезать на равные части — с точностью до симметрий, если это даёт T31;
  - векторы по `grid-56-d2-4`, `d3-4`, `d4-1`, `d4-2`, `gaps-56-d2-1`, `d2-2`, `d3-1`, `d3-2`, `d4-2`; минорная версия схемы;
  - устройство 3.9; запись журнала.
- **Решить при планировании:** имена узлов и сторон; разрез — операция одна или две (сторона и линия); как стена и разрез соотносятся; потолок для способов разрезать.
- **Как проверить:** `just ci`; ключи векторов — ответы задач курса; `just graphs` — в потолке.
- **Разделы:** docs/architecture.md 3.9, таблица классов; R09, R11; T31; задачи `olympiad-math` на `fd369b0`.

#### T38. Узлы, стороны и разрезы: рисунок и ручки

- **Цель:** узлы, стороны и разрезы рисуются и ведутся в обоих положениях камеры, и ИИ зовёт их ходы ручками.
- **Сделать:**
  - метки на узлах и сторонах; разрез по стороне касанием и протяжкой; части после разреза — видно разошедшимися или своим тоном;
  - ручки хода, их файл и тесты; векторы через ручки и в движках;
  - устройство 3.9 — рисунок.
- **Мой шаг:** посмотреть рисунок на `just author` и по `just look` и сказать, что поправить.
- **Решить при планировании:** попадание по стороне и узлу на мелких клетках; как видны части; протяжка разреза рядом с протяжкой сгиба.
- **Как проверить:** `just ci`; каждый вектор — касанием и через ручки; снимки в двух темах.
- **Разделы:** docs/architecture.md 3.7, 3.9; R21, R22; T30, T37; `.claude/rules/drawing.md`.

#### T39. Полимино: правила

- **Цель:** `cells` кладёт фигуру-полимино, повёрнутую и отражённую, как разрешает сцена, для классов полимино, разрезания на части и шахматной раскраски.
- **Сделать:**
  - операция фигуры-полимино: форма, поворот и отражение по разрешению сцены, положить и снять; домино — частный случай;
  - цели: фигура покрывает область; число форм из n клеток с точностью до поворота и зеркала; наибольшее число домино; наименьшее число пустых клеток;
  - векторы по `grid-56-d5-3`, `grid-56-d3-4`, `d4-1`, `par-56-*` с домино; минорная версия схемы;
  - устройство 3.9; запись журнала.
- **Решить при планировании:** форма фигуры в сцене; формы с точностью до симметрий — через ядро T31; кладут ли фигуру и краску на одну клетку; потолок для домино на 8 × 8.
- **Как проверить:** `just ci`; ключи векторов — ответы задач курса; `just graphs` — в потолке.
- **Разделы:** docs/architecture.md 3.9, таблица классов; R09, R11; T31, T37; задачи `olympiad-math` на `fd369b0`.

#### T40. Полимино: рисунок и ручки

- **Цель:** полимино рисуется, переносится и поворачивается в обоих положениях камеры, и ИИ зовёт его ходы ручками.
- **Сделать:**
  - фигура на листе и вне его; перенос протяжкой, поворот и отражение касанием и клавишами, снятие;
  - ручки хода, их файл и тесты; векторы через ручки и в движках;
  - устройство 3.9 — рисунок.
- **Мой шаг:** посмотреть рисунок на `just author` и по `just look` и сказать, что поправить.
- **Решить при планировании:** где лежат фигуры до хода; жест поворота на касании; перенос фигуры рядом с протяжкой сгиба.
- **Как проверить:** `just ci`; каждый вектор — касанием и через ручки; снимки в двух темах.
- **Разделы:** docs/architecture.md 3.7, 3.9; R21, R22; T30, T39; `.claude/rules/drawing.md`.

#### T41. Итог эпика: потолок, замер графов, документы

- **Цель:** графы всех новых операций замерены, потолок `cells` подтверждён или изменён, документы говорят, что `cells` теперь умеет.
- **Сделать:**
  - `just graphs` по крупнейшим сценам новых операций в Node и трёх движках — строка `docs/measurements.md`; потолок `cells` — тот же или новый, с доводом в журнале; Д6 — закрыть или уточнить;
  - устройство — статус, 3.3, 3.9 и таблица классов; README; docs/README;
  - run/EPICS.md — что осталось на потом;
  - сухой прогон выпуска, как в T27: `just release-files` в дереве и в чистой копии.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; суммы сухого прогона совпадают.
- **Разделы:** Д6; measurements 2.2; docs/architecture.md 3.3, 3.8, 3.9; R10, R16, R25.
