# DEBT.md — technical debt of `widgets`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д7 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д38.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д35 | The option "It cannot be told" of a queue of `line` (`kinds/line/order.ts`): a task whose clues leave the answer open proves the key `untold`, but no thing of Pip's box stands for the option, so no state meets the goal `order` of such a scene and no tap answers it | T122 | a lesson's step on such a queue cannot expect the learner's choice of the option | T91: a thing of the box of its own, drawn as its words in the interface language, which a tap chooses and the goal reads; or the lesson's brief says the option stays on the sheet |
| Д36 | The story of a queue of `line` and the operation `change` (`kinds/line/story.ts`, `kinds/line/change.ts`) are not drawn: `UNDRAWN` and `UNDRAWN_MEMBERS` of `drawing/line/sample.ts` leave their vectors out of the engines, the sample and the handles' tests, and `change` has no gesture or handle | T123 | a scene with a story shows the queue as laid, with no change on the bar and none to play by touch or by the AI | T91: the story on the bar, `change` by touch and its handle, both lists emptied |
| Д37 | Things in the cells of `cells`, the tap `choose` and the strip of arrows `strip` (`kinds/cells/things.ts`, `kinds/cells/choose.ts`, `kinds/cells/strip.ts`) are not drawn: `UNDRAWN` and `UNDRAWN_MEMBERS` of `drawing/cells/sample.ts` leave their vectors out of the engines, the sample and the handles' tests, `choose` and `strip` have no gesture or handle, nor is the strip with its frames and its figure drawn, and the pictures beyond a line's, `morePictures`, have no figures, so a line's set does not take them yet; nor is a picture that faces us, `faces`, drawn so | T126, T127, T128 | a scene with things or a strip shows a bare sheet, with nothing to tap or play by touch or by the AI; two sets of pictures, a line's and `cells`' wider one, until the figures come | T93: things drawn in their cells, `choose` by touch and its handle, the strip drawn with its frames and the figure on its cell, the next arrow by a tap and its handle; both lists emptied; a picture that faces us drawn so; the figures of `morePictures` in `drawing/line/pictures.ts`, the list moved into a line's set, a minor version of each kind's schema |
