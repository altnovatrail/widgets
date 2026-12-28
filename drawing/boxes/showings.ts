// The solver's showings on the panel of boxes, worked out with no DOM from the scene as the kind
// reads it and the bag's line, which the bag's game gives. The worst luck: from the table as it
// stands, the balls the bag would give before what the goal wants is sure laid faded in their
// boxes, past the balls out, and the slot of the ball that then must help ringed. The answer: the
// same, every ball of the handful numbered from 1 in a green badge — the balls out first, box by
// box, then those the bag would give, the one that must help last —, its slot ringed and the
// option of the number ringed. Where the bag can keep what is wanted away to the last ball, every
// ball left laid faded and the box that stays short ringed. The parts laid under a showing say it.

import { bagLine } from "../../kinds/boxes/bag.js";
import { holds, outOf, type Scene, type State } from "../../kinds/boxes/kind.js";
import { heapPart } from "../../kinds/boxes/parts.js";
import {
  type BallName,
  ballName,
  boxPart,
  optionPart,
  placePart,
  type Want,
} from "../../kinds/boxes/scene.js";
import { BADGE, badgeOf, cornered } from "../badge.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { LaidBox, Layout } from "./layout.js";
import { ballAt } from "./pictures.js";
import { type Language, shownLook } from "./text.js";

/**
 * What the tutor shows, by the slots of the boxes: the slots laid faded, in the order the bag gives
 * their balls; the slots numbered from 1, in their order; and the parts ringed — a slot, a box, an
 * option.
 */
export interface Showing {
  readonly faded: readonly string[];
  readonly numbered: readonly string[];
  readonly framed: readonly string[];
  /** What each box holds, of things shared out and of heaps, the things past the state's faded. */
  readonly heaps?: readonly number[];
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = { faded: [], numbered: [], framed: [] };

/** A slot of a box of balls, counted from 1 at the left. */
const slotOf = (ball: BallName, place: number): string => placePart(boxPart(ball), place);

/** The slots the balls of a line fill, past those out, in its order. */
function slotsOf(line: readonly BallName[], out: ReadonlyMap<BallName, number>): string[] {
  const filled = new Map(out);
  return line.map((ball) => {
    const n = (filled.get(ball) ?? 0) + 1;
    filled.set(ball, n);
    return slotOf(ball, n);
  });
}

/** Every ball still in the bag, colour by colour in the scene's order. */
const everyLeft = (scene: Scene, out: ReadonlyMap<BallName, number>): BallName[] =>
  scene.balls.flatMap((ball) => {
    const name = ballName(ball);
    return Array.from({ length: ball.count - (out.get(name) ?? 0) }, () => name);
  });

/** The slots the balls out fill, box by box in the scene's order, each from the left. */
const onTable = (scene: Scene, out: ReadonlyMap<BallName, number>): string[] =>
  scene.balls
    .map(ballName)
    .flatMap((name) => Array.from({ length: out.get(name) ?? 0 }, (_, i) => slotOf(name, i + 1)));

/**
 * The boxes that stay short of what is wanted with every ball out: of k of any one colour, every
 * box; of a pair, the boxes of the colour it may be of; else the boxes of each part of the wish that
 * asks more balls of its colour than the bag has.
 */
function shortBoxes(scene: Scene, want: Want): string[] {
  const inBag = (color: string): number =>
    scene.balls.reduce((sum, ball) => sum + (ball.color === color ? ball.count : 0), 0);
  const short = (color: string): boolean => {
    if ("pair" in want) return want.pair === null || want.pair === color;
    const parts = "all" in want ? want.all : [want];
    return parts.some(({ k, of }) => (of === null || of === color) && inBag(color) < k);
  };
  return scene.balls.filter(({ color }) => short(color)).map((ball) => boxPart(ballName(ball)));
}

/**
 * The ball on a table that holds what is wanted which made it hold: the first of the balls, in the
 * scene's order, without whose last ball out the table would lack it, by the slot of that ball;
 * none where the table holds it with a ball of every colour to spare.
 */
function helperOn(
  scene: Scene,
  want: Want,
  out: ReadonlyMap<BallName, number>,
): string | undefined {
  const helps = (name: BallName): boolean => {
    const n = out.get(name) ?? 0;
    return n > 0 && !holds(want, new Map(out).set(name, n - 1));
  };
  const helper = scene.balls.map(ballName).find(helps);
  return helper === undefined ? undefined : slotOf(helper, out.get(helper) as number);
}

/** The option a number names, by its ID, where the scene lays one. */
const optionOf = (scene: Scene, n: number): string[] =>
  scene.options?.some((option) => option.id === String(n)) === true ? [optionPart(String(n))] : [];

/**
 * The table at a state and the colours the bag gives from it until it holds what is wanted, or
 * "unreachable"; refused with no goal, `no-goal`.
 */
function lineAt(
  scene: Scene,
  state: State,
):
  | {
      readonly want: Want;
      readonly out: ReadonlyMap<BallName, number>;
      readonly line: readonly BallName[] | "unreachable";
    }
  | string {
  const out = outOf(scene, state);
  const line = scene.goal === null ? null : bagLine(scene, out);
  if (scene.goal === null || line === null) return "no-goal";
  return { want: scene.goal.want, out, line };
}

/**
 * The worst luck from the table at a state: the balls the bag would give before what is wanted is
 * sure laid faded in their boxes, the slot of the last, which must help, ringed; where the bag can
 * keep it away to the last ball, every ball left faded and the box that stays short ringed. Refused
 * with no goal, `no-goal`; where the table holds what is wanted already, `no-answer`.
 */
export function unluckyShown(scene: Scene, state: State): Showing | string {
  const at = lineAt(scene, state);
  if (typeof at === "string") return at;
  const { want, out, line } = at;
  if (line === "unreachable") {
    return {
      ...NOTHING,
      faded: slotsOf(everyLeft(scene, out), out),
      framed: shortBoxes(scene, want),
    };
  }
  if (line.length === 0) return "no-answer";
  const faded = slotsOf(line, out);
  return { ...NOTHING, faded, framed: faded.slice(-1) };
}

/**
 * The answer at a state: the worst luck laid as `unluckyShown` lays it, every ball of the handful
 * numbered from 1 — the balls out box by box, then those the bag would give, the one that must help
 * last, on the table too once it holds what is wanted —, its slot ringed and the option of the
 * number: of `sure` the count, of `unlucky` one less. Where the bag can keep what is wanted away to
 * the last ball, every ball numbered, the box that stays short ringed and, of `unlucky`, the option
 * of every ball. Refused with no goal, `no-goal`; where the table holds a handful the worst luck
 * does not reach — a lucky ball, balls past the one that helped, or as many balls held with one
 * to spare of every colour —, `other-handful`.
 */
export function answerShown(scene: Scene, state: State): Showing | string {
  const at = lineAt(scene, state);
  if (typeof at === "string") return at;
  const { want, out, line } = at;
  const table = onTable(scene, out);
  const unlucky = scene.goal?.asks === "unlucky";
  if (line === "unreachable") {
    const faded = slotsOf(everyLeft(scene, out), out);
    const numbered = [...table, ...faded];
    const option = unlucky ? optionOf(scene, numbered.length) : [];
    return { faded, numbered, framed: [...shortBoxes(scene, want), ...option] };
  }
  const key = bagLine(scene, new Map());
  if (!Array.isArray(key) || table.length + line.length !== key.length) return "other-handful";
  const faded = slotsOf(line, out);
  const helper = faded.at(-1) ?? helperOn(scene, want, out);
  if (helper === undefined) return "other-handful";
  const numbered = [...table.filter((id) => id !== helper), ...faded.slice(0, -1), helper];
  const option = optionOf(scene, numbered.length - (unlucky ? 1 : 0));
  return { faded, numbered, framed: [helper, ...option] };
}

/** The members of two lists, each once, in the order they first come. */
const both = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];

/**
 * Two showings of one version together: every slot faded and every part ringed once, and the
 * later's numbers where it lays them.
 */
export const joined = (before: Showing, showing: Showing): Showing => {
  const heaps = showing.heaps ?? before.heaps;
  return {
    faded: both(before.faded, showing.faded),
    numbered: showing.numbered.length > 0 ? showing.numbered : before.numbered,
    framed: both(before.framed, showing.framed),
    ...(heaps === undefined ? {} : { heaps }),
  };
};

/** Each slot of the layout by its part, with its place and the box it is in. */
const slotsIn = (l: Layout): Map<string, { readonly box: Box; readonly of: LaidBox }> =>
  new Map(
    l.boxes.flatMap((of) =>
      of.slots.map((box, k) => [slotOf(of.name, k + 1), { box, of }] as const),
    ),
  );

/**
 * What a showing lays over the state's figures: a ball of its colour faded in each slot it fades,
 * over the ring of an empty slot; a green badge with each number across the top right corner of
 * its slot, so the ball's mark stays in sight. The parts it rings are the panel's marks.
 */
export function shownLaid(l: Layout, showing: Showing): { figures: Drawn[]; stamps: Stamp[] } {
  const slots = slotsIn(l);
  const stamps = showing.faded.flatMap((id): Stamp[] => {
    const slot = slots.get(id);
    return slot === undefined
      ? []
      : [{ ...ballAt(slot.box, slot.of.color, slot.of.letter), look: "thing faded" }];
  });
  const size = BADGE[l.device];
  const figures = showing.numbered.flatMap((id, i): Drawn[] => {
    const slot = slots.get(id);
    return slot === undefined ? [] : badgeOf(cornered(slot.box, size), i + 1, size);
  });
  return { figures, stamps };
}

/** The parts with what a showing says of each, after what the state says. */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing,
  lang: Language,
): StagePart[] {
  const faded = new Set(showing.faded);
  const number = new Map(showing.numbered.map((id, i) => [id, i + 1] as const));
  const framed = new Set(showing.framed);
  const holds = new Map((showing.heaps ?? []).map((n, i) => [heapPart(i + 1), n] as const));
  return parts.map((part) => {
    const said = shownLook(
      {
        comes: faded.has(part.id),
        number: number.get(part.id),
        holds: holds.get(part.id),
        answer: framed.has(part.id),
      },
      lang,
    );
    if (said === "") return part;
    return { ...part, look: part.look === "" ? said : `${part.look}, ${said}` };
  });
}
