# TASKS.md — tasks outside an epic of `widgets`

Open tasks outside the current epic, each as its body, in Russian.

- Never read whole: a session reads only its own task — `grep -n '^#### T' run/TASKS.md` lists them, `awk '/^#### T01\./{p=1;print;next} /^#### /{p=0} p' run/TASKS.md` gives one body.
- A new task outside an epic goes here as a body, its number the one free when it is written down (RUN.md, Citations). When done, the body leaves for the archive (RUN.md rule 9).

## Tasks outside an epic

#### T293. Анализ порога сессий E6

- **Цель:** понять, на что ушли 2 410 главных вызовов E6 по 204,3 тыс. и три подъёма бюджета `run/QUESTIONS.md`, и что сберечь в следующем эпике.
- **Сделать:** по образцу анализа порога E4 (measurements 1.2) и правилам spec (measurements 1.9 spec): разбор сессий оркестратора E6 сценарием, который считает только числа, — контекст главного вызова, что входило между вызовами по видам; размеры `run/QUESTIONS.md` и разделов при подъёмах; выводы — раздел measurements 1.<следующий>; меры — записи R или строки «В реестр spec», где мера общая.
- **Как проверить:** `docs-check-repo`; числа сходятся с строкой E6 таблицы 1.1 (±2 %).
- **Разделы:** docs/measurements.md 1.1, 1.2; `docs-budgets.json`.
