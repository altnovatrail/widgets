// The forms the parts of bars' schema of one mode each write alike: a whole number in its bounds, an
// object closed at its place, a text for a label, and the options.
import type { Json } from "../../cores/kind.js";
import { maxIdLength } from "../line/things.js";
import { maxLabel, maxOptions, minOptions, optionPattern } from "./scene.js";

export type Schema = { readonly [keyword: string]: Json };

export const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

export const closed = (
  description: string,
  properties: Schema,
  required: readonly string[] = Object.keys(properties),
): Schema => ({
  description,
  type: "object",
  properties,
  ...(required.length === 0 ? {} : { required: [...required] }),
  unevaluatedProperties: false,
});

export const label = (description: string, longest = maxLabel): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: longest,
});

/** A form of an object by a member it has, whatever else stands beside it. */
export const having = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(names.map((name) => [name, { description: `The ${name}.` }])),
  required: [...names],
});

/** A move by its name, with what it takes. */
export const move = (description: string, name: string, of: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: of },
  required: [name],
});

/** The options of a mode whose goal is a number. */
export const options: Schema = {
  description: `The options a tap chooses among, ${minOptions} to ${maxOptions}; on a scene with a goal the ID of one is the answer in figures.`,
  type: "array",
  items: closed("An option.", {
    id: {
      description: "Its ID, the scene's own.",
      type: "string",
      pattern: optionPattern.source,
      maxLength: maxIdLength,
    },
    label: label("What it says."),
  }),
  minItems: minOptions,
  maxItems: maxOptions,
};
