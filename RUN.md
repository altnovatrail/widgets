# RUN.md — work plan of widgets

What widgets does, does not do and has still to decide — [docs/architecture.md](docs/architecture.md); why — [docs/decisions.md](docs/decisions.md). The platform is in `spec/`, a submodule at tag v0.26.0: the component's card — the one in `spec/docs/architecture.md` whose heading names `widgets`; the order of repositories — `spec/docs/repositories.md`; learners' data and law — `spec/docs/privacy.md`; the platform's decisions — `spec/docs/decisions.md`. Small tasks, one at a time, each reviewed by the author; only the current epic is in detail. The first epic details the component by its card: no code, it decides what to build. Other tables, each a file opening with its rules: 2, epics for later — [run/EPICS.md](run/EPICS.md); 3, questions to the author — [run/QUESTIONS.md](run/QUESTIONS.md); 4, debt — [run/DEBT.md](run/DEBT.md). Open tasks outside an epic — [run/TASKS.md](run/TASKS.md).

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


## Table 1. Current epic — E8. Долги `cells` и первый вид E6 — прямая `line`

**Результат:**
- вид `line` — открытая прямая, с вертикалью как её видом, и кольцо: схема сцены, правила и решатель на ядрах, векторы сцен, рисунок и бандл, ручки, сценарии тестового хоста и шаги урока counting-gaps; бандл `line` — в пробном выпуске;
- ядро точной арифметики — дроби и остатки без округлений, первый потребитель — `line`;
- долги `cells` закрыты: модули рисунка по операциям (Д24), R и F в любой раскладке (Д23), место глаза при ширине, что меняется (Д25), счёт ходов состояния до их перечня (Д26), тест сгиба в WebKit под нагрузкой (Д27).

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T56 | Ядро точной арифметики | Claude | да | — |
| [ ] | T57 | `line`: сцена, режимы и инвентарь классов; открытая прямая | Claude, проверяю я | да | — |
| [ ] | T58 | `line`: кольцо и ключи | Claude | да | T56, T57 |
| [ ] | T59 | `line`: рисунок и бандл | я + Claude | да | T58 |
| [ ] | T60 | `line`: ручки | Claude | да | T59 |
| [ ] | T61 | `line`: сценарии тестового хоста и шаги урока | Claude | да | T60, T64 |
| [ ] | T62 | Д24: модули рисунка `cells` по операциям | Claude | да | — |
| [ ] | T63 | Д23: R и F в любой раскладке | я + Claude | — | T62 |
| [ ] | T64 | Д25: место глаза при ширине, что меняется | Claude | да | T63 |
| [ ] | T65 | Д26: счёт ходов состояния до их перечня | Claude | да | T58 |
| [ ] | T66 | Д27: тест сгиба в WebKit под нагрузкой | Claude | да | T61, T65 |
| [ ] | T67 | Итог эпика: документы и пробный выпуск с `line` | Claude | да | T56–T66 |

**Почему такой порядок.** Две полосы, по агенту на каждую. Полоса `line`: T57 → T58 → T59 → T60 → T61 — каждая задача стоит на предыдущей: правила, потом рисунок, ручки и сценарии. Вторая полоса: T56 идёт рядом с T57 с первой минуты — ядро в `cores/`, вид в `kinds/line/`, — и первым берёт ядро T58; затем T62 → T63 → T64 в `drawing/cells/`: сначала модули разрезаются (Д24 велит сделать это первой задачей на `drawing/cells/`), потом правятся уже разрезанные. T65 правит ядро поиска — после T58, чтобы новый счёт сразу получили оба вида; его замер — в окно без других агентов. T61 ждёт T64: обе могут трогать `template/`. T66 сам создаёт нагрузку и идёт один, последним перед итогом; T67 — когда всё на `e8`.

## Epic E8. Долги `cells` и первый вид E6 — прямая `line`

**Почему эпик такой.** Строки E6 и E7 [run/EPICS.md](run/EPICS.md) и долги Д25–Д27 [run/DEBT.md](run/DEBT.md). Автор при развёртывании (2026-12-04): долги `cells` строки E7 (Д23, Д24) и Д25–Д27 — вместе с первым видом E6, тем, что раньше всего нужен урокам курса; ключи таблицы классов `cells` и остальные виды остаются строками `run/EPICS.md`.

**Решено автором (2026-12-04):**
- первый вид E6 — `line`: по обзору курса ([widget-kinds.html at 503200d](https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/widget-kinds.html)) у него больше всех задач — 169, из них 104 ценных, — и навыков — 8; он центр урока counting-gaps «Конструктор забора», урок для 1–2 классов уже есть в модуле; counting-gaps — первый навык графа `olympiad-math` и основа calendar и geometry-grid; обзор ставит `line` сразу после `cells`. Отвергнуты: `moves` — центр трёх уроков, но его игре нужно ядро игр; `bars` — навыки 5–6 классов; `logic` — новое ядро ограничений;
- режимы `line` в E8 — открытая прямая и кольцо, ровно то, что нужно уроку counting-gaps; вертикаль, этажи, — вид открытой прямой; шкала времени с дорожками и двойная прямая остаются в строке E6;
- ядро точной арифметики — в E8, задачей T56, хотя прямой и кольцу нужна его часть;
- выпуск — только пробный, `just release-files` в дереве и в чистой копии; тег и публикацию в npm автор делает после мержа.

**Бюджеты (R44).** При развёртывании правило `.claude/rules/typescript.md` стояло в 2 байтах от лимита правила, `drawing.md` — на 92 %: слой — чистота, схема вида, векторы сцен — ушёл в `.claude/rules/layer.md`, скрипты снимков, сравнения и замера кадров — в `.claude/rules/look.md`. Запись R21 — 11,7 КБ из 12: рисунок `line` получает свою запись, R21 не растёт. Разделы `docs/architecture.md` — ниже 80 % лимита; новый вид — свои разделы.

**Как эпик выполняется** (слово автора, 2026-12-04):
- после развёртывания эпик ведёт одна сессия-оркестратор, полностью автономно: автора нет до утра, на вопросы агентов отвечает и решения принимает она сама;
- на каждую задачу — отдельный агент (Agent с `isolation: "worktree"`), он делает всю задачу: план, код, тесты, документы, проверки, коммит; задачу «План: да» агент планирует сам и записывает решение блоком «Выяснилось при планировании (автор недоступен, решено исполнителем; запись Rxx)» и записью в `docs/decisions.md`;
- одновременно — не больше двух агентов и никогда две задачи, которые правят одни файлы; замер времени — в окно без других агентов, задача T66 — одна;
- ветка одна на весь эпик — `e8`; по задаче один коммит (`git commit -s`), исполнитель перебазирует его на `e8` и берёт там следующие свободные R, В, Д и малую версию схемы (R45); оркестратор сливает `--ff-only`, ведёт учёт по правилу 9, гоняет проверки и пушит после зелёного; черновик PR открыт с развёртывания, SonarCloud и CodeQL на нём проверяются до конца эпика;
- шаги, где нужен автор, — посмотреть рисунок, телефон, раскладку, — не ждут его: агент делает своё и называет, что проверить; всё автор проверяет сам, когда задачи сделаны;
- закрытие эпика — архив, замер, PR из черновика, мерж — только по слову автора утром.

**Не входит:** шкала времени с дорожками и двойная прямая `line`, другие виды, ядра игр и ограничений (E6); ключи таблицы классов `cells` на потом (E7); тег выпуска и публикация в npm — автор после мержа; Д7 — замер на телефоне.

#### T56. Ядро точной арифметики

- **Цель:** пятое ядро решателей — точная арифметика модели: дроби и остатки без округлений, чтобы вид пересчитывал всё, что видит ребёнок, одинаково при сборке и на устройстве.
- **Сделать:**
  - `cores/arith.ts`: дроби над безопасными целыми — сокращённые, знак в числителе, сравнение, четыре действия, выход за безопасные целые — исключение, как у канонического ключа; деление с остатком, НОД и НОК; запись дроби в JSON состояния и сцены — решить;
  - чистота слоя: без `**`, без приближённых членов `Math`, без `Intl`; тесты со всеми ветвями;
  - точка входа пакета `./cores/arith` — если сборке модуля она нужна, с `scripts/package.ts`; правило `layer.md`, `typescript.md` — по факту;
  - запись в журнале; docs/architecture.md 1, 3.3 — по факту.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** docs/architecture.md 1, 3.3, 3.8; R07, R08; В6 — точные правила видов.
- **Решено автором (2026-12-04):** ядро в E8, отдельной задачей, хотя первым режимам `line` нужна его часть; первый потребитель — T58.
- **Не делать:** время и проценты — с видами, которым они нужны, `cycle` и `bars`.
- **Выяснилось при планировании (автор недоступен, решено исполнителем; запись R48):**
  - дробь в JSON сцены и состояния — строка, как ключи формата модуля, в одной форме — той, в которой отвечает решатель `module-kit` (ключ проверки `fraction` может быть любой дробью своего значения, сцена и состояние — нет): целое как есть, дробь `p/q` в несократимом виде со знаком перед p — `"0"`, `"-3"`, `"7/2"`; у значения один текст, так что два состояния одного значения — одно состояние поиска; читатель сцены не сокращает `2/4` и не берёт число JSON — отвергнуты объект `{num, den}`, пара `[p, q]` и сокращающий читатель;
  - действия точны и на пути: в числах, пока части безопасны, иначе в `bigint`; исключение — только когда безопасным целым не выходит сам сокращённый результат; остаток — от 0 до |b| − 1 при любых знаках, место на кольце;
  - точки входа `./cores/arith` нет: сборка модуля получает ядро через правила вида; первый потребитель, которому оно нужно напрямую, добавит её вместе с `scripts/package.ts`.
- **Сделано (2026-12-04):** ядро `cores/arith.ts` — дроби, четыре действия, сравнение, деление с остатком, НОД и НОК, запись дроби и её часть схемы — с тестами всех ветвей (100 %), запись R48, docs/architecture.md 3.3, правило `layer.md`; ветка `e8`, проверено `just ci` и `docs-check-repo`.

#### T57. `line`: сцена, режимы и инвентарь классов; открытая прямая

- **Цель:** вид `line` в слое — его сцена, схема, правила и решатель открытой прямой — на интерфейсе вида и ядрах, как `cells`.
- **Сделать:**
  - инвентарь классов `line` по обзору курса — 19 классов 8 навыков: что берут прямая и кольцо в E8, что ждёт шкалы времени и двойной прямой, что остаётся листу, — в docs/architecture.md;
  - сцена, ходы, состояние, цели и ключи открытой прямой: столбы и промежутки, распилы и куски, этажи и пролёты, места «включительно» — какие ходы (поставить и убрать столб, распил, прыжок с шагом) и счётчики — решить по задачам курса counting-gaps ([olympiad-math's tasks at fd369b0](https://github.com/altnovatrail/modules/tree/fd369b0bacda9d942f8721b9feae24cee8a60947/modules/olympiad-math/tasks), `gaps-*`) и уроку `counting-gaps-grades-1-2`;
  - реестр операций и целей, как у `cells` (`kinds/cells/registry.ts`), или закрытый перечень — решить; вертикаль — член сцены открытой прямой, не режим;
  - схема `kinds/line/line.schema.json` и `just schemas`; пределы состояний и работы; векторы сцен по классам и сцены, что не решаются; `kinds/vectors.test.ts`; четыре точки входа в `package.json`;
  - раздел docs/architecture.md «The kind `line`» после разделов `cells`; запись в журнале; если меняется то, что карточка spec говорит о `line`, — строка «В реестр spec».
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; векторы задач курса доказаны.
- **Разделы:** строка E6; docs/architecture.md 1, 3.3, 3.9 — как образец вида; R08, R09, R26; В3, В15.
- **Решено автором (2026-12-04):** `line` — первый вид E6; в E8 — открытая прямая и кольцо; вертикаль — вид открытой прямой.
- **Мой шаг:** прочитать раздел вида и его запись — утром, вместе с остальными шагами.
- **Риски:** интерфейсу вида может понадобиться новый член — тогда это правка `cores/kind.ts` с тестами обоих видов.

#### T58. `line`: кольцо и ключи

- **Цель:** кольцо и ключи всех классов прямой и кольца, что входят в E8, — на ядрах поиска, перебора и точной арифметики.
- **Сделать:**
  - режим кольца: замкнутая линия, круг и периметр — столбов и промежутков поровну;
  - ключи — наименьшее число ходов, счёт, наибольшее или наименьшее, что просят классы; длины и шаги — через `cores/arith.ts`;
  - векторы классов кольца, периметра, прыжков с шагом и встречного движения, если инвентарь T57 их берёт; схема — следующая малая версия;
  - графы крупнейших сцен в пределах: `just graphs` — если скрипт берёт вид, иначе тест предела; замер — `docs/measurements.md`, по сигналу оркестратора;
  - docs/architecture.md, разделы `line`, и журнал — по факту.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; векторы задач курса доказаны.
- **Разделы:** T57; R26, R47; measurements 2.4.
- **Риски:** замер времени — только в окно без других агентов.

#### T59. `line`: рисунок и бандл

- **Цель:** прямую, вертикаль и кольцо можно играть касанием в трёх движках, бандлом из одного файла.
- **Сделать:**
  - `drawing/line/`: `main.ts`, чистые модули без DOM — что лежит и что значит жест — с тестами в Node, `style.css` с токенами обеих тем, слова в `text.ts` по-английски и по-русски; бандл — `scripts/bundle.ts` берёт вид по папке;
  - тесты движков: векторы касанием, выборка `SAMPLE`; цель касания — не меньше 24 CSS px;
  - `just look` и `just author` — для любого вида, сейчас только `cells` (`scripts/look.ts`);
  - правила `drawing.md` и `look.md`; раздел docs/architecture.md «The drawing and the handles of `line`»; своя запись в журнале — R21 не растёт.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; снимки `just look` в обеих темах и на `--phone` просмотрены агентом, сцены для автора названы в «Сделано».
- **Разделы:** R21, R28, R46; measurements 4.1.
- **Мой шаг:** посмотреть прямую, вертикаль и кольцо на странице автора и на телефоне — утром.

#### T60. `line`: ручки

- **Цель:** у `line` свои ручки с классами прав, как у `cells`.
- **Сделать:**
  - `kinds/line/line.handles.json`, за ручками `shell/handles.json`: ход каждой операции — `solve`; показы решателя — `show`, ручка `show` решателя не достигает; имена частей;
  - `drawing/line/handles.ts`, `show.ts`, `showing.ts`; `handles.test.ts` — все векторы через ручки; точка входа ручек в пакете;
  - docs/architecture.md 3.7 и раздел рисунка `line` — по факту.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** R06, R19; docs/architecture.md 3.7; В9.

#### T61. `line`: сценарии тестового хоста и шаги урока

- **Цель:** тестовый хост открывает бандл `line` как хост платформы и играет ручки и шаги урока «Конструктор забора».
- **Сделать:**
  - сценарии `template/` для `line`: ручки в режимах ребёнка и взрослого, пачка вызовов как один шаг отмены, шаги урока с развилкой «точки или промежутки? прямая или кольцо?» через `view`;
  - тесты соответствия spec на `line` в трёх движках;
  - правило `template.md`, docs/architecture.md 3.2, 3.6 — по факту.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** R05, R06; docs/architecture.md 3.2, 3.6; В8.

#### T62. Д24: модули рисунка `cells` по операциям

- **Цель:** задача на рисунке `cells` читает модуль своей операции, а не 52–57 КБ.
- **Сделать:**
  - `drawing/cells/tablePlay.ts` и `tableList.ts` — и их тесты, 69–73 КБ, — разрезать по тому, что они рисуют и играют: лист, числовая таблица, пути, разрезы, фигуры; поведение не меняется;
  - правило `drawing.md` — перечень чистых модулей; Д24 закрыть.
- **Как проверить:** `just ci` зелёный; снимки `just look` до и после совпадают.
- **Разделы:** Д24; R21 — 11,7 КБ из 12, в его следствии остаётся `drawing/cells/`; measurements 1.2.
- **Не делать:** правок поведения — они в T63 и T64.

#### T63. Д23: R и F в любой раскладке

- **Цель:** фигура поворачивается клавишами R и F и в русской раскладке.
- **Сделать:**
  - `drawing/cells/gesture.ts` читает и место клавиши, `KeyboardEvent.code` (`KeyR`, `KeyF`);
  - тест в Node и в движках: событие с кириллической буквой и кодом клавиши;
  - R43 — по факту; Д23 закрыть.
- **Как проверить:** `just ci` зелёный.
- **Разделы:** Д23; R43.
- **Мой шаг:** нажать R и F в русской раскладке на странице автора — утром.

#### T64. Д25: место глаза при ширине, что меняется

- **Цель:** хост, который сначала кладёт iframe на временную ширину — 300 CSS px по умолчанию или растущую анимацией, — не закрепляет этой шириной место глаза `cells`.
- **Сделать:**
  - решить: место ставится заново при смене ширины до первого касания ученика, переключателя и `turn_camera`, или иначе — с доводом и отвергнутым;
  - тест в движках: хост меняет ширину iframe после загрузки документа;
  - R46 — на месте; Д25 закрыть или переписать на то, что остаётся за хостом `canvas`.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** Д25; R46; measurements 4.1.

#### T65. Д26: счёт ходов состояния до их перечня

- **Цель:** сцена за пределом работы останавливается, не прочитав и не перечислив все ходы первого состояния — у фигур из шести клеток на 26 × 26 их 121 136.
- **Сделать:**
  - число ходов состояния или их работа, которые вид даёт до перечня, — необязательный член интерфейса вида, — и чтение сцены, что останавливается за пределом; у `cells` — фигуры, у `line` — если нужно; сборка и устройство по-прежнему отказывают одной и той же сцене;
  - замер `just graphs` на замене телефона до и после — `docs/measurements.md`;
  - R47 — на месте; Д26 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; ни одна сцена курса и ни один вектор не отказаны.
- **Разделы:** Д26; R08, R47; measurements 2.4.
- **Риски:** замер — только по сигналу оркестратора, в окно без других агентов.

#### T66. Д27: тест сгиба в WebKit под нагрузкой

- **Цель:** знать, теряется ход или опаздывает, и чтобы `just ci` не краснел без вины изменения.
- **Сделать:**
  - гонять тест «leaves no part of a fold behind once it settles, on a fold over a hole, from above» (`drawing/cells/engines.test.ts`) в WebKit в цикле под нагрузкой — например, рядом с `ci-test` — и записать, сколько раз он упал;
  - найти причину и исправить: ход до того, как глаз встал сверху, или таймеры WebKit под нагрузкой;
  - не воспроизводится за 200 прогонов — записать в Д27 число прогонов и нагрузку и оставить строку; иначе закрыть.
- **Как проверить:** `just ci` зелёный; число прогонов и падений — в «Сделано».
- **Разделы:** Д27.
- **Риски:** задача сама создаёт нагрузку — идёт одна.

#### T67. Итог эпика: документы и пробный выпуск с `line`

- **Цель:** документы говорят о `line` и ядре точной арифметики, и выпуск после мержа выходит с бандлом `line`.
- **Сделать:**
  - статус docs/architecture.md, README и docs/README — по факту;
  - сухой прогон `just release-files` следующей версии линии выпусков в дереве и в чистой копии из `git archive` под umask 077: суммы совпадают, `line.html`, `line.bundle.json` и `line.handles.json` в выпуске;
  - run/EPICS.md — что осталось на потом; строки В и Д, которые остались, — в `run/`; мелочи ревью эпика.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; суммы сухого прогона совпадают.
- **Разделы:** docs/architecture.md 1, 3.5; README; docs/README.md; R42.
- **Решено автором (2026-12-04):** выпуск — только пробный; тег и публикация в npm — автор после мержа.
