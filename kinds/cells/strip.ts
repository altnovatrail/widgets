// A strip of arrows a figure follows on the sheet, as a bee, a robot or a finger does: each arrow one
// cell up, left, right or down, as the sheet lies, and a frame that repeats its arrows so many
// times. The strip is read once into the arrows in the order they are done, so a state is one place
// on the strip — how many arrows are done — and the figure's cell follows from it. A move does the
// next arrow; one that leads off the sheet, onto a hole or a stone or across a wall is refused, and
// the figure stays. It reads the sheet's holes, stones and walls alone and knows nothing of the
// scene's other operations, as a piece does: a cut the learner makes, paint or a figure laid stops
// no arrow. One goal asks the thing on the cell where the figure lands after the last arrow; the
// other asks that it land on a thing the scene names, which tells a task's options apart.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { type Direction, directions, stepTo } from "./path.js";
import { thingKey } from "./position.js";
import { cellName, isStone, readCell, type Sheet, type State, wallKey } from "./sheet.js";
import { type CellThing, cellsOf, readCellThing, thingIn, thingPart } from "./things.js";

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

export interface StripOptions {
  /** The cell the figure starts on, by its index, neither a hole nor a stone. */
  readonly from: number;
  /** How the figure looks, where the scene draws one; else the mark of a finger. */
  readonly figure?: CellThing;
  /** The strip as the scene draws it: arrows and frames. */
  readonly items: readonly (Direction | Frame)[];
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

/** The cells the figure stands on as it does the arrows, up to the first it cannot do. */
function walk(sheet: Sheet, from: number, arrows: readonly Direction[]) {
  const way = [from];
  for (const arrow of arrows) {
    const to = arrowTo(sheet, way[way.length - 1] as number, arrow);
    if (typeof to === "string") return { way, blocked: to };
    way.push(to);
  }
  return { way };
}

const arrowOf = (value: unknown, path: string, errors: SceneError[]) =>
  string(value, path, errors, directions, `one of ${directions.join(", ")}`) as
    | Direction
    | undefined;

/** An item of a strip — an arrow, or a frame of arrows — or undefined with its errors added. */
function readItem(
  value: unknown,
  path: string,
  errors: SceneError[],
): Direction | Frame | undefined {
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

/** The place on the strip a state keeps, or undefined where the rules never reach it. */
export function placeOn(options: StripOptions, state: State): number | undefined {
  const at = state.strip_at;
  return typeof at === "number" && Number.isInteger(at) && at >= 0 && at < options.way.length
    ? at
    : undefined;
}

const direction = (description: string): Schema => ({ description, enum: [...directions] });

export const strip: Operation<StripOptions> = {
  name: "strip",
  schema: {
    options: {
      description:
        "A strip of arrows a figure follows from a cell: each arrow one cell up, left, right or down, as the sheet lies, and a frame that repeats its arrows. A move does the next arrow.",
      type: "object",
      properties: {
        from: {
          description: "The cell the figure starts on, neither a hole nor a stone.",
          $ref: "#/$defs/cell",
        },
        figure: {
          description:
            "How the figure looks, a thing's look that faces no way; where left out, the mark of a finger.",
          $ref: "#/$defs/thing",
          unevaluatedProperties: false,
        },
        arrows: {
          description: `The strip in the order it is done, 1 to ${maxItems} items, each an arrow or a frame.`,
          type: "array",
          items: {
            description: "An arrow, or a frame of arrows.",
            oneOf: [
              direction("An arrow: one cell that way."),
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
      },
      required: ["from", "arrows"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "Do the next arrow of the strip: the figure goes one cell its way, never off the sheet, onto a hole or a stone or across a wall.",
      type: "object",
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
    },
  },

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["from", "arrows"], ["figure"]);
    if (o === undefined) return undefined;
    const from = readCell(sheet, o.from, pointer(path, "from"), errors);
    if (from !== undefined && sheet.holes.has(from)) {
      errors.push({ path: pointer(path, "from"), message: "a cell that is not a hole" });
    } else if (from !== undefined && isStone(sheet, from)) {
      errors.push({ path: pointer(path, "from"), message: "a cell that is not a stone" });
    }
    let figure: CellThing | undefined;
    if (Object.hasOwn(o, "figure")) {
      const at = pointer(path, "figure");
      let look = o.figure;
      if (isObject(look) && Object.hasOwn(look, "faces")) {
        errors.push({
          path: pointer(at, "faces"),
          message: "no member of this name is allowed here",
        });
        const { faces: _, ...rest } = look;
        look = rest;
      }
      figure = readCellThing(look, at, errors);
    }
    const arrowsPath = pointer(path, "arrows");
    const items = (array(o.arrows, arrowsPath, errors, 1, maxItems) ?? []).map((item, i) =>
      readItem(item, pointer(arrowsPath, i), errors),
    );
    if (from === undefined || errors.length > before) return undefined;
    const read = items as (Direction | Frame)[];
    const arrows = read.flatMap((item) =>
      typeof item === "string"
        ? [item]
        : Array.from({ length: item.repeat }, () => item.arrows).flat(),
    );
    return {
      from,
      ...(figure === undefined ? {} : { figure }),
      items: read,
      arrows,
      ...walk(sheet, from, arrows),
    };
  },

  start: (): Json => 0,

  play(_sheet, options, state, move) {
    const errors: SceneError[] = [];
    object(move, "", errors, []);
    if (errors.length > 0) return refuse("not-a-move");
    const at = placeOn(options, state);
    if (at === undefined) return refuse("no-strip");
    if (at === options.arrows.length) return refuse("done");
    if (at + 1 === options.way.length) return refuse(options.blocked as Blocked);
    return { ok: true, state: { ...state, strip_at: at + 1 } };
  },

  // The next arrow, where the figure can do it.
  moves(_sheet, options, state) {
    const at = placeOn(options, state);
    return at !== undefined && at + 1 < options.way.length ? [{}] : [];
  },
};

/**
 * An arrow by where the scene writes it, as an author finds it: its item of the strip, and in a
 * frame its arrow and the round. The arrow is counted from 0 in the order they are done.
 */
function arrowNamed(items: readonly (Direction | Frame)[], arrow: number): string {
  let done = 0;
  for (const [i, item] of items.entries()) {
    const count = typeof item === "string" ? 1 : item.repeat * item.arrows.length;
    if (arrow < done + count) {
      if (typeof item === "string") return `the arrow at item ${i + 1} of the strip`;
      const within = arrow - done;
      const round = Math.floor(within / item.arrows.length) + 1;
      return `arrow ${(within % item.arrows.length) + 1} of the frame at item ${i + 1} of the strip, round ${round},`;
    }
    done += count;
  }
  return `arrow ${arrow + 1} of the strip`;
}

/**
 * The strip and the ID of the thing its figure lands on; neither where the strip's own parameters
 * fail, which refuses the scene with their errors alone.
 */
export type StripEndOptions =
  | { readonly strip: StripOptions; readonly id: string }
  | { readonly strip?: undefined };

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
      "The figure has done every arrow of the strip; the key is the part of the thing on the cell it lands on, thing-<id>. The scene allows the operation strip, whose figure can do every arrow and lands on a cell that holds a thing.",
    type: "object",
    unevaluatedProperties: false,
  },
  key: thingKey,

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    if (!operations.has("strip")) {
      errors.push({ path, message: "the scene allows no operation strip, so no figure moves" });
    }
    if (errors.length > before) return undefined;
    const options = operations.get("strip") as StripOptions | undefined;
    if (options === undefined) return {};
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
    return { strip: options, id };
  },

  meets: (_sheet, goal, state) =>
    goal.strip !== undefined && placeOn(goal.strip, state) === goal.strip.arrows.length,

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
        description: "The thing to land on, by its ID, which a cell of the sheet holds.",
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
    }
    if (!operations.has("strip")) {
      errors.push({ path, message: "the scene allows no operation strip, so no figure moves" });
    }
    if (errors.length > before || id === undefined) return undefined;
    const strip = operations.get("strip") as StripOptions | undefined;
    return strip === undefined ? { id } : { strip, id };
  },

  meets: (sheet, goal, state) =>
    goal.strip !== undefined &&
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
