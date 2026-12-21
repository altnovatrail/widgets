// The goal of a queue of names placed by clues: who stands on a place — first, third, last, the
// tallest where the tallest stands first — or on which place a name stands. The answer is the core
// of constraints': told, the one answer every queue that fits the clues gives, with the derivation
// by steps that a hint and a walkthrough show; or untold, "It cannot be told", two queues that fit
// and answer apart. Where the line tells a story, the question is the queue's once the story is
// played on the queue the clues decide, or on the one the scene lays. It is read off the scene with
// no search, and a state meets the goal where it holds the answer: the queue the learner changed is
// the story's, the names put on the "?" fit every clue, or, with neither, the thing of the box
// chosen is it. "It cannot be told" is the option of the box kept for it, chosen: it alone meets an
// untold answer, since one queue that fits does not show that another fits too, and it meets no
// told one.
import {
  constraintsLimit,
  derive,
  type Question,
  type Solution,
  type Step,
  solve,
  tell,
} from "../../cores/constraints.js";
import { object, pointer } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { chosenOf, filledOf, givenAt } from "./box.js";
import { queueIn } from "./change.js";
import { isPlace, type Line, type State } from "./line.js";
import type { Goal } from "./operation.js";
import { type Queue, queueOf } from "./queue.js";
import { changed, type Run, refusal, rowOf, runOf } from "./story.js";
import { ASKED, UNTOLD } from "./things.js";

/** The answer of the clues, read off the scene. */
export type Answer =
  | {
      readonly told: string | number;
      readonly steps: readonly Step[];
    }
  | { readonly untold: readonly [Solution, Solution] };

/**
 * The queue a story changes: where it stands, its names before the story and after it, and the
 * line after each change.
 */
export interface Played {
  readonly run: Run;
  readonly start: readonly string[];
  readonly end: readonly string[];
  readonly rows: readonly Json[];
}

export interface OrderOptions {
  /** The clues' problem, where the line hides names on "?". */
  readonly queue?: Queue;
  /** What the goal asks: who stands on the place, or where the name, by its ID, stands. */
  readonly question: { readonly who: number } | { readonly where: string };
  /** The answer: the name's ID on the place, or the place's number of the name. */
  readonly answer: Answer;
  /** The story played, where the line tells one. */
  readonly story?: Played;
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
function rowOfSolution(line: Line, queue: Queue, solution: Solution): Json[] {
  return Array.from({ length: line.places }, (_, i) => {
    const place = line.first + i;
    const at = solution.indexOf(place);
    return at === -1 ? givenAt(line, place) : (queue.names[at] as string);
  });
}

/** The answer the queue gives where it lays every name, or undefined with its error added. */
function answerOf(
  line: Line,
  question: OrderOptions["question"],
  front: number,
  names: readonly string[],
  path: string,
  errors: SceneError[],
): string | number | undefined {
  if ("where" in question) {
    const at = names.indexOf(question.where);
    if (at !== -1) return front + at;
    errors.push({
      path: pointer(path, "where"),
      message: "a name the queue holds once its story is played",
    });
    return undefined;
  }
  const name = names[question.who - front];
  if (name === undefined) {
    errors.push({
      path: pointer(path, "who"),
      message: "a place the queue holds once its story is played",
    });
    return undefined;
  }
  if (!line.box.includes(name)) {
    errors.push({
      path,
      message: "the row of options, holding the name the story puts on the place",
    });
    return undefined;
  }
  return name;
}

/**
 * The goal of a line with a story, or undefined with its errors added: the queue the scene lays,
 * or, where "?" hide names, the one the clues decide, the story played on it and the question asked
 * of the queue it makes.
 */
function readStoried(
  line: Line,
  question: OrderOptions["question"],
  path: string,
  errors: SceneError[],
): OrderOptions | undefined {
  // The line's reading has found a queue, and has played the story on one with no "?".
  const run = runOf(line) as Run;
  let start = run.items;
  let queue: Queue | undefined;
  let steps: readonly Step[] = [];
  if (run.items.includes(ASKED)) {
    const read = queueOf(line, line.clues);
    if (typeof read === "string") {
      errors.push({ path, message: read });
      return undefined;
    }
    queue = read;
    const derived = derive(read.problem, constraintsLimit);
    if ("undecided" in derived) {
      errors.push({
        path,
        message: "clues the core of constraints decides within its limit of work",
      });
      return undefined;
    }
    if (derived.end !== "solved") {
      errors.push({
        path,
        message:
          derived.end === "contradiction"
            ? "clues that some queue fits"
            : "clues that decide the whole queue before its story is played",
      });
      return undefined;
    }
    const places = derived.domains.map((values) => values[0] as number);
    start = run.items.map((_, i) => read.names[places.indexOf(run.front + i)] as string);
    steps = derived.steps;
  }
  let end = [...start];
  const rows: Json[] = [];
  for (const [i, change] of line.story.entries()) {
    const next = changed(line, end, run.room, change);
    if (typeof next === "string") {
      errors.push({
        path,
        message: `a story the queue of the clues plays: its change ${i + 1} wants ${refusal(next)}`,
      });
      return undefined;
    }
    end = next;
    rows.push(rowOf(line, run, end));
  }
  const told = answerOf(line, question, run.front, end, path, errors);
  if (told === undefined) return undefined;
  return {
    ...(queue === undefined ? {} : { queue }),
    question,
    answer: { told, steps },
    story: { run, start, end, rows },
  };
}

const same = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((name, i) => name === b[i]);

export const order: Goal<OrderOptions> = {
  name: "order",
  schema: {
    description:
      'A question of the queue the line\'s clues place, its answer read off the scene with no search by the core of constraints: "who", the name on a place, its part of the row of options the key, which the box holds; "where", the place of a name, its number the key; "untold" where two queues that fit the clues answer apart. Where the line tells a story, it asks of the queue the story makes of the one the clues decide or the scene lays. A state meets it where the queue the learner changed is the story\'s, where the names put on the "?" fit every clue and the answer is told, or, with neither, where the thing of the box chosen is the answer — the name, or for a place a card of its number. The thing untold of the box, "It cannot be told", chosen meets an untold answer, which nothing else meets, and never a told one; the box holds it where the answer is untold.',
    type: "object",
    properties: {
      who: {
        description:
          'The place whose name the goal asks: a "?" or a name\'s place, or one the queue holds once its story is played.',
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
    if (line.story.length > 0) {
      if (o.who !== undefined && !isPlace(line, o.who)) {
        errors.push({ path: pointer(path, "who"), message: "a place of the line" });
        return undefined;
      }
      if (o.where !== undefined && typeof o.where !== "string") {
        errors.push({ path: pointer(path, "where"), message: "a name of the queue" });
        return undefined;
      }
      const question =
        o.who !== undefined ? { who: o.who as number } : { where: o.where as string };
      return readStoried(line, question, path, errors);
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
        question = { where: o.where as string };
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
      if (!line.box.includes(UNTOLD)) {
        errors.push({
          path,
          message: `the row of options, holding "${UNTOLD}", the answer where two queues that fit the clues answer apart`,
        });
        return undefined;
      }
      return { queue, question, answer: { untold: told.solutions } };
    }
    if ("where" in question) {
      return { queue, question, answer: { told: told.value, steps: told.steps } };
    }
    const name = queue.names[told.value] as string;
    if (!line.box.includes(name)) {
      errors.push({
        path,
        message: "the row of options, holding the name the clues put on the place",
      });
      return undefined;
    }
    return { queue, question, answer: { told: name, steps: told.steps } };
  },

  meets(line: Line, goal: OrderOptions, state: State): boolean {
    const { queue, answer, story } = goal;
    // "It cannot be told" chosen is the learner's answer, whatever else the state holds.
    const chosen = chosenOf(line, state);
    if (chosen === UNTOLD || !("told" in answer)) return chosen === UNTOLD && !("told" in answer);
    // The operation change keeps the queue only where no "?" hides a name.
    if (story !== undefined && queue === undefined && Array.isArray(state.queue)) {
      // The queue the learner changed speaks for itself: it is the story's, or it is wrong.
      const now = queueIn(line, story.run, state);
      if (!same(now, story.start)) return same(now, story.end);
    }
    const filled = filledOf(line, state);
    if (queue?.asked.some((place) => filled.has(place))) {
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
    if (typeof answer.told === "string") return chosen === answer.told;
    const thing = chosen === null ? undefined : line.things.get(chosen);
    return thing !== undefined && "card" in thing && thing.card === answer.told;
  },

  asks(line: Line, goal: OrderOptions): Ask<State> {
    const { queue, answer, story } = goal;
    if ("untold" in answer) {
      const q = queue as Queue;
      return {
        key: "untold",
        witness: { rows: answer.untold.map((solution) => rowOfSolution(line, q, solution)) },
      };
    }
    const witness: Record<string, Json> = {};
    if (queue !== undefined) witness.steps = answer.steps.map((step) => stepJson(queue, step));
    if (story !== undefined) witness.story = [...story.rows];
    return typeof answer.told === "string"
      ? { key: "parts", parts: [`box-${answer.told}`], witness }
      : { key: "value", value: answer.told, witness };
  },
};
