// What the solver's answer lays on a line of gears, worked out with no DOM from the scene's goal of
// gears, read off the scene with no search as the goal's key is: the way each gear turns, going out
// from the driver along the chain, laid on its hub where the gear does not show that way marked
// already; each gear the goal asks — those that turn like the one named — framed, whole where its
// way is marked already, and numbered in turn where the goal asks how many; and the way of the
// panel that answers, framed in its cell. The drawing lays them in the solver's green.
import { opposite, turnsOf, type Way } from "../../kinds/line/gears.js";
import type { Scene } from "../../kinds/line/kind.js";
import type { Line, State } from "../../kinds/line/line.js";
import { type GearsOptions, marksOf } from "../../kinds/line/turn.js";
import { cellCentre } from "./box.js";
import { WAY } from "./gears.js";
import { beside, type Layout, type Point, roundedBox } from "./layout.js";
import { indexOf } from "./picture.js";
import { ANSWER_OUT } from "./rule.js";
import { pathOff, standsClear } from "./showing.js";

/**
 * The goal of gears of a scene, whose answer the showing lays; or why there is none to show: the
 * scene has no goal, or its goal asks nothing of gears.
 */
export function gearsGoal(scene: Scene): GearsOptions | "no-goal" | "no-rule" {
  if (scene.goal === null) return "no-goal";
  return scene.goal.goal.name === "gears" ? (scene.goal.options as GearsOptions) : "no-rule";
}

/** The answer of a goal of gears at a state. */
export interface ChainAnswer {
  /** The way each gear turns, by its place, where the gear does not show it marked already. */
  readonly ways: ReadonlyMap<number, Way>;
  /** The gears the goal asks, each right where its way is marked already. */
  readonly frames: readonly { readonly place: number; readonly right: boolean }[];
  /** The way of the panel that answers the goal of a gear's way, where the scene tells it. */
  readonly panel?: Way;
  /** The gears a count counts, in order along the line. */
  readonly counted: readonly number[];
}

/**
 * The answer of a goal of gears at a state. Where the scene does not tell the driver's way, the way
 * the learner marked on it stands for it on the hubs, since either way acts the chain out; with
 * none marked, only the gears that nothing turns have a way to lay. The panel frames a turning
 * gear's way only where the scene tells the driver's.
 */
export function chainAnswer(line: Line, goal: GearsOptions, state: State): ChainAnswer {
  const gears = line.gears;
  if (gears === null) return { ways: new Map(), frames: [], counted: [] };
  const marks = marksOf(line, state);
  const marked = marks.get(gears.driver);
  const driver = gears.way ?? (marked === undefined || marked === "still" ? null : marked);
  const turns = turnsOf(line, gears);
  const wayOf = (t: number | undefined): Way | undefined =>
    t === 0
      ? "still"
      : driver === null || t === undefined
        ? undefined
        : t === 1
          ? driver
          : opposite(driver);
  const ways = new Map<number, Way>();
  for (const [place, t] of turns) {
    const way = wayOf(t);
    if (way !== undefined && marks.get(place) !== way) ways.set(place, way);
  }
  if ("way" in goal) {
    // The panel frames a way only where the statement tells it: a mark on an untold driver lays
    // the chain acted out, never the key, which stays untold.
    const t = turns.get(goal.way);
    const panel = gears.way === null && t !== 0 ? undefined : wayOf(t);
    return { ways, frames: [], counted: [], ...(panel === undefined ? {} : { panel }) };
  }
  const like = turns.get(goal.like);
  const places = [...turns].flatMap(([place, t]) =>
    place !== goal.like && t === like ? [place] : [],
  );
  return {
    ways,
    frames: places.map((place) => ({
      place,
      right: marks.has(place) && marks.get(place) === wayOf(like),
    })),
    counted: goal.count ? places : [],
  };
}

/** What the answer of a goal of gears lays on the stage, beside the ways on the hubs. */
export interface ChainLaid {
  /** A ring round each gear the goal asks, just past its teeth, whole where right. */
  readonly frames: readonly { readonly at: Point; readonly r: number; readonly right: boolean }[];
  /** The frame round the sign of the panel's way that answers, as an SVG path's data. */
  readonly panel?: string;
  /** The numbers of the gears counted, where a path's numbers lie. */
  readonly numbers: readonly { readonly at: Point; readonly text: string }[];
}

/**
 * How far the answer's ring lies past a gear's teeth: clear of the tips, whose own edge would hide
 * it on a gear of a light colour, as far out as a supposition's ring, which a scene with a goal
 * never lays.
 */
export const CHAIN_OUT = 3;

/**
 * Where the answer of a goal of gears lies on the stage: a ring `CHAIN_OUT` past the teeth of each
 * gear asked; a frame round the answering way's sign in its cell, as round a thing among the options;
 * and a count's numbers where a path's lie, one that would overlap a number kept — a path's laid
 * already — left out.
 */
export function chainLaid(
  line: Line,
  l: Layout,
  answer: ChainAnswer,
  kept: readonly { readonly at: Point; readonly text: string }[] = [],
): ChainLaid {
  const gear = l.gear;
  if (gear === undefined) return { frames: [], numbers: [] };
  const frames = answer.frames.flatMap(({ place, right }) => {
    const spot = l.spots[indexOf(line, place)];
    return spot === undefined ? [] : [{ at: spot.at, r: gear.outer + CHAIN_OUT, right }];
  });
  const cell =
    answer.panel === undefined ? undefined : l.ways?.cells[l.ways.ways.indexOf(answer.panel)];
  const numbers: { at: Point; text: string }[] = [];
  answer.counted.forEach((place, i) => {
    const spot = l.spots[indexOf(line, place)];
    if (spot === undefined) return;
    const number = { at: beside(spot, -pathOff(l)), text: String(i + 1) };
    if (standsClear([...kept, ...numbers], number.at, number.text)) numbers.push(number);
  });
  if (cell === undefined) return { frames, numbers };
  const at = cellCentre(cell);
  const half = WAY.sign / 2 + ANSWER_OUT;
  const panel = roundedBox(
    { x: at.x - half, y: at.y - half, width: 2 * half, height: 2 * half },
    4,
  );
  return { frames, panel, numbers };
}
