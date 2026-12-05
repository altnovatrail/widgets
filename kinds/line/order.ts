// The goal of a queue of names placed by clues: who stands on a place — first, third, last, the
// tallest where the tallest stands first — or on which place a name stands. The answer is the core
// of constraints': told, the one answer every queue that fits the clues gives, with the derivation
// by steps that a hint and a walkthrough show; or untold, "It cannot be told", two queues that fit
// and answer apart. It is read off the scene with no search, and a state meets the goal where it
// holds the answer: the names put on the "?" fit every clue, or, with none put there, the thing of
// the box chosen is it.
import {
  constraintsLimit,
  type Question,
  type Solution,
  type Step,
  solve,
  tell,
} from "../../cores/constraints.js";
import { object, pointer } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { chosenOf, filledOf, givenAt } from "./box.js";
import { isPlace, type Line, type State } from "./line.js";
import type { Goal } from "./operation.js";
import { type Queue, queueOf } from "./queue.js";

/** The answer of the clues, read off the scene. */
export type Answer =
  | {
      readonly told: string | number;
      readonly steps: readonly Step[];
    }
  | { readonly untold: readonly [Solution, Solution] };

export interface OrderOptions {
  readonly queue: Queue;
  /** What the goal asks: who stands on the place, or where the name, by its index, stands. */
  readonly question: { readonly who: number } | { readonly where: number };
  /** The answer: the name's ID on the place, or the place's number of the name. */
  readonly answer: Answer;
}

/** A step of the derivation as the witness writes it, names by their IDs and clues by theirs. */
function stepJson(queue: Queue, step: Step): Json {
  const json: Record<string, Json> = {
    name: queue.names[step.variable] as string,
    lost: [...step.lost],
    left: [...step.left],
  };
  if ("by" in step) {
    json.by = [...new Set(step.by.map((index) => queue.clues[index] as string))];
  } else {
    json.tried = step.tried.map((inner) => stepJson(queue, inner));
  }
  return json;
}

/** What each place of the line holds on a solution: the scene's thing, else the name there. */
function rowOf(line: Line, queue: Queue, solution: Solution): Json[] {
  return Array.from({ length: line.places }, (_, i) => {
    const place = line.first + i;
    const at = solution.indexOf(place);
    return at === -1 ? givenAt(line, place) : (queue.names[at] as string);
  });
}

export const order: Goal<OrderOptions> = {
  name: "order",
  schema: {
    description:
      'A question of the queue the line\'s clues place, its answer read off the scene with no search by the core of constraints: "who", the name on a place, its part of Pip\'s box the key, which the box holds; "where", the place of a name, its number the key; "untold" where two queues that fit the clues answer apart. A state meets it where the names put on the "?" fit every clue and the answer is told, or, with none put there, the thing of the box chosen is the answer — the name, or for a place a card of its number.',
    type: "object",
    properties: {
      who: {
        description: 'The place whose name the goal asks: a "?" or a name\'s place.',
        $ref: "#/$defs/place",
      },
      where: {
        description: "The name whose place the goal asks, by its thing's ID.",
        $ref: "#/$defs/thing-id",
      },
    },
    minProperties: 1,
    maxProperties: 1,
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): OrderOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, [], ["who", "where"]);
    if (o === undefined) return undefined;
    if ((o.who === undefined) === (o.where === undefined)) {
      errors.push({ path, message: 'what the goal asks: "who" on a place, or "where" a name is' });
      return undefined;
    }
    const queue = queueOf(line, line.clues);
    if (typeof queue === "string") {
      errors.push({ path, message: queue });
      return undefined;
    }
    let question: OrderOptions["question"] | undefined;
    let asked: Question | undefined;
    if (o.who !== undefined) {
      if (!isPlace(line, o.who) || !queue.places.includes(o.who)) {
        errors.push({
          path: pointer(path, "who"),
          message: 'a place of the queue: a "?" or the place of a name given',
        });
      } else {
        question = { who: o.who };
        asked = { holder: o.who };
      }
    } else {
      const at = typeof o.where === "string" ? queue.names.indexOf(o.where) : -1;
      if (at === -1) {
        errors.push({ path: pointer(path, "where"), message: "a name of the queue" });
      } else {
        question = { where: at };
        asked = { variable: at };
      }
    }
    if (question === undefined || asked === undefined || errors.length > before) return undefined;

    const told = tell(queue.problem, asked, constraintsLimit);
    if ("undecided" in told) {
      errors.push({
        path,
        message: "clues the core of constraints decides within its limit of work",
      });
      return undefined;
    }
    if (told.outcome === "none") {
      errors.push({ path, message: "clues that some queue fits" });
      return undefined;
    }
    if (told.outcome === "untold") {
      return { queue, question, answer: { untold: told.solutions } };
    }
    if ("where" in question) {
      return { queue, question, answer: { told: told.value, steps: told.steps } };
    }
    const name = queue.names[told.value] as string;
    if (!line.box.includes(name)) {
      errors.push({ path, message: "Pip's box, holding the name the clues put on the place" });
      return undefined;
    }
    return { queue, question, answer: { told: name, steps: told.steps } };
  },

  meets(line: Line, goal: OrderOptions, state: State): boolean {
    const { queue, answer } = goal;
    if (!("told" in answer)) return false;
    const filled = filledOf(line, state);
    if (queue.asked.some((place) => filled.has(place))) {
      // The names put on the "?" speak for the queue: each name on one place, every clue met.
      const domains = queue.names.map((name, i) => {
        const given = queue.given[i];
        return given !== undefined
          ? [given]
          : queue.asked.filter((place) => filled.get(place) === name);
      });
      if (domains.some((places) => places.length !== 1)) return false;
      const solved = solve({ domains, constraints: queue.problem.constraints }, constraintsLimit);
      return "outcome" in solved && solved.outcome === "one";
    }
    const chosen = chosenOf(line, state);
    if (typeof answer.told === "string") return chosen === answer.told;
    const thing = chosen === null ? undefined : line.things.get(chosen);
    return thing !== undefined && "card" in thing && thing.card === answer.told;
  },

  asks(line: Line, goal: OrderOptions): Ask<State> {
    const { queue, answer } = goal;
    if ("untold" in answer) {
      return {
        key: "untold",
        witness: { rows: answer.untold.map((solution) => rowOf(line, queue, solution)) },
      };
    }
    const witness = { steps: answer.steps.map((step) => stepJson(queue, step)) };
    return typeof answer.told === "string"
      ? { key: "parts", parts: [`box-${answer.told}`], witness }
      : { key: "value", value: answer.told, witness };
  },
};
