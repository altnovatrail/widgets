// A pile of leaves of paper put down on the table one at a time, each covering what lies under
// it: a rectangle, a circle or a diamond over a box of the sheet's cells, with which leaf lies on
// which as the statement's picture shows. The order they were put down in is a problem of the core
// of constraints — a variable for each leaf, its place in the order its value, a leaf on another
// put down after it —, so the goal asks which leaf was put down n-th, first at the bottom, and
// its answer comes with the derivation by steps a hint and a walkthrough show. The learner answers
// by a tap on a leaf.
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Step,
  tell,
} from "../../cores/constraints.js";
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { ONE_EACH } from "../line/clues.js";
import { idPattern, colors as lookColors, maxIdLength } from "../line/things.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { readCell, type Sheet, type State } from "./sheet.js";

/** The member of the state the operation keeps, and its name. */
export const PILE = "pile";

/** The fewest and the most leaves of a pile. */
export const minLeaves = 2;
export const maxLeaves = 10;

/** The shapes a leaf of paper is cut in. */
export const leafShapes = ["rectangle", "square", "circle", "diamond", "hexagon"] as const;

/** The colours of a leaf: a bead's and a shape's of a line, and brown paper. */
export const leafColors = [...lookColors, "brown"] as const;

/** A leaf of the pile, the box of cells it lies over, and its look. */
export interface Leaf {
  readonly id: string;
  readonly shape: string;
  readonly color: string;
  /** The box's rows and columns, first to last, counted from 0. */
  readonly rows: readonly [number, number];
  readonly cols: readonly [number, number];
}

export interface PileOptions {
  readonly leaves: readonly Leaf[];
  /** Each pair by the leaves' indexes: the first lies on the second. */
  readonly on: readonly (readonly [number, number])[];
}

/** The part of a leaf on the widget, which the key names. */
export const leafPart = (id: string): string => `leaf-${id}`;

/** The word of a clue's ID, which no leaf's ID holds. */
const onWord = /(^|-)on(-|$)/;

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

const leafId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxIdLength,
});

/** Whether two boxes share a cell. */
const overlap = (a: Leaf, b: Leaf): boolean =>
  a.rows[0] <= b.rows[1] &&
  b.rows[0] <= a.rows[1] &&
  a.cols[0] <= b.cols[1] &&
  b.cols[0] <= a.cols[1];

/** A leaf as the scene gives it, or undefined with its errors added. */
function readLeaf(sheet: Sheet, item: unknown, at: string, errors: SceneError[]): Leaf | undefined {
  const before = errors.length;
  const o = object(item, at, errors, ["id", "shape", "color", "from", "to"]);
  if (o === undefined) return undefined;
  const id = string(o.id, pointer(at, "id"), errors, idPattern, "an ID, kebab-case");
  if (id !== undefined && id.length > maxIdLength) {
    errors.push({ path: pointer(at, "id"), message: `an ID of at most ${maxIdLength} characters` });
  }
  // A clue is named "<upper>-on-<lower>", so an "on" in an ID would let two clues share a name.
  if (id !== undefined && onWord.test(id)) {
    errors.push({ path: pointer(at, "id"), message: 'an ID with no word "on" of its own' });
  }
  string(o.shape, pointer(at, "shape"), errors, leafShapes, `one of ${leafShapes.join(", ")}`);
  string(o.color, pointer(at, "color"), errors, leafColors, `one of ${leafColors.join(", ")}`);
  const from = readCell(sheet, o.from, pointer(at, "from"), errors);
  const to = readCell(sheet, o.to, pointer(at, "to"), errors);
  if (errors.length > before || from === undefined || to === undefined) return undefined;
  const [r0, r1] = [Math.floor(from / sheet.cols), Math.floor(to / sheet.cols)];
  const [c0, c1] = [from % sheet.cols, to % sheet.cols];
  return {
    id: id as string,
    shape: o.shape as string,
    color: o.color as string,
    rows: [Math.min(r0, r1), Math.max(r0, r1)],
    cols: [Math.min(c0, c1), Math.max(c0, c1)],
  };
}

/** The pairs of "lies on", by the leaves' indexes, or undefined with their errors added. */
function readOn(
  leaves: readonly Leaf[],
  value: unknown,
  path: string,
  errors: SceneError[],
): [number, number][] | undefined {
  const before = errors.length;
  const pairs: [number, number][] = [];
  array(value, path, errors, 1)?.forEach((item, i) => {
    const at = pointer(path, i);
    const pair = array(item, at, errors, 2, 2);
    if (pair === undefined) return;
    const [upper, lower] = pair.map((id) => leaves.findIndex((leaf) => leaf.id === id)) as [
      number,
      number,
    ];
    if (upper === -1 || lower === -1) {
      errors.push({ path: at, message: "two leaves of the pile, by their IDs" });
    } else if (upper === lower) {
      errors.push({ path: at, message: "a leaf on itself" });
    } else if (
      pairs.some(([a, b]) => (a === upper && b === lower) || (a === lower && b === upper))
    ) {
      errors.push({ path: at, message: "two leaves named together twice" });
    } else if (!overlap(leaves[upper] as Leaf, leaves[lower] as Leaf)) {
      errors.push({
        path: at,
        message: "two leaves whose boxes share no cell, so neither lies on the other",
      });
    } else pairs.push([upper, lower]);
  });
  return errors.length > before ? undefined : pairs;
}

/** The leaf a state holds chosen, by its index; -1 where none is. */
function chosenOf(pile: PileOptions, state: State): number {
  const chosen = state[PILE];
  return typeof chosen === "string" ? pile.leaves.findIndex((leaf) => leaf.id === chosen) : -1;
}

export const pile: Operation<PileOptions> = {
  name: PILE,
  schema: {
    options: {
      description:
        "A pile of leaves of paper put down on the table one at a time, each over a box of the sheet's cells, covering what lies under it, with which lies on which as the statement's picture shows; a tap chooses a leaf.",
      type: "object",
      properties: {
        leaves: {
          description: `The leaves, ${minLeaves} to ${maxLeaves}, in no order of the pile.`,
          type: "array",
          items: {
            description: 'A leaf, its part "leaf-<id>".',
            type: "object",
            properties: {
              id: {
                ...leafId(
                  'The leaf\'s ID, kebab-case, at most 12 characters, each once in the pile, with no word "on" of its own, which names a clue.',
                ),
                not: { type: "string", pattern: onWord.source },
              },
              shape: { description: "The shape it is cut in.", enum: [...leafShapes] },
              color: { description: "Its colour.", enum: [...leafColors] },
              from: { description: "A corner cell of the box it lies over.", $ref: "#/$defs/cell" },
              to: { description: "The opposite corner cell of the box.", $ref: "#/$defs/cell" },
            },
            required: ["id", "shape", "color", "from", "to"],
            unevaluatedProperties: false,
          },
          minItems: minLeaves,
          maxItems: maxLeaves,
        },
        on: {
          description:
            "Which leaf lies on which, each pair once, their boxes sharing a cell: the first lies on the second, put down after it.",
          type: "array",
          items: {
            description: "A leaf, then the leaf it lies on.",
            type: "array",
            prefixItems: [leafId("The leaf on top."), leafId("The leaf under it.")],
            minItems: 2,
            maxItems: 2,
          },
          minItems: 1,
        },
      },
      required: ["leaves", "on"],
      unevaluatedProperties: false,
    },
    move: {
      description: "A tap on a leaf: it is chosen, and the leaf chosen tapped again is let go.",
      type: "object",
      properties: { leaf: leafId("The leaf, by its ID.") },
      required: ["leaf"],
      unevaluatedProperties: false,
    },
    state: {
      member: PILE,
      schema: {
        description: "The leaf chosen, by its ID, or null where none is.",
        oneOf: [leafId("The leaf chosen."), { description: "No leaf chosen.", type: "null" }],
      },
    },
  },

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["leaves", "on"]);
    if (o === undefined) return undefined;
    const leavesPath = pointer(path, "leaves");
    const leaves: Leaf[] = [];
    array(o.leaves, leavesPath, errors, minLeaves, maxLeaves)?.forEach((item, i) => {
      const at = pointer(leavesPath, i);
      const leaf = readLeaf(sheet, item, at, errors);
      if (leaf !== undefined && leaves.some((other) => other.id === leaf.id)) {
        errors.push({ path: pointer(at, "id"), message: "an ID named twice" });
      } else if (leaf !== undefined) leaves.push(leaf);
    });
    if (errors.length > before) return undefined;
    const on = readOn(leaves, o.on, pointer(path, "on"), errors);
    return on === undefined ? undefined : { leaves, on };
  },

  start: (): Json => null,

  play(_sheet, options, state, move): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["leaf"]);
    if (o === undefined || typeof o.leaf !== "string" || errors.length > 0) {
      return { ok: false, reason: "not-a-move" };
    }
    const at = options.leaves.findIndex((leaf) => leaf.id === o.leaf);
    if (at === -1) return { ok: false, reason: "no-leaf" };
    const chosen = chosenOf(options, state) === at ? null : o.leaf;
    return { ok: true, state: { ...state, [PILE]: chosen } };
  },

  moves: (_sheet, options) => options.leaves.map((leaf) => ({ leaf: leaf.id })),
};

export interface PileAt {
  readonly pile: PileOptions;
  readonly clues: readonly string[];
  /** The leaf put down on the place, by its index, and the derivation that tells it. */
  readonly leaf: number;
  readonly steps: readonly Step[];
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

export const pileAt: Goal<PileAt> = {
  name: "pile_at",
  schema: {
    description:
      "The leaf put down n-th, 1 the first, at the bottom of the pile: its part is the key, read off the scene by the core of constraints with the derivation that tells it, and a state meets the goal where the leaf chosen is it. The clues tell it: a pile whose clues fit no order, or two orders that put two leaves there, is refused. The scene allows the operation pile.",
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
    description: 'The part of the leaf asked, "leaf-<id>", the one ID of the key.',
    type: "array",
    items: {
      description: 'A part of a leaf, "leaf-<id>".',
      type: "string",
      pattern: `^leaf-${idPattern.source.slice(1)}`,
    },
    minItems: 1,
    maxItems: 1,
  },

  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["place"]);
    const pileOptions = operations.get(PILE) as PileOptions | undefined;
    if (!operations.has(PILE)) {
      errors.push({ path, message: "the scene allows no operation pile, so no leaf is chosen" });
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
    if (told.outcome !== "told") {
      errors.push({
        path,
        message:
          told.outcome === "none"
            ? "clues some order of the pile fits: a leaf lies, through others, on itself"
            : "clues that tell the leaf on the place: two orders that fit put two leaves there",
      });
      return undefined;
    }
    return { pile: pileOptions, clues, leaf: told.value, steps: told.steps };
  },

  meets: (_sheet, goal, state) => chosenOf(goal.pile, state) === goal.leaf,

  asks: (_sheet, goal) => ({
    key: "parts",
    parts: [leafPart(goal.pile.leaves[goal.leaf]?.id as string)],
    witness: { steps: goal.steps.map((step) => stepJson(goal, step)) },
  }),
};
