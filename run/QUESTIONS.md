# QUESTIONS.md — questions to the author of `widgets`

Table 3 of [RUN.md](../RUN.md): the author's open questions that tasks leave.

- Never read whole: take the rows the task and its sections name — `grep -n '^| В1 ' run/QUESTIONS.md`.
- A row is a question a task leaves open (RUN.md rule 9). Record the author's answer where it belongs — the task, a document or [DEBT.md](DEBT.md) — and delete the row.
- A row whose question opens with the mark «В реестр spec» is for `spec`: its session finds it on `main`. It leaves once `spec` has recorded it: the task that rests on it names its number.

## Table 3. Questions to the author

Numbers are not reused: next — В109.

| ID | Question | From | Options | Recommendation |
|---|---|---|---|---|
| В11 | «В реестр spec» — carry the vectors of the generator, `format/vectors/random/`, as JSON in the npm package of spec's types, `@altnovatrail/spec`. spec decided (a), its task outside an epic: the package carries `format/vectors/random/*.json` and `random-vector.schema.json` from a minor tag of spec that its deliveries so far do not carry; at v0.29.0 it carries none. Until then widgets keeps the copy in `format/`, which `just random-vectors` makes from the verified release file and the package `yaml` reads in `ci-test` | T16 | (a) the package carries them; (b) nothing in spec: widgets keeps the copy; (c) the shared `typescript.yml` of `.github` checks the submodule out for the test job | (a), decided: on the tag that carries them, widgets reads them from the package, verified by `release-verify-npm`, and drops `format/` and `yaml` |
| В108 | «В реестр spec» — spec's example of the handles of `cards`, `widget-protocol/examples/handles/valid/cards.yaml`, is to take what two circles add (R250, decided and built by the executor of E54): `fill {at, number}`, `solve`, after `try`; `suppose {counts}`, `solve`, after `fill`; `choose`, whose words now name a part of two circles beside a card and an option; and `show_answer`, whose words add the counts of the parts. `kinds/cards/kind.test.ts` lists the four as ahead of the example until spec takes them | T888 | (a) the example takes the four as `kinds/cards/cards.handles.json` words them; (b) the example keeps its words and widgets goes back to them | (a): the example is the kind's file by spec's word, and the tutor needs `fill` to fill a part as the child does |
