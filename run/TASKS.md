# TASKS.md — tasks outside an epic of `widgets`

Open tasks outside the current epic, each as its body, in Russian.

- Never read whole: a session reads only its own task — `grep -n '^#### T' run/TASKS.md` lists them, `awk '/^#### T01\./{p=1;print;next} /^#### /{p=0} p' run/TASKS.md` gives one body.
- A new task outside an epic goes here as a body, its number the one free when it is written down (RUN.md, Citations). When done, the body leaves for the archive (RUN.md rule 9).

## Tasks outside an epic

#### T15. Д1: удалить черновики `docs/draft/`

- **В эпике E5 (2026-12-03):** автор согласился удалить черновики и отнёс задачу в E5; при его планировании она уходит в таблицу 1. Пока задача не сделана, `docs/draft/` остаётся в репозитории.
- **Цель:** в репозитории нет черновиков, которые сессия может принять за устройство; что ссылалось на них, ведёт на них в git.
- **Сделать:**
  - удалить `docs/draft/` целиком;
  - ссылки на страницы черновика — на коммит `503200d`, как их уже даёт журнал (`https://github.com/altnovatrail/widgets/blob/503200db77d0493d4f7dd40d98a06d9eb9064339/docs/draft/<страница>`): docs/architecture.md 3.9 (`widget-kinds.html`) и всё, что найдёт `grep -rn 'draft/' --include='*.md' --exclude-dir=spec --exclude-dir=node_modules .`; в архивах `docs/plan/` — только относительные ссылки (правило 9);
  - строку `draft/` в docs/README.md; «but `docs/draft/`» в docs/architecture.md 3.8;
  - исключения `docs/draft/**` в `.sonarcloud.properties` и `paths-ignore` в `.github/workflows/codeql.yml`; упоминания в `biome.json`, `vitest.config.ts`, `tsconfig*.json`, `.claude/settings.json` и правиле TypeScript, если есть;
  - строку Д1 в run/DEBT.md удалить.
- **Не делать:** переносить содержание черновиков в документы — его берут из git на `503200d` задачи, которым оно нужно.
- **Как проверить:** поиск `draft/` вне `spec/` и `node_modules/` находит только ссылки на коммит и текст архивов; `docs-check-repo` и `just ci` зелёные; CI PR зелёный — SonarCloud и CodeQL уже без исключения.
- **Разделы:** Д1; docs/README.md; docs/architecture.md 3.8, 3.9.

#### T43. Анализ по порогу замера: повышения бюджетов и длинная сессия-оркестратор

- **Цель:** понять, почему в E4 бюджеты документов поднимались четыре раза и почему контекст главного вызова на 45% выше эталона, и решить, что менять, — по модели анализа `spec/docs/measurements.md`.
- **Почему:** замер E4 (measurements 1.1) перешёл оба условия порога нового анализа: четыре повышения `docs-budgets.json` с первого: однажды — таблица вопросов `run/QUESTIONS.md`, трижды — раздел 3.9 устройства, который итог эпика разделил на три и чьё повышение убрал и 193,1 тыс. на главный вызов против эталона 132,9. Первые 80 вызовов сессии — 114,0, ниже эталона 132,5: превышение — длина одной сессии-оркестратора эпика, а не то, что читают сессии.
- **Сделать:**
  - по каждому повышению бюджета: что выросло и почему, нужен ли бюджет выше или текст короче, разделён ли файл или раздел, — `git log -p docs-budgets.json`;
  - сессия-оркестратор: что занимает её контекст (отчёты агентов, разрешение конфликтов слияния, вывод проверок), три сжатия; что вынести в файлы или в агентов, — `just -f spec/justfile tokens-report --since 2026-12-02T09:50 --until 2026-12-03T16:58` и `--classes`;
  - итог — раздел `docs/measurements.md` и, где нужно, правки бюджетов, документов или порядка работы оркестратора; что выходит за репозиторий — строкой «В реестр spec».
- **Как проверить:** `docs-check-repo` зелёный; раздел анализа называет по каждому условию порога его причину и решение.
- **Разделы:** measurements 1.1; `docs-budgets.json`; `run/QUESTIONS.md`; docs/architecture.md 3.9–3.11.
