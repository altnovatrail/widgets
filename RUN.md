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


## Table 1. Current epic — E5. Протокол spec и то, что оставил E4

**Результат:**
- `just ci` разобран — что проверяет каждый шаг, сколько длится, что поймал, чего стоит — и ускорен (Д20); анализ по порогу замера E4 сделан (T43); черновиков `docs/draft/` в репозитории нет (Д1);
- widgets стоит на теге spec v0.26.0: оболочка, тестовый хост и выпуск — на протоколе виджета spec 1.0, его тестах соответствия, файле бандла `<kind>.bundle.json` и схеме списка отозванных бандлов; черновик `protocol/` удалён — строки В1 и В13, В7, В12 и В14 закрыты;
- долги `cells` закрыты: где камера сначала встаёт на телефоне (В17), мелочи правил и решателя (Д21), фигура с клавиатуры рядом с краской (Д22), ключ коня (Д19), предел работы состояния (Д6).

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T44 | Д20: разбор `just ci` | Claude | да | — |
| [ ] | T45 | Д20: быстрый `just ci` | Claude | да | T44 |
| [ ] | T43 | Анализ по порогу замера: повышения бюджетов и длинная сессия-оркестратор | Claude | да | — |
| [ ] | T15 | Д1: удалить черновики `docs/draft/` | Claude | — | — |
| [ ] | T46 | Переход на тег spec v0.26.0 | Claude | — | тег v0.26.0 spec |
| [ ] | T47 | В1: оболочка на протоколе виджета spec 1.0 | Claude | да | T46 |
| [ ] | T48 | В13: тестовый хост и тесты соответствия spec | Claude | да | T47 |
| [ ] | T49 | В7, В12, В14: выпуск по spec | Claude | да | T47 |
| [ ] | T50 | В17: где камера сначала встаёт на телефоне | я + Claude | да | — |
| [ ] | T51 | Д21: мелочи правил и решателя `cells` | Claude | да | — |
| [ ] | T52 | Д22: фигура с клавиатуры рядом с краской | Claude | да | — |
| [ ] | T53 | Д19: ключ «какие числа ходов возвращают коня» | Claude | да | T51 |
| [ ] | T54 | Д6: предел работы состояния | Claude | да | T51, T53 |
| [ ] | T55 | Итог эпика: документы и выпуск на протоколе 1.0 | Claude | да | T43–T54 |

**Почему такой порядок.** CI — первым, по слову автора: каждая следующая задача ждёт `just ci`, к концу E4 — около 25 минут. T44 и T45 меряют время и идут одни; T43 и T15 ни от чего не зависят. T46–T49 ждут тега spec v0.26.0, а пока его нет, идут долги `cells`. Задачи, которые правят одни файлы, идут друг за другом: T51 → T53 → T54 в `kinds/cells` — предел меряется на итоговых правилах; T50 и T52 в `drawing/cells`; T47 раньше T48 и T49, а T48 (`template/`) и T49 (`release/`) могут идти рядом.

## Epic E5. Протокол spec и то, что оставил E4

**Почему эпик такой.** Строка E5 `run/EPICS.md`. spec решил строки В1, В7, В12, В13 и В14 и выпускает их тегом v0.26.0: протокол виджета `widget-protocol/` 1.0 с тестами соответствия обеих сторон, файл бандла `<kind>.bundle.json` с дайджестами CSP, схему `withdrawn-bundles.json` с `dangerous_bundle` и архив выпуска `widget-protocol-<version>.tar.gz`. Автор при закрытии E4 (2026-12-03): первой задачей — разбор и ускорение `just ci` (Д20); в эпик входят T43, T15 — автор согласился удалить черновики, — В17 и долги `cells` Д6, Д19, Д21, Д22. При развёртывании (2026-12-03): эпик развёрнут до тега spec, переход на тег — задачей, когда тег выйдет; эпик ведёт одна сессия-оркестратор, как E4: агент на задачу, не больше двух сразу, задачи с замером времени — поодиночке, шаги автора и разбор решений, принятых без него, — в конце. Одна ветка `e5` на весь эпик; черновик PR открыт с развёртывания.

**Не входит:** В15 и В16 — spec отнёс их к малой версии формата с первым интерактивным уроком, тег v0.26.0 их не несёт; следующие виды (E6); ключи таблицы классов `cells` на потом (E7).

#### T44. Д20: разбор `just ci`

- **Цель:** знать, что проверяет каждый шаг локального `just ci`, сколько он длится, что поймал и чего стоит, — чтобы T45 ускорял его по данным.
- **Сделать:**
  - по каждому шагу — Biome, четыре программы `tsc`, тесты Node с покрытием, тесты движков в Chromium (`ci-test`), WebKit и Firefox (`ci-engines`), `npm audit`, лицензии, `release-verify-npm`: что он проверяет, его время на свободной машине, что он поймал в E2–E4 — по архивам `docs/plan/` и истории git, — и чего стоит;
  - что ещё можно ускорить сверх мер Д20 — тесты, которые повторяют друг друга, тяжёлые сцены, кэш `tsc`, запуск движков;
  - итог — раздел `docs/measurements.md`: таблица шагов, их время и ценность, предложения для T45.
- **Как проверить:** `docs-check-repo` зелёный; раздел называет время и ценность каждого шага.
- **Разделы:** Д20; docs/architecture.md 3.2, 3.8; `justfile`.
- **Риски:** замер времени нечестен рядом с другой работой — задача идёт одна.

#### T45. Д20: быстрый `just ci`

- **Цель:** локальный `just ci` в разы короче, а задача гоняет его полностью один раз.
- **Сделать:**
  - `ci-test` и `ci-engines` параллельно, как CI;
  - Chromium играет каждый вектор из одного положения камеры, второе — только на выборке `SAMPLE`;
  - тесты движков делятся на части, `--shard` Vitest, параллельно;
  - после мелких правок по ревью задача гоняет только затронутые тесты, полный прогон — один раз на ветке эпика после слияния: правило 6 RUN.md;
  - то, что предложил T44 и что окупается;
  - время до и после — в разделе T44 `docs/measurements.md`; правила `drawing.md`, `template.md` и `typescript.md`, docs/architecture.md 3.2, 3.8 — по факту.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; CI PR зелёный; время `just ci` записано до и после.
- **Разделы:** Д20; раздел T44 `docs/measurements.md`; docs/architecture.md 3.2, 3.8.
- **Риски:** задача идёт одна — меряет время.

#### T43. Анализ по порогу замера: повышения бюджетов и длинная сессия-оркестратор

- **Цель:** понять, почему в E4 бюджеты документов поднимались четыре раза и почему контекст главного вызова на 45% выше эталона, и решить, что менять, — по модели анализа `spec/docs/measurements.md`.
- **Почему:** замер E4 (measurements 1.1) перешёл оба условия порога нового анализа: четыре повышения `docs-budgets.json` с первого: однажды — таблица вопросов `run/QUESTIONS.md`, трижды — раздел 3.9 устройства, который итог эпика разделил на три и чьё повышение убрал и 193,1 тыс. на главный вызов против эталона 132,9. Первые 80 вызовов сессии — 114,0, ниже эталона 132,5: превышение — длина одной сессии-оркестратора эпика, а не то, что читают сессии.
- **Сделать:**
  - по каждому повышению бюджета: что выросло и почему, нужен ли бюджет выше или текст короче, разделён ли файл или раздел, — `git log -p docs-budgets.json`;
  - сессия-оркестратор: что занимает её контекст (отчёты агентов, разрешение конфликтов слияния, вывод проверок), три сжатия; что вынести в файлы или в агентов, — `just -f spec/justfile tokens-report --since 2026-12-02T09:50 --until 2026-12-03T16:58` и `--classes`;
  - итог — раздел `docs/measurements.md` и, где нужно, правки бюджетов, документов или порядка работы оркестратора; что выходит за репозиторий — строкой «В реестр spec».
- **Как проверить:** `docs-check-repo` зелёный; раздел анализа называет по каждому условию порога его причину и решение.
- **Разделы:** measurements 1.1; `docs-budgets.json`; `run/QUESTIONS.md`; docs/architecture.md 3.9–3.11.

#### T15. Д1: удалить черновики `docs/draft/`

- **Цель:** в репозитории нет черновиков, которые сессия может принять за устройство; что ссылалось на них, ведёт на них в git.
- **Сделать:**
  - удалить `docs/draft/` целиком;
  - ссылки на страницы черновика — на коммит `503200d`, как их уже даёт журнал (`https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/<страница>`): docs/architecture.md 3.9 (`widget-kinds.html`) и всё, что найдёт `grep -rn 'draft/' --include='*.md' --exclude-dir=spec --exclude-dir=node_modules .`; в архивах `docs/plan/` — только относительные ссылки (правило 9);
  - строку `draft/` в docs/README.md; «but `docs/draft/`» в docs/architecture.md 3.8;
  - исключения `docs/draft/**` в `.sonarcloud.properties` и `paths-ignore` в `.github/workflows/codeql.yml`; упоминания в `biome.json`, `vitest.config.ts`, `tsconfig*.json`, `.claude/settings.json` и правиле TypeScript, если есть;
  - `scripts/compare-prototype.ts` читает прототип из git на `503200d` (`git show 503200d:docs/draft/widgets-prototype.html`); правило `drawing.md` и docs/architecture.md 3.11 говорят так же;
  - строку Д1 в run/DEBT.md удалить.
- **Не делать:** переносить содержание черновиков в документы — его берут из git на `503200d` задачи, которым оно нужно.
- **Как проверить:** поиск `draft/` вне `spec/` и `node_modules/` находит только ссылки на коммит и текст архивов; `docs-check-repo` и `just ci` зелёные; CI PR зелёный — SonarCloud и CodeQL уже без исключения.
- **Разделы:** Д1; docs/README.md; docs/architecture.md 3.8, 3.9, 3.11; `scripts/compare-prototype.ts`.

#### T46. Переход на тег spec v0.26.0

- **Цель:** widgets стоит на теге spec v0.26.0, который несёт протокол виджета 1.0, тесты соответствия, файл бандла и схему списка отозванных бандлов.
- **Сделать:**
  - сабмодуль `spec/` — на v0.26.0; строки тега в CLAUDE.md и RUN.md;
  - контейнер — шаблон spec для `typescript`, взятый заново, как требует устройство;
  - `just random-vectors` — `format/` из проверенного файла выпуска нового тега;
  - бюджеты, правила и проверки новой версии `docs-check-repo` — что в документах widgets им не отвечает, поправить;
  - строки В1, В7, В12, В13 и В14 не закрывать: их закрывают задачи, которые берут решения spec в код, T47–T49.
- **Не делать:** переводить оболочку, тестовый хост или выпуск на протокол spec — это T47–T49.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; коммит говорит, зачем переход; записи в журнале нет.
- **Разделы:** CLAUDE.md, RUN.md; docs/architecture.md 3.8; `.devcontainer/`.

#### T47. В1: оболочка на протоколе виджета spec 1.0

- **Цель:** оболочка говорит протоколом виджета spec 1.0: её типы — из схем spec, она проверяет каждое сообщение по ним; черновика `protocol/` нет.
- **Решить при планировании:** откуда `ci-test`, у которого нет `spec/`, берёт схемы протокола — копия из проверенного архива выпуска `widget-protocol-<version>.tar.gz`, как `format/`, или файлы пакета `@altnovatrail/spec` из npm, принятые `release-verify-npm`; что меняется в оболочке между черновиком и 1.0 — имена, `Mark.widget_part`, канал.
- **Сделать:**
  - схемы spec — в репозиторий выбранным путём, с проверкой, что копия равна выпуску;
  - типы оболочки — из схем spec, `scripts/protocol-types.ts`; оболочка проверяет сообщения по ним; `ready` называет версию протокола 1.0, хост другой major отвергается;
  - удалить `protocol/`, его правило `.claude/rules/protocol.md` и его строку в CLAUDE.md, его упоминания в правилах `typescript.md` и `shell.md`, `tsconfig*.json`, `biome.json`, `vitest.config.ts`;
  - docs/architecture.md 3.1, 3.8 и вводная раздела 3 — по факту; В1 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; `grep -rn "protocol/" --exclude-dir=spec --exclude-dir=node_modules --exclude-dir=plan .` не находит черновика.
- **Разделы:** В1, В2; docs/architecture.md 3.1, 3.8; `shell/`; `scripts/protocol-types.ts`; правила `protocol.md`, `shell.md`, `typescript.md`.

#### T48. В13: тестовый хост и тесты соответствия spec

- **Цель:** каждый вид проходит тесты соответствия spec через тестовый хост в трёх движках.
- **Сделать:**
  - сценарии `conformance/widget/*.json` spec — через `template/` в каждом виде с рисунком;
  - документы «плохих» виджетов `conformance/documents/` и сценарии `conformance/host/` — вместо своих `template/rogues.ts`, где они совпадают; свои — только то, чего в spec нет;
  - `template/conform.ts` — по схемам spec;
  - хост считает сломанным виджет, который подключился, но не прислал `ready` вовремя;
  - правило `template.md`, docs/architecture.md 3.2 — по факту; В13 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; каждый сценарий spec назван в тестах.
- **Разделы:** В13; docs/architecture.md 3.2; `template/`.

#### T49. В7, В12, В14: выпуск по spec

- **Цель:** выпуск widgets несёт то, что spec записал: файл бандла с дайджестами CSP, список отозванных бандлов по схеме spec, имена файлов карточки.
- **Решить при планировании:** нужна ли новая линия выпуска, `RELEASE_LINE`, для бандлов на протоколе 1.0.
- **Сделать:**
  - `<kind>.bundle.json` рядом с `<kind>.html` — два дайджеста CSP, скрипта и вида, по `bundle.schema.json` spec; тест сверяет их с CSP бандла;
  - `withdrawn-bundles.json` — по схеме spec; `release/withdrawn-bundles.schema.json` удалить;
  - имена файлов выпуска — как в карточке widgets spec; `paths` у `.github/workflows/release.yml`;
  - правило `release.md`, docs/architecture.md 3.5 и 3.8 — по факту; В7, В12 и В14 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; `just release-files v0.1.0 ""` пишет все файлы карточки; CI PR пробует выпуск.
- **Разделы:** В7, В12, В14; docs/architecture.md 3.5, 3.8; `release/`, `scripts/release.ts`.

#### T50. В17: где камера сначала встаёт на телефоне

- **Цель:** на узком виджете камера сначала встаёт так, чтобы клетки были не меньше 24 CSS px, где это возможно.
- **Сделать:**
  - вариант (b) строки В17: камера сначала встаёт сверху, где на столе клетка меньше 24 CSS px, а сверху нет, — по ширине виджета, когда сцена ложится; иначе — как сейчас;
  - тесты места камеры; снимки `just look` на ширине телефона, в обеих темах;
  - запись в журнале; docs/architecture.md 3.9, 3.11 — по факту; В17 закрыть.
- **Мой шаг:** посмотреть оба места камеры на телефоне — в конце эпика, вместе с остальными шагами.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; снимки показывают оба места.
- **Разделы:** В17; R21, R28; measurements 4.1; docs/architecture.md 3.9, 3.11.

#### T51. Д21: мелочи правил и решателя `cells`

- **Цель:** показы, отказы и ошибки `cells` говорят то, что верно и полезно.
- **Сделать:**
  - ключ максимума или минимума: расстояние до состояний, из которых крайняя мера ещё достижима, или своё слово показа там, где цель встречена не в лучшем виде; у ключа счёта — слова счёта в показах;
  - бумага отказывает в порядке частей хода: сначала линия, потом сторона, потом свес;
  - `polyomino_placings` и `polyomino_shapes` отказывают сцене, где `pieces` не 1, ошибкой, которая это называет;
  - векторы этих случаев; docs/architecture.md 3.10 — по факту; Д21 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** Д21; R26, R36; docs/architecture.md 3.10.

#### T52. Д22: фигура с клавиатуры рядом с краской

- **Цель:** в сцене, где фигуры лежат рядом с краской, фигуру можно положить с клавиатуры.
- **Сделать:**
  - своя клавиша, которая добавляет клетку к рисуемой фигуре, когда в сцене есть краска; подсказка с клавишами и слова — на английском и русском;
  - тесты жестов и ручек; выборка движков, если вектор рисует новое;
  - docs/architecture.md 3.11 — по факту; Д22 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** Д22; R36; docs/architecture.md 3.11.

#### T53. Д19: ключ «какие числа ходов возвращают коня»

- **Цель:** сцена `par-56-d2-2` получает цель и ключ, который доказывает ядро.
- **Решить при планировании:** вопрос, переформулированный так, чтобы на него ответило ядро, — рекомендация: конь возвращается на свою клетку после нечётного числа ходов, `"unreachable"`, когда состояние хранит чётность сделанных ходов, — или ключ своей формы, тогда строкой «В реестр spec».
- **Сделать:**
  - цель выбранного вида, её векторы, сцена `par-56-d2-2`;
  - запись в журнале; docs/architecture.md 3.10 — по факту; Д19 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные.
- **Разделы:** Д19; R26; docs/architecture.md 3.3, 3.10.

#### T54. Д6: предел работы состояния

- **Цель:** предел `cells` считает работу, а не одно число состояний, и сцена, которая заставит устройство ждать секунды, не входит в модуль.
- **Сделать:**
  - предел работы — состояния, умноженные на метки, места и ходы каждого, — или отказ сборки такой сцене; выбор — по замеру;
  - замер `just graphs` на замене телефона по крупнейшим сценам до и после — `docs/measurements.md`;
  - запись в журнале; docs/architecture.md 3.3, 3.10 — по факту; Д6 закрыть.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; ни одна сцена курса не отказана.
- **Разделы:** Д6; R10; measurements 2.3; docs/architecture.md 3.3, 3.10.
- **Риски:** задача идёт одна — меряет время.

#### T55. Итог эпика: документы и выпуск на протоколе 1.0

- **Цель:** документы говорят, что widgets теперь на протоколе spec, и выпуск после мержа выходит с файлами карточки.
- **Сделать:**
  - docs/architecture.md — без «пока тег spec не несёт»; статус в README и docs/README;
  - сухой прогон выпуска: `just release-files` в дереве и в чистой копии;
  - замер графов — если T51–T54 его изменили;
  - run/EPICS.md — что осталось на потом; строки В и Д, которые остались, — в `run/`.
- **Как проверить:** `just ci` и `docs-check-repo` зелёные; суммы сухого прогона совпадают.
- **Разделы:** docs/architecture.md 3, 3.8; README; docs/README.md.
