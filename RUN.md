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

## Table 1. Current epic — E2. Слой вида `cells`

**Результат:**
- репозиторий собирает и проверяет TypeScript: lint, типы, тесты с покрытием в Codecov, уязвимости и лицензии — в CI на каждом PR;
- вид `cells` без рисунка: лист, расширяемые операции и цели, решатель на ядре поиска с потолком состояний; векторы сцен проходят в CI;
- npm-пакет `@altnovatrail/widgets` собирается и проверяется так, как его возьмёт потребитель, но не выпускается.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T08 | TypeScript: инструменты, CI и чистота слоя | я + Claude | да | — |
| [ ] | T09 | Интерфейс вида и ядро поиска по состояниям | Claude | да | T08 |
| [ ] | T10 | `cells`: лист, операции и цели, инвентарь классов | Claude, проверяю я | да | T09 |
| [ ] | T11 | `cells`: сгибы и раскраска, векторы сцен | Claude | да | T10 |
| [ ] | T12 | `cells`: вторая группа операций | Claude | да | T11 |
| [ ] | T13 | `cells`: третья группа операций | Claude | да | T12 |
| [ ] | T14 | Пакет `@altnovatrail/widgets` и итог эпика | Claude | да | T09–T13 |

**Почему такой порядок.** T08 даёт инструменты и проверку чистоты слоя: без них ни одна строка кода не проверена. T09 — общий интерфейс вида и ядро поиска, на них стоит любой вид. T10 решает, как устроен лист `cells` и как в него входит новая операция, и раскладывает классы задач черновика по операциям и целям; какие группы операций берут T12 и T13, называет она. T11 переносит движок сгибов прототипа и вводит векторы сцен. T12 и T13 добавляют операции по инвентарю T10 и тем проверяют, что новая операция не трогает остального кода вида. T14 собирает пакет и сводит эпик.

## Epic E2. Слой вида `cells`

**Почему эпик такой.** Слою вида не нужен протокол виджета, который ещё ждёт spec (В1–В10), поэтому код начинается с него. `cells` — первый вид: движок сгибов есть в прототипе, а классов задач у вида больше всего среди геометрических навыков. Автор при планировании (2026-12-02): операций у `cells` больше четырёх из строки эпика — в `docs/draft/widget-kinds.html` к виду относятся 15 классов задач шести навыков, — а классов со временем станет больше, и понадобятся новые операции; поэтому вид — лист и расширяемый набор операций и целей, а не закрытый список. Генератор мест зерна отложен: правила `cells` ничего не тянут случайно (Д2).

**Не входит:** рисунок вида, оболочка, протокол, тестовый хост, бандлы и выпуск — E3; генератор мест зерна — Д2; ядра игры, ограничений и точной арифметики — с видом, которому они нужны.

#### T08. TypeScript: инструменты, CI и чистота слоя

- **Цель:** в репозитории есть TypeScript с проверками CI по общему `typescript.yml` `.github`, а слой ядер и видов проверяемо не трогает DOM, часы, `Math.random` и `crypto`.
- **Сделать:**
  - `package.json` (ESM, Apache-2.0, точные версии): TypeScript, Biome, Vitest с покрытием v8, `@types/node` — по образцу `canvas`; `package-lock.json`; `licenses.json`;
  - tsconfig на каждую часть: слой ядер и видов — `lib` только ES, без DOM и без типов Node; тесты и скрипты — с Node;
  - `justfile`: `ci-lint` (Biome, `tsc --noEmit` по каждой части), `ci-test` (Vitest с покрытием в `coverage/lcov.info`), `ci-vuln`, `ci-licenses` (`licenses-check-repo`, `release-verify-npm`), `ci`;
  - проверка чистоты слоя: в исходниках ядер и видов нет `Math.random`, `Date`, `performance`, `crypto`, `globalThis`, таймеров и DOM; нарушение валит `ci-lint`; тест на образце с нарушением;
  - `ci.yml` — job «TypeScript» через `typescript.yml` той же версии `.github`, с `contents: read` и `id-token: write`; `codeql.yml` — `javascript-typescript` с `paths-ignore: docs/draft/**` (часть Д1); `dependabot.yml` — `npm`; `codecov.yml`, если нужен;
  - `.claude/rules/typescript.md` с `paths` части и строка о нём в разделе Environment CLAUDE.md;
  - запись журнала: инструменты TypeScript и чем контейнер отличается от spec, или что не отличается, — почему и что отвергнуто;
  - docs/architecture.md — как собран код; docs/README.md — как собрать и проверить.
- **Мой шаг:** подключить Codecov к репозиторию; после первого зелёного прогона сделать обязательными в правилах `main` «TypeScript / lint», «TypeScript / test», «TypeScript / vuln», «TypeScript / licenses», «CodeQL / analyze (javascript-typescript)» и `codecov/patch`.
- **Решить при планировании:** чем держать чистоту — правилами Biome (`noRestrictedGlobals`, плагин GritQL) или своим скриптом по AST TypeScript; раскладка папок (`cores/`, `kinds/<kind>/`); нужен ли `codecov.yml`.
- **Не делать:** оболочку, бандлы, тесты в браузерах (`engines` — с E3), выпуск.
- **Как проверить:** `just ci` зелёный локально; образец с `Math.random` в слое валит `ci-lint`; первый прогон CI на PR зелёный, отчёт Codecov пришёл.
- **Разделы:** CLAUDE.md, Environment; `spec/RULES.md` — точные версии, лицензии, проверка выпусков; `typescript.yml` `.github` v0.1.37; `justfile` и `package.json` `canvas` на `main`; Д1.

#### T09. Интерфейс вида и ядро поиска по состояниям

- **Цель:** у каждого вида один интерфейс слоя, а ядро поиска по правилам любого вида даёт доказательство сцены и граф состояний в пределах потолка.
- **Сделать:**
  - типы интерфейса вида по устройству: прочесть сцену по схеме или назвать ошибки; ход из сцены, состояния и версии — новое состояние или отказ с причиной; выполнена ли цель; доказательство; граф состояний; потолок вида;
  - канонический ключ состояния для склейки одинаковых, без чисел с плавающей точкой;
  - ядро поиска: обход по слоям; граф всех достижимых состояний с отметкой цели и расстоянием до неё; доказательство — ключ (наименьшее число ходов), свидетель (путь), конечные состояния; недостижимая цель — тоже ключ, свидетель — весь граф; «сцена не решается» — граф больше потолка или сцена неверна; потолок держит весь граф, а не только поиск от сцены;
  - тесты на игрушечном виде в тестах (переливания 3 и 5): ключ, «недостижимо», превышение потолка, расстояния из тупика.
- **Решить при планировании:** форма ключа и доказательства в JSON — их возьмут векторы и пакет; как ядро получает ходы вида — перебором всех ходов из состояния.
- **Не делать:** ядра игры, ограничений, перечисления и точной арифметики — они придут с видом, которому нужны; перечисление — по решению T10.
- **Как проверить:** `just ci`; покрытие ядра не ниже 90%.
- **Разделы:** docs/architecture.md 3.3; R02; решатель сгибов в `docs/draft/widgets-prototype.html`.

#### T10. `cells`: лист, операции и цели, инвентарь классов

- **Цель:** решено и заложено в код, как устроен лист `cells` и как в него входит новая операция или цель, не трогая остального; классы задач черновика разложены по операциям и целям, и названо, что входит в E2.
- **Сделать:**
  - инвентарь: каждый класс задач `cells` из `docs/draft/widget-kinds.html` и прототипа — какие ходы делает ребёнок, какое состояние, какая цель и ключ, какое ядро (поиск или перечисление); группы операций; что берут T11–T13, а что остаётся на потом — строкой эпика в run/EPICS.md;
  - лист: размер, дыры, стены, отметки клеток (цвет, число); состояние; схема сцены JSON Schema 2020-12 с версией и правилом: новая операция или цель — минорная версия, изменение прежней — мажорная;
  - реестр операций и целей: у операции — своя часть схемы, применение хода, перебор ходов для решателя и свои векторы; у цели — своя часть схемы и проверка состояния;
  - чтение сцены по схеме без зависимостей во время работы;
  - запись журнала — почему так и что отвергнуто; устройство — подраздел о `cells`.
- **Решить при планировании:** чем читать сцену без зависимости во время работы — свой код против схемы, проверенный Ajv в тестах, или сгенерированный standalone-валидатор Ajv, который сверяется в `ci-lint`; нужно ли в E2 ядро перечисления (пути по сетке, полимино); где граница между операцией `cells` и новым видом (таблица чисел ширины n).
- **Как проверить:** `just ci`; в docs/architecture.md у каждого класса `cells` есть операция и цель или пометка «потом»; новая пустая операция в тесте подключается без правки остального кода.
- **Разделы:** карточка `widgets` в spec; docs/architecture.md 3.3, 3.4, 3.6; R02, R03, R05; `docs/draft/widget-kinds.html`, `docs/draft/widgets-prototype.html`.

#### T11. `cells`: сгибы и раскраска, векторы сцен

- **Цель:** операции сгиба и раскраски из прототипа и их цели работают на листе T10, а векторы сцен вида проходят в CI.
- **Сделать:**
  - сгиб по линии сетки с переносом закраски и раскраска клетки; цели «закрасить всё» и «закрасить эти клетки»; дыры; сгиб, который ничего не кладёт на лист;
  - схема векторов сцен этого репозитория: сцена, зерно, последовательности ходов с состояниями, выполнена ли цель в каждом, доказательство; прогон векторов всех видов в `ci-test`;
  - `kinds/cells/vectors/` по устройству: дыра, цель на части клеток, пустой сгиб, недостижимая цель, сцена больше потолка, неверная сцена; задачи прототипа (4×4 из A1, 2×6 с дыркой) с их ключами;
  - потолок состояний `cells`.
- **Решить при планировании:** величина потолка — по самым большим сценам класса «Складывание листа»; маска клеток — `bigint` или массив.
- **Как проверить:** `just ci`; ключи совпадают с прототипом.
- **Разделы:** подраздел `cells` в docs/architecture.md (T10); docs/architecture.md 3.3; прототип сгибов.

#### T12. `cells`: вторая группа операций

- **Цель:** группа операций, которую T10 назвала второй, работает на листе и проходит свои векторы, не меняя остального кода вида.
- **Сделать:** операции и цели группы по инвентарю T10, их части схемы (минорная версия), векторы; ядро перечисления, если T10 решила, что оно нужно этой группе.
- **Как проверить:** `just ci`; в diff нет правок общих частей `cells`, кроме реестра.
- **Разделы:** инвентарь T10 в docs/architecture.md.

#### T13. `cells`: третья группа операций

- **Цель:** то же, что у T12, для третьей группы инвентаря T10.
- **Сделать:** как у T12.
- **Как проверить:** как у T12.
- **Разделы:** инвентарь T10 в docs/architecture.md.

#### T14. Пакет `@altnovatrail/widgets` и итог эпика

- **Цель:** пакет собирается так, как его возьмёт сборка модуля, — ESM, без зависимостей во время работы, с типами, схемами и векторами, — и устройство описывает сделанное.
- **Сделать:**
  - сборка `lib/` (`tsc`), `exports` по ядрам и видам, `files`; проверка упакованного архива в `ci-test` — импорт в Node из `npm pack`, без dev-зависимостей, схемы и векторы на месте (по образцу `scripts/package.ts` `canvas`);
  - docs/architecture.md и README — слой `cells` есть, оболочки и выпуска нет; run/EPICS.md — E3 уточнён по сделанному.
- **Не делать:** выпуск и публикацию в npm — это E3.
- **Как проверить:** `just ci`; `npm pack` и импорт архива в чистой папке.
- **Разделы:** R02; docs/architecture.md 3.3.
