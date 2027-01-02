// What the solver shows of a scene with a letter, read off the scene with no search: what every box
// holds, each written in the solver's colour where the learner has not made it so; and the answer —
// what the box asked holds, its number, or the letter's number in the box it names, with its card
// among the options where a tap on it gives the answer.
import { cardPart } from "../../kinds/expr/chain.js";
import { type Expr, LETTER, sameExpr, worth } from "../../kinds/expr/letter.js";
import type { LetterScene } from "../../kinds/expr/letterScene.js";

/** What a showing lays over a picture with a letter, by its boxes' parts. */
export interface LetterShowing {
  readonly exprs: ReadonlyMap<string, Expr>;
  readonly numbers: ReadonlyMap<string, number>;
  /** The card whose number the letter stands for, by its part, or null. */
  readonly card: string | null;
}

/** What every box that is not given holds, once the letter is carried through. */
export const letterRun = (scene: LetterScene): LetterShowing => ({
  exprs: new Map([...scene.right].filter(([id]) => scene.cells.get(id)?.given === null)),
  numbers: new Map(),
  card: null,
});

/** The answer of the goal; with none, the letter's number, as a fork's scene may have it. */
export function letterAnswer(scene: LetterScene): LetterShowing {
  const { goal, right, value } = scene;
  const at = goal === null || goal.asks === "letter" ? null : goal.at;
  if (goal?.asks === "expr" && at !== null) {
    return { exprs: new Map([[at, right.get(at) as Expr]]), numbers: new Map(), card: null };
  }
  const numbers = new Map(
    [...right]
      .filter(([id, expr]) =>
        at === null ? sameExpr(expr, LETTER) && atStart(scene, id) : id === at,
      )
      .map(([id, expr]) => [id, worth(expr, value)]),
  );
  const card = scene.box.includes(value) ? cardPart(value) : null;
  return { exprs: new Map(), numbers, card };
}

/** Whether a box stands at the start of the picture, made of no other. */
const atStart = (scene: LetterScene, id: string): boolean => scene.cells.get(id)?.of.length === 0;

/** Two showings of one version as one. */
export const bothShown = (a?: LetterShowing, b?: LetterShowing): LetterShowing | undefined =>
  a === undefined || b === undefined
    ? (b ?? a)
    : {
        exprs: new Map([...a.exprs, ...b.exprs]),
        numbers: new Map([...a.numbers, ...b.numbers]),
        card: b.card ?? a.card,
      };
