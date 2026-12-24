// The goal of a queue laid in part: some of the names its clues place, each on its own place, and
// nothing on any other. The clues of a statement join names into a chain before they tell of the
// name asked, so a lesson's step lays the chain alone — Leo, Sam and Eva side by side, Leo not
// first — and the queue whole, which the goal order asks, is a later step's. The places are read off
// the scene by the core of constraints, and only names the clues leave one place are asked; the key
// is the fewest moves to lay them, the search core's.
import { constraintsLimit, tell } from "../../cores/constraints.js";
import { array, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { filledOf } from "./box.js";
import type { Line, State } from "./line.js";
import type { Goal } from "./operation.js";
import { queueOf } from "./queue.js";
import { nameSchema } from "./story.js";

/** The names asked by the places the clues give them. */
export type LaidOptions = ReadonlyMap<number, string>;

export const laid: Goal<LaidOptions> = {
  name: "laid",
  schema: {
    description:
      'Some of the names hidden on the "?", each put on the one place the line\'s clues leave it, and nothing on any other place: a chain that two clues join, laid before the name asked. The key is the fewest moves to lay them; whatever thing of the box is chosen changes nothing.',
    type: "object",
    properties: {
      names: {
        description: 'The names to lay, hidden on the "?", each once.',
        type: "array",
        items: nameSchema("A name."),
        minItems: 1,
        uniqueItems: true,
      },
    },
    required: ["names"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): LaidOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["names"], []);
    if (o === undefined) return undefined;
    const at = pointer(path, "names");
    const names = array(o.names, at, errors, 1);
    if (names === undefined) return undefined;
    const queue = queueOf(line, line.clues);
    if (typeof queue === "string") {
      errors.push({ path, message: queue });
      return undefined;
    }
    const places = new Map<number, string>();
    for (const [i, name] of names.entries()) {
      const wrong = (message: string) => errors.push({ path: pointer(at, i), message });
      const variable = typeof name === "string" ? queue.names.indexOf(name) : -1;
      if (variable < queue.given.length) {
        wrong('a name hidden on a "?"');
        continue;
      }
      if (names.indexOf(name) < i) {
        wrong("a name asked twice");
        continue;
      }
      const told = tell(queue.problem, { variable }, constraintsLimit);
      if ("outcome" in told && told.outcome === "told") {
        places.set(told.value, name as string);
      } else {
        wrong("a name the clues leave one place");
      }
    }
    return errors.length > before ? undefined : places;
  },

  meets(line: Line, places: LaidOptions, state: State): boolean {
    const filled = filledOf(line, state);
    return (
      filled.size === places.size &&
      [...places].every(([place, name]) => filled.get(place) === name)
    );
  },
};
