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

## Table 1. Current epic — E3. Оболочка, тестовый хост и первый выпуск

**Результат:**
- долги закрыты первыми: черновиков `docs/draft/` нет (Д1), генератор зерна формата — в слое (Д2), цель `cells` знает операции сцены (Д5), ходы `cells` замерены в движках браузеров и укладываются в потолок (Д4);
- оболочка ведёт сторону виджета протокола по черновику схем этого репозитория: канал, состояние и его версия, сид, ручки с правами режимов, шаги урока;
- `cells` рисуется, играется и вызывается ИИ через свои ручки; тестовый хост проверяет его в CI на Chromium, WebKit и Firefox;
- первый выпуск по тегу: бандл `cells`, пакет `@altnovatrail/widgets` в npm, файл ручек, список отозванных бандлов.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T15 | Д1: удалить черновики `docs/draft/` | Claude | — | — |
| [ ] | T16 | Д2: генератор мест зерна | Claude | да | — |
| [ ] | T17 | Д5: цель `cells` знает операции сцены | Claude | да | — |
| [ ] | T18 | Д4: скорость ходов `cells` в движках | Claude | да | T17 |
| [ ] | T19 | Черновик протокола: схемы сообщений | Claude, проверяю я | да | — |
| [ ] | T20 | Оболочка: канал, состояние и сид | Claude | да | T16, T19 |
| [ ] | T21 | Оболочка: ручки и права | Claude | да | T20 |
| [ ] | T22 | Оболочка: шаги урока | Claude | да | T20 |
| [ ] | T23 | Рисунок `cells` и бандл | я + Claude | да | T18, T20 |
| [ ] | T24 | Ручки `cells` | Claude | да | T21, T23 |
| [ ] | T25 | Тестовый хост | я + Claude | да | T20, T23 |
| [ ] | T26 | Сценарии ручек, урока и сида | Claude | да | T21, T22, T24, T25 |
| [ ] | T27 | Первый выпуск и итог эпика | я + Claude | да | T15–T26 |

**Почему такой порядок.** Долги — первыми, по слову автора. T15 убирает черновики, которые сессия может принять за устройство. T16 даёт генератор, из которого оболочка выдаёт виду его места случайности. T17 меняет чтение цели раньше, чем на нём встанут рисунок и ручки, а T18 решает, какой потолок увидит устройство, раньше рисунка. Затем T19 — черновик схем, на котором стоит оболочка; оболочка в трёх задачах — канал и состояние, ручки, урок; рисунок и ручки `cells`; тестовый хост и его сценарии. Выпуск — последним: он несёт всё сделанное.

## Epic E3. Оболочка, тестовый хост и первый выпуск

**Почему эпик такой.** Порядок репозиториев spec ставит оболочку и первые виды `widgets` раньше эпика протокола spec (E5), поэтому до тега spec со схемами протокола оболочка и тестовый хост строятся на черновике схем этого репозитория (В10, вариант (a), — T19). Автор при развёртывании (2026-12-02): долги Д1, Д2, Д4 и Д5 — первым шагом эпика; Д1 — раньше своего условия «у каждого вида есть первая версия»: черновики остаются в git на коммите `503200d`, и задачи, которым нужен прототип, читают его там. Д4 и Д5 эпик нёс и так; Д2 нужен оболочке для сида, хотя `cells` ничего не тянет случайно. Одна ветка `e3` на весь эпик; черновик PR открыт с развёртывания, и CI идёт на каждом push.

**Не входит:** переход на схемы протокола spec — задачей, когда их понесёт тег spec, черновик тогда удаляется; другие виды и ядра; хост виджетов `canvas`; вид, который тянет случайно, — в T26 только тестовый, в `template/`.

#### T15. Д1: удалить черновики `docs/draft/`

- **Цель:** в репозитории нет черновиков, которые сессия может принять за устройство; что ссылалось на них, ведёт на них в git.
- **Сделать:**
  - удалить `docs/draft/` целиком;
  - ссылки на страницы черновика — на коммит `503200d`, как их уже даёт журнал (`https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/<страница>`): docs/architecture.md 3.9 (`widget-kinds.html`) и всё, что найдёт `grep -rn 'draft/' --include='*.md' --exclude-dir=spec --exclude-dir=node_modules .`; в архивах `docs/plan/` — только относительные ссылки (правило 9);
  - строку `draft/` в docs/README.md; «but `docs/draft/`» в docs/architecture.md 3.8;
  - исключения `docs/draft/**` в `.sonarcloud.properties` и `paths-ignore` в `.github/workflows/codeql.yml`; упоминания в `biome.json`, `vitest.config.ts`, `tsconfig*.json`, `.claude/settings.json` и правиле TypeScript, если есть;
  - строку Д1 в run/DEBT.md удалить.
- **Не делать:** переносить содержание черновиков в документы — его берут из git на `503200d` задачи, которым оно нужно (T23, T24).
- **Как проверить:** поиск `draft/` вне `spec/` и `node_modules/` находит только ссылки на коммит и текст архивов; `docs-check-repo` и `just ci` зелёные; CI черновика PR зелёный — SonarCloud и CodeQL уже без исключения.
- **Разделы:** Д1; docs/README.md; docs/architecture.md 3.8, 3.9.

#### T16. Д2: генератор мест зерна

- **Цель:** в слое есть генератор формата — место случайности из сида и имён и его функции, — с теми же числами, что у `module-kit`, проверенный векторами spec.
- **Сделать:**
  - `cores/random.ts` по разделу «Randomness» `spec/format/README.md`: PCG со 128 битами состояния и выходом DXSM; место случайности — старшее слово FNV-1a 64 от «сид|имя|…», младшее — сид; функции `integer`, `below`, `between`, `fraction`, `permutation`; арифметика на `bigint`, сид и 64-битные значения — десятичные строки на границе;
  - тест на всех векторах `spec/format/vectors/random/` (сейчас 12): состояние места и каждое значение;
  - имена места вида: последнее — версия состояния, на которой делается выбор (устройство 3.1); первые — по решению при планировании;
  - точка входа пакета `./cores/random`, её проверка в `scripts/package.ts`; запись журнала; устройство 3.1 и 3.3; строку Д2 удалить.
- **Решить при планировании:** чем читать YAML векторов в тестах — пакет `yaml` (ISC) в devDependencies или свой разбор их узкой формы; форма API — объект потока или функции над состоянием; что `bigint` и `BigInt.asUintN` не запрещает плагин слоя.
- **Не делать:** вид, который тянет случайно; выдачу сида оболочкой — T20.
- **Как проверить:** `just ci`; все векторы spec проходят; покрытие `cores/random.ts` 100%.
- **Разделы:** Д2; `spec/format/README.md`, разделы о векторах и о случайности («Randomness»); `spec/format/schemas/random-vector.schema.json`; docs/architecture.md 3.1, 3.3; R01.

#### T17. Д5: цель `cells` знает операции сцены

- **Цель:** `cells` отказывает сцене, чья цель называет фигуру, которой сцена не даёт, вместо ключа «недостижимо».
- **Сделать:**
  - чтение цели получает операции, выбранные сценой (`kinds/cells/operation.ts`, `kinds/cells/kind.ts`); цели фигур `step_on`, `knight_on`, `bishop_on` без своей фигуры — ошибка сцены с JSON Pointer;
  - версия схемы `cells` по R09 — по решению при планировании;
  - вектор: сцена с `step_on` и одним `knight` — неверная; прежние векторы, которые на этом стояли, — поправить;
  - устройство 3.9, абзац о целях фигур; строку Д5 удалить.
- **Решить при планировании:** мажорная или минорная версия — сцену, верную прежде, вид теперь отвергает, но модулей с `cells` ещё нет; нужны ли операции целям краски и симметрии.
- **Как проверить:** `just ci`; новый вектор проходит; `just schemas` меняет схему не больше, чем решено.
- **Разделы:** Д5; docs/architecture.md 3.9; R09, R12.

#### T18. Д4: скорость ходов `cells` в движках

- **Цель:** известно, сколько строится граф сгибов листа 8 × 8 в Chromium, WebKit и Firefox, и ходы ускорены или потолок снижен так, что подсказка на устройстве не ждёт секунд.
- **Сделать:**
  - Playwright той версии, под которую `.devcontainer/Dockerfile` ставит браузеры, в devDependencies; страница замера грузит собранный пакет и строит графы сцен Д4 — сгибы 6 × 6 и 8 × 8 в пределах потолка и граф за потолком;
  - замер в трёх движках и в Node — строка `docs/measurements.md` по модели spec;
  - ускорить ходы — по профилю, состояние остаётся метками по имени, — или снизить потолок; ключи и пути векторов не меняются;
  - замер повторяется рецептом `just`, в `ci-test` не идёт; устройство 3.9, довод о потолке в R10; строку Д4 удалить.
- **Решить при планировании:** что ускорять — по профилю; порог для телефона; где страница замера, чтобы её взял тестовый хост T25.
- **Как проверить:** `just ci`; замер повторяется одной командой; ключи всех векторов прежние.
- **Разделы:** Д4; measurements 2.1; docs/architecture.md 3.9; R10; `.devcontainer/Dockerfile`, браузеры.

#### T19. Черновик протокола: схемы сообщений

- **Цель:** сообщения стороны виджета записаны как JSON Schema 2020-12 в этом репозитории, черновиком для spec, и оболочка с тестовым хостом строятся на них.
- **Сделать:**
  - схемы: конверт JSON-RPC 2.0 — запрос, ответ, ошибка, уведомление — и сообщения устройства 3.1: `init` и ответ `ready`, `mode`, `settings`, `view`, `call` с ответами «сделано», «отказ», «устарело», `state`, `parts`, `size`, `failed`; сид — десятичная строка u64; сцена, состояние и события — JSON по схеме вида;
  - соглашения схем формата spec, как у схемы `cells`, и их проверка `scripts/schema-conventions.ts`;
  - типы оболочки из схем; примеры верных и неверных сообщений, проверенные Ajv в тестах;
  - устройство 3.1 — где схемы и что они черновик; запись журнала.
- **Решено автором (2026-12-02):** В10 — вариант (a): E3 пишет сообщения протокола как JSON Schema здесь, по устройству, черновиком, который В1 передаёт spec; типы оболочки и проверки тестового хоста — из него; переход на схемы spec — задачей, когда их понесёт тег spec, и черновик тогда удаляется. Основание — ветка `e32` spec: строка E5 её `run/EPICS.md` берёт сторону виджета из `widgets` за черновик протокола, JSON-RPC 2.0 по JSON Schema рядом с `format/`; новое решение spec там же — сид как десятичная строка u64, которую `api` даёт в попытке.
- **Решить при планировании:** папка схем; типы генерацией (инструмент, лицензия, точная версия) или рукой с тестом на совпадение; версия протокола черновика.
- **Как проверить:** `just ci`; у каждого сообщения таблиц 3.1 есть схема и пример; неверные примеры отвергаются.
- **Разделы:** docs/architecture.md 3.1, 3.6, 3.7; R01, R05, R06; В1, В8, В9; `spec/format/README.md` — соглашения схем.

#### T20. Оболочка: канал, состояние и сид

- **Цель:** оболочка ведёт сторону виджета протокола по черновику T19 для любого вида; вид пишется против оболочки и не трогает порт.
- **Сделать:**
  - своя программа с DOM, отдельная от слоя: tsconfig, правила Biome, правило в `.claude/rules/` и строка о нём в CLAUDE.md;
  - канал: слушатель `message` в первом скрипте, `connect` только от `parent` и только первый порт, затем слушатель снимается;
  - каждое сообщение — по схемам: неверный запрос получает ошибку, неверное уведомление отбрасывается, ничего не бросает;
  - `init` и `ready`: версия протокола — чужая мажорная даёт ошибку со своей версией —, режим, сид, язык, тема, сокращённое движение, возобновление по состоянию и версии; `mode`, `settings`;
  - версия состояния; `state` с событиями, отмеченными чьими; `parts` с `changed` и «части движутся»; `size`; `failed`;
  - места случайности вида из сида — генератором T16, последнее имя — версия;
  - интерфейс вида к оболочке: рисунок, части, ходы.
- **Решить при планировании:** проверка сообщений на устройстве без зависимости во время работы — свой код против схем, проверенный Ajv в тестах, или иначе; интерфейс вида для оболочки; среда тестов.
- **Не делать:** ручки — T21; урок — T22; рисунок — T23.
- **Как проверить:** `just ci`, покрытие не ниже 90%; тесты: `connect` от другого окна и второй порт не берутся, неверный запрос — ошибка, чужая мажорная версия — ошибка, версия растёт на ход и не растёт на камеру.
- **Разделы:** docs/architecture.md 3.1, 3.4, 3.8; R01, R03; T16, T19.

#### T21. Оболочка: ручки и права

- **Цель:** ИИ вызывает ручки виджета только в правах режима и места, оболочка держит класс ручки, а пакет вызовов — один шаг отмены.
- **Сделать:**
  - ручки оболочки `highlight`, `camera`, `undo`, `reset`, `clear`; ручки вида рядом с ними;
  - классы `show`, `rewind`, `solve` и права по таблице 3.7: режим — из `init` и `mode`, место — сцена задачи или сегмент урока; отказ с причиной;
  - `call`: пакет по порядку до первого невыполненного; устаревший вызов по версии; `show`-ручка, сдвинувшая версию, и `rewind` вне истории — отказ с откатом, без `state` и `parts`;
  - пакет — один шаг отмены; в уроке `rewind` не дальше вида шага; вызовы — события, отмеченные тьюторовыми;
  - схема файла ручек — имя, описание, схема аргументов, класс, как у инструмента MCP, — и файл ручек оболочки;
  - проверка в CI: модуль `show`-ручки официального вида не импортирует решатель.
- **Решить при планировании:** чем проверять импорты — плагин Biome, граф `tsc` или скрипт; где файл ручек и его схема, которые возьмёт пакет в T27.
- **Как проверить:** `just ci`; тесты на каждую клетку таблицы прав, устаревший вызов, откат `show`, отмену пакета; образец `show`-ручки с импортом решателя валит проверку.
- **Разделы:** docs/architecture.md 3.1, 3.7; R06; В9; T20.

#### T22. Оболочка: шаги урока

- **Цель:** виджет в сегменте `interactive` показывает вид шага по `view` и считает то, что зависит от того, где ученик.
- **Сделать:**
  - `init` со сценами сегмента и видами шагов; `view` — шаг и на развилке ходов место выбранного варианта;
  - вид шага: сцена по имени, позиция ходами из сцены, ходы вариантов развилки, что показывает виджет — ученик играет, ходы автора, лучший путь, слои графа с расстояниями, расстояние текущего состояния —, подсветка частей;
  - на сцене с целью, из графа ядра поиска: расстояние или «недостижимо», исход каждого хода — ближе, так же, туда, где цель недостижима —, лучший путь, слои и их число;
  - вид, который меняет сцену или позицию, — новая версия и событие, отмеченное шаговым; устройство 3.6 — что сделано.
- **Решить при планировании:** где строится граф — в оболочке через `stateGraph` или у вида; кэш графа по сцене; не держит ли расчёт кадр — воркер или нет, по замеру T18.
- **Как проверить:** `just ci`; тесты на сценах прототипа: расстояния, исходы ходов, тупик, развилка ходов.
- **Разделы:** docs/architecture.md 3.1, 3.6; R05; В8; T18, T20.

#### T23. Рисунок `cells` и бандл

- **Цель:** `cells` рисуется и играется в браузере как в прототипе, через оболочку, и собирается в бандл — один файл без сети.
- **Сделать:**
  - рисунок листа, дыр, стен, меток — цвета вида и числа —, сгибов с анимацией, краски, фигур и бумаги по прототипу (`docs/draft/widgets-prototype.html` на коммите `503200d`); логическое состояние отдельно от рисунка, ход — новая версия до конца анимации;
  - ходы ученика касанием и жестами; части с ID — клетки, линии, фигуры — и их рамки; камера, если нужна;
  - тема, язык интерфейса, сокращённое движение; скелет до первого кадра;
  - сборка бандла без сети и внешних ресурсов; правило рисунка в `.claude/rules/`;
  - страница автора вида: вид со сценой на странице.
- **Мой шаг:** посмотреть рисунок в браузере на сценах векторов и сказать, что поправить.
- **Решить при планировании:** инструмент сборки — точная версия, лицензия; SVG или Canvas; тесты рисунка.
- **Как проверить:** `just ci`; бандл открывается в трёх движках; ходы по векторам дают те же состояния.
- **Разделы:** docs/architecture.md 3.1, 3.8, 3.9; R10, R12, R13; прототип на `503200d`; T18, T20.

#### T24. Ручки `cells`

- **Цель:** у `cells` свои ручки из прототипа, со своими классами, и их файл.
- **Сделать:**
  - ручки по прототипу и таблице 3.7: ход каждой операции, как `fold`, и показы решателя — `show_variants`, лучший путь, исход ходов — класса `solve`; переключатели рисунка — `show`;
  - файл ручек `cells` по схеме T21, с ручками оболочки; описания для модели по-английски, без свободного текста в аргументах;
  - проверка импортов `show`-ручек проходит.
- **Решить при планировании:** список ручек и их аргументы.
- **Как проверить:** `just ci`; тест каждой ручки и её отказа в детском режиме на сцене задачи.
- **Разделы:** docs/architecture.md 3.7, 3.9; R06; прототип на `503200d`; T21, T23.

#### T25. Тестовый хост

- **Цель:** вид проверяется в браузерах так, как его откроет хост платформы, и это идёт в CI на Chromium, WebKit и Firefox.
- **Сделать:**
  - `template/`: страница хоста и виджет на двух локальных источниках, iframe с `sandbox="allow-scripts"` без `allow-same-origin`, CSP, которая пускает только бандл, порт один раз; обвязка Playwright; каждое сообщение виджета — по схемам T19;
  - сценарии: `init` и `ready`; хост другой мажорной версии; ходы и версии; `connect` из другого кадра, второй порт, сообщение окну после первого; медленный вид; навигация внутри домена виджетов и вне его; хост закрывает виджет, который продолжает слать;
  - вход `engines` общего `typescript.yml` — в `ci.yml`; страница автора вида — тот же хост со сценой.
- **Мой шаг:** сделать проверку движков обязательной в ruleset `main` после первого зелёного прогона.
- **Решить при планировании:** как поднимаются два источника локально и в CI; связь со страницей замера T18.
- **Как проверить:** `just ci` с движками; CI черновика PR зелёный на трёх движках.
- **Разделы:** docs/architecture.md 3.1, 3.2, 3.5; `typescript.yml` `.github`, вход `engines`; T20, T23.

#### T26. Сценарии ручек, урока и сида

- **Цель:** в тестовом хосте проходят остальные сценарии 3.2 — ручки, урок и сид.
- **Сделать:** вызов, устаревший вызов и пакет, меняющий состояние; `solve` в детском режиме на сцене задачи — отказ; `show`, сдвинувшая версию, — сбой вида; пакет, остановленный на устаревшем вызове; пакет, отменённый одним undo; урок по `view` с развилкой ходов; виджет, возобновлённый на версии, которая тянет случайно, против повтора от сцены.
- **Решить при планировании:** тестовый вид, который тянет случайно, — в `template/`, не в пакете: `cells` не тянет.
- **Как проверить:** `just ci`; CI зелёный на трёх движках.
- **Разделы:** docs/architecture.md 3.2, 3.6, 3.7; T21, T22, T24, T25.

#### T27. Первый выпуск и итог эпика

- **Цель:** выпуск `widgets` по тегу несёт бандл `cells`, пакет `@altnovatrail/widgets` в npm, файл ручек и список отозванных бандлов, подписанные общим выпуском `.github`.
- **Сделать:**
  - рецепт файлов выпуска: бандл `cells`; архив пакета с версией выпуска вместо 0.0.0, после проверки пакета из архива; файл ручек — точкой входа пакета и файлом выпуска; `withdrawn-bundles.json`, которому сказано, что прошлого списка нет;
  - workflow выпуска через общий `release.yml` `.github` той же версии, что `ci.yml`, с его шагом npm;
  - итог: устройство — статус, 3.3, 3.5, 3.8; README; docs/README — как выпустить; run/EPICS.md — что осталось на потом.
- **Мой шаг:** npm — организация `@altnovatrail` и доверенная публикация пакета; тег выпуска; `release-verify` на выпущенных файлах.
- **Решить при планировании:** форма `withdrawn-bundles.json` до схемы spec (В7); имена файлов бандла и ручек; что умеет общий `release.yml` и чего ему не хватает.
- **Как проверить:** `just ci`; сухой прогон выпуска или тег-кандидат — по решению; `release-verify` принимает файлы.
- **Разделы:** docs/architecture.md 3.3, 3.5, 3.7, 3.8; R02, R04, R14; В4, В7; `release.yml` `.github`.
