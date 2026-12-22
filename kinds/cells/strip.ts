// A strip of arrows a figure follows on the sheet, as a bee, a robot or a finger does: each arrow one
// cell up, left, right or down, as the sheet lies, and a frame that repeats its arrows so many
// times. The strip is read once into the arrows in the order they are done, so a state is one place
// on the strip — how many arrows are done — and the figure's cell follows from it. A move does the
// next arrow; one that leads off the sheet, onto a hole or a stone or across a wall is refused, and
// the figure stays. It reads the sheet's holes, stones and walls alone and knows nothing of the
// scene's other operations, as a piece does: a cut the learner makes, paint or a figure laid stops
// no arrow. One goal asks the thing on the cell where the figure lands after the last arrow; the
// other asks that it land on a thing the scene names, which tells a task's options apart.
// A strip may leave arrows empty for the learner to write, beside the row of options of arrows: a fill puts
// an arrow of the box on an empty one, in place of the one put there before, and the figure back on
// the cell it starts on; the state keeps the arrows put, and no arrow is done while one is empty.
// A strip only shown is one a lesson's step lays for the pen: it is read, walked and asked by a goal
// as any, and no move does an arrow of it.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { type Direction, directions, stepTo } from "./path.js";
import { thingKey } from "./position.js";
import { cellName, isStone, readCell, type Sheet, type State, wallKey } from "./sheet.js";
import { type CellThing, cellsOf, figureSchema, readFigure, thingIn, thingPart } from "./things.js";

/** The most items of a strip, each an arrow or a frame, as a statement draws them in one row. */
export const maxItems = 12;

/** The most arrows in a frame. */
export const maxFramed = 6;

/** The fewest and the most times a frame repeats its arrows: one figure on the frame. */
export const minRepeat = 2;
export const maxRepeat = 9;

/** The most arrows of a strip once its frames are repeated: the most places on it but the first. */
export const maxArrows = maxItems * maxFramed * maxRepeat;

/** A frame of a strip: its arrows, done in order, so many times over. */
export interface Frame {
  readonly repeat: number;
  readonly arrows: readonly Direction[];
}

/** Why the figure cannot do an arrow: off the sheet, onto a hole or a stone, or across a wall. */
export type Blocked = "off-sheet" | "hole" | "stone" | "wall";

/** The member of the state that keeps the arrows put on a strip's empty ones. */
export const STRIP_FILLED = "strip_filled";

/** An item of a strip as the scene draws it: an arrow, a frame, or null, an empty arrow to fill. */
export type Item = Direction | Frame | null;

/** The arrows of a strip as they are done, and how far the figure gets on them. */
export interface Walk {
  /** The arrows in the order they are done, each frame's repeated. */
  readonly arrows: readonly Direction[];
  /**
   * The cells the figure stands on as the arrows are done, by index: the first the cell it starts
   * on, and one more for each arrow it can do, up to the first it cannot.
   */
  readonly way: readonly number[];
  /** Why the arrow after the way's last cell cannot be done, where the way stops short. */
  readonly blocked?: Blocked;
}

/**
 * The strip as read. Its walk is the scene's own where every arrow is given; of a strip to fill it
 * is no walk at all — no arrow, the figure on the cell it starts on —, and stripWalk gives the walk
 * of a state that has filled it.
 */
export interface StripOptions extends Walk {
  /** The cell the figure starts on, by its index, neither a hole nor a stone. */
  readonly from: number;
  /** How the figure looks, where the scene draws one; else the mark of a finger. */
  readonly figure?: CellThing;
  /** The strip as the scene draws it: arrows, frames and empty arrows. */
  readonly items: readonly Item[];
  /**
   * The row of options, the arrows an empty arrow takes, in the order the box shows them: there where the
   * strip has an empty arrow, and only there.
   */
  readonly box?: readonly Direction[];
  /**
   * Whether the strip is only shown, for the pen to mark its arrows: no move does an arrow, and a
   * drawing lays no button to play it.
   */
  readonly shown?: true;
  /**
   * Whether each run of a frame is laid under it, a part of its own, for a lesson's step to cross
   * out each run as it is done.
   */
  readonly runs?: true;
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The cell an arrow from a cell leads to, or why it cannot be done. */
function arrowTo(sheet: Sheet, from: number, arrow: Direction): number | Blocked {
  const to = stepTo(sheet, from, arrow);
  if (to === undefined) return "off-sheet";
  if (sheet.holes.has(to)) return "hole";
  if (isStone(sheet, to)) return "stone";
  if (sheet.walls.has(wallKey(from, to))) return "wall";
  return to;
}

/** The walk of arrows from a cell: the cells the figure stands on, up to the first it cannot do. */
function walk(sheet: Sheet, from: number, arrows: readonly Direction[]): Walk {
  const way = [from];
  for (const arrow of arrows) {
    const to = arrowTo(sheet, way[way.length - 1] as number, arrow);
    if (typeof to === "string") return { arrows, way, blocked: to };
    way.push(to);
  }
  return { arrows, way };
}

/** The arrows of items none of which is empty, in the order they are done, each frame's repeated. */
const inOrder = (items: readonly (Direction | Frame)[]): Direction[] =>
  items.flatMap((item) =>
    typeof item === "string"
      ? [item]
      : Array.from({ length: item.repeat }, () => item.arrows).flat(),
  );

/**
 * The arrows put on a strip's empty ones in a state, each by its item's place on the strip, from 1.
 * A state reported from outside the kind may hold anything under "strip_filled": a member that
 * names no empty arrow of the strip, or no arrow of the box, counts as none.
 */
export function stripFilled(options: StripOptions, state: State): ReadonlyMap<number, Direction> {
  const filled = new Map<number, Direction>();
  const value = state[STRIP_FILLED];
  if (!isObject(value)) return filled;
  options.items.forEach((item, i) => {
    const put = options.box?.find((arrow) => arrow === value[String(i + 1)]);
    if (item === null && put !== undefined) filled.set(i + 1, put);
  });
  return filled;
}

/**
 * The walk of the strip in a state: the scene's own where every arrow is given, and of a strip to
 * fill the walk of its arrows with those put on the empty ones, or undefined while one is empty.
 */
export function stripWalk(sheet: Sheet, options: StripOptions, state: State): Walk | undefined {
  if (options.box === undefined) return options;
  const filled = stripFilled(options, state);
  const items = options.items.map((item, i) => item ?? filled.get(i + 1));
  return items.some((item) => item === undefined)
    ? undefined
    : walk(sheet, options.from, inOrder(items as (Direction | Frame)[]));
}

const arrowOf = (value: unknown, path: string, errors: SceneError[]) =>
  string(value, path, errors, directions, `one of ${directions.join(", ")}`) as
    | Direction
    | undefined;

/**
 * An item of a strip — an arrow, a frame of arrows, or null, an empty arrow — or undefined with its
 * errors added.
 */
function readItem(value: unknown, path: string, errors: SceneError[]): Item | undefined {
  if (value === null) return null;
  if (!isObject(value)) return arrowOf(value, path, errors);
  const before = errors.length;
  const o = object(value, path, errors, ["repeat", "arrows"]);
  if (o === undefined) return undefined;
  const repeat = integer(o.repeat, pointer(path, "repeat"), errors, minRepeat, maxRepeat);
  const arrowsPath = pointer(path, "arrows");
  const framed = (array(o.arrows, arrowsPath, errors, 1, maxFramed) ?? []).map((arrow, i) =>
    arrowOf(arrow, pointer(arrowsPath, i), errors),
  );
  return repeat === undefined || errors.length > before
    ? undefined
    : { repeat, arrows: framed as Direction[] };
}

/** The place on a walk of the strip a state keeps, or undefined where the rules never reach it. */
export function placeOn(walked: Walk, state: State): number | undefined {
  const at = state.strip_at;
  return typeof at === "number" && Number.isInteger(at) && at >= 0 && at < walked.way.length
    ? at
    : undefined;
}

/**
 * A fill: an arrow of the box on an empty arrow of the strip, in place of the one put there before,
 * and the figure back on the cell it starts on, since the arrows it has done are the strip's no
 * longer. The same arrow again is the state itself.
 */
function fillArrow(options: StripOptions, state: State, fill: unknown): Played<State> {
  if (!isObject(fill) || Object.keys(fill).some((name) => name !== "at" && name !== "arrow")) {
    return refuse("no-arrow");
  }
  const { at, arrow } = fill;
  if (typeof at !== "number" || !Number.isInteger(at) || at < 1 || at > options.items.length) {
    return refuse("no-arrow");
  }
  if (options.items[at - 1] !== null) return refuse("given");
  const boxed = options.box?.find((inBox) => inBox === arrow);
  if (boxed === undefined) return refuse("not-in-box");
  const filled = stripFilled(options, state);
  const same = filled.get(at) === boxed;
  // A state from outside whose member holds more than the fills read from it is written anew, one
  // position one JSON; the figure stays where the arrow is the one there.
  const before = state[STRIP_FILLED];
  const clean = isObject(before) && Object.keys(before).length === filled.size;
  if (clean && same) return { ok: true, state };
  const put = new Map(filled).set(at, boxed);
  const json: Record<string, Json> = {};
  for (const place of [...put.keys()].sort((a, b) => a - b)) {
    json[String(place)] = put.get(place) as Direction;
  }
  return {
    ok: true,
    state: { ...state, ...(same ? {} : { strip_at: 0 }), [STRIP_FILLED]: json },
  };
}

const direction = (description: string): Schema => ({ description, enum: [...directions] });

export const strip: Operation<StripOptions> = {
  name: "strip",
  schema: {
    options: {
      description:
        "A strip of arrows a figure follows from a cell: each arrow one cell up, left, right or down, as the sheet lies, and a frame that repeats its arrows. A move does the next arrow. A strip with an empty arrow is one to fill: a move puts an arrow of the box on an empty one, and no arrow is done while one is empty. A strip only shown is done by no move.",
      type: "object",
      properties: {
        from: {
          description: "The cell the figure starts on, neither a hole nor a stone.",
          $ref: "#/$defs/cell",
        },
        figure: figureSchema(
          "How the figure looks, a thing's look that faces no way; where left out, the mark of a finger.",
        ),
        arrows: {
          description: `The strip in the order it is done, 1 to ${maxItems} items, each an arrow, a frame or an empty arrow.`,
          type: "array",
          items: {
            description: "An arrow, a frame of arrows, or an empty arrow.",
            oneOf: [
              direction("An arrow: one cell that way."),
              {
                description: "An empty arrow, which the learner fills with an arrow of the box.",
                type: "null",
              },
              {
                description: "A frame: its arrows done in order, so many times over.",
                type: "object",
                properties: {
                  repeat: {
                    description: "How many times the frame's arrows are done.",
                    type: "integer",
                    minimum: minRepeat,
                    maximum: maxRepeat,
                  },
                  arrows: {
                    description: `The frame's arrows, 1 to ${maxFramed}.`,
                    type: "array",
                    items: direction("An arrow: one cell that way."),
                    minItems: 1,
                    maxItems: maxFramed,
                  },
                },
                required: ["repeat", "arrows"],
              },
            ],
            // A frame is closed here, beside the oneOf, which sees the members of the form matched.
            unevaluatedProperties: false,
          },
          minItems: 1,
          maxItems,
        },
        box: {
          description:
            'The row of options: the arrows an empty arrow takes, each once, in the order the box shows them; the part of each is "box-<arrow>". It stands where the strip has an empty arrow, and only there.',
          type: "array",
          items: direction("An arrow of the box."),
          minItems: 1,
          maxItems: directions.length,
          uniqueItems: true,
        },
        shown: {
          description:
            "Only true: the strip is shown for the pen to mark and no move does an arrow of it, so a drawing lays no button that plays it. Never beside an empty arrow, which nobody could then try.",
          const: true,
        },
        runs: {
          description:
            "Only true: each run of a frame is laid under it, a part of its own, \"run-<n>-<k>\", the frame's place on the strip and the run from 1, for a lesson's step to cross out each run as it is done. Only beside a frame.",
          const: true,
        },
      },
      required: ["from", "arrows"],
      allOf: [
        {
          description: "The runs of a frame stand only on a strip with a frame.",
          if: {
            properties: { runs: { description: "A strip whose runs are laid." } },
            required: ["runs"],
          },
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: {
            properties: {
              arrows: {
                description: "A strip with a frame.",
                contains: {
                  description: "A frame: neither an arrow nor an empty one.",
                  not: { type: ["string", "null"] },
                },
              },
            },
          },
        },
      ],
      // The box stands beside an empty arrow and nowhere else, as the reading has it.
      if: {
        properties: {
          arrows: { description: "A strip with an empty arrow.", contains: { type: "null" } },
        },
        required: ["arrows"],
      },
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: {
        properties: { box: { description: "The box an empty arrow is filled from." } },
        required: ["box"],
        not: {
          properties: { shown: { description: "A strip to fill that is only shown." } },
          required: ["shown"],
        },
      },
      else: {
        not: {
          properties: { box: { description: "A box with no empty arrow to fill." } },
          required: ["box"],
        },
      },
      unevaluatedProperties: false,
    },
    move: {
      description:
        "With no member, do the next arrow of the strip: the figure goes one cell its way, never off the sheet, onto a hole or a stone or across a wall, not while an arrow is empty, and never on a strip only shown. With fill, put an arrow on an empty one.",
      type: "object",
      properties: {
        fill: {
          description:
            "Put an arrow of the box on an empty arrow of the strip, in place of the one put there before; the figure goes back to the cell it starts on.",
          type: "object",
          properties: {
            at: {
              description: "The empty arrow, by its item's place on the strip, from 1.",
              type: "integer",
              minimum: 1,
              maximum: maxItems,
            },
            arrow: direction("The arrow of the box."),
          },
          required: ["at", "arrow"],
          unevaluatedProperties: false,
        },
      },
      unevaluatedProperties: false,
    },
    state: {
      member: "strip_at",
      schema: {
        description:
          "The place on the strip: how many arrows are done, each frame's counted as often as it repeats them.",
        type: "integer",
        minimum: 0,
        maximum: maxArrows,
      },
      beside: {
        member: STRIP_FILLED,
        schema: {
          description:
            "The arrows put on the strip's empty ones, each by its item's place on the strip, from 1, the places in ascending order; a state holds it where the strip has an empty arrow.",
          type: "object",
          propertyNames: {
            description: `A place on the strip, 1 to ${maxItems}.`,
            pattern: `^(${Array.from({ length: maxItems }, (_, i) => i + 1).join("|")})$`,
          },
          additionalProperties: direction("The arrow put there."),
        },
      },
    },
  },
  flat: true,
  apart: [
    {
      name: "fill",
      why: "the strip and the row of options of fill lie in one place under the sheet, and the strip's own box names its parts as fill's does",
    },
  ],

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["from", "arrows"], ["figure", "box", "shown", "runs"]);
    if (o === undefined) return undefined;
    const from = readCell(sheet, o.from, pointer(path, "from"), errors);
    if (from !== undefined && sheet.holes.has(from)) {
      errors.push({ path: pointer(path, "from"), message: "a cell that is not a hole" });
    } else if (from !== undefined && isStone(sheet, from)) {
      errors.push({ path: pointer(path, "from"), message: "a cell that is not a stone" });
    }
    const figure = Object.hasOwn(o, "figure")
      ? readFigure(o.figure, pointer(path, "figure"), errors)
      : undefined;
    const arrowsPath = pointer(path, "arrows");
    const listed = array(o.arrows, arrowsPath, errors, 1, maxItems);
    const items = (listed ?? []).map((item, i) => readItem(item, pointer(arrowsPath, i), errors));
    const empty = items.includes(null);
    const boxPath = pointer(path, "box");
    const box: Direction[] = [];
    if (Object.hasOwn(o, "box")) {
      array(o.box, boxPath, errors, 1, directions.length)?.forEach((item, i) => {
        const arrow = arrowOf(item, pointer(boxPath, i), errors);
        if (arrow !== undefined && box.includes(arrow)) {
          errors.push({ path: pointer(boxPath, i), message: "an arrow twice in the box" });
        } else if (arrow !== undefined) box.push(arrow);
      });
    }
    // Arrows that are no list have their own error alone: whether one is empty is not known.
    if (listed !== undefined && Object.hasOwn(o, "box") && !empty) {
      errors.push({ path: boxPath, message: "a box beside a strip with no empty arrow to fill" });
    } else if (listed !== undefined && !Object.hasOwn(o, "box") && empty) {
      errors.push({ path: arrowsPath, message: "an empty arrow, and no box to fill it from" });
    }
    const shown = Object.hasOwn(o, "shown");
    if (shown && o.shown !== true) {
      errors.push({ path: pointer(path, "shown"), message: "true, or left out" });
    } else if (shown && empty) {
      errors.push({
        path: pointer(path, "shown"),
        message: "a strip only shown beside an empty arrow, which no move could then try",
      });
    }
    const runs = Object.hasOwn(o, "runs");
    if (runs && o.runs !== true) {
      errors.push({ path: pointer(path, "runs"), message: "true, or left out" });
    } else if (runs && listed !== undefined && !items.some((item) => typeof item === "object")) {
      errors.push({ path: pointer(path, "runs"), message: "runs beside a strip with no frame" });
    }
    if (from === undefined || errors.length > before) return undefined;
    const read = items as Item[];
    return {
      from,
      ...(figure === undefined ? {} : { figure }),
      ...(shown ? { shown: true as const } : {}),
      ...(runs ? { runs: true as const } : {}),
      items: read,
      ...(empty
        ? { box, ...walk(sheet, from, []) }
        : walk(sheet, from, inOrder(read as (Direction | Frame)[]))),
    };
  },

  start: (): Json => 0,

  startBeside: (_sheet, options): Json | undefined => (options.box === undefined ? undefined : {}),

  play(sheet, options, state, move) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, [], ["fill"]);
    if (o === undefined || errors.length > 0) return refuse("not-a-move");
    if (Object.hasOwn(o, "fill")) return fillArrow(options, state, o.fill);
    if (options.shown) return refuse("shown");
    const walked = stripWalk(sheet, options, state);
    if (walked === undefined) return refuse("empty");
    const at = placeOn(walked, state);
    if (at === undefined) return refuse("no-strip");
    if (at === walked.arrows.length) return refuse("done");
    if (at + 1 === walked.way.length) return refuse(walked.blocked as Blocked);
    return { ok: true, state: { ...state, strip_at: at + 1 } };
  },

  // The next arrow, where the figure can do it, and none of a strip only shown. No fill is tried:
  // what a learner writes on the strip is a lesson's step's to check on the state, and every arrow
  // of the box on every empty one would multiply a scene's graph for each.
  moves(sheet, options, state) {
    if (options.shown) return [];
    const walked = stripWalk(sheet, options, state);
    const at = walked === undefined ? undefined : placeOn(walked, state);
    return walked !== undefined && at !== undefined && at + 1 < walked.way.length ? [{}] : [];
  },
};

/**
 * Whether the strip is one to fill, with the error of a goal that asks where its figure lands: its
 * arrows are the learner's to write, so the scene tells no cell.
 */
function toFill(options: StripOptions | undefined, path: string, errors: SceneError[]): boolean {
  if (options?.box === undefined) return false;
  errors.push({
    path,
    message: "the strip has empty arrows to fill, so the scene tells no cell its figure lands on",
  });
  return true;
}

/**
 * An arrow by where the scene writes it, as an author finds it: its item of the strip, and in a
 * frame its arrow and the round. The arrow is counted from 0 in the order they are done.
 */
function arrowNamed(items: readonly Item[], arrow: number): string {
  let done = 0;
  for (const [i, item] of items.entries()) {
    const frame = item !== null && typeof item === "object" ? item : undefined;
    const count = frame === undefined ? 1 : frame.repeat * frame.arrows.length;
    if (arrow < done + count) {
      if (frame === undefined) return `the arrow at item ${i + 1} of the strip`;
      const within = arrow - done;
      const round = Math.floor(within / frame.arrows.length) + 1;
      return `arrow ${(within % frame.arrows.length) + 1} of the frame at item ${i + 1} of the strip, round ${round},`;
    }
    done += count;
  }
  return `arrow ${arrow + 1} of the strip`;
}

/**
 * The strip and the ID of the thing its figure lands on, and on a strip to fill the arrows the goal
 * asks written, by their items' places, the strip's walk theirs; neither where the strip's own
 * parameters fail, which refuses the scene with their errors alone.
 */
export type StripEndOptions =
  | {
      readonly strip: StripOptions;
      readonly id: string;
      readonly written?: ReadonlyMap<number, Direction>;
    }
  | { readonly strip?: undefined };

/**
 * The arrows a goal asks written on a strip's empty ones, by their items' places from 1, or
 * undefined with its errors: one for each empty arrow, in the strip's order, each of the row of options.
 */
function readWritten(
  options: StripOptions,
  value: unknown,
  path: string,
  errors: SceneError[],
): ReadonlyMap<number, Direction> | undefined {
  const at = pointer(path, "written");
  if (options.box === undefined) {
    errors.push({
      path: at,
      message: "arrows written on a strip to fill, and the strip gives every arrow",
    });
    return undefined;
  }
  const empty = options.items.flatMap((item, i) => (item === null ? [i + 1] : []));
  const list = array(value, at, errors, 1);
  if (list === undefined) return undefined;
  if (list.length !== empty.length) {
    errors.push({
      path: at,
      message: `${list.length} arrows written for the strip's ${empty.length} empty ones: one for each`,
    });
    return undefined;
  }
  const before = errors.length;
  const written = new Map<number, Direction>();
  list.forEach((item, i) => {
    const arrow = arrowOf(item, pointer(at, i), errors);
    if (arrow !== undefined && !options.box?.includes(arrow)) {
      errors.push({ path: pointer(at, i), message: "an arrow among the options" });
    } else if (arrow !== undefined) written.set(empty[i] as number, arrow);
  });
  return errors.length > before ? undefined : written;
}

/**
 * The thing on the cell where the figure lands once it has done every arrow; the key is the thing's
 * part, read off the scene. A state meets the goal where every arrow is done, so a hint plays the
 * strip arrow by arrow, as the statement's solution goes. A strip the figure cannot do to its end,
 * or one that ends on a cell with no thing, refuses the scene, since its key would be no thing.
 */
export const stripEnd: Goal<StripEndOptions> = {
  name: "strip_end",
  schema: {
    description:
      "The figure has done every arrow of the strip; the key is the part of the thing on the cell it lands on, thing-<id>. The scene allows the operation strip, whose figure can do every arrow and lands on a cell that holds a thing. On a strip to fill, the arrows to be written name the walk.",
    type: "object",
    properties: {
      written: {
        description:
          "On a strip to fill, the arrows to be written on its empty ones, one for each in the strip's order, each an arrow among the options: a state meets the goal where those arrows are put, in order, and the figure has done every one, and the key is the thing the walk of them lands on.",
        type: "array",
        items: direction("An arrow to be written."),
        minItems: 1,
      },
    },
    unevaluatedProperties: false,
  },
  key: thingKey,

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["written"]);
    if (!operations.has("strip")) {
      errors.push({ path, message: "the scene allows no operation strip, so no figure moves" });
    }
    if (errors.length > before) return undefined;
    const given = operations.get("strip") as StripOptions | undefined;
    if (given === undefined) return {};
    const written =
      o?.written === undefined ? undefined : readWritten(given, o.written, path, errors);
    if (o?.written !== undefined && written === undefined) return undefined;
    if (written === undefined && toFill(given, path, errors)) return undefined;
    const filled =
      written === undefined
        ? undefined
        : stripWalk(sheet, given, { [STRIP_FILLED]: Object.fromEntries(written) });
    const options = filled === undefined ? given : { ...given, ...filled };
    const end = options.way[options.way.length - 1] as number;
    if (options.blocked !== undefined) {
      const blocked = {
        "off-sheet": "off the sheet",
        hole: "onto a hole",
        stone: "onto a stone",
        wall: "across a wall",
      }[options.blocked];
      errors.push({
        path,
        message: `${arrowNamed(options.items, options.way.length - 1)} leads the figure ${blocked} from ${cellName(sheet, end)}, so it never lands`,
      });
      return undefined;
    }
    const id = thingIn(sheet, end);
    if (id === undefined) {
      errors.push({
        path,
        message: `the figure lands on ${cellName(sheet, end)}, which holds no thing, so the goal has no answer`,
      });
      return undefined;
    }
    return { strip: options, id, ...(written === undefined ? {} : { written }) };
  },

  // A strip only shown is done by no move, so no state of it meets the goal: one from outside
  // that names the strip's end is not the scene's. On a strip to fill, the arrows put are those
  // the goal asks, so the walk done is its own.
  meets: (_sheet, goal, state) =>
    goal.strip !== undefined &&
    !goal.strip.shown &&
    placeOn(goal.strip, state) === goal.strip.arrows.length &&
    (goal.written === undefined || sameArrows(stripFilled(goal.strip, state), goal.written)),

  asks: (sheet, goal) => {
    // A scene whose strip fails is refused, so the core never asks it.
    if (goal.strip === undefined) return { key: "fewest" };
    const { way } = goal.strip;
    return {
      key: "parts",
      parts: [thingPart(goal.id)],
      witness: {
        at: cellName(sheet, way[way.length - 1] as number),
        way: way.slice(0, -1).map((cell) => cellName(sheet, cell)),
      },
    };
  },
};

/** Whether two fills of a strip put the same arrows on the same places. */
const sameArrows = (a: ReadonlyMap<number, Direction>, b: ReadonlyMap<number, Direction>) =>
  a.size === b.size && [...a].every(([at, arrow]) => b.get(at) === arrow);

/**
 * The strip and the ID of the thing it is to land on; no strip where the strip's own parameters
 * fail, which refuses the scene with their errors alone.
 */
export interface StripToOptions {
  readonly strip?: StripOptions;
  readonly id: string;
}

/**
 * The figure does every arrow and lands on a cell that holds the thing the goal names: "which strip
 * takes the duck to the bread?". A strip that stops short — off the sheet, onto a hole or a stone,
 * across a wall — or lands elsewhere never meets it, and no scene is refused for it, since a task's
 * options are such strips beside the one that leads there. It tells off the scene whether the strip
 * leads there, so it stands beside a scene's options.
 */
export const stripTo: Goal<StripToOptions> = {
  name: "strip_to",
  schema: {
    description:
      "The figure has done every arrow of the strip and landed on a cell that holds the thing; the scene allows the operation strip. A strip that stops short or lands elsewhere never meets it; where the scene gives options, the one whose strip lands there is the key.",
    type: "object",
    properties: {
      thing: {
        description:
          "The thing to land on, by its ID, which a cell of the sheet holds; never a stone.",
        $ref: "#/$defs/thing-id",
      },
    },
    required: ["thing"],
    unevaluatedProperties: false,
  },

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["thing"]);
    const at = pointer(path, "thing");
    const id = typeof o?.thing === "string" ? o.thing : undefined;
    if (o !== undefined && (id === undefined || !sheet.things?.has(id))) {
      errors.push({ path: at, message: "the ID of a thing of the sheet's things" });
    } else if (id !== undefined && cellsOf(sheet, id).length === 0) {
      errors.push({ path: at, message: "a thing no cell holds, so no figure lands on it" });
    } else if (id !== undefined && cellsOf(sheet, id).some((cell) => isStone(sheet, cell))) {
      errors.push({ path: at, message: "a stone: no figure lands on it" });
    }
    if (!operations.has("strip")) {
      errors.push({ path, message: "the scene allows no operation strip, so no figure moves" });
    }
    const strip = operations.get("strip") as StripOptions | undefined;
    toFill(strip, path, errors);
    if (errors.length > before || id === undefined) return undefined;
    return strip === undefined ? { id } : { strip, id };
  },

  meets: (sheet, goal, state) =>
    goal.strip !== undefined &&
    !goal.strip.shown &&
    placeOn(goal.strip, state) === goal.strip.arrows.length &&
    thingIn(sheet, goal.strip.way[goal.strip.way.length - 1] as number) === goal.id,

  // The cell the figure lands or stops on, the cells it leaves on the way, and why it stops short.
  fits(sheet, goal) {
    // A scene whose strip fails is refused, so the kind never asks it.
    if (goal.strip === undefined) return { fits: false, witness: {} };
    const { way, blocked } = goal.strip;
    const end = way[way.length - 1] as number;
    return {
      fits: blocked === undefined && thingIn(sheet, end) === goal.id,
      witness: {
        at: cellName(sheet, end),
        way: way.slice(0, -1).map((cell) => cellName(sheet, cell)),
        ...(blocked === undefined ? {} : { stops: blocked }),
      },
    };
  },
};
