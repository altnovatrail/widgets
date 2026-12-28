// The panel of two plans of bars, worked out with no DOM from the scene, the state and the width:
// each plan's line of words over its strip — a group for each who gets, solid as far as there are
// things, what is left over solid at the end, what is missing dashed —; a line through both strips
// where they end alike; the number asked; how many the strips are laid for, between the buttons of
// one fewer and one more; and the options. The strips stand to one scale from the start, that of the
// most who may get, so that nothing but the groups moves as the learner plays. With no one counted,
// on a scene that plays no group, each strip lays its first groups and its last with the middle left
// out: the two end alike, since the things are the same, and say nothing of how many get.
import { chosenIn } from "../../kinds/bars/choice.js";
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import {
  laidFor,
  maxWho,
  type Plan,
  type PlansMove,
  type PlansScene,
  type PlansState,
  thingsIn,
  untoldFirst,
  untoldLast,
  whoSupposed,
} from "../../kinds/bars/plans.js";
import { COUNT_PART, FEWER_PART, MORE_PART } from "../../kinds/bars/plansParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { usual } from "../cards/task.js";
import type { Box } from "../frame.js";
import { type LaidPill, pillsUnder } from "../panel.js";
import { askLine, counterLine, counterWidth, type LaidAsk, type LaidCounter } from "./counter.js";
import {
  type Line,
  lineIn,
  lineWidth,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { LEAST_FACE, PERCENT_SIZES } from "./percent.js";
import { planAsked, planTitle } from "./plansText.js";
import { LEAST } from "./strips.js";

/** The room between the first groups of a strip and its last, where no one is counted. */
const MIDDLE = 26;

/** A run of a strip with its number, where it fits. */
export interface LaidRun {
  readonly box: Box;
  readonly text: string | null;
  readonly size: number;
}

/** A group of a strip: by its place from the left, or null for one of the last, whose is not told. */
export interface LaidShare extends LaidRun {
  readonly n: number | null;
  /** The group whole, past what there is too. */
  readonly whole: Box;
}

/** A plan laid: its words, its groups, what is left over or missing. */
export interface LaidPlan {
  /** The place of the plan, from 1. */
  readonly at: number;
  readonly plan: Plan;
  readonly title: Line;
  readonly titleBox: Box;
  readonly shares: readonly LaidShare[];
  readonly over: (LaidRun & { readonly reach: Box }) | null;
  /** The strip as far as there are things, and all of it. */
  readonly there: Box;
  readonly box: Box;
  /** The middle left out where no one is counted: its first point and its last. */
  readonly gap: readonly [number, number] | null;
}

export interface PlansLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly plans: readonly [LaidPlan, LaidPlan];
  /** For how many the strips are laid; null where no one is counted. */
  readonly laid: number | null;
  /** How far apart the strips end, in things. */
  readonly apart: number;
  /** The strokes of the line through both ends, where they are one: two, where words stand between. */
  readonly even: {
    readonly x: number;
    readonly runs: readonly (readonly [number, number])[];
  } | null;
  /** Between the two ends, on a number supposed that does not fit, with how many things it is. */
  readonly broken: { readonly box: Box; readonly x: number; readonly y: number } | null;
  readonly asked: LaidAsk | null;
  readonly counter: LaidCounter | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** A number in a run in the type its width takes, none where that is too small to read. */
function runOf(box: Box, n: number, most: number): LaidRun {
  const text = String(n);
  const size = Math.min(most, (box.width - 3) / reckon(text));
  return size >= LEAST_FACE ? { box, text, size } : { box, text: null, size: 0 };
}

/** The groups of a plan from one to another, from a place on, solid up to an end. */
function sharesOf(
  { each }: Plan,
  { count, x, unit, end }: { count: number; x: number; unit: number; end: number },
  { y, height }: Pick<Box, "y" | "height">,
  face: number,
  name: (i: number) => number | null,
): LaidShare[] {
  const wide = each * unit;
  return Array.from({ length: count }, (_, i): LaidShare => {
    const whole = { x: x + i * wide, y, width: wide, height };
    const there = Math.max(0, Math.min(wide, end - whole.x));
    const cut = there < wide - 1e-6;
    const run = runOf({ ...whole, width: there }, each, face);
    return { ...run, ...(cut ? { text: null, size: 0 } : {}), n: name(i), whole };
  });
}

/** A strip for so many who get, or, with no one counted, its first groups and its last. */
function stripOf(
  plan: Plan,
  who: number | null,
  { x, unit, end }: { x: number; unit: number; end: number },
  high: Pick<Box, "y" | "height">,
  face: number,
): Omit<LaidPlan, "at" | "plan" | "title" | "titleBox"> {
  const { each, over } = plan;
  const wide = each * unit;
  let shares: LaidShare[];
  let gap: LaidPlan["gap"] = null;
  let ending = end;
  if (who === null) {
    const last = untoldLast(plan);
    const until = end + Math.max(0, -over * unit);
    const from = until - Math.max(0, over * unit) - last * wide;
    gap = [x + untoldFirst * wide, from];
    shares = [
      ...sharesOf(plan, { count: untoldFirst, x, unit, end }, high, face, (i) => i + 1),
      ...sharesOf(plan, { count: last, x: from, unit, end }, high, face, () => null),
    ];
  } else {
    ending = x + thingsIn(plan, who) * unit;
    shares = sharesOf(plan, { count: who, x, unit, end: ending }, high, face, (i) => i + 1);
  }
  const from = over > 0 ? ending - over * unit : ending;
  const run = { x: from, ...high, width: Math.abs(over) * unit };
  // A finger's width where the piece is narrower, over the bare ground at its right.
  const reach = { ...run, width: Math.max(LEAST, run.width) };
  return {
    shares,
    gap,
    over: over === 0 ? null : { ...runOf(run, Math.abs(over), face), reach },
    there: { x, ...high, width: ending - x },
    box: { x, ...high, width: Math.max(ending, from + run.width) - x },
  };
}

/** How many things wide the strips are, for the most who may get. */
const countedWide = ({ shares }: PlansScene): number =>
  Math.max(...shares.map(({ each, over }) => each * maxWho + Math.max(0, over)));

/** How many things wide the strips are with no one counted, past the most missing of either. */
const untoldWide = ({ shares }: PlansScene, short: number): number =>
  short +
  Math.max(...shares.map((plan) => (untoldFirst + untoldLast(plan)) * plan.each + plan.over));

/** The panel of a scene of two plans at a state, a width and a language. */
export function plansLayout(
  scene: PlansScene,
  state: PlansState,
  width: number,
  look: ModeLook,
): PlansLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const ends = { from: s.edge, to: width - s.edge };
  const supposed = whoSupposed(scene, state);
  const laid = supposed ?? (scene.groups ? laidFor(scene, state) : null);
  const { goal } = scene;
  const shown = (id: string) => !hidden.includes(id);
  const room = ends.to - ends.from;
  const counted = laid !== null;
  // With no one counted the strips end where the longest shortage leaves room past them.
  const short = Math.max(0, ...scene.shares.map(({ over }) => -over));
  const unit = counted ? room / countedWide(scene) : (room - MIDDLE) / untoldWide(scene, short);
  const end = ends.to - short * unit;

  let y = s.top;
  let foot = y;
  const things = scene.shares.map((plan) => (counted ? thingsIn(plan, laid) : 0));
  const apart = Math.abs((things[0] as number) - (things[1] as number));
  const plans = scene.shares.map((plan, i): LaidPlan => {
    if (i > 0) y += s.between;
    const middle = y + s.line.room / 2;
    const title = lineIn(planTitle(plan, lang), s.edge, middle, room, s.line.size);
    const titleBox = { x: s.edge, y, width: lineWidth(title), height: s.line.room };
    y += s.line.room;
    const strip = stripOf(plan, laid, { x: s.edge, unit, end }, { y, height: s.strip }, s.face);
    const { over } = strip;
    // A piece at the panel's end still has a finger's width.
    const reach = over && {
      ...over.reach,
      x: Math.min(over.reach.x, width - over.reach.width),
    };
    y += s.strip;
    foot = y;
    return {
      at: i + 1,
      plan,
      title,
      titleBox,
      ...strip,
      over: over && reach && { ...over, reach },
    };
  }) as unknown as [LaidPlan, LaidPlan];
  const [first, second] = plans;
  const [a, b] = plans.map(({ there }) => there.x + there.width) as [number, number];
  const top = first.there.y;
  const bottom = second.there.y + s.strip;
  const [from, to] = [top - 4, bottom + 4];
  const { title: words, titleBox, there: under } = second;
  const crossed = a < words.x + usual(words.text) * words.size + 6;
  const runs = crossed
    ? [[from, titleBox.y - 1] as const, [under.y - 1, to] as const]
    : [[from, to] as const];
  const even = apart === 0 ? { x: a, runs } : null;
  let broken: PlansLayout["broken"] = null;
  if (supposed !== null && apart > 0) {
    const [from, to] = [Math.min(a, b), Math.max(a, b)];
    const box = { x: from, y: top, width: to - from, height: bottom - top };
    // Between the strips, past the words of the second plan and what is missing of either.
    const past = Math.max(to, second.titleBox.x + second.titleBox.width) + s.line.number;
    broken = { box, x: Math.min(past, ends.to - s.line.number / 2), y: second.title.y };
  }

  let asked: LaidAsk | null = null;
  let counter: LaidCounter | null = null;
  // The "?" of how many get stands on the line of the count, where there is one.
  const together = goal === "who" && scene.groups;
  if (goal !== null && !together) {
    const text = planAsked(goal, scene, lang);
    y += 4;
    if (shown(ASKED_PART)) {
      asked = askLine(text, supposed, scene.answer, { x: s.edge, y, width: room }, s);
    }
    y += s.line.room;
    if (asked !== null) foot = y;
  }
  if (scene.groups) {
    y += s.card.above;
    const line = { from: ends.from, to: ends.to, y };
    if (together && shown(ASKED_PART)) {
      const own = {
        x: s.edge,
        y: y + (s.card.height - s.line.room) / 2,
        width: room - counterWidth(s) - s.card.gap,
      };
      asked = askLine(planAsked("who", scene, lang), supposed, scene.answer, own, s);
    }
    const laidNow = laid as number;
    // A tap plays on from the learner's own count, whatever is supposed.
    const own = laidFor(scene, state);
    counter = counterLine(
      asked !== null && together ? null : planAsked("who", scene, lang),
      laidNow,
      line,
      {
        ids: [FEWER_PART, COUNT_PART, MORE_PART],
        spent: [own <= scene.least, own >= maxWho],
        shown: (id) => shown(id) && (id === COUNT_PART || !hosted),
      },
      s,
    );
    y += s.card.height;
    if (counter.steps.length > 0 || counter.count !== null || (together && asked !== null))
      foot = y;
  }
  const noOption = hiddenOptions(scene, hidden);
  const options = pillsUnder(
    scene.options,
    width,
    s.edge,
    y,
    s.pill,
    (option) => !noOption.has(optionPart(option.id)),
  ).laid;
  return {
    width,
    height: Math.max(foot, ...options.map(({ box }) => box.y + box.height)) + s.top,
    device: on,
    plans,
    laid,
    apart,
    even,
    broken,
    asked,
    counter,
    options,
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const plansTargets = (l: PlansLayout): ModeTarget<PlansMove>[] => [
  ...(l.counter?.steps ?? []).map(({ id, box, by }) => ({ id, box, move: { group: by } })),
  ...pillTargets(l.options),
];
