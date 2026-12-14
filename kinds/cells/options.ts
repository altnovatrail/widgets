// A task's options, "which of A to E": each option a scene of its own, the scene's operations with
// the option's in place of those of the same name, as five strips of arrows from one start, or a
// picture, the sheet it shows, as five cards. The scene's goal is read with each option's
// operations and tells off the scene, with no search, whether the option leads to it, or whether
// its sheet shows what the scene's operations lead to; the one that does is the key. The learner answers by a tap on an
// option, and trying one is a showing, not a move: the options are never played.
import type { Json, Played } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Schema, Witness } from "./operation.js";
import type { Sheet, State } from "./sheet.js";

/** The fewest and the most options of a scene, as a task lays them. */
export const minOptions = 2;
export const maxOptions = 10;

/** The member of a move and of the state a tap on an option has. */
export const OPTION = "option";

/**
 * A scene's options, by their IDs in the scene's order, the operations each sets, and the one that
 * leads to its goal.
 */
export interface Options {
  readonly ids: readonly string[];
  /**
   * The operations each option sets, by the option's ID and the operation's name, with their
   * parameters as read: what a drawing lays of an option, since no move plays them.
   */
  readonly sets: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
  /**
   * The sheet each option shows, by the option's ID, where it shows one: a picture of the scene's
   * sheet, which a drawing lays as it lays the scene's.
   */
  readonly sheets?: ReadonlyMap<string, Sheet>;
  /** The option whose scene leads to the goal, and what shows it; none where the scene has no goal. */
  readonly answer?: { readonly id: string; readonly witness: Witness };
  /**
   * Whether the options take no tap, as the scene says: pictures beside the sheet, which a finger
   * that follows one on the sheet must not choose, so the state keeps no option chosen.
   */
  readonly untapped?: true;
}

/** The member of a scene by which its options take no tap, false its one value. */
export const OPTIONS_TAP = "options_tap";

/** The part of an option on the widget, which the key names. */
export const optionPart = (id: string): string => `option-${id}`;

/** Whether an ID is an option's as the scene may write it: kebab-case, short. */
export const isOptionId = (id: string): boolean =>
  id.search(idPattern) !== -1 && id.length <= maxIdLength;

/** The option a state holds chosen, or undefined where none is: an ID no option has counts as none. */
export function chosenOption(options: Options, state: State): string | undefined {
  const chosen = state[OPTION];
  return typeof chosen === "string" && options.ids.includes(chosen) ? chosen : undefined;
}

/**
 * A tap on an option, by its ID: the option chosen, or let go where it is the one chosen. It
 * refuses what is no ID, "not-a-move", an ID no option has, "not-an-option", and any tap where the
 * options take none, "no-tap".
 */
export function playOption(options: Options, state: State, held: Json): Played<State> {
  if (typeof held !== "string") return { ok: false, reason: "not-a-move" };
  if (options.untapped === true) return { ok: false, reason: "no-tap" };
  if (!options.ids.includes(held)) return { ok: false, reason: "not-an-option" };
  const chosen = chosenOption(options, state) === held ? null : held;
  return { ok: true, state: { ...state, [OPTION]: chosen } };
}

/**
 * A tap on each option, in the scene's order: the one chosen too, which lets it go; none where the
 * options take no tap.
 */
export const optionMoves = (options: Options): readonly Json[] =>
  options.untapped === true ? [] : options.ids;

const id = (description: string): Schema => ({
  description,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxIdLength,
});

/**
 * A choice of anyOf that holds the member: named under properties beside required, as a strict
 * validator asks of a required member.
 */
export const having = (member: string, description: string): Schema => ({
  description,
  properties: { [member]: { description: `The member ${member}.` } },
  required: [member],
});

/** The parts of the kind's schema that options make: the scene's member, an option, a move, a state. */
export const optionsSchema = {
  member: {
    description: `A task's options, ${minOptions} to ${maxOptions}, each a scene of its own: the scene's operations with the option's in place of those of the same name, or a picture, the sheet the option shows. The goal, which tells off the scene whether an option leads to it, or whether its sheet shows what the scene's operations lead to, is read with each option's operations, and the one that leads there is the key; a tap chooses an option, and an option's operations are shown, never played.`,
    type: "array",
    items: { description: "An option.", $ref: "#/$defs/option", unevaluatedProperties: false },
    minItems: minOptions,
    maxItems: maxOptions,
  },
  def: {
    description:
      'An option of the task, its part "option-<id>": operations, a sheet it shows, or both.',
    type: "object",
    properties: {
      id: id("The option's ID, kebab-case, at most 12 characters, each once in the scene."),
      operations: {
        description:
          "The operations the option sets, each by its name with its parameters, in place of the scene's of the same name.",
        $ref: "#/$defs/operations",
        unevaluatedProperties: false,
      },
      sheet: {
        description:
          "The picture the option shows, a sheet of the scene's rows and columns, which a goal that reads pictures compares with what the scene's operations lead to.",
        $ref: "#/$defs/sheet",
        unevaluatedProperties: false,
      },
    },
    required: ["id"],
    anyOf: [
      having("operations", "An option that sets operations."),
      having("sheet", "An option that shows a sheet."),
    ],
  },
  tap: {
    description:
      "false: the options are pictures beside the sheet that take no tap, so a finger that follows one on the sheet chooses none and the state keeps none chosen: a goal met by the option chosen is then met by no state, its key read off the scene, and one that names an option, cut_as or card_as with its option, by the state alone; only beside options. Where left out, a tap chooses an option.",
    const: false,
  },
  move: id("A tap on an option, by its ID: the option chosen tapped again is let go."),
  state: {
    description: "The option chosen, or null where none is; only where the scene has options.",
    oneOf: [id("The option chosen."), { description: "No option chosen.", type: "null" }],
  },
  key: {
    description:
      'The part of the option that leads to the goal, "option-<id>", the one ID of the key.',
    type: "array",
    items: {
      description: 'A part of an option, "option-<id>".',
      type: "string",
      pattern: `^option-${idPattern.source.slice(1)}`,
    },
    minItems: 1,
    maxItems: 1,
  },
} satisfies Readonly<Record<string, Schema>>;
