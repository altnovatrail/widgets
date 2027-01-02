// The operation axes: steps of told lengths along two lines at once, a quarter turn after each, so
// that the first, the third, the fifth go across and the others up. Steps across and steps up do not
// help each other: the way comes home only where the signed lengths of each line make 0 by
// themselves. A step is turned round, one more is walked, or, where the scene sorts them, each is
// laid on the line the learner says. Every key is counted on the two lines apart, never by a walk
// over the squares.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import {
  aloneRules,
  askedOf,
  isWhole,
  kept,
  oneMember,
  readSwitch,
  refuse,
  sumOf,
  switchSchema,
} from "./alone.js";
import type { Line, State } from "./line.js";
import { type Goal, holding, type Operation, type Schema } from "./operation.js";

/** The name of the operation and of the member of the state it keeps. */
export const AXES = "axes";

/** How many steps a way has, how long one may be, and how many squares wide its room may be. */
export const leastSteps = 4;
export const mostSteps = 10;
export const mostLength = 20;
export const mostAcross = 40;
/** How far from the start of both lines a way may begin. */
export const mostFrom = 20;

/** The two lines, by the names a move gives them. */
export const axes = ["across", "up"] as const;
export type Axis = (typeof axes)[number];

/** Which line's steps the learner may turn round. */
const turning = ["both", ...axes, "none"] as const;

/** A point by how far it lies across and up. */
export type Point = readonly [number, number];

export interface AxesOptions {
  /** The length of each step, in the order they are walked. */
  readonly steps: readonly number[];
  /** How many of them are walked at the start. */
  readonly walked: number;
  /** The steps the scene turns round, left or down, by their numbers from 1. */
  readonly back: readonly number[];
  readonly turn: (typeof turning)[number];
  /** Where the way begins. */
  readonly from: Point;
  /** Whether the steps are laid on the two lines one by one, in place of being walked. */
  readonly sort: boolean;
  /** How far the squares go each way at the least, where the scene says so. */
  readonly reach: number;
  /** Whether each line writes where it stands. */
  readonly write: boolean;
}

/** The way at a state: how many steps are walked, which are turned round, and a point a fork supposes. */
export interface Way {
  readonly walked: number;
  readonly back: readonly number[];
  readonly supposed?: Point;
}

/** The line a step goes along, by its number from 1. */
export const axisOf = (step: number): Axis => (step % 2 === 1 ? "across" : "up");

/** Whether the learner may turn a step round. */
export const turns = ({ turn }: AxesOptions, step: number): boolean =>
  turn === "both" || turn === axisOf(step);

/** The steps along a line among the first so many, by their numbers. */
export const stepsOn = (axis: Axis, walked: number): readonly number[] =>
  Array.from({ length: walked }, (_, i) => i + 1).filter((step) => axisOf(step) === axis);

/** The lengths walked along a line, with a sign: below zero for a step to the left or down. */
export const signedOn = ({ steps }: AxesOptions, { walked, back }: Way, axis: Axis) =>
  stepsOn(axis, walked).map((step) => {
    const length = steps[step - 1] as number;
    return back.includes(step) ? -length : length;
  });

/** The point a way comes to. */
export const endOf = (options: AxesOptions, way: Way): Point => [
  options.from[0] + sumOf(signedOn(options, way, "across")),
  options.from[1] + sumOf(signedOn(options, way, "up")),
];

/** Every point of a way, its start the first. */
export const pointsOf = (options: AxesOptions, { walked, back }: Way): readonly Point[] =>
  Array.from({ length: walked + 1 }, (_, n) => endOf(options, { walked: n, back }));

/**
 * How far the squares go: as far as any way the learner may make, and, where the scene says how
 * far at the least, so far each way from the start of both lines, that start always among them.
 */
export function squaresOf(options: AxesOptions): { readonly low: Point; readonly high: Point } {
  const { steps, from, reach } = options;
  const low: [number, number] = [Math.min(0 - reach, from[0]), Math.min(0 - reach, from[1])];
  const high: [number, number] = [Math.max(reach, from[0]), Math.max(reach, from[1])];
  axes.forEach((axis, i) => {
    // The stretch of the line the way may stand on after each step.
    let [least, most] = [from[i] as number, from[i] as number];
    for (const step of stepsOn(axis, steps.length)) {
      const length = steps[step - 1] as number;
      const given = options.back.includes(step) ? -length : length;
      const ways = turns(options, step) ? [-length, length] : [given];
      [least, most] = [least + Math.min(...ways), most + Math.max(...ways)];
      low[i] = Math.min(low[i] as number, least);
      high[i] = Math.max(high[i] as number, most);
    }
  });
  return { low, high };
}

const isPoint = (value: unknown, options: AxesOptions): value is Point => {
  const { low, high } = squaresOf(options);
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    isWhole(value[0], low[0], high[0]) &&
    isWhole(value[1], low[1], high[1])
  );
};

/** The way at a state, or undefined where its member is none of the scene's. */
export function wayOf(options: AxesOptions, state: State): Way | undefined {
  const o = state[AXES] as Partial<Way> | undefined;
  if (o === undefined || o === null || !isWhole(o.walked, options.walked, options.steps.length)) {
    return undefined;
  }
  const held = Array.isArray(o.back) ? (o.back as readonly unknown[]) : [];
  const walked = stepsOn("across", o.walked).concat(stepsOn("up", o.walked));
  const back = walked.filter((step) => held.includes(step)).sort((a, b) => a - b);
  return {
    walked: o.walked,
    back,
    ...(isPoint(o.supposed, options) ? { supposed: o.supposed } : {}),
  };
}

/** The line each step is laid on so far, in the steps' order; undefined where the state holds none. */
export function laidOf({ sort, steps }: AxesOptions, state: State): readonly Axis[] | undefined {
  const held = (state[AXES] as { readonly laid?: unknown } | undefined)?.laid;
  if (!sort || !Array.isArray(held) || held.length > steps.length) return undefined;
  const laid = (held as readonly unknown[]).flatMap((one) => axes.filter((axis) => axis === one));
  return laid.length === held.length ? laid : undefined;
}

const written = ({ walked, back, supposed }: Way): Json => ({
  walked,
  back: [...back],
  ...(supposed === undefined ? {} : { supposed: [...supposed] }),
});

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const stepNumber = whole("A step, by its number from 1.", 1, mostSteps);
const line = (description: string): Schema => ({ description, enum: [...axes] });
const mostAway = mostFrom + mostAcross;
const pointSchema = (description: string, most: number): Schema => ({
  description,
  type: "array",
  items: whole("How far across, then how far up, below zero to the left and down.", -most, most),
  minItems: 2,
  maxItems: 2,
});

/** The steps the scene walks at the start with those it turns round, one it has not walked yet among them. */
const startOf = ({ walked, back }: AxesOptions): Way => ({
  walked,
  back: back.filter((step) => step <= walked),
});

/** The parameters as they stand alone, their errors added. */
function readAxes(value: unknown, path: string, errors: SceneError[]): AxesOptions | undefined {
  const before = errors.length;
  const members = ["walked", "back", "turn", "from", "sort", "reach", "write"];
  const o = object(value, path, errors, ["steps"], members);
  if (o === undefined) return undefined;
  const at = (member: string) => pointer(path, member);
  const steps = (array(o.steps, at("steps"), errors, leastSteps, mostSteps) ?? []).flatMap(
    (step, i) => integer(step, pointer(at("steps"), i), errors, 1, mostLength) ?? [],
  );
  const walked =
    o.walked === undefined
      ? steps.length
      : integer(o.walked, at("walked"), errors, 0, Math.max(1, steps.length));
  const back =
    o.back === undefined
      ? []
      : (array(o.back, at("back"), errors, 0, mostSteps) ?? []).flatMap(
          (step, i) =>
            integer(step, pointer(at("back"), i), errors, 1, Math.max(1, steps.length)) ?? [],
        );
  const turn =
    o.turn === undefined
      ? "both"
      : string(o.turn, at("turn"), errors, turning, `one of ${turning.join(", ")}`);
  const from =
    o.from === undefined
      ? [0, 0]
      : (array(o.from, at("from"), errors, 2, 2) ?? []).flatMap(
          (n, i) => integer(n, pointer(at("from"), i), errors, -mostFrom, mostFrom) ?? [],
        );
  const sort = readSwitch(o.sort, at("sort"), errors);
  const reach =
    o.reach === undefined ? 0 : integer(o.reach, at("reach"), errors, 1, mostAcross / 2);
  const write = readSwitch(o.write, at("write"), errors);
  if (errors.length > before || walked === undefined || reach === undefined) return undefined;
  return {
    steps,
    walked,
    back: [...new Set(back)].sort((a, b) => a - b),
    turn: turn as AxesOptions["turn"],
    from: from as unknown as Point,
    sort,
    reach,
    write,
  };
}

/** What a move that sorts leads to: the next step laid on a line, or the last one taken back. */
function sorted(options: AxesOptions, state: State, held: unknown) {
  const laid = laidOf(options, state);
  if (laid === undefined) return refuse("no-sorting");
  const axis = axes.find((one) => one === held);
  if (held === "back") {
    return laid.length === 0
      ? refuse("none-laid")
      : kept(state, AXES, { laid: laid.slice(0, -1) as Json });
  }
  if (axis === undefined) return refuse("not-a-move");
  return laid.length === options.steps.length
    ? refuse("all-laid")
    : kept(state, AXES, { laid: [...laid, axis] });
}

/** What one more step walked, or the last one taken back, leads to. */
function walkedOn(options: AxesOptions, state: State, way: Way, held: "more" | "less") {
  const { steps, walked: least } = options;
  const walked = held === "more" ? way.walked + 1 : way.walked - 1;
  if (least === steps.length) return refuse("no-more-steps");
  if (walked > steps.length) return refuse("all-walked");
  if (walked < least) return refuse("steps-given");
  const back = way.back.filter((step) => step <= walked);
  const turned = held === "more" && options.back.includes(walked);
  return kept(state, AXES, written({ walked, back: turned ? [...back, walked] : back }));
}

export const axesOperation: Operation<AxesOptions> = {
  name: AXES,
  schema: {
    options: {
      description: `Steps of told lengths, a quarter turn after each, so that the first, the third and every other after go across and the rest up; a step not turned round goes to the right or up. The squares any way may come to are at most ${mostAcross} each way. Where the scene sorts them, it names no step walked, turned round or to turn, no start and no reach.`,
      type: "object",
      properties: {
        steps: {
          description: "The length of each step, in the order they are walked.",
          type: "array",
          items: whole("A step's length, in squares.", 1, mostLength),
          minItems: leastSteps,
          maxItems: mostSteps,
        },
        walked: whole(
          "How many steps are walked at the start, all where left out: then none is added.",
          0,
          mostSteps,
        ),
        back: {
          description: "The steps the scene turns round, to the left or down, by their numbers.",
          type: "array",
          items: stepNumber,
          maxItems: mostSteps,
          uniqueItems: true,
        },
        turn: {
          description: "Whose steps the learner may turn round: both where left out.",
          enum: [...turning],
        },
        from: pointSchema(
          "Where the way begins, the start of both lines where left out.",
          mostFrom,
        ),
        sort: switchSchema(
          "Whether the learner lays the steps on the two lines, one by one, in place of walking them.",
        ),
        reach: whole(
          "How far the squares go each way from the start of both lines at the least, where a fork's option supposes a point the way does not come near.",
          1,
          mostAcross / 2,
        ),
        write: switchSchema("Whether each line writes the number it stands at."),
      },
      required: ["steps"],
      allOf: ["walked", "back", "turn", "from", "reach", "write"].map(
        (member): Json => ({
          description: `No ${member} where the steps are sorted.`,
          not: {
            properties: {
              sort: { description: "Sorted.", const: true },
              [member]: { description: "Given." },
            },
            required: ["sort", member],
          },
        }),
      ),
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of four: a walked step turned round; one more step walked or the last one taken back; where the steps are sorted, the next one laid on a line or the last one taken back; or a point a fork's option supposes the way to end at, all the steps walked.",
      type: "object",
      properties: {
        turn: stepNumber,
        walk: { description: "One step more, or the last one less.", enum: ["more", "less"] },
        lay: {
          description: "The line the next step is laid on, or back, the last one taken off.",
          enum: [...axes, "back"],
        },
        suppose: pointSchema("The point supposed.", mostAway),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: AXES,
      schema: {
        description: "The way now, or the lines the steps are laid on.",
        type: "object",
        properties: {
          walked: whole("How many steps are walked.", 0, mostSteps),
          back: {
            description: "The steps turned round, in ascending order.",
            type: "array",
            items: stepNumber,
            maxItems: mostSteps,
            uniqueItems: true,
          },
          supposed: pointSchema("The point a fork's option supposes.", mostAway),
          laid: {
            description: "The line each step laid so far stands on, in the steps' order.",
            type: "array",
            items: line("The line."),
            maxItems: mostSteps,
          },
        },
        dependentRequired: { walked: ["back"], back: ["walked"], supposed: ["walked"] },
        oneOf: [
          holding("The way.", "walked", { description: "Given." }),
          holding("The steps sorted.", "laid", { description: "Given." }),
        ],
        unevaluatedProperties: false,
      },
    },
  },
  scene: aloneRules(AXES),

  read(value: unknown, _line: Line, path: string, errors: SceneError[]) {
    const options = readAxes(value, path, errors);
    if (options === undefined) return undefined;
    const before = errors.length;
    const { low, high } = squaresOf(options);
    const wide = options.sort ? 0 : Math.max(high[0] - low[0], high[1] - low[1]);
    if (wide > mostAcross) {
      errors.push({
        path: pointer(path, "steps"),
        message: `a way that stays on ${mostAcross} squares each way, whichever steps are turned, not ${wide}`,
      });
    }
    if (options.sort) {
      const others = Object.keys(value as object).filter(
        (name) => !["steps", "sort"].includes(name),
      );
      for (const other of others) {
        errors.push({
          path: pointer(path, other),
          message: "steps and sort alone where the learner sorts the steps",
        });
      }
    }
    return errors.length > before ? undefined : options;
  },

  start: (_line: Line, options: AxesOptions): Json =>
    options.sort ? { laid: [] } : written(startOf(options)),

  play(_line: Line, options: AxesOptions, state: State, move: Json) {
    const [name, held] = oneMember(move) ?? [];
    if (name === "lay") return sorted(options, state, held);
    const way = wayOf(options, state);
    if (way === undefined) return refuse("no-way");
    const { walked, back } = way;
    if (name === "turn" && isWhole(held, 1, options.steps.length)) {
      if (!turns(options, held)) return refuse("step-given");
      if (held > walked) return refuse("not-walked");
      const now = back.includes(held) ? back.filter((n) => n !== held) : [...back, held];
      return kept(state, AXES, written({ walked, back: now.sort((a, b) => a - b) }));
    }
    if (name === "walk" && (held === "more" || held === "less")) {
      return walkedOn(options, state, way, held);
    }
    if (name === "suppose") {
      if (!isPoint(held, options)) return refuse("off-the-squares");
      const all = options.steps.length;
      const given = options.back.filter((step) => step > walked);
      return kept(state, AXES, written({ walked: all, back: [...back, ...given], supposed: held }));
    }
    return refuse("not-a-move");
  },

  // A supposition is a fork's, no step of the learner's own way, so the search tries none.
  moves(_line: Line, options: AxesOptions, state: State) {
    const laid = laidOf(options, state);
    if (laid !== undefined) {
      return [
        ...(laid.length < options.steps.length ? axes.map((lay) => ({ lay })) : []),
        ...(laid.length > 0 ? [{ lay: "back" }] : []),
      ];
    }
    const way = wayOf(options, state);
    if (way === undefined) return [];
    const numbers = Array.from({ length: way.walked }, (_, i) => i + 1);
    return [
      ...numbers.filter((step) => turns(options, step)).map((turn) => ({ turn })),
      ...(way.walked < options.steps.length ? [{ walk: "more" }] : []),
      ...(way.walked > options.walked ? [{ walk: "less" }] : []),
    ];
  },
};

/** The signs under which lengths make 0, the first of them not turned round; undefined where none do. */
export function closing(lengths: readonly number[]): readonly number[] | undefined {
  // Each sum the lengths so far may come to, with the signed lengths that come to it first.
  let sums = new Map<number, readonly number[]>([[0, []]]);
  lengths.forEach((length, i) => {
    const next = new Map<number, readonly number[]>();
    for (const [sum, signed] of sums) {
      for (const way of i === 0 ? [length] : [length, -length]) {
        if (!next.has(sum + way)) next.set(sum + way, [...signed, way]);
      }
    }
    sums = next;
  });
  return sums.get(0);
}

/** The fewest steps after which both lines may make 0, with the signs; undefined where none do. */
function fewestHome({ steps }: AxesOptions) {
  for (let walked = 1; walked <= steps.length; walked++) {
    const [across, up] = axes.map((axis) =>
      closing(stepsOn(axis, walked).map((step) => steps[step - 1] as number)),
    );
    // A single step leads off, so the line across closes only once it has two.
    if (across !== undefined && up !== undefined) return { walked, across, up };
  }
  return undefined;
}

const asked = ["end", "fewest"] as const;

export interface AxesValueOptions {
  readonly of: (typeof asked)[number];
  /** How many steps are walked where the goal is met. */
  readonly walked: number;
  /** The signed lengths along each line that answer. */
  readonly across: readonly number[];
  readonly up: readonly number[];
  readonly end: Point;
  readonly way: AxesOptions;
}

/** Where the way comes to, or the fewest steps after which it may be back where it began. */
export const axesValue: Goal<AxesValueOptions> = {
  name: "axes_value",
  schema: {
    description:
      "Where the way ends, two numbers, how far across and how far up, met once every step is walked, on a scene whose steps the learner does not turn; or the fewest steps after which it may be back where it began, a whole number, met by any signs that bring both lines there in so many, on one where the learner turns them all. The scene allows the operation axes and does not sort.",
    type: "object",
    properties: {
      of: { description: "What is asked of the way.", enum: [...asked] },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _line, path, errors, _counters, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    const way = askedOf<AxesOptions>(AXES, operations, path, errors);
    if (o === undefined) return undefined;
    const ofPath = pointer(path, "of");
    const of = string(o.of, ofPath, errors, asked, `one of ${asked.join(", ")}`);
    if (errors.length > before || way === undefined) return undefined;
    const turned = of === "end" ? "none" : "both";
    if (way.sort || way.turn !== turned) {
      errors.push({ path: ofPath, message: `${of} only of steps walked, with turn ${turned}` });
      return undefined;
    }
    if (of === "end") {
      if (way.walked === way.steps.length) {
        errors.push({
          path: ofPath,
          message: `at most ${way.steps.length - 1} steps walked at the start, for a way walked whole is at its end already`,
        });
        return undefined;
      }
      const all: Way = { walked: way.steps.length, back: way.back };
      return {
        of: "end",
        walked: all.walked,
        across: signedOn(way, all, "across"),
        up: signedOn(way, all, "up"),
        end: endOf(way, all),
        way,
      };
    }
    const home = fewestHome(way);
    if (home === undefined || home.walked < way.walked) {
      errors.push({
        path: ofPath,
        message:
          home === undefined
            ? "steps that may lead back where the way began"
            : `at most ${home.walked} steps walked at the start, after which the way may be back`,
      });
      return undefined;
    }
    const start: Way = { walked: way.walked, back: way.back };
    if (home.walked === way.walked && String(endOf(way, start)) === String(way.from)) {
      errors.push({ path: ofPath, message: "a way that is not back where it began at the start" });
      return undefined;
    }
    return { of: "fewest", ...home, end: way.from, way };
  },
  meets(_line, { walked, end, way }, state) {
    const now = wayOf(way, state);
    if (now === undefined || now.walked !== walked) return false;
    // A point a fork's option supposes wrong is no answer, whatever way is drawn under it.
    return [endOf(way, now), now.supposed ?? end].every((point) => String(point) === String(end));
  },
  asks(_line, { of, walked, across, up, end }): Ask<State> {
    const witness = { steps: walked, across: [...across], up: [...up] };
    return of === "end"
      ? { key: "values", values: end, witness }
      : { key: "value", value: walked, witness };
  },
};
