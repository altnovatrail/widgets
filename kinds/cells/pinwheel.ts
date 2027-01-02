// A slanting square and four right triangles alike: laid round it the triangles make a straight
// square, their frame, and laid within it they leave a little hole. Two of them moved turn the
// slanting square into the two straight squares on the short sides, which is why the squares on the
// short sides make the square on the long one. Every area is a whole number counted off the short
// sides, and the long side is asked only where it is whole.
import { integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import {
  aloneApart,
  bindAlone,
  checkAloneSheet,
  kept,
  oneMember,
  refuse,
  switches,
  twoWholes,
} from "./alone.js";
import type { Goal, Operation, Schema } from "./operation.js";
import type { State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const PINWHEEL = "pinwheel";

/** The longest short side of a triangle. */
export const maxLeg = 15;

/** The short sides of a triangle, the shorter first. */
export type Legs = readonly [number, number];

/** What the scene tells in place of the short sides: two of these, which one pair of them fits. */
const tellings = ["frame", "slant", "hole"] as const;
export type Telling = (typeof tellings)[number];

export interface PinwheelOptions {
  readonly legs: Legs;
  /** What the scene tells in place of the short sides, which are then asked and not drawn. */
  readonly told?: readonly Telling[];
  /** Whether the triangles lie within the slanting square, round a hole. */
  readonly inside?: true;
  /** Whether the picture stands on squared paper, a square a unit. */
  readonly paper?: true;
}

/** What may be supposed: the frame's area, the triangles', or the slanting square put together. */
export const supposals = ["frame", "triangles", "slant"] as const;
export type Supposal = (typeof supposals)[number];

export interface Pinwheel {
  /** Whether the triangles are laid, round the slanting square or cut out within it. */
  readonly laid: boolean;
  /** Whether two of them are moved, so that the slanting square is two straight ones. */
  readonly moved: boolean;
  /** What is counted on the panel, as a fork's option supposes it. */
  readonly suppose?: Supposal;
}

/** What a pair of short sides makes: the sides of the frame and of the hole, and every area. */
export interface Areas {
  /** The side of the frame, both short sides together, and its area. */
  readonly side: number;
  readonly frame: number;
  /** The side of the hole, the short sides' difference. */
  readonly hole: number;
  /** The four triangles together. */
  readonly triangles: number;
  /** The slanting square. */
  readonly slant: number;
  /** The squares on the two short sides. */
  readonly squares: readonly [number, number];
}

export const areasOf = ([a, b]: Legs): Areas => ({
  side: a + b,
  frame: (a + b) * (a + b),
  hole: b - a,
  triangles: 2 * a * b,
  slant: a * a + b * b,
  squares: [a * a, b * b],
});

/** The side of a square of so many, or undefined where it is not whole. */
export function wholeRoot(square: number): number | undefined {
  let side = 0;
  while (side * side < square) side += 1;
  return side * side === square ? side : undefined;
}

/** Every pair of short sides that fits what is told, by trying them all. */
export function legsOf(told: Readonly<Partial<Record<Telling, number>>>): readonly Legs[] {
  const fitting: Legs[] = [];
  for (let a = 1; a <= maxLeg; a += 1) {
    for (let b = a; b <= maxLeg; b += 1) {
      const { side, slant, hole } = areasOf([a, b]);
      if (
        (told.frame ?? side) === side &&
        (told.slant ?? slant) === slant &&
        (told.hole ?? hole) === hole
      ) {
        fitting.push([a, b]);
      }
    }
  }
  return fitting;
}

/** What a state shows, or undefined where its member is none of the scene's. */
export function pinwheelOf(state: State): Pinwheel | undefined {
  const o = object(state[PINWHEEL], "", [], ["laid", "moved"], ["suppose"]);
  const supposed = supposals.find((name) => name === o?.suppose);
  if (typeof o?.laid !== "boolean" || typeof o.moved !== "boolean") return undefined;
  if (o.moved && !o.laid) return undefined;
  if (o.suppose === undefined) return { laid: o.laid, moved: o.moved };
  return supposed === undefined || o.moved || !o.laid
    ? undefined
    : { laid: true, moved: false, suppose: supposed };
}

const json = ({ laid, moved, suppose }: Pinwheel): Json => ({
  laid,
  moved,
  ...(suppose === undefined ? {} : { suppose }),
});

const legSchema = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxLeg,
});

/** The short sides a scene tells, or undefined with an error. */
function readLegs(value: unknown, path: string, errors: SceneError[]): Legs | undefined {
  const legs = twoWholes(value, 1, maxLeg);
  if (legs !== undefined && legs[0] <= legs[1]) return legs;
  errors.push({ path, message: `two whole numbers from 1 to ${maxLeg}, the shorter side first` });
  return undefined;
}

/** The short sides found by what the scene tells in their place, or undefined with an error. */
function foundLegs(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): Pick<PinwheelOptions, "legs" | "told"> | undefined {
  const before = errors.length;
  const told = tellings.filter((name) => o[name] !== undefined);
  if (told.length !== 2) {
    errors.push({
      path,
      message:
        "the legs, or two of the frame's side, the slanting square's area and the hole's side",
    });
    return undefined;
  }
  const given: Partial<Record<Telling, number>> = {};
  for (const name of told) {
    const most = name === "slant" ? 2 * maxLeg * maxLeg : 2 * maxLeg;
    const number = integer(o[name], pointer(path, name), errors, 1, most);
    if (number !== undefined) given[name] = number;
  }
  if (errors.length > before) return undefined;
  const [legs, other] = legsOf(given);
  if (legs === undefined || other !== undefined) {
    const two = other === undefined ? "" : `: ${legs?.join(" and ")}, ${other.join(" and ")}`;
    errors.push({
      path,
      message: `${other === undefined ? "no" : "more than one"} pair of legs up to ${maxLeg} fits what is told${two}`,
    });
    return undefined;
  }
  return { legs, told };
}

/** What a scene with no legs told starts with: its triangles laid, since it tells what they make. */
export const pinwheelStart = ({ told }: PinwheelOptions): Pinwheel => ({
  laid: told !== undefined,
  moved: false,
});

export const pinwheel: Operation<PinwheelOptions> = {
  name: PINWHEEL,
  schema: {
    options: {
      description:
        "A slanting square and four right triangles alike, laid round it into a frame or within it round a hole, and two of them moved so that the slanting square becomes two straight ones. Drawn to scale where the legs are told. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        legs: {
          description:
            "The two short sides of each triangle, the shorter first. Left out where two of frame, slant and hole tell them, and the picture then writes what is told and a ? at each leg.",
          type: "array",
          items: legSchema("A short side."),
          minItems: 2,
          maxItems: 2,
        },
        frame: {
          description: "The side of the frame, both legs together, told in place of the legs.",
          type: "integer",
          minimum: 1,
          maximum: 2 * maxLeg,
        },
        slant: {
          description: "The area of the slanting square, told in place of the legs.",
          type: "integer",
          minimum: 1,
          maximum: 2 * maxLeg * maxLeg,
        },
        hole: {
          description:
            "The side of the hole within the triangles, the legs' difference, told in place of the legs, only where they lie inside.",
          type: "integer",
          minimum: 1,
          maximum: 2 * maxLeg,
        },
        triangles: {
          description:
            "Where the triangles lie: outside, round the slanting square; inside, within it round a hole, where the legs differ.",
          enum: ["outside", "inside"],
        },
        paper: {
          description:
            "Whether the picture stands on squared paper, a square a unit: only with the legs told.",
          const: true,
        },
      },
      required: ["triangles"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: the triangles laid or taken away; two of them moved, so that the slanting square becomes two straight ones, or moved back; or an area counted on the panel, as a fork's option supposes it.",
      type: "object",
      properties: {
        lay: {
          description: "The four triangles, laid into the picture or taken away.",
          enum: [...switches],
        },
        move: {
          description: "Two of the triangles, moved or back in their places.",
          enum: [...switches],
        },
        suppose: {
          description:
            "The area counted: the frame's, the four triangles', or the slanting square's put together from what is laid.",
          enum: [...supposals],
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: PINWHEEL,
      schema: {
        description:
          "Whether the triangles are laid, whether two of them are moved, and the area only supposed.",
        type: "object",
        properties: {
          laid: { description: "Whether the triangles are laid.", type: "boolean" },
          moved: { description: "Whether two of them are moved.", type: "boolean" },
          suppose: { description: "The area counted on the panel.", enum: [...supposals] },
        },
        required: ["laid", "moved"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  flatApart: aloneApart(PINWHEEL),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["triangles"], ["legs", ...tellings, "paper"]);
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const lie = ["outside", "inside"];
    const side = string(o.triangles, pointer(path, "triangles"), errors, lie, "outside or inside");
    if (o.paper !== undefined && o.paper !== true) {
      errors.push({ path: pointer(path, "paper"), message: "true, or left out" });
    }
    if (o.legs !== undefined && tellings.some((name) => o[name] !== undefined)) {
      errors.push({
        path: pointer(path, "legs"),
        message: "the legs, or what tells them, not both",
      });
    } else if (o.legs === undefined && o.paper === true) {
      errors.push({
        path: pointer(path, "paper"),
        message: "no squared paper where the legs are asked: its squares would count them",
      });
    }
    if (o.hole !== undefined && side === "outside") {
      errors.push({
        path: pointer(path, "hole"),
        message:
          "told only with the triangles inside: laid outside they leave no hole to write it in",
      });
    }
    const given: Pick<PinwheelOptions, "legs" | "told"> | undefined =
      o.legs === undefined
        ? foundLegs(o, path, errors)
        : ((legs) => legs && { legs })(readLegs(o.legs, pointer(path, "legs"), errors));
    if (given !== undefined && side === "inside" && given.legs[0] === given.legs[1]) {
      errors.push({
        path: pointer(path, "triangles"),
        message: "legs that differ: two alike leave no hole",
      });
    }
    if (errors.length > before || given === undefined) return undefined;
    return {
      ...given,
      ...(side === "inside" ? { inside: true as const } : {}),
      ...(o.paper === true ? { paper: true as const } : {}),
    };
  },

  bind: bindAlone,

  start: (_sheet, options) => json(pinwheelStart(options)),

  play(_sheet, options, state, move) {
    const [name, value] = oneMember(move) ?? [];
    const shown = pinwheelOf(state);
    if (shown === undefined) return refuse("no-triangles");
    if (name === "suppose") {
      const suppose = supposals.find((area) => area === value);
      return suppose === undefined
        ? refuse("not-a-move")
        : kept(state, PINWHEEL, json({ laid: true, moved: false, suppose }));
    }
    if ((name !== "lay" && name !== "move") || (value !== "on" && value !== "off")) {
      return refuse("not-a-move");
    }
    const on = value === "on";
    if (name === "lay") {
      // What a scene tells of the frame or the hole would hang in the air without its triangles.
      if (!on && options.told !== undefined) return refuse("told-by-them");
      return on === shown.laid
        ? refuse(on ? "laid" : "not-laid")
        : kept(state, PINWHEEL, json({ laid: on, moved: false }));
    }
    if (!shown.laid) return refuse("not-laid");
    return on === shown.moved
      ? refuse(on ? "moved" : "not-moved")
      : kept(state, PINWHEEL, json({ laid: true, moved: on }));
  },

  // A supposition is no step of the learner's own way, so the search tries none.
  moves(_sheet, options, state): readonly Json[] {
    const shown = pinwheelOf(state);
    if (shown === undefined) return [];
    if (!shown.laid) return [{ lay: "on" }];
    return [
      ...(options.told === undefined ? [{ lay: "off" }] : []),
      { move: shown.moved ? "off" : "on" },
    ];
  },
};

const asked = ["frame", "triangles", "triangle", "slant", "squares", "legs", "side"] as const;

/** The number asked, or the two of them. */
type Answer = { readonly value: number } | { readonly values: readonly number[] };

export interface PinwheelValueOptions {
  readonly of: (typeof asked)[number];
  readonly legs?: Legs;
  /** Whether the scene starts with its triangles laid, which then shows no answer. */
  readonly told?: true;
  readonly answer?: Answer;
}

/** The number or the numbers asked, or why they are none. */
function answerOf(legs: Legs, of: PinwheelValueOptions["of"]): Answer | { readonly no: string } {
  const { frame, triangles, slant, squares } = areasOf(legs);
  switch (of) {
    case "frame":
      return { value: frame };
    case "triangles":
      return { value: triangles };
    case "triangle":
      return triangles % 4 === 0
        ? { value: triangles / 4 }
        : { no: `one triangle of legs ${legs.join(" and ")} covers no whole number` };
    case "slant":
      return { value: slant };
    case "squares":
      return { values: squares };
    case "legs":
      return { values: legs };
    case "side": {
      const side = wholeRoot(slant);
      return side === undefined
        ? { no: `the side of a slanting square of ${slant} is no whole number` }
        : { value: side };
    }
  }
}

/** An area of the picture, the squares on the short sides, the short sides, or the long one. */
export const pinwheelValue: Goal<PinwheelValueOptions> = {
  name: "pinwheel_value",
  schema: {
    description:
      "An area of the picture, the two squares on the legs, the legs, or the side of the slanting square; the key is counted off the legs, and the scene is refused where it is no whole number. A state meets it that shows what is asked: the triangles laid, for what the frame and they cover, unless the scene starts with them laid; two of them moved, or the slanting square put together by a supposition, for the rest. The scene allows the operation pinwheel.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: frame, the area of the frame; triangles, of the four together; triangle, of one; slant, of the slanting square; squares, of the two squares on the legs, the lesser first; legs, the two legs; side, the side of the slanting square.",
        enum: [...asked],
      },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  key: {
    description: "The two areas or the two legs asked, the lesser first.",
    type: "array",
    items: {
      description: "An area or a leg.",
      type: "integer",
      minimum: 1,
      maximum: maxLeg * maxLeg,
    },
    minItems: 2,
    maxItems: 2,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    if (!operations.has(PINWHEEL)) {
      errors.push({
        path,
        message: "the scene allows no operation pinwheel, so it has no slanting square",
      });
    }
    if (o === undefined) return undefined;
    const at = pointer(path, "of");
    const of = string(o.of, at, errors, asked, `one of ${asked.join(", ")}`);
    if (errors.length > before || of === undefined) return undefined;
    const read = { of: of as PinwheelValueOptions["of"] };
    const options = operations.get(PINWHEEL) as PinwheelOptions | undefined;
    // Triangles that do not read have their own errors alone.
    if (options === undefined) return read;
    const answer = answerOf(options.legs, read.of);
    if (!("no" in answer)) {
      const told = options.told === undefined ? {} : { told: true as const };
      return { ...read, legs: options.legs, ...told, answer };
    }
    errors.push({ path: at, message: answer.no });
    return undefined;
  },
  meets(_sheet, { of, told }, state) {
    const shown = pinwheelOf(state);
    if (shown === undefined) return false;
    const laidShows = told !== true && (of === "frame" || of === "triangles" || of === "triangle");
    return laidShows ? shown.laid : shown.moved || shown.suppose === "slant";
  },
  // The solver asks only a scene that reads, whose goal holds both.
  asks(_sheet, goal) {
    const [legs, answer] = [goal.legs as Legs, goal.answer as Answer];
    const { frame, triangles, slant, squares } = areasOf(legs);
    const witness = { legs: [...legs], frame, triangles, slant, squares: [...squares] };
    return "value" in answer
      ? { key: "value", value: answer.value, witness }
      : { key: "values", values: answer.values, witness };
  },
};
