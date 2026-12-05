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


## Table 1. Current epic — E7. Остаток `cells`

**Результат:**
- `cells` доказывает два ключа, которые таблица классов отложила: «клетки рядом» — сколько клеток граничат стороной с фигурой (`grid-56-d2-3`, ключ 8) — и «прямоугольник на выбор» — прямоугольник по линиям клеток, не квадрат, у которого клеток внутри столько же, сколько сторон клеток по краю (`grid-56-d5-1`, ключ — стороны 3 и 6);
- прямоугольник рисуется на листе касанием и клавишами в трёх движках, у него ручка хода; ключ прямоугольника — пара его сторон, новая форма в `$defs/key` схемы `cells`;
- строки «later» таблицы классов `cells` закрыты; выпуск, который закрепит `modules`.

| Статус | ID | Задача | Кто | План | Зависит от |
|---|---|---|---|---|---|
| [ ] | T75 | `cells`: цель «клетки рядом» и вектор `grid-56-d2-3` | Claude | да | — |
| [ ] | T76 | `cells` в слое: операция прямоугольника, цель «прямоугольник на выбор», ключ — пара сторон | Claude | да | T75 |
| [ ] | T77 | `cells`: прямоугольник на листе — рисунок, касание, клавиши, ручка, движки | Claude | да | T76 |
| [ ] | T78 | Итог эпика: документы и пробный выпуск | Claude | да | T75–T77 |

**Почему такой порядок.** Одна полоса. T75 — цель на марках, без нового хода и рисунка, как `perimeter`. T76 и T77 разделены, как у видов E8 и E9: слой — правила, схема, форма ключа и векторы, чистый TypeScript; рисунок — холст `cells`, касание и движки. T75 и T76 правят одни файлы — реестр, схему, таблицу классов, — поэтому не идут рядом.

## Epic E7. Остаток `cells`

**Почему эпик такой.** Таблица классов `cells` в docs/architecture.md оставила на потом два ключа: «the count of cells beside is later» в классе «Positions and moves on a board» и «the rectangle of a choice is a search over rectangles, later» в классе «Perimeter and area». Это задачи модуля `olympiad-math` ([tasks at fd369b0](https://github.com/altnovatrail/modules/tree/fd369b0bacda9d942f8721b9feae24cee8a60947/modules/olympiad-math/tasks)): `grid-56-d2-3` — огород 4 × 4, розы на B2, B3, C2, C3, сколько других грядок граничат с ними целой стороной, ответ 8; `grid-56-d5-1` — прямоугольник по линиям клетчатой бумаги, не квадрат, клеток внутри столько же, сколько сторон клеток по краю, сколько клеток в его сторонах, ответ «3 and 6». Остальные строки таблицы уже на ядрах. От spec эпик не зависит: форму ключа, не число, вид объявляет сам в `$defs/key` своей схемы (R56).

**Решено автором (2026-12-05):**
- ключ «прямоугольника на выбор» — отсортированная пара его сторон, `[3, 6]`: новая форма ключа `cells` в `$defs/key` рядом с целым и `"unreachable"`; гейт `modules` доказывает сам ответ задачи; что у вида на ядре поиска бывает ключ не числом — строка «В реестр spec»;
- эпик ведёт одна сессия-оркестратор, как E9.

**Основа:** таблица классов `cells` — docs/architecture.md 3.9; операции и цели — 3.10; рисунок и ручки — 3.11; R26, R27 (ключи счёта и меры — свои цели на ядре перебора), R34 (фигура как операция со своим членом состояния), R47 (предел работы), R56 (форма ключа в `$defs/key`); задачи `grid-56-d2-3` и `grid-56-d5-1` по ссылке выше.

**Бюджеты (R44).** Лимит раздела — 24 КБ. При развёртывании в docs/architecture.md: 3.9 — 13,7 КБ, 3.10 — 16,3 КБ, 3.11 — 13,8 КБ; каждая задача растит свой раздел на 1–3 КБ, все остаются ниже четырёх пятых. Правило `.claude/rules/drawing.md` — 5,0 КБ из 6, уже выше четырёх пятых: задачи эпика его не растят — новая операция `cells` ложится в правило любого вида; если всё же придётся, сначала сократить его по частям.

**Как эпик выполняется** (слово автора, 2026-12-05): как E9 — одна сессия-оркестратор; на задачу — агент в своём worktree, один коммит, перебазирование на `e7` со свободными R, В, Д и малой версией схемы (R45); оркестратор сливает `--ff-only`, ведёт учёт по правилу 9, гоняет проверки и пушит после зелёного; черновик PR с первой задачи; в конце — сводка автору и стенд `cells`; архив, замер, PR из черновика и мерж — по слову автора.

**Не входит:** следующие виды (E6); шар `gaps-56-d5-1`, одни и те же числа на двух ширинах и арифметика цифр — не `cells`; ключи, которых нет в строках «later» таблицы классов.

#### T75. `cells`: цель «клетки рядом» и вектор `grid-56-d2-3`

- **Цель:** `cells` доказывает, сколько клеток граничат стороной с фигурой цвета, — ключ задачи `grid-56-d2-3`.
- **Сделать:**
  - цель на марках листа рядом с `perimeter` и `area` (`kinds/cells/figure.ts` или свой модуль) — счёт клеток, что делят целую сторону с клеткой цвета и сами не этого цвета; что делать со стеной между клетками, с дырой и с клетками нескольких фигур — решить; с краской — наибольший или наименьший счёт, как у `perimeter`, — решить по классам курса;
  - схема `cells` — следующая малая версия; вектор `beside-grid-56-d2-3.json` с ключом 8 и векторы краёв: стена, дыра, фигура у края листа, ни одной клетки цвета;
  - рисунок: цель счёта ничего не показывает до ответа — проверить, что холст и показы решателя её не выдают;
  - строка класса «Positions and moves on a board» в таблице классов — без «later»; docs/architecture.md 3.10; запись в журнале или дополнение R27.
- **Как проверить:** `just ci`, `docs-check-repo`; ключ вектора задачи — 8.
- **Разделы:** docs/architecture.md 3.9, 3.10; R26, R27; `.claude/rules/layer.md`.
- **Решено автором (2026-12-05):** стена не разделяет соседство — она лежит на общей стороне, как у `perimeter`; дыра — не клетка и не считается; клеток цвета может быть несколько фигур — считается объединение соседей, каждая клетка один раз; ни одной клетки цвета — `"unreachable"` (R26); с краской цель спрашивает наибольший счёт, как `perimeter`, с теми же необязательными параметрами; на листе для взгляда ключ даёт одно состояние.
- **Выяснилось при планировании (решено исполнителем; запись R63):** цель — `cells_beside {"color", "cells"}` в `kinds/cells/figure.ts` рядом с `perimeter` и `area`, где уже есть стороны клетки; из необязательных параметров `perimeter` взят только `cells` — число клеток цвета, — а `side` отвергнут: ключ считает клетки, не длины; соседом считается клетка любой отметки, кроме цвета, — другой цвет, число, ничего; схема `cells` — 3.3; рисунок не меняется: цель не отмечает клеток (`picture` даёт ей лишь цвет и `aim: "paint"`, как `perimeter`), показы решателя называют ходы до лучшего, не счёт; вектор задачи — в выборке движков (`drawing/cells/sample.ts`), иначе `sample.test.ts` не видит новой цели; вектор с краской назван `paint-beside`, не `beside-paint`: вектор с ходом, что по имени раньше `bishop-grid-56-d1-1`, стал бы первой сценой тестового хоста (`firstScene`) для сценариев и случаев spec, — `template/host.test.ts` теперь держит её по имени.
- **Сделано (2026-12-05):** цель `cells_beside`, схема 3.3, векторы `beside-grid-56-d2-3` (ключ 8), `beside-cases`, `paint-beside`, `beside-none`, тесты, docs/architecture.md 3.9–3.10, R63; ветка `e7`; проверено `just ci`, `docs-check-repo`, `/code-review high`.

#### T76. `cells` в слое: операция прямоугольника, цель «прямоугольник на выбор», ключ — пара сторон

- **Цель:** `cells` доказывает ключ задачи `grid-56-d5-1` — стороны прямоугольника, — новой операцией и целью на ядрах.
- **Сделать:**
  - операция — прямоугольник по линиям сетки: ход, член состояния, отказы, ходы для перебора; как ход задаёт прямоугольник (два угла-клетки или углы-узлы) и можно ли его перерисовать — решить; предел состояний и работы: какой лист влезает (на 26 × 26 прямоугольников ~123 тыс.) — посчитать, сцена задачи — лист, на котором ответ находится;
  - цель — прямоугольник, у которого две меры равны (клеток внутри и сторон клеток по краю), с условием «не квадрат»; насколько общей её сделать — решить по классу «Perimeter and area»;
  - ключ — отсортированная пара сторон (решено автором): форма в `$defs/key` схемы `cells`, в доказательстве — член `asks` новой формы, в `cores/vector.schema.json` — её малая версия; где несколько прямоугольников отвечают цели — что даёт ключ, решить; проверка пакета и векторы держат новую форму;
  - векторы: задача (ключ `[3, 6]`), квадрат 4 × 4, который цель не берёт, лист, где ответа нет, отказы хода;
  - строка «В реестр spec»: у вида на ядре поиска ключ бывает парой, не числом;
  - docs/architecture.md 3.3 (форма ключа), 3.9, 3.10; запись в журнале.
- **Как проверить:** `just ci`, `docs-check-repo`; ключ вектора задачи — `[3, 6]`.
- **Разделы:** docs/architecture.md 3.3, 3.9, 3.10; R26, R34, R47, R56; `.claude/rules/layer.md`.
- **Решено автором (2026-12-05):** ход задаёт прямоугольник двумя угловыми клетками в любом порядке, `{"rectangle": {"from": "B2", "to": "D7"}}`, состояние хранит верхнюю левую и нижнюю правую; перерисовать можно — правила принимают новый прямоугольник вместо старого, — но в ходах для перебора он только из состояния без прямоугольника, как снятие фигуры полимино не пробуется: граф — звезда, лист до 9 × 9 в пределах; цель узкая — клеток внутри столько же, сколько сторон клеток по краю, с необязательным `"square": false | true` (без него — любой); где цели отвечают прямоугольники с разными парами сторон, сцена отказана при чтении ошибкой на указателе цели, так что ключ — всегда одна пара, а ни одной — `"unreachable"`; лист сцены задачи — 6 × 6: вмещает ответ и все ловушки задачи, на 390 px сверху клетки от 24 px; замер графа — на нём и на наибольшем листе в пределах.

#### T77. `cells`: прямоугольник на листе — рисунок, касание, клавиши, ручка, движки

- **Цель:** ученик рисует прямоугольник на листе `cells` касанием и клавишами в трёх движках, наставник — ручкой.
- **Сделать:**
  - рисунок прямоугольника на холсте `cells` — модуль по операции, как у пути и фигур (R50); касание и протяжка от угла к углу, клавиши, отмена оболочки; цель касания от 24 CSS px на 390 px;
  - ручка хода прямоугольника класса `solve` в `kinds/cells/cells.handles.json`, слова отказов в ru и en;
  - векторы задачи и краёв играются в движках; доля векторов и выборка `sample.ts`; общее с другими видами — в `drawing/`;
  - `just look` в обеих темах, обоих положениях камеры и на `--phone`; замер графа, если сцена задачи близка к пределу;
  - docs/architecture.md 3.11; запись в журнале.
- **Как проверить:** `just ci`; `just author 8041 cells` на 640 и 390 px.
- **Разделы:** docs/architecture.md 3.11; R33, R50; `.claude/rules/drawing.md`, `.claude/rules/look.md`, `.claude/rules/template.md`.
- **Мой шаг:** нарисовать прямоугольник задачи на странице автора.
- **Решено автором (2026-12-05):** ученик рисует прямоугольник протяжкой от угловой клетки к угловой с живым контуром или двумя касаниями — первый угол, затем второй, как фигуры касаниями; клавиши — Enter на первом углу, стрелки, Enter на втором; новый рисунок заменяет старый. Шаг автора ждёт конца эпика: эпик идёт автономно, стенд — в сводке.

#### T78. Итог эпика: документы и пробный выпуск

- **Цель:** документы говорят о том, что вышло, пробный выпуск несёт бандл `cells` с новой схемой.
- **Сделать:** docs/architecture.md, README, правила частей — по факту; строки «later» таблицы классов закрыты; `just release-files` в дереве и в чистой копии; номер выпуска — по R42; `/code-review high` по эпику.
- **Как проверить:** `just ci`, `docs-check-repo`, суммы `SHA256SUMS` в дереве и копии совпадают.
- **Разделы:** `.claude/rules/release.md`; R42.
- **Выяснилось при планировании:** номер выпуска — по R42: линия `0.3` не растёт — протокол тот же и нового вида файла в выпуске нет, новая форма ключа — малая версия схемы `cells`, — так что выпуск после мержа — патч линии, `v0.3.1`; пробный выпуск в T78 — `just release-files v0.3.1`.
