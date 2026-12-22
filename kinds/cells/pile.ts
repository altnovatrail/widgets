// A pile of leaves of paper put down on the table one at a time, each covering what lies under
// it: a rectangle, a circle, a triangle or a diamond over a box of the sheet's cells, with which
// leaf lies on which as the statement's picture shows. The order they were put down in is a problem
// of the core of constraints — a variable for each leaf, its place in the order its value, a leaf on
// another put down after it —, so the goal asks which leaf was put down n-th, first at the bottom,
// and its answer comes with the derivation by steps a hint and a walkthrough show, or is "It cannot
// be told" where two orders that fit put two leaves there. The learner answers by a tap on a leaf;
// where the scene asks, a tap lifts the top leaves off one by one instead, or puts each leaf in a row
// of the order from the bottom up.
import { array, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { idPattern, colors as lookColors, maxIdLength } from "../line/things.js";
import type { Operation, Schema } from "./operation.js";
import { readCell, type Sheet, type State } from "./sheet.js";

/** The member of the state the operation keeps, and its name. */
export const PILE = "pile";

/** The members of the state that keep the leaves lifted off and the row of the order. */
export const LIFTED = "pile_lifted";
export const ROW = "pile_row";

/** The choice "It cannot be told", where the scene lays it beside the leaves. */
export const UNTOLD = "untold";

/** The fewest and the most leaves of a pile. */
export const minLeaves = 2;
export const maxLeaves = 10;

/**
 * The most leaves of a pile whose order a row holds: every order of six leaves and every row begun
 * of them are 1,957 states, within the kind's limit, where seven would be 13,700.
 */
export const maxRowLeaves = 6;

/** The shapes a leaf of paper is cut in. */
export const leafShapes = [
  ...["rectangle", "square", "circle", "diamond", "hexagon", "triangle"],
] as const;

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
  /** Whether a tap lifts the leaf off, where nothing lies on it. */
  readonly lift?: true;
  /** Whether a tap puts the leaf in the row of the order, the bottom one first. */
  readonly row?: true;
  /** Whether "It cannot be told" lies beside the leaves for a tap to choose. */
  readonly untold?: true;
}

/** The word of a clue's ID, which no leaf's ID holds. */
const onWord = /(^|-)on(-|$)/;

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

/** The leaf a state holds chosen, by its index; -1 where none is, or "It cannot be told". */
export function chosenOf(pile: PileOptions, state: State): number {
  const chosen = state[PILE];
  return typeof chosen === "string" ? pile.leaves.findIndex((leaf) => leaf.id === chosen) : -1;
}

/** The leaves a member of the state lists, by their indexes, in its order; none where it is none. */
function listed(pile: PileOptions, state: State, member: string): number[] {
  const list = state[member];
  if (!Array.isArray(list)) return [];
  return list.flatMap((id) => {
    const at = pile.leaves.findIndex((leaf) => leaf.id === id);
    return at === -1 ? [] : [at];
  });
}

/** The leaves lifted off, by their indexes, in the scene's order. */
export const liftedOf = (pile: PileOptions, state: State): ReadonlySet<number> =>
  new Set(listed(pile, state, LIFTED));

/** The leaves in the row of the order, by their indexes, the bottom one first. */
export const rowOf = (pile: PileOptions, state: State): readonly number[] =>
  listed(pile, state, ROW);

/** Whether a leaf still lying has a leaf still lying on it. */
export const covered = (pile: PileOptions, lifted: ReadonlySet<number>, at: number): boolean =>
  pile.on.some(([upper, lower]) => lower === at && !lifted.has(upper));

/** What a tap on a leaf plays on the scene: a lift, a place in the row, or a choice. */
export const tapOf = (pile: PileOptions): "lift" | "row" | "leaf" =>
  pile.row === true ? "row" : pile.lift === true ? "lift" : "leaf";

const ids = (pile: PileOptions, at: Iterable<number>): Json[] =>
  [...at].map((i) => pile.leaves[i]?.id as string);

const flags = ["lift", "row", "untold"] as const;

export const pile: Operation<PileOptions> = {
  name: PILE,
  schema: {
    options: {
      description:
        "A pile of leaves of paper put down on the table one at a time, each over a box of the sheet's cells, covering what lies under it, with which lies on which as the statement's picture shows; a tap chooses a leaf, or, where the scene asks, lifts it off or puts it in the row of the order.",
      type: "object",
      properties: {
        leaves: {
          description: `The leaves, ${minLeaves} to ${maxLeaves}, in no order of the pile; at most ${maxRowLeaves} beside a row.`,
          type: "array",
          items: {
            description: 'A leaf, its part "leaf-<id>".',
            type: "object",
            properties: {
              id: {
                ...leafId(
                  'The leaf\'s ID, kebab-case, at most 12 characters, each once in the pile, with no word "on" of its own, which names a clue, and not "untold" beside "It cannot be told".',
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
        lift: {
          description:
            "Whether a tap on a leaf lifts it off the pile, refused while a leaf lies on it; not beside a row.",
          const: true,
        },
        row: {
          description: `Whether a tap on a leaf puts it in the next place of the row of the order, the bottom first, and a tap on the last one put takes it back; on a pile of at most ${maxRowLeaves} leaves.`,
          const: true,
        },
        untold: {
          description:
            'Whether "It cannot be told" lies beside the leaves, its part "pile-untold", for a tap to choose as a leaf is chosen.',
          const: true,
        },
      },
      required: ["leaves", "on"],
      not: {
        description: "Not a lift and a row together: a tap on a leaf is one move.",
        properties: {
          lift: { description: "The lift." },
          row: { description: "The row." },
        },
        required: ["lift", "row"],
      },
      unevaluatedProperties: false,
    },
    move: {
      description:
        'One of three: a leaf chosen, the one chosen let go, "untold" for "It cannot be told"; a leaf lifted off; a leaf put in the row, the last one put taken back.',
      type: "object",
      properties: {
        leaf: leafId('The leaf chosen, by its ID, or "untold".'),
        lift: leafId("The leaf lifted off, by its ID."),
        row: leafId("The leaf put in the row or taken back, by its ID."),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: PILE,
      schema: {
        description: 'The leaf chosen, by its ID, "untold" for "It cannot be told", or null.',
        oneOf: [leafId("The leaf chosen."), { description: "No leaf chosen.", type: "null" }],
      },
      more: [
        {
          member: LIFTED,
          schema: {
            description:
              "The leaves lifted off, by their IDs in the scene's order; only where the scene's pile lifts.",
            type: "array",
            items: leafId("A leaf lifted off."),
            uniqueItems: true,
          },
        },
        {
          member: ROW,
          schema: {
            description:
              "The leaves in the row of the order, by their IDs, the bottom one first; only where the scene's pile has a row.",
            type: "array",
            items: leafId("A leaf of the row."),
            uniqueItems: true,
          },
        },
      ],
    },
  },

  flat: true,
  // The leaves lie over the sheet's cells and take every tap on them, and the row and "It cannot
  // be told" lie under the sheet: the flat panel lays the pile alone.
  flatApart: [
    ...["overlay", "choose", "step", "path", "cut", "paper", "polyomino", "strip", "card"],
    ...["fill", "candidates", "count_from", "lay_on"],
  ].map((name) => ({
    name,
    why: "the pile's leaves lie over the cells and take a tap on them, and the flat panel lays the pile alone",
  })),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["leaves", "on"], [...flags]);
    if (o === undefined) return undefined;
    for (const flag of flags) {
      if (o[flag] !== undefined && o[flag] !== true) {
        errors.push({ path: pointer(path, flag), message: "true, or left out" });
      }
    }
    if (o.lift === true && o.row === true) {
      errors.push({ path, message: "a lift beside a row: a tap on a leaf is one move" });
    }
    const leavesPath = pointer(path, "leaves");
    const leaves: Leaf[] = [];
    const most = o.row === true ? maxRowLeaves : maxLeaves;
    array(o.leaves, leavesPath, errors, minLeaves, most)?.forEach((item, i) => {
      const at = pointer(leavesPath, i);
      const leaf = readLeaf(sheet, item, at, errors);
      if (leaf !== undefined && leaves.some((other) => other.id === leaf.id)) {
        errors.push({ path: pointer(at, "id"), message: "an ID named twice" });
      } else if (leaf !== undefined && o.untold === true && leaf.id === UNTOLD) {
        errors.push({
          path: pointer(at, "id"),
          message: `an ID other than "${UNTOLD}", the choice "It cannot be told" beside the leaves`,
        });
      } else if (leaf !== undefined) leaves.push(leaf);
    });
    if (errors.length > before) return undefined;
    const on = readOn(leaves, o.on, pointer(path, "on"), errors);
    if (on === undefined) return undefined;
    return {
      leaves,
      on,
      ...(o.lift === true ? { lift: true as const } : {}),
      ...(o.row === true ? { row: true as const } : {}),
      ...(o.untold === true ? { untold: true as const } : {}),
    };
  },

  start: (): Json => null,

  startMore: (_sheet, options) => ({
    ...(options.lift === true ? { [LIFTED]: [] } : {}),
    ...(options.row === true ? { [ROW]: [] } : {}),
  }),

  play(_sheet, options, state, move): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, [], ["leaf", "lift", "row"]);
    const names = o === undefined ? [] : Object.keys(o);
    const name = names[0] as "leaf" | "lift" | "row";
    const id = o?.[name];
    if (errors.length > 0 || names.length !== 1 || typeof id !== "string") {
      return { ok: false, reason: "not-a-move" };
    }
    const at = options.leaves.findIndex((leaf) => leaf.id === id);
    const lifted = liftedOf(options, state);
    if (name === "leaf") {
      const untold = options.untold === true && id === UNTOLD;
      if (at === -1 && !untold) return { ok: false, reason: "no-leaf" };
      if (lifted.has(at)) return { ok: false, reason: "lifted" };
      const chosen = state[PILE] === id ? null : id;
      return { ok: true, state: { ...state, [PILE]: chosen } };
    }
    if (options[name] !== true) return { ok: false, reason: `no-${name}` };
    if (at === -1) return { ok: false, reason: "no-leaf" };
    if (name === "lift") {
      if (lifted.has(at)) return { ok: false, reason: "lifted" };
      if (covered(options, lifted, at)) return { ok: false, reason: "covered" };
      const off = options.leaves.flatMap((_, i) => (i === at || lifted.has(i) ? [i] : []));
      // The leaf chosen goes with the leaf lifted.
      const chosen = chosenOf(options, state) === at ? null : (state[PILE] ?? null);
      return { ok: true, state: { ...state, [PILE]: chosen, [LIFTED]: ids(options, off) } };
    }
    const row = rowOf(options, state);
    if (row[row.length - 1] === at) {
      return { ok: true, state: { ...state, [ROW]: ids(options, row.slice(0, -1)) } };
    }
    if (row.includes(at)) return { ok: false, reason: "in-row" };
    return { ok: true, state: { ...state, [ROW]: ids(options, [...row, at]) } };
  },

  // Beside a lift or a row the search tries only the tap's own move: the leaf chosen there is the
  // tutor's alone, and with it the states of six leaves in a row would pass the kind's limit.
  moves(_sheet, options, state) {
    const tap = tapOf(options);
    if (tap === "lift") {
      const lifted = liftedOf(options, state);
      return options.leaves.flatMap((leaf, i) =>
        lifted.has(i) || covered(options, lifted, i) ? [] : [{ lift: leaf.id }],
      );
    }
    if (tap === "row") {
      const row = rowOf(options, state);
      return options.leaves.flatMap((leaf, i) =>
        row.includes(i) && row[row.length - 1] !== i ? [] : [{ row: leaf.id }],
      );
    }
    return [
      ...options.leaves.map((leaf) => ({ leaf: leaf.id })),
      ...(options.untold === true ? [{ leaf: UNTOLD }] : []),
    ];
  },
};
