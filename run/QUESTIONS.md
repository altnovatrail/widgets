# QUESTIONS.md — questions to the author of `widgets`

Table 3 of [RUN.md](../RUN.md): the author's open questions that tasks leave.

- Never read whole: take the rows the task and its sections name — `grep -n '^| В1 ' run/QUESTIONS.md`.
- A row is a question a task leaves open (RUN.md rule 9). Record the author's answer where it belongs — the task, a document or [DEBT.md](DEBT.md) — and delete the row.
- A row whose question opens with the mark «For spec's registers» is for `spec`: its session finds it on `main`. It leaves once `spec` has recorded it: the task that rests on it names its number.

## Table 3. Questions to the author

Numbers are not reused: next — В109.

| ID | Question | From | Options | Recommendation |
|---|---|---|---|---|
| В11 | «For spec's registers» — carry the vectors of the generator, `format/vectors/random/`, as JSON in the npm package of spec's types, `@altnovatrail/spec`. spec decided (a), its task outside an epic: the package carries `format/vectors/random/*.json` and `random-vector.schema.json` from a minor tag of spec that its deliveries so far do not carry; at v0.29.0 it carries none. Until then widgets keeps the copy in `format/`, which `just random-vectors` makes from the verified release file and the package `yaml` reads in `ci-test` | T16 | (a) the package carries them; (b) nothing in spec: widgets keeps the copy; (c) the shared `typescript.yml` of `.github` checks the submodule out for the test job | (a), decided: on the tag that carries them, widgets reads them from the package, verified by `release-verify-npm`, and drops `format/` and `yaml` |
