// The parts every schema of moves is put together from: a place that points at a definition, a whole
// number in its range, a text, an object with no other member, and the members of a condition.
import type { Json } from "../../cores/kind.js";

export type Schema = { readonly [keyword: string]: Json };

export const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

export const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

export const words = (description: string, maxLength: number): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength,
});

export const closed = (
  description: string,
  properties: { readonly [member: string]: Schema },
  required: readonly string[],
): Schema => ({
  description,
  type: "object",
  properties,
  required,
  unevaluatedProperties: false,
});

/** Members named, each with a word of its own, for a condition. */
export const named = (names: readonly string[]): Schema =>
  Object.fromEntries(names.map((name) => [name, { description: `The member ${name}.` }]));

export const having = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: named(names),
  required: names,
});

/**
 * What a condition says of a member that another place closes: under allOf, for a place of its own
 * would have to be closed by the members the condition names alone.
 */
export const partly = (schema: Schema): Schema => ({
  description: "What the condition says of it.",
  allOf: [schema],
});
