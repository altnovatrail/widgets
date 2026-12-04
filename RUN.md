# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.27.0: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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


## Table 1. Current epic — E9. Вид `cards`

**Результат:**
- вид «Карточки», `cards`: сцена карточек в группах, каждая карточка — сцена признаков, варианты на выбор и таблица признаков — строки карточки, столбцы признаки; ход — касание, что выбирает карточку или вариант; части с рамками — каждая карточка, группа, вариант, строка, столбец и клетка; решатель вида доказывает, какие карточки отвечают цели из признаков, — ключ сцены — отсортированные ID этих частей — и пишет векторы сцен;
- ручки `show` (обвести часть), `rewind` (назад к началу шага) и `solve` в файле ручек вида по схеме `widget-protocol/schemas/handles.schema.json` spec;
- рисунок одной панелью, без своей рамки у части, на iPad и на телефоне 390 CSS px, как в макете брифа; часть оболочки из протокола 1.1; соответствие в трёх движках; выпуск, который закрепит `modules`;
- widgets — на теге spec v0.27.0.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T68 | Переход на spec v0.27.0: протокол 1.1, схема ручек spec, форма ключа сцены | Claude | да | — |
| [ ] | T69 | `cards` в слое: сцена, признаки, ход, состояние, части, цели, решатель, векторы | Claude | да | T68 |
| [ ] | T70 | `cards`: картинка карточки из её признаков и карточка задачи | Claude | да | T69 |
| [ ] | T71 | `cards`: панель, части с рамками, касание, бандл и движки | Claude | да | T70 |
| [ ] | T72 | `cards`: ручки `choose` и `show_answer`, показ части и шаг назад оболочки, их права | Claude | да | T71 |
| [ ] | T73 | `cards` на тестовом хосте: этапы урока, ручки по режимам, подсказка из данных урока | Claude | — | T72 |
| [ ] | T74 | Итог эпика: документы и пробный выпуск с `cards` | Claude | да | T68–T73 |

**Почему такой порядок.** Одна полоса: каждая задача стоит на предыдущей — тег и схема ручек, слой, картинка карточки, панель, ручки, сценарии, итог. T70 и T71 разделены, потому что картинка карточки — существо из признаков: цвет, узор, глаза, шляпа, рога, ноги — и карточка задачи с текстом, — отдельный чистый модуль, а панель — раскладка групп, вариантов и таблицы с частями и касанием.

## Epic E9. Вид `cards`

**Почему эпик такой.** spec v0.27.0 (E40 spec, свёрнут после тега для widgets) решил: каждый сложный компонент урока — вид `widgets` с ручками, одной панелью на листе; вид `cards` берёт таблицу признаков у `logic`; ключ сцены — форма доказательства её вида, у `cards` отсортированные ID частей, что отвечают цели. Строка «вид `cards`» из разбиения E40 ([docs/plan/E40.md at c17d3e1](https://github.com/altnovatrail/spec/blob/c17d3e1e539800a9f28d1c75be1e208082c912de/docs/plan/E40.md)) — этот эпик; остальной E40 — `module-kit`, `modules`, `canvas`, `api`, `tutor`, `app` — ждёт выпуска `cards`.

**Решено автором (2026-12-04):** widgets строит `cards` своим эпиком в своём репозитории, не внутри E40 spec; эпик разворачивается сразу после тега spec v0.27.0.

**Основа:** R184 spec, решение об уроке на листе и о ключе сцены — в журнале spec v0.27.0; `widget-protocol/` 1.1 со схемой ручек и примером `examples/handles/valid/cards.yaml`; бриф и макет `spec/draft/interactive-lesson/` — разделы «The lesson», «The mechanics», «Where the work falls», сцены в скрипте `Main.dc.html`; В9, В15.

**Бюджеты (R44).** При развёртывании правило `.claude/rules/drawing.md` стояло на 88 % лимита правила: пофайловый перечень чистых модулей по видам заменён правилом для любого вида, повторы сняты — 79 %. Разделы `docs/architecture.md` — до 70 % лимита; новый вид — свои разделы после `line`.

**Как эпик выполняется** (слово автора, 2026-12-04):
- одна сессия-оркестратор ведёт эпик целиком; сначала она планирует все задачи «План: да» сразу и задаёт автору вопросы, ответы записывает в тела задач блоком «Решено автором (дата)»; после этого — полностью автономно, автора не спрашивает;
- на каждую задачу — отдельный агент (Agent с \`isolation: "worktree"\`): код, тесты, документы, проверки, коммит; что осталось нерешённым после вопросов автору — агент решает сам и записывает блоком «Выяснилось при планировании (решено исполнителем; запись Rxx)» и записью в \`docs/decisions.md\`;
- ветка одна на эпик — \`e9\`; по задаче один коммит (\`git commit -s\`), исполнитель перебазирует его на \`e9\` и берёт там следующие свободные R, В, Д и малую версию схемы (R45); оркестратор сливает \`--ff-only\`, ведёт учёт по правилу 9, гоняет проверки и пушит после зелёного; черновик PR открыт с первой задачи, SonarCloud и CodeQL на нём проверяются до конца эпика;
- шаги автора («Мой шаг») не ждут: агент делает своё и называет, что проверить;
- в конце — сводка автору и стенд для проверки: страницы автора \`cards\`, \`cells\` и \`line\`; архив, замер, PR из черновика и мерж — по слову автора.

**Не входит:** чтение отметок пера и проверка `marks` — `canvas` и `module-kit`; сегмент `interactive`, `classes.yaml`, `class` и формат 0.7 — spec; урок `attributes` — `modules`; хозяин виджета на листе — `canvas`; остальное строки E5 spec; виды E6 и ключи E7.

#### T68. Переход на spec v0.27.0: протокол 1.1, схема ручек spec, форма ключа сцены

- **Цель:** widgets на теге spec v0.27.0: копия протокола 1.1, файлы ручек — по схеме spec, ключ сцены — в форме, которую объявляет схема вида.
- **Сделать:**
  - подмодуль `spec/` на v0.27.0; строки тега в CLAUDE.md и RUN.md;
  - `just widget-protocol` и `just protocol-types` — копия 1.1; тесты оболочки и тестового хоста на 1.1, соответствие в трёх движках;
  - схема ручек: у spec `widget-protocol/schemas/handles.schema.json` в форме widgets — `cores/handles.schema.json` уходит в её пользу или остаётся точкой входа пакета копией, сверенной с ней, — решить (у факта один дом); файлы ручек `cells` и `line` и `shell/handles.json` проходят схему spec;
  - форма ключа: схема сцены вида объявляет форму доказательства — у `cells` и `line` целое или `"unreachable"` — как именно объявить, решить по тексту spec; векторы и проверка ключа пакета;
  - строки таблицы 3, что spec решил к v0.27.0 (В9, В15 и решённые раньше), — удалить; что осталось за строкой E5 spec — оставить; docs/architecture.md и карточка — по факту.
- **Как проверить:** `just ci`, `docs-check-repo`; копия протокола совпадает с выпуском spec (`ci-licenses`).
- **Разделы:** `.claude/rules/release.md` — `just widget-protocol`; `.claude/rules/typescript.md`; docs/architecture.md 3.1, 3.3, 3.7; В-строки `run/QUESTIONS.md`.
- **Решено автором (2026-12-04):**
  - `cores/handles.schema.json` удаляется вместе с точкой входа пакета `./cores/handles.schema.json`: файлы ручек — `shell/handles.json` и каждого вида — тесты держат по копии протокола 1.1, `widget-protocol/schemas/handles.schema.json`; `modules` берёт схему у spec (`@altnovatrail/spec`); у факта один дом;
  - форму ключа схема сцены вида объявляет определением `$defs/key` — JSON Schema ключа рядом с ходом и состоянием: у `cells` и `line` целое от 0 или `"unreachable"`; векторы и проверка пакета держат ключ доказательства по `$defs/key` схемы его вида; схемы `cells` и `line` — следующая малая версия.
- **Выяснилось при планировании (2026-12-04):** по R42 бандлы на протоколе 1.1 поднимают `RELEASE_LINE` до 0.3 — в этой задаче.
- **Выяснилось при планировании (решено исполнителем; записи R56, R57):**
  - форма ключа для видов на ядре поиска — одна, `searchKeySchema` в `cores/search.ts`, её кладут в `$defs/key` схемы `cells` (3.2) и `line` (1.3); проверка пакета из архива держит ключ своей читалкой `fits` из дюжины ключевых слов и падает на незнакомом — Ajv в папку, где архив стоит один, не ставится;
  - `shell/handles.test.ts` держит копию схемы ручек на примерах spec `examples/handles/` и на отказах, на которые опираются оболочка и сервер; тест соглашений самой схемы снят — его держит spec;
  - тег — v0.27.0, не v0.27.1: v0.27.1 переносит только план spec;
  - случаи виджета в соответствии spec 1.1 шлют `init` версии 1.0, а виджет 1.1 берёт только свою: тестовый хост переводит `init` младшей малой версии той же старшей в версию бандла (`spokenIn`, R57), виджет не меняется; вопрос spec — В21;
  - строки таблицы 3: удалены В4, В5, В6 (решены в карточках, глоссарии и Т-24 spec), В9 (форма файла ручек и права — протокол 1.1 и карточка) и В15 (R184 spec); оставлены В3, В8, В16, В20 — их работа за строкой E5 spec, и В11, В18, В19 — их задачи в spec ещё открыты.
- **Сделано (2026-12-04):** spec на v0.27.0, копия протокола 1.1 и типы, `RELEASE_LINE` 0.3, `cores/handles.schema.json` и его точка входа сняты — файлы ручек по схеме протокола, `$defs/key` в схемах `cells` 3.2 и `line` 1.3 с проверкой в векторах и пакете (R56), случаи spec в версии бандла (R57, В21), документы и таблица 3; ветка `e9`; проверено `just ci`, `docs-check-repo`, `/code-review high`.

#### T69. `cards` в слое: сцена, признаки, ход, состояние, части, цели, решатель, векторы

- **Цель:** вид `cards` в слое — сцена, схема, правила и решатель — на интерфейсе вида, как `cells` и `line`.
- **Сделать:**
  - сцена по брифу: карточки в группах, у карточки ID и признаки — какие признаки и значения (цвет, узор, глаза, шляпа, рога, ноги …) задаёт сцена, а не вид, — решить; варианты на выбор; таблица признаков — строки карточки, столбцы признаки; карточка задачи (Узнай) — текст условия и признаки класса;
  - ход — касание, что выбирает карточку или вариант; состояние — выбранное; одиночный или множественный выбор — по сцене; что отменяет выбор — решить;
  - части с ID: карточка, группа, вариант, строка, столбец, клетка — ID стабильны и понятны наставнику (`A`, `row:A`, `cell:A:horns` или иначе — решить);
  - цель из признаков: «есть», «нет», их сочетания, «отличается от всех»; ключ — отсортированные ID частей, что отвечают цели; схема сцены объявляет эту форму (T68); подсказка и разбор — что даёт решатель без графа состояний;
  - векторы сцен — все сцены макета: Загадка, Ключ, Развилка, Сам, Узнай, Шкатулка — по `Main.dc.html` брифа, с ключами брифа; `kinds/vectors.test.ts`; четыре точки входа в `package.json`; `just schemas`;
  - раздел docs/architecture.md «The kind `cards`» после `line`; запись в журнале.
- **Как проверить:** `just ci`, `docs-check-repo`; ключи сцен макета совпадают с брифом (Ключ — B, Развилка — A и B, Сам — D).
- **Разделы:** R184 spec — вид `cards` и ключ сцены; бриф: «The lesson», «The mechanics»; `.claude/rules/layer.md`; docs/architecture.md 3.3, 3.12 — как образец вида.
- **Риски:** интерфейсу вида без графа состояний может понадобиться новый член `cores/kind.ts` — тогда с тестами `cells` и `line`.
- **Решено автором (2026-12-04):**
  - признаки задаёт сцена — её таблица признаков: признак и его значения; карточка даёт значение каждому признаку; цель называет признаки, которые читает, — поэтому «отличается от всех» в Сам не считает цвет; картинка (T70) рисует знакомые ей признаки существа, остальные — подписью;
  - выбор — по сцене, один или несколько: в одиночном касание другой карточки переносит выбор; повторное касание выбранной снимает его; плюс `undo` и `reset` оболочки;
  - ID частей: карточка, группа, вариант — ID из сцены (`A`, `bips`); строка `row:<карточка>`, столбец `col:<столбец>`, клетка `cell:<карточка>:<столбец>` — по ID карточки и ID столбца сцены; от раскладки не зависят;
  - цель — в двух формах: явные признаки (есть, нет, их сочетания, «отличается от всех» по названным признакам) и «как группа» — у карточки все значения, общие для всех карточек группы; для неё решатель выводит правило из группы и доказывает ключ (Загадка и Шкатулка — C);
  - ключ `cards` — по `$defs/key` её схемы (T68): отсортированный массив разных ID частей;
  - таблица признаков: столбец — условие из сцены (признак и значение или его отсутствие, с подписью); клетки пусты и касанием не заполняются — это части с рамками для чтения отметок пера; состояние — только выбранное;
  - карточка задачи (Узнай) — только текст условия, без рисунков макета.

#### T70. `cards`: картинка карточки из её признаков и карточка задачи

- **Цель:** карточка рисуется из своих признаков — существо, как в макете, — и карточка задачи с текстом, чистым модулем без DOM.
- **Сделать:**
  - `drawing/cards/picture.ts`: существо из признаков сцены — тело и цвет, узор, глаза, шляпа, рога, ноги — по рисункам `Main.dc.html` брифа (свои фигуры, не копия кода макета); признак, которого картинка не знает, — подпись словами, не ошибка; карточка задачи — текст в рамке размера карточки;
  - размеры: iPad и телефон 390 CSS px — карточки меньше, как в макете; цвета — токены, тёмная тема;
  - тесты в Node; снимки `just look` трёх движков, светлая и тёмная тема, 390 px.
- **Как проверить:** `just ci`; снимки рядом со скриншотами макета.
- **Разделы:** бриф: «The mechanics» — «The phone»; `.claude/rules/drawing.md`, `.claude/rules/look.md`.
- **Мой шаг:** сравнить снимки с макетом.
- **Решено автором (2026-12-04):**
  - существо — SVG, нарисованный кодом из признаков, своими фигурами по образу макета: тело в цвете признака с тенью, узор — полоски или пятна, от одного до трёх глаз, рога, шляпа, две или три ноги; цвета — токены со светлой и тёмной темой; признак, которого картинка не знает, — подпись словами;
  - карточка задачи — только текст условия в рамке размера карточки; рисунки макета — дерево, корзины, весы — не рисуются;
  - клетки таблицы пусты; ✓ и ✗ рисует только показ `show_answer` (T72).

#### T71. `cards`: панель, части с рамками, касание, бандл и движки

- **Цель:** `cards` играется касанием в трёх движках одной панелью без своей рамки у части, бандл одним файлом.
- **Сделать:**
  - раскладка панели: группы, варианты, таблица признаков (строки 30 + 76 + 76 на 28 на телефоне, как в брифе), тонкие линии между частями; ничего не прыгает при смене ширины;
  - каждая часть сообщает рамку протоколу; касание выбирает карточку или вариант; выбор — синее кольцо и «мой выбор», как в Загадке; клавиатура;
  - `main.ts`, `style.css`, бандл через `scripts/bundle.ts`; `drawing/cards/engines.test.ts`, доли векторов, выборка `sample.ts`; цель касания от 24 CSS px;
  - замер кадров и графа на заменителе телефона, если решатель — не мгновенный.
- **Как проверить:** `just ci`; `just author 8040 cards` на 640 и 390 px.
- **Разделы:** `.claude/rules/drawing.md`, `.claude/rules/template.md`; docs/architecture.md 3.14 — как образец.
- **Мой шаг:** пройти сцены макета на странице автора.
- **Решено автором (2026-12-04):** касание выбирает и снимает выбор по правилам T69; клетка таблицы касание не принимает — она место для пера; ✓ и ✗ в клетках — только показ `show_answer`.

#### T72. `cards`: ручки `choose` и `show_answer`, показ части и шаг назад оболочки, их права

- **Цель:** наставник действует на `cards`, как ребёнок: показывает часть, отводит шаг назад, во взрослом режиме выбирает.
- **Сделать:**
  - `kinds/cards/cards.handles.json` по схеме ручек spec, как пример `examples/handles/valid/cards.yaml` spec: `show_part` — обвести часть, `rewind_step` — к началу шага, `choose` — класс `solve`; что из них уже есть у оболочки (`highlight`, `undo`, `reset`) и как имена примера spec ложатся на ручки оболочки — решить;
  - показ — синий пунктир и «Пип показывает» (слова в `text.ts`, ru и en); права оболочки: ребёнку на задаче — `show` и `rewind`;
  - `handles.test.ts` — каждый ход векторов через ручки.
- **Как проверить:** `just ci`; ручки на странице автора через `host.request("call", …)`.
- **Разделы:** `.claude/rules/drawing.md` — ручки; docs/architecture.md 3.7; В9.
- **Решено автором (2026-12-04):**
  - имена — оболочки, не примера spec: показ части — `highlight` (обвести часть по ID: синий пунктир и «Пип показывает»), шаг назад — `reset` и `undo` (`reset` в уроке кладёт вид шага заново — «к началу шага»); псевдонимов `show_part` и `rewind_step` нет;
  - свои ручки `cards` — только класса `solve`: `choose` — выбрать карточку или вариант, как касание; `show_answer` — показ решателя: обвести части, что отвечают цели, и заполнить таблицу ✓ и ✗ как показ, не состояние;
  - строка «В реестр spec» в `run/QUESTIONS.md`: выровнять пример spec `widget-protocol/examples/handles/valid/cards.yaml` под имена ручек оболочки и `cards`.

#### T73. `cards` на тестовом хосте: этапы урока, ручки по режимам, подсказка из данных урока

- **Цель:** тестовый хост проводит `cards` по этапам урока и зовёт ручки, как будут звать хозяин `canvas` и наставник.
- **Сделать:** сценарии в `template/`: шаги урока через `view`; ручки в режимах ребёнка и взрослого, пачка — один шаг отмены; `call` из данных урока — подсказка, что показывает часть (протокол 1.1); в трёх движках.
- **Как проверить:** `just ci`.
- **Разделы:** `.claude/rules/template.md`; docs/architecture.md 3.2.

#### T74. Итог эпика: документы и пробный выпуск с `cards`

- **Цель:** документы говорят о `cards`, пробный выпуск несёт его бандл, файл бандла и ручки.
- **Сделать:** docs/architecture.md, README, правила частей — по факту; `just release-files` в дереве и в чистой копии с `cards`; номер выпуска — по R42; `/code-review high` по эпику; если карточка spec о widgets расходится с тем, что вышло, — строка «В реестр spec».
- **Как проверить:** `just ci`, `docs-check-repo`, суммы `SHA256SUMS` в дереве и копии совпадают.
- **Разделы:** `.claude/rules/release.md`; R42.
- **Выяснилось при планировании (2026-12-04):** номер выпуска по R42 — линия 0.3, которую поднимает T68 (протокол 1.1 в бандлах); пробный выпуск — `0.3.0`; настоящий выпуск после мержа делает CI.

