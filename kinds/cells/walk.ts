// An option's strip played, to see where it goes: the move of a fork's option, a showing made a
// move, "which program brings the rabbit to the carrot?". The figure of the options' strips does the
// arrows of the strip named, each run of a frame in turn, from the cell the strip starts on, and
// stops on the last cell before an arrow it cannot do. The state keeps which option was walked,
// another in its place, and changes nothing else; the way, where it ends and the cell it could not
// enter follow from the scene and are read here, never kept. It brings no goal closer: where the
// strip goes is shown, and which option is asked stays the learner's to find.
import { isObject, object } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Operation, Schema } from "./operation.js";
import { stepTo } from "./path.js";
import type { Sheet, State } from "./sheet.js";
import type { StripOptions } from "./strip.js";

/** The names of the operation and of the member of the state it keeps. */
export const WALK_OPTION = "walk_option";
export const OPTION_WALKED = "option_walked";

/** What the operation reads of the scene: the options' strips by their IDs, in the scene's order. */
export interface WalkOption {
  readonly strips: ReadonlyMap<string, StripOptions>;
}

/**
 * The option a state holds walked, by its ID, or undefined where it holds none: an ID no option
 * has counts as none, as a state from outside may hold.
 */
export function optionWalked(options: WalkOption, state: State): string | undefined {
  const held = state[OPTION_WALKED];
  return typeof held === "string" && options.strips.has(held) ? held : undefined;
}

/**
 * The cell a strip's figure stops before, the one the arrow after its way's last cell leads to: a
 * hole, a stone or the cell past a wall. Undefined where every arrow is done, and where the arrow
 * leads off the sheet, to no cell.
 */
export function stopsBefore(sheet: Sheet, strip: StripOptions): number | undefined {
  const arrow = strip.arrows[strip.way.length - 1];
  return strip.blocked === undefined || arrow === undefined
    ? undefined
    : stepTo(sheet, strip.way[strip.way.length - 1] as number, arrow);
}

const id = (description: string): Schema => ({
  description,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxIdLength,
});

export const walkOption: Operation<WalkOption> = {
  name: WALK_OPTION,
  schema: {
    options: {
      description:
        "Play an option's strip: the move of a fork's option, which walks the options' figure along the strip of the option named, each run of a frame in turn, up to its end or to the last cell before an arrow it cannot do. It has no parameters, it changes nothing a goal reads and the search tries none. It stands on a scene whose every option sets a strip with no empty arrow, and alone among the scene's own operations, the strips starting from one cell, since the figure of the options is then the one walker.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      description: "Walk the strip of the option, in place of the one walked before.",
      type: "object",
      properties: { option: id("The option whose strip is walked, by its ID.") },
      required: ["option"],
      unevaluatedProperties: false,
    },
    state: {
      member: OPTION_WALKED,
      schema: {
        description: "The option whose strip is walked, by its ID, or null where none is.",
        oneOf: [id("The option walked."), { description: "No option walked.", type: "null" }],
      },
    },
  },
  flat: true,
  // The solver answers at a state with an option walked as at the same state with none, its states
  // holding none; the state itself keeps the option walked.
  showing: true,

  // The strips are the options', which the kind binds once the scene has read.
  read(value, _sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    return errors.length > before ? undefined : { strips: new Map() };
  },

  bind(_options, scene, path, errors) {
    const before = errors.length;
    const others = [...scene.operations.keys()].filter((name) => name !== WALK_OPTION);
    if (others.length > 0) {
      errors.push({
        path,
        message: `the scene allows ${others.join(", ")} beside ${WALK_OPTION}: the figure of the options' strips is the one walker, so nothing else is played`,
      });
    }
    if (scene.options === undefined) {
      errors.push({ path, message: "the scene gives no options, so there is no strip to walk" });
    }
    const strips = new Map<string, StripOptions>();
    for (const { id: option, operations } of scene.options ?? []) {
      const strip = operations.get("strip") as StripOptions | undefined;
      if (strip !== undefined && strip.box === undefined && operations.size === 1) {
        strips.set(option, strip);
      } else {
        errors.push({
          path,
          message: `the option ${option} sets no strip alone with every arrow given, so there is no way to walk`,
        });
      }
    }
    if (new Set([...strips.values()].map(({ from }) => from)).size > 1) {
      errors.push({
        path,
        message:
          "the options' strips start from more than one cell: one figure walks them, so they start where it stands",
      });
    }
    return errors.length > before ? undefined : { strips };
  },

  start: (): Json => null,

  play(_sheet, options, state, move): Played<State> {
    const o = isObject(move) ? move : {};
    const { option } = o;
    if (typeof option !== "string" || Object.keys(o).length !== 1) {
      return { ok: false, reason: "not-a-move" };
    }
    if (!options.strips.has(option)) return { ok: false, reason: "not-an-option" };
    return {
      ok: true,
      state: state[OPTION_WALKED] === option ? state : { ...state, [OPTION_WALKED]: option },
    };
  },

  // A strip walked brings no goal closer and changes nothing a goal reads, so the search tries none.
  moves: () => [],
};
