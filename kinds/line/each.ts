// What each cut or each gap of a line takes, beside its spacing: minutes a cut of a log, minutes
// to paint a panel between two posts, metres of string from one flag to the next. The statement
// gives it, as it gives the spacing, and the line's counter "total" counts it over the cuts made
// or the gaps between the posts, so a learner sees the minutes grow as the log is cut. It changes
// no rule of a move.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { maxSpacing } from "./line.js";
import { maxUnit, readUnit } from "./look.js";
import type { Schema } from "./operation.js";

/** What a value is counted over: each cut made, or each gap between neighbouring posts. */
export const eachOf = ["cut", "gap"] as const;

export interface Each {
  /** What the value is counted over. */
  readonly of: (typeof eachOf)[number];
  /** The value of one, in the statement's unit. */
  readonly value: number;
  /** The unit's words, written after the value; none where null. */
  readonly unit: string | null;
}

/** The line's member each, or undefined with its errors added. */
export function readEach(value: unknown, path: string, errors: SceneError[]): Each | undefined {
  const before = errors.length;
  const o = object(value, path, errors, [], [...eachOf, "unit"]);
  if (o === undefined) return undefined;
  const given = eachOf.filter((of) => o[of] !== undefined);
  if (given.length !== 1) {
    errors.push({ path, message: `one of ${eachOf.join(", ")}` });
    return undefined;
  }
  const of = given[0] as Each["of"];
  const n = integer(o[of], pointer(path, of), errors, 1, maxSpacing);
  const unit = o.unit === undefined ? null : readUnit(o.unit, pointer(path, "unit"), errors);
  return n === undefined || unit === undefined || errors.length > before
    ? undefined
    : { of, value: n, unit };
}

/** The line's member each in the kind's schema. */
export function eachSchema(): Schema {
  const amount = (description: string): Schema => ({
    description,
    type: "integer",
    minimum: 1,
    maximum: maxSpacing,
  });
  return {
    description: `What each cut or each gap takes beside the spacing, in the statement's unit — 4 minutes a cut, 5 minutes a panel between two posts —, which the line's counter total counts over the cuts made or the gaps between the posts: one of cut and gap, a cut only where the scene allows cut or supposes cuts. It changes no rule of a move.`,
    type: "object",
    properties: {
      cut: amount("What each cut takes."),
      gap: amount("What each gap between neighbouring posts takes."),
      unit: {
        description: `The unit's words in the lesson's language, as "min" or "m", 1 to ${maxUnit} characters, not only spaces, written after the value and after the total; none where left out.`,
        type: "string",
        minLength: 1,
        maxLength: maxUnit,
        pattern: "\\S",
      },
    },
    oneOf: [
      {
        description: "Each cut.",
        properties: { cut: { description: "Given." } },
        required: ["cut"],
      },
      {
        description: "Each gap.",
        properties: { gap: { description: "Given." } },
        required: ["gap"],
      },
    ],
    unevaluatedProperties: false,
  };
}
