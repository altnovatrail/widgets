// The goal of a pile, which leaf was put down n-th, first at the bottom: the order the leaves were
// put down in is a problem of the core of constraints — a variable for each leaf, its place in the
// order its value, a leaf on another put down after it —, and the answer comes with the derivation
// by steps a hint and a walkthrough show, or is "It cannot be told" where two orders that fit put
// two leaves there. Apart from the pile's rules, which a drawing and its show handles read with no
// solver.
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Solution,
  type Step,
  tell,
  untoldKeySchema,
} from "../../cores/constraints.js";
import { integer, object, pointer } from "../../cores/json.js";
import type { Ask, Json } from "../../cores/kind.js";
import { ONE_EACH } from "../line/clues.js";
import { idPattern } from "../line/things.js";
import type { Goal } from "./operation.js";
import { leafPart } from "./parts.js";
import {
  chosenOf,
  liftsToRow,
  maxLeaves,
  PILE,
  type PileOptions,
  rowOf,
  tapOf,
  UNTOLD,
} from "./pile.js";
import type { State } from "./sheet.js";

/** The ID of the clue that one leaf lies on another. */
const onId = (pile: PileOptions, [upper, lower]: readonly [number, number]): string =>
  `${pile.leaves[upper]?.id}-on-${pile.leaves[lower]?.id}`;

/**
 * The order the leaves were put down in as a problem of the core: a variable for each leaf, in the
 * scene's order, whose values are the places 1 to n, 1 the first put down; a leaf on another put
 * down after it, `less`; two leaves never on one place, a `distinct` of each pair, as a step then
 * reads as a child's.
 */
export function pileProblem(pile: PileOptions): { problem: Problem; clues: string[] } {
  const n = pile.leaves.length;
  const places = Array.from({ length: n }, (_, i) => i + 1);
  const constraints: Constraint[] = [];
  const clues: string[] = [];
  for (const pair of pile.on) {
    constraints.push({ kind: "less", a: pair[1], b: pair[0] });
    clues.push(onId(pile, pair));
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      constraints.push({ kind: "distinct", variables: [i, j] });
      clues.push(ONE_EACH);
    }
  }
  return { problem: { domains: pile.leaves.map(() => places), constraints }, clues };
}

export interface PileAt {
  readonly pile: PileOptions;
  /** The place asked, 1 the bottom. */
  readonly place: number;
  readonly clues: readonly string[];
  /**
   * The leaf put down on the place, by its index, and the derivation that tells it; or two orders
   * that fit the clues and put two leaves there.
   */
  readonly answer:
    | { readonly leaf: number; readonly steps: readonly Step[] }
    | { readonly untold: readonly [Solution, Solution] };
}

/** A step of the derivation as the witness writes it, leaves by their IDs and clues by theirs. */
function stepJson(goal: Pick<PileAt, "pile" | "clues">, step: Step): Json {
  const json: Record<string, Json> = {
    leaf: goal.pile.leaves[step.variable]?.id as string,
    lost: [...step.lost],
    left: [...step.left],
  };
  if ("by" in step) json.by = [...new Set(step.by.map((index) => goal.clues[index] as string))];
  else json.tried = step.tried.map((inner) => stepJson(goal, inner));
  return json;
}

/** An order that fits the clues, its leaves' IDs from the bottom up. */
const orderOf = (pile: PileOptions, solution: Solution): Json =>
  pile.leaves
    .map((leaf, i) => ({ id: leaf.id, place: solution[i] as number }))
    .sort((a, b) => a.place - b.place)
    .map(({ id }) => id);

export const pileAt: Goal<PileAt> = {
  name: "pile_at",
  schema: {
    description:
      'The leaf put down n-th, 1 the first, at the bottom of the pile: its part is the key, read off the scene by the core of constraints with the derivation that tells it, and a state meets the goal where the leaf chosen is it, or, on a pile whose lifts fill the row of the order, where the place of the row holds it; or, where two orders that fit the clues put two leaves there, the key is untold, which "It cannot be told" chosen alone meets. A pile whose clues fit no order is refused. The scene allows the operation pile.',
    type: "object",
    properties: {
      place: {
        description:
          "The place in the order the leaves were put down, 1 the first, the pile's count the last.",
        type: "integer",
        minimum: 1,
        maximum: maxLeaves,
      },
    },
    required: ["place"],
    unevaluatedProperties: false,
  },
  key: {
    description:
      'The part of the leaf asked, "leaf-<id>", the one ID of the key; or untold, where the clues leave the place open.',
    anyOf: [
      {
        description: "The part of the leaf asked.",
        type: "array",
        items: {
          description: 'A part of a leaf, "leaf-<id>".',
          type: "string",
          pattern: `^leaf-${idPattern.source.slice(1)}`,
        },
        minItems: 1,
        maxItems: 1,
      },
      untoldKeySchema,
    ],
  },

  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["place"]);
    const pileOptions = operations.get(PILE) as PileOptions | undefined;
    if (!operations.has(PILE)) {
      errors.push({ path, message: "the scene allows no operation pile, so no leaf is chosen" });
    }
    if (pileOptions !== undefined && tapOf(pileOptions) !== "leaf" && !liftsToRow(pileOptions)) {
      errors.push({
        path,
        message:
          "a pile whose tap chooses a leaf or lifts it off into the row: one that only lifts it off or only puts it in the row tells no leaf's place, and a lesson's step judges its state",
      });
    }
    if (o === undefined || pileOptions === undefined || errors.length > before) return undefined;
    const at = pointer(path, "place");
    const place = integer(o.place, at, errors, 1, pileOptions.leaves.length);
    if (place === undefined) return undefined;
    const { problem, clues } = pileProblem(pileOptions);
    const told = tell(problem, { holder: place }, constraintsLimit);
    if ("undecided" in told) {
      errors.push({
        path,
        message: "clues the core of constraints decides within its limit of work",
      });
      return undefined;
    }
    if (told.outcome === "none") {
      errors.push({
        path,
        message: "clues some order of the pile fits: a leaf lies, through others, on itself",
      });
      return undefined;
    }
    if (told.outcome === "untold" && pileOptions.untold !== true) {
      errors.push({
        path,
        message:
          'clues that tell the leaf on the place, or "It cannot be told" beside the leaves: two orders that fit put two leaves there',
      });
      return undefined;
    }
    return {
      pile: pileOptions,
      place,
      clues,
      answer:
        told.outcome === "untold"
          ? { untold: told.solutions }
          : { leaf: told.value, steps: told.steps },
    };
  },

  meets: (_sheet, goal, state) =>
    "leaf" in goal.answer
      ? // An answer "It cannot be told" that stands is an answer other than the leaf.
        state[PILE] !== UNTOLD &&
        (liftsToRow(goal.pile)
          ? rowOf(goal.pile, state)[goal.place - 1]
          : chosenOf(goal.pile, state)) === goal.answer.leaf
      : goal.pile.untold === true && state[PILE] === UNTOLD,

  asks: (_sheet, goal): Ask<State> => {
    const { answer } = goal;
    if ("untold" in answer) {
      return {
        key: "untold",
        witness: { orders: answer.untold.map((solution) => orderOf(goal.pile, solution)) },
      };
    }
    return {
      key: "parts",
      parts: [leafPart(goal.pile.leaves[answer.leaf]?.id as string)],
      witness: { steps: answer.steps.map((step) => stepJson(goal, step)) },
    };
  },
};
