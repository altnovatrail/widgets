# TASKS.md — tasks outside an epic of `widgets`

Open tasks outside the current epic, each as its body, in Russian.

- Never read whole: a session reads only its own task — `grep -n '^#### T' run/TASKS.md` lists them, `awk '/^#### T01\./{p=1;print;next} /^#### /{p=0} p' run/TASKS.md` gives one body.
- A new task outside an epic goes here as a body, its number the one free when it is written down (RUN.md, Citations). When done, the body leaves for the archive (RUN.md rule 9).

## Tasks outside an epic

#### T15. Д1: удалить черновики `docs/draft/`

- **Отложена автором (2026-12-02):** `[?]` — не делать до конца эпика E4 и без согласия автора; возможно, и после E4 будет рано. Пока задача не сделана, `docs/draft/` остаётся в репозитории.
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
