// What the operations of line share that take the whole panel for a picture of their own, with no
// places of the line under it: a row of numbers that runs through zero, steps on two lines at once,
// a strip cut in a stack, number cards with a rule for neighbours. Such an operation reads a line of
// two places with no other member, stands beside no other operation, and its scene asks its own goal
// or none. A new one takes its name and its goal's at the end of the table.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { State } from "./line.js";
import { holding, type Schema } from "./operation.js";

/** The operations with a picture of their own, in the registry's order, each with its goal. */
export const aloneGoals = {
  zero: "zero_value",
  axes: "axes_value",
  stack: "stack_value",
  beside: "beside_value",
} as const;
export type AloneName = keyof typeof aloneGoals;
export const aloneNames = Object.keys(aloneGoals) as readonly AloneName[];

export const isAlone = (name: string): name is AloneName => Object.hasOwn(aloneGoals, name);

/** The places of the line such a scene gives, which nothing draws. */
const bareLine = { places: 2 } as const;

/**
 * Adds the errors of a scene that gives a picture of its own anything beside it: another member of
 * the line, another operation, another goal.
 */
export function checkAlone(
  line: unknown,
  operations: readonly string[],
  goal: string | undefined,
  errors: SceneError[],
): void {
  const name = operations.find(isAlone);
  if (name === undefined) return;
  const places = isObject(line) ? line.places : undefined;
  if (places !== bareLine.places || Object.keys(line as object).length !== 1) {
    errors.push({
      path: "/line",
      message: `a line of ${bareLine.places} places and no other member: the picture of ${name} is drawn off its parameters`,
    });
  }
  if (operations.length > 1) {
    errors.push({ path: `/operations/${name}`, message: "no other operation beside this picture" });
  }
  if (goal !== undefined && goal !== aloneGoals[name]) {
    errors.push({ path: `/goal/${goal}`, message: `the goal of ${name}: ${aloneGoals[name]}` });
  }
}

/** What the schema of a scene says of the same. */
export function aloneRules(name: AloneName): readonly Schema[] {
  const allowed = holding(`Allowing ${name}.`, name, { description: "Allowed." });
  const not = (description: string, properties: { readonly [member: string]: Schema }): Schema => ({
    description,
    not: {
      properties: { operations: allowed, ...properties },
      required: ["operations", ...Object.keys(properties)],
    },
  });
  return [
    {
      description: `No other operation beside ${name}.`,
      not: {
        properties: {
          operations: { ...allowed, minProperties: 2 },
        },
        required: ["operations"],
      },
    },
    not(`A line of ${bareLine.places} places and no other member under ${name}.`, {
      line: {
        description: "Another line.",
        not: {
          properties: { places: { description: "Its places.", const: bareLine.places } },
          maxProperties: 1,
        },
      },
    }),
    not(`The goal of ${name} is its own.`, {
      goal: {
        description: "Another goal.",
        not: { propertyNames: { description: "Its own goal.", const: aloneGoals[name] } },
      },
    }),
  ];
}

/** The parameters a goal reads of its scene's operation, or undefined with the error of a scene that has none. */
export function askedOf<Options>(
  name: AloneName,
  operations: ReadonlyMap<string, unknown>,
  path: string,
  errors: SceneError[],
): Options | undefined {
  const options = operations.get(name) as Options | undefined;
  if (options === undefined) {
    errors.push({ path, message: `the scene allows no operation ${name} that reads` });
  }
  return options;
}

/** A move's one member and what it holds, or undefined where it has none or more. */
export function oneMember(move: unknown): readonly [string, unknown] | undefined {
  const entries = isObject(move) ? Object.entries(move) : [];
  return entries.length === 1 ? entries[0] : undefined;
}

export const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The state with the operation's member written anew. */
export const kept = (state: State, name: AloneName, value: Json): Played<State> => ({
  ok: true,
  state: { ...state, [name]: value },
});

/** Whether a value is a whole number within bounds. */
export const isWhole = (value: unknown, min: number, max: number): value is number =>
  Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;

/** A switch of a scene, true or left out: whether it is on. */
export function readSwitch(value: unknown, path: string, errors: SceneError[]): boolean {
  if (value === undefined || value === true) return value === true;
  errors.push({ path, message: "true, or left out" });
  return false;
}

/** What the schema says of a switch. */
export const switchSchema = (description: string): Schema => ({ description, const: true });

/** The sum of whole numbers. */
export const sumOf = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0);
