// The goal of a queue put in order by swaps: children to stand by height, the tallest first, cards
// the biggest on the left. The scene lays the queue as the statement draws it and names the order
// it is to stand in, and the learner swaps names by the operation change, neighbours or any two as
// the scene's forms say; the key is the fewest swaps, the search core's, so the order is a state of
// the graph and the forms that would carry a name out of the queue are refused beside it.
import { array, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { queueIn } from "./change.js";
import { named } from "./clues.js";
import type { Line, State } from "./line.js";
import type { Goal } from "./operation.js";
import { nameSchema, type Run, runOf } from "./story.js";
import { ASKED } from "./things.js";

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export interface SortedOptions {
  /** The queue the line lays. */
  readonly run: Run;
  /** Its names in the order asked, front first. */
  readonly order: readonly string[];
}

export const sorted: Goal<SortedOptions> = {
  name: "sorted",
  schema: {
    description:
      'The queue the line lays, its names given on places with no "?", put in an order by the changes the scene plays, swaps alone — passes of neighbours, or swaps of any two —: the key is the fewest of them, the search core\'s. A state meets it where its queue stands in the order.',
    type: "object",
    properties: {
      order: {
        description:
          "The queue's names in the order asked, front first, each once: every name of the queue.",
        type: "array",
        items: nameSchema("A name."),
        minItems: 2,
        uniqueItems: true,
      },
    },
    required: ["order"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): SortedOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["order"], []);
    if (o === undefined) return undefined;
    const at = pointer(path, "order");
    const order = (array(o.order, at, errors, 2) ?? []).filter(
      (item): item is string => typeof item === "string" && named(line, item),
    );
    const run = runOf(line);
    if (typeof run === "string" || run.items.includes(ASKED)) {
      errors.push({
        path,
        message: typeof run === "string" ? run : 'a queue with no "?": its names given on places',
      });
      return undefined;
    }
    const names = [...run.items].sort(byCodeUnits);
    const asked = [...order].sort(byCodeUnits);
    if (
      errors.length === before &&
      (asked.length !== names.length || asked.some((name, i) => name !== names[i]))
    ) {
      errors.push({ path: at, message: "every name of the queue, each once" });
    }
    return errors.length > before ? undefined : { run, order };
  },

  meets: (line: Line, goal: SortedOptions, state: State): boolean => {
    const queue = queueIn(line, goal.run, state);
    return queue.length === goal.order.length && queue.every((name, i) => name === goal.order[i]);
  },
};
