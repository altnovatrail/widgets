// A square of a hundred whose sides are pulled by percents, across and up, with its first outline
// kept: what it covers then, of a hundred, is the product of the two sides and not the sum of the two
// percents. The sides are whole percents, so an area is a whole number of ten-thousandths, and every
// count is exact; the panel writes it with its hundredths, and a goal asks only a whole one.
import { integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { aloneApart, bindAlone, checkAloneSheet, kept, oneMember, refuse } from "./alone.js";
import type { Goal, Operation, Schema } from "./operation.js";
import type { State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const PULL = "pull";

/** The steps a side is pulled by, and how far it goes, in percents of its first length. */
export const pullSteps = [10, 5] as const;
export const leastPull = -50;
export const mostPull = 100;

/** How far the two sides are pulled, in percents: across, then up. */
export type Pulled = readonly [number, number];

/** The two sides by the names a move gives them, in the order of the state. */
export const pullSides = ["across", "up"] as const;
export type PullSide = (typeof pullSides)[number];

export interface PullOptions {
  /** How many percents one pull is. */
  readonly step: number;
  /** Whether the panel writes what the rectangle covers of a hundred. */
  readonly count?: true;
}

/** What the rectangle covers, in hundredths of a percent of the square: 9 000 is 90 of 100. */
export const coveredHundredths = ([across, up]: Pulled): number => (100 + across) * (100 + up);

const within = (percent: number): boolean => percent >= leastPull && percent <= mostPull;

const pulledBy = (value: unknown, step: number): Pulled | undefined => {
  const pair = Array.isArray(value) && value.length === 2 ? (value as readonly unknown[]) : [];
  const [across, up] = pair;
  const fits = (n: unknown): n is number =>
    Number.isSafeInteger(n) && within(n as number) && (n as number) % step === 0;
  return fits(across) && fits(up) ? [across, up] : undefined;
};

/** How far the sides are pulled at a state, or undefined where its member is none of the scene's. */
export const pulledOf = ({ step }: PullOptions, state: State): Pulled | undefined =>
  pulledBy(state[PULL], step);

const percent = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: leastPull,
  maximum: mostPull,
});

const pulledSchema = (description: string): Schema => ({
  description,
  type: "array",
  items: percent("How many percents a side is longer than at first, below 0 where it is shorter."),
  minItems: 2,
  maxItems: 2,
});

export const pull: Operation<PullOptions> = {
  name: PULL,
  schema: {
    options: {
      description:
        "A square that covers 100, its sides pulled by percents, across and up, over its first outline. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        step: {
          description: "How many percents one pull is, of the side's first length.",
          enum: [...pullSteps],
        },
        count: {
          description:
            "Whether the panel writes what the rectangle covers of 100, in place of a question left open.",
          const: true,
        },
      },
      required: ["step"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of two: a side pulled a step longer or shorter; or both sides pulled at once, as a fork's option supposes them.",
      type: "object",
      properties: {
        side: { description: "The side pulled.", enum: [...pullSides] },
        by: {
          description: "The percents it is pulled by, the scene's step, below 0 for shorter.",
          enum: pullSteps.flatMap((step) => [step, -step]),
        },
        suppose: pulledSchema("How far the sides are pulled, across and up."),
      },
      minProperties: 1,
      maxProperties: 2,
      dependentRequired: { side: ["by"], by: ["side"] },
      unevaluatedProperties: false,
    },
    state: {
      member: PULL,
      schema: pulledSchema("How far the sides are pulled, across and up."),
    },
  },

  flat: true,
  flatApart: aloneApart(PULL),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["step"], ["count"]);
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const step = pullSteps.find((n) => n === o.step);
    if (step === undefined) errors.push({ path: pointer(path, "step"), message: "10 or 5" });
    if (o.count !== undefined && o.count !== true) {
      errors.push({ path: pointer(path, "count"), message: "true, or left out" });
    }
    if (errors.length > before || step === undefined) return undefined;
    return o.count === true ? { step, count: true } : { step };
  },

  bind: bindAlone,

  start: (): Json => [0, 0],

  play(_sheet, options, state, move) {
    const supposed = oneMember(move);
    if (supposed !== undefined) {
      const pulled = supposed[0] === "suppose" ? pulledBy(supposed[1], options.step) : undefined;
      return pulled === undefined ? refuse("not-a-move") : kept(state, PULL, [...pulled]);
    }
    const o = object(move, "", [], ["side", "by"]);
    const at = pullSides.indexOf(o?.side as PullSide);
    const by = [options.step, -options.step].find((n) => n === o?.by);
    const pulled = pulledOf(options, state);
    if (at === -1 || by === undefined || Object.keys(o ?? {}).length !== 2) {
      return refuse("not-a-move");
    }
    if (pulled === undefined) return refuse("no-square");
    const next = pulled.map((n, i) => (i === at ? n + by : n));
    if (next.every(within)) return kept(state, PULL, next);
    return refuse(by > 0 ? "no-longer" : "no-shorter");
  },

  // A supposition leads where the learner's own pulls do, so the search tries none.
  moves(_sheet, options, state) {
    const pulled = pulledOf(options, state);
    if (pulled === undefined) return [];
    return pullSides.flatMap((side, i) =>
      [options.step, -options.step]
        .filter((by) => within((pulled[i] as number) + by))
        .map((by) => ({ side, by })),
    );
  },
};

const asked = ["covers", "change", "side"] as const;

export interface PullValueOptions {
  readonly of: (typeof asked)[number];
  /** How far both sides are pulled, the one the scene leaves open among them. */
  readonly by: Pulled;
  /** Which side is left open, where one is. */
  readonly open?: PullSide;
}

/** The pull of the open side, found by trying each the step allows, or undefined with an error. */
function foundPull(
  known: readonly (number | null)[],
  covers: number,
  step: number,
  path: string,
  errors: SceneError[],
): Pulled | undefined {
  for (let n = leastPull; n <= mostPull; n += step) {
    const [across, up] = known.map((by) => by ?? n) as [number, number];
    if (coveredHundredths([across, up]) === covers * 100) return [across, up];
  }
  errors.push({
    path,
    message: `no pull by steps of ${step} from ${leastPull} to ${mostPull} makes it cover ${covers} of 100`,
  });
  return undefined;
}

/** What the pulled rectangle covers of a hundred, by how much that is changed, or an open side. */
export const pullValue: Goal<PullValueOptions> = {
  name: "pull_value",
  schema: {
    description:
      "The sides are pulled as by says, and the key is what the rectangle covers of 100, by how many percents that is more or less, or by how many the side left open is longer or shorter: a whole number with no sign, the witness telling which way; the scene is refused where it is not whole. The scene allows the operation pull.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: covers, of 100; change, by how many percents that is more or less than 100; side, by how many percents the side left open is longer or shorter.",
        enum: [...asked],
      },
      by: {
        description:
          "How far the sides are pulled, across and up; null for the one side left open, which covers tells.",
        type: "array",
        items: {
          description: "The percents, below 0 for shorter, or null.",
          type: ["integer", "null"],
          minimum: leastPull,
          maximum: mostPull,
        },
        minItems: 2,
        maxItems: 2,
      },
      covers: {
        description: "What the rectangle covers of 100, told where a side is left open.",
        type: "integer",
        minimum: 25,
        maximum: 400,
      },
    },
    required: ["of", "by"],
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of", "by"], ["covers"]);
    if (!operations.has(PULL)) {
      errors.push({ path, message: "the scene allows no operation pull, so no side is pulled" });
    }
    if (o === undefined) return undefined;
    const of = string(o.of, pointer(path, "of"), errors, asked, `one of ${asked.join(", ")}`);
    const options = operations.get(PULL) as PullOptions | undefined;
    const step = options?.step ?? 5;
    const byPath = pointer(path, "by");
    const by = Array.isArray(o.by) ? (o.by as readonly unknown[]) : [];
    const open = by.indexOf(null);
    const known = pulledBy(
      by.map((n, i) => (i === open ? 0 : n)),
      step,
    );
    if (known === undefined) {
      errors.push({
        path: byPath,
        message: `two pulls by steps of ${step} from ${leastPull} to ${mostPull}, one of them null at most`,
      });
    }
    const coversPath = pointer(path, "covers");
    const covers =
      o.covers === undefined ? undefined : integer(o.covers, coversPath, errors, 25, 400);
    if (o.covers === undefined ? open !== -1 : open === -1) {
      errors.push({ path: coversPath, message: "told where a side is left open, and only there" });
    }
    if (of === "side" && open === -1) {
      errors.push({ path: byPath, message: "a side left open, null, which the goal asks" });
    }
    if (errors.length > before || of === undefined || known === undefined) return undefined;
    const pulled =
      covers === undefined
        ? known
        : foundPull(
            known.map((n, i) => (i === open ? null : n)),
            covers,
            step,
            coversPath,
            errors,
          );
    if (pulled === undefined) return undefined;
    if (coveredHundredths(pulled) % 100 !== 0) {
      errors.push({
        path: byPath,
        message: `sides of ${pulled.map((n) => 100 + n).join(" and ")} cover no whole number of 100`,
      });
      return undefined;
    }
    const side = pullSides[open];
    return {
      of: of as PullValueOptions["of"],
      by: pulled,
      ...(side === undefined ? {} : { open: side }),
    };
  },
  meets(_sheet, { by }, state) {
    const pulled = pulledBy(state[PULL], 1);
    return pulled !== undefined && pulled[0] === by[0] && pulled[1] === by[1];
  },
  asks(_sheet, { of, by, open }) {
    const covers = coveredHundredths(by) / 100;
    const change = covers - 100;
    const side = open === undefined ? 0 : (by[pullSides.indexOf(open)] as number);
    const size = (n: number): number => (n < 0 ? -n : n);
    const values = { covers, change: size(change), side: size(side) };
    return {
      key: "value",
      value: values[of],
      witness: { sides: by.map((n) => 100 + n), covers, change },
    };
  },
};
