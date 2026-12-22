// What the solver's showings of a queue lay, worked out with no DOM from the goal a queue's clues or
// story answer, as the scene's reading found it: the answer — the queue the clues decide, or the
// story makes, faded on its places — the queue before it on the "?" a learner fills —, and the
// answer framed in the row of options; where the clues leave it
// open, the first queue of the two that answer apart, each place where the second differs ringed,
// and the option "It cannot be told" framed —; and a step of the derivation the key's witness
// holds — the name framed in the box, crossed faded on each place it lost, its places left ringed,
// and what the bar says of why.
import { constraintsLimit, derive, type Problem, type Step } from "../../cores/constraints.js";
import { GIVEN, ONE_EACH } from "../../kinds/line/clues.js";
import type { Scene } from "../../kinds/line/kind.js";
import type { Line } from "../../kinds/line/line.js";
import type { OrderOptions } from "../../kinds/line/order.js";
import type { Queue } from "../../kinds/line/queue.js";
import { UNTOLD } from "../../kinds/line/things.js";
import { thingCentre } from "./box.js";
import { placeRingAt, type Ring } from "./clear.js";
import { type Box, type Layout, nameOf, type Point, roundedBox } from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { ANSWER_OUT } from "./rule.js";
import type { Reason, Told } from "./showing.js";
import { BREAK_OUT, type Faded, faded, groundOf } from "./suppose.js";

/**
 * The goal of a queue of a scene, whose answer and steps the showings lay; or why there is none:
 * the scene has no goal, or its goal asks no queue.
 */
export function orderGoal(scene: Scene): OrderOptions | "no-goal" | "no-rule" {
  if (scene.goal === null) return "no-goal";
  return scene.goal.goal.name === "order" ? (scene.goal.options as OrderOptions) : "no-rule";
}

/** The things of the row of options that answer a told answer: the name, or the cards of the place's number. */
export function boxOf(line: Line, told: string | number): readonly string[] {
  return line.box.filter((id) => {
    if (typeof told === "string") return id === told;
    const thing = line.things.get(id);
    return thing !== undefined && "card" in thing && thing.card === told;
  });
}

/**
 * The answer of a queue's goal: on `untold` the first queue of the two that answer apart on the
 * "?", each place where the second differs ringed, and the option framed; where the line tells a
 * story on "?", the queue the clues decide before it on the "?", as the learner fills them; where
 * it tells one on a queue the scene gives, the queue it makes on the queue's places, a place it
 * leaves empty laid bare; else the
 * names the clues decide on their "?" — every name where they decide the whole queue, those whose
 * place every queue that fits agrees on where they decide the answer alone —, and the answer of
 * the box framed.
 */
export function queueAnswer(line: Line, goal: OrderOptions): Told {
  const { answer, story } = goal;
  const queue = goal.queue as Queue;
  if ("untold" in answer) {
    const [first, second] = answer.untold;
    const nameOn = (solution: readonly number[], place: number) =>
      queue.names[solution.indexOf(place)] ?? null;
    return {
      laid: queue.asked.map((place) => ({ place, name: nameOn(first, place), crossed: false })),
      box: [UNTOLD],
      rings: queue.places.filter((place) => nameOn(first, place) !== nameOn(second, place)),
    };
  }
  const box = boxOf(line, answer.told);
  if (story !== undefined && goal.queue !== undefined) {
    // The "?" are filled with the queue before its story, which the clues decide whole and the
    // goal holds a learner's fills to; the story is played on it in the statement's words.
    const { front } = story.run;
    return {
      laid: queue.asked.map((place) => ({
        place,
        name: story.start[place - front] ?? null,
        crossed: false,
      })),
      box,
      rings: [],
    };
  }
  if (story !== undefined) {
    const { front, room } = story.run;
    return {
      laid: Array.from({ length: room }, (_, i) => ({
        place: front + i,
        name: story.end[i] ?? null,
        crossed: false,
      })),
      box,
      rings: [],
    };
  }
  const domains = decidedBy(queue.problem, answer.steps);
  return {
    laid: queue.names
      .flatMap((name, i) => {
        const places = domains[i];
        return queue.given[i] === undefined && places?.length === 1
          ? [{ place: places[0] as number, name, crossed: false }]
          : [];
      })
      .sort((a, b) => a.place - b.place),
    box,
    rings: [],
  };
}

/**
 * The values the clues leave each variable of a problem whose answer is told, its witness the
 * steps: the derivation goes on past the step that fixes the answer, as far as the clues decide,
 * so it tells apart a variable the clues give one value from one two solutions give apart. Past
 * the limit of work, the values the witness's steps leave each variable stand for it, a try's own
 * steps aside.
 */
export function decidedBy(
  problem: Problem,
  steps: readonly Step[],
  workLimit = constraintsLimit,
): readonly (readonly number[])[] {
  const derived = derive(problem, workLimit);
  if (!("undecided" in derived)) return derived.domains;
  const domains: (readonly number[])[] = [...problem.domains];
  for (const step of steps) domains[step.variable] = step.left;
  return domains;
}

/** The variable a try leaves with no value: that of its last step that leaves one none. */
export function strandedBy(steps: readonly Step[]): number | undefined {
  for (const step of [...steps].reverse()) {
    if ("tried" in step) {
      const inner = strandedBy(step.tried);
      if (inner !== undefined) return inner;
    } else if (step.left.length === 0) return step.variable;
  }
  return undefined;
}

/**
 * Why a step takes values, each once in the order it names them: a clue of the statement by its
 * place among them, from 1, the constraints given by the clue each stands for.
 */
export function reasonsOf(
  by: readonly number[],
  constraints: readonly string[],
  clues: readonly { readonly id: string }[],
): readonly Reason[] {
  const ids = [...new Set(by.map((index) => constraints[index] as string))];
  return ids.map((id) =>
    id === GIVEN || id === ONE_EACH ? id : clues.findIndex((clue) => clue.id === id) + 1,
  );
}

/**
 * Step n, from 1, of the derivation the key's witness holds: the name crossed faded on each place
 * it lost, the places left ringed, its thing framed in the box where the box holds it; and why — the
 * clues by their places in the statement's order, never their words, or a try and the name it
 * leaves with no place. A try is one step, as the witness has it. No step where the answer has no
 * derivation — untold, whose witness is two queues, or a story on a queue the scene lays —, or
 * none numbered n.
 */
export function queueStep(
  line: Line,
  goal: OrderOptions,
  n: number,
): Told | "no-steps" | "no-step" {
  const { answer, queue } = goal;
  if (!("told" in answer) || queue === undefined || answer.steps.length === 0) return "no-steps";
  const step = answer.steps[n - 1];
  if (step === undefined) return "no-step";
  const name = queue.names[step.variable] as string;
  const stranded = "tried" in step ? strandedBy(step.tried) : undefined;
  const stuck = stranded === undefined ? undefined : queue.names[stranded];
  return {
    laid: step.lost.map((place) => ({ place, name, crossed: true })),
    box: line.box.includes(name) ? [name] : [],
    rings: [...step.left],
    step:
      "by" in step
        ? { n, by: reasonsOf(step.by, queue.clues, line.clues) }
        : { n, stuck: nameOf(line.things.get(stuck ?? name)) ?? stuck ?? name },
  };
}

/** What a showing of a queue lays on the stage. */
export interface ToldLaid {
  /** Each name laid faded, with the strokes of its cross where it is crossed. */
  readonly names: readonly (Faded & { readonly cross: readonly (readonly [Point, Point])[] })[];
  /** The grounds of the places a queue shown leaves empty, which hide what they hold. */
  readonly bare: readonly Box[];
  /** The frames round the things among the options, the option's cell framed whole. */
  readonly frames: readonly string[];
  /** The rings round the places it names. */
  readonly rings: readonly Ring[];
}

/** How far a cross's strokes reach from a thing's middle, as a share of its side. */
const CROSS = 0.38;

/**
 * Where a showing of a queue lies on the stage, at the state laid: a name not crossed is left off a
 * place that holds it already, and a bare place off one that holds nothing.
 */
export function toldLaid(shown: Picture, l: Layout, told: Told): ToldLaid {
  const line = shown.line;
  const held = (place: number) => shown.held?.[indexOf(line, place)] ?? null;
  const names: ToldLaid["names"][number][] = [];
  const bare: Box[] = [];
  for (const { place, name, crossed } of told.laid) {
    if (!crossed && held(place) === name) continue;
    if (name === null) {
      const spot = l.spots[indexOf(line, place)];
      if (spot !== undefined) bare.push(groundOf(l, spot.at, l.names !== undefined));
      continue;
    }
    const laid = faded(shown, l, place, name);
    if (laid === undefined) continue;
    const d = laid.side * CROSS;
    const { x, y } = laid.at;
    const cross = crossed
      ? ([
          [
            { x: x - d, y: y - d },
            { x: x + d, y: y + d },
          ],
          [
            { x: x - d, y: y + d },
            { x: x + d, y: y - d },
          ],
        ] as const)
      : [];
    names.push({ ...laid, cross });
  }
  const rings = told.rings.flatMap((place) => {
    const spot = l.spots[indexOf(line, place)];
    return spot === undefined ? [] : [placeRingAt(l, spot.at, l.thing / 2 + BREAK_OUT)];
  });
  return { names, bare, frames: boxFrames(shown, l, told.box), rings };
}

/** The frames round things among the options, by their IDs, the option "It cannot be told" framed whole. */
export function boxFrames(shown: Picture, l: Layout, box: readonly string[]): readonly string[] {
  return box.flatMap((id) => {
    const index = shown.box.indexOf(id);
    const cell = l.box?.cells[index];
    if (l.box === undefined || cell === undefined) return [];
    if (id === UNTOLD) {
      return [
        roundedBox(
          {
            x: cell.x - ANSWER_OUT,
            y: cell.y - ANSWER_OUT,
            width: cell.width + 2 * ANSWER_OUT,
            height: cell.height + 2 * ANSWER_OUT,
          },
          8,
        ),
      ];
    }
    const at = thingCentre(l.box, index);
    const half = l.box.size / 2 + ANSWER_OUT;
    return [roundedBox({ x: at.x - half, y: at.y - half, width: 2 * half, height: 2 * half }, 4)];
  });
}
