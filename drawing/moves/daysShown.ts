// What a state of two days lays on the panel, worked out with no DOM over its layout: the road of a
// usual day with the car at its far end, and under it the road today with the car and the one on
// foot where they meet, the clock over them, the piece the car did not drive dashed, there and back,
// with its minutes, and how much sooner they were home; every part with its label and what it shows;
// and what a tap on a button does. A number is a question mark where a step hides it or where the
// scene does not tell it and nobody plays to find it. At a moment of a motion the two stand between
// two places.
import { timeWritten } from "../../kinds/moves/clock.js";
import { metAt, soonerAt, walkedAt } from "../../kinds/moves/days.js";
import { meetOf } from "../../kinds/moves/daysKind.js";
import { chosenOf, type State } from "../../kinds/moves/kind.js";
import { optionPart } from "../../kinds/moves/parts.js";
import type { DaysScene } from "../../kinds/moves/scene.js";
import type { Box } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { type Aimed, cursorSaid } from "../panel.js";
import type { DaysSizes, LaidDay, LaidDays } from "./daysLayout.js";
import { roadAt } from "./daysLayout.js";
import { schoolAt } from "./daysPictures.js";
import { daysSaid } from "./daysText.js";
import { aboutBox, aside, atLeast, sideBox } from "./foot.js";
import {
  ASKED,
  buttonItems,
  type Item,
  type Over,
  optionItems,
  roomed,
  type Told,
} from "./items.js";
import { type Layout, SIZES } from "./layout.js";
import { motionOf } from "./moment.js";
import { type Act, type Of, type OwnPanel, wentOn } from "./ownPanel.js";
import { moverAt } from "./pictures.js";
import { said } from "./text.js";

type View = Of<DaysScene>;

/** How long the place they meet takes to move a tap's minute or more. */
export const MEET_MS = 300;

const MEETING = "meeting";
const FARTHER = "farther";
const NEARER = "nearer";

const laidOn = (l: Layout): LaidDays | null => (l.own?.mode === "days" ? l.own : null);

type Number = "sooner" | "clock" | "short";

/** Whether a number is a question mark: hidden, or not told where nobody plays to find it. */
function asks(
  { answer, box, days, goal, meet }: DaysScene,
  of: Number,
  { hidden, showing }: Pick<Over, "hidden" | "showing">,
): boolean {
  if (hidden.has(of)) return true;
  if (meet || showing?.answer != null || (goal === null && box === null)) return false;
  if (of === "sooner") return days.sooner === null;
  return of === "clock" || answer !== null;
}

/** Where they meet as the picture stands, or a part of a minute while it moves. */
function meetNow(scene: DaysScene, state: State, over: Pick<Over, "moment" | "showing">): number {
  if (over.showing?.answer != null) return scene.answer ?? meetOf(scene, state);
  return over.moment?.at[0] ?? meetOf(scene, state);
}

/** What the panel writes of a meeting, in whole minutes however far the picture has moved. */
function told(scene: DaysScene, state: State, over: Over) {
  const w = daysSaid(over.lang);
  const meet = Math.round(
    over.showing?.answer == null ? meetOf(scene, state) : meetNow(scene, state, over),
  );
  const { days, goal } = scene;
  const by = soonerAt(days, meet);
  const number = (of: Number, n: number): string => w.minutes(asks(scene, of, over) ? ASKED : n);
  const at = metAt(days, meet);
  const won = over.showing?.answer != null && goal?.asks === "won";
  const same = by === 0 && !asks(scene, "sooner", over);
  const home = by < 0 ? w.later : w.sooner;
  return {
    meet,
    sooner: same ? w.same : home(number("sooner", Math.abs(by))),
    clock: asks(scene, "clock", over) || at === null ? ASKED : timeWritten(at),
    short: won ? `${meet} + ${meet} = ${w.minutes(2 * meet)}` : number("short", meet),
  };
}

/** The look of a number: asked, in green where the answer writes it, or plain. */
function lookOf(scene: DaysScene, of: Number, over: Over): string {
  if (asks(scene, of, over)) return "caption asked";
  const goals = { sooner: [], clock: ["clock"], short: ["meet", "won"] }[of] as readonly string[];
  const answers = over.showing?.answer != null && goals.includes(scene.goal?.asks ?? "");
  return answers ? "caption answer" : "caption";
}

/** A road's two lines, there and back, each with its arrow, driven from the home to a place. */
function roadItems(day: LaidDay, from: number, to: number, head: number): Item[] {
  const line = (y: number): Drawn => rect("road", from, y - 1, to - from, 2, 1);
  const middle = (from + to) / 2;
  const room = to - from > 3 * head;
  return [
    line(day.there),
    line(day.back),
    ...(room
      ? [
          path("road-way", tip(middle, day.there, head / 2)),
          path("road-way", tip(middle, day.back, -head / 2)),
        ]
      : []),
  ];
}

/** The head of an arrow at a point of a line, to the right or, below nought, to the left. */
const tip = (x: number, y: number, by: number): string =>
  `M${x - by} ${y - Math.abs(by)} L${x} ${y} L${x - by} ${y + Math.abs(by)}`;

/** The two ends of a road: the home and the school. */
const endItems = (day: LaidDay): Item[] => [
  { look: "thing", box: day.home, figures: PICTURES.house },
  schoolAt(day.school),
];

/** The boxes of the car and of the one on foot where they meet, over the way there. */
function meetingBoxes(l: LaidDays, x: number, day: LaidDay, s: DaysSizes) {
  const y = day.there - s.mover;
  const box = (at: number): Box => ({ x: at, y, width: s.mover, height: s.mover });
  // The car's nose and the one on foot stand at the place itself.
  return { car: box(Math.max(l.usual.home.x, x - s.mover)), walker: box(x) };
}

/** The box of the numbers of the meeting: the clock over it and the minutes under what is left. */
function numberBoxes(l: LaidDays, x: number, s: DaysSizes, said: ReturnType<typeof told>) {
  const middle = Math.max(x, l.from + s.mover / 2);
  const sooner = sideBox(l.under, s.size, said.sooner, "left");
  // Far from the school the undriven piece reaches over the words at the left: its minutes keep
  // clear of them.
  const after = sooner.x + sooner.width + s.numberSize / 2;
  const rest: Box = { ...l.under, x: after, width: l.under.x + l.under.width - after };
  return {
    clock: l.clock && aboutBox(l.clock, s.numberSize, said.clock, middle),
    short: aboutBox(rest, s.numberSize, said.short, (x + l.to) / 2),
    sooner,
  };
}

/** The words over today's road: when the car set out, and when the one it met did or how long it took. */
function todaySaid(scene: DaysScene, state: State, over: Over) {
  const w = daysSaid(over.lang);
  const { days, goal } = scene;
  const late = days.late === 0 ? null : w.minutes(days.late);
  const meet = meetNow(scene, state, over);
  const shows = over.showing?.answer != null && goal?.asks === "foot";
  const foot = shows ? walkedAt(days, meet) : null;
  const walks = days.walks === null ? null : w.walks(timeWritten(days.walks));
  return {
    today: w.today(late),
    walks: foot === null ? walks : w.foot(w.minutes(foot)),
    answers: foot !== null,
  };
}

/** The buttons that move the place, an arrow on each. */
const arrowButtons = (l: LaidDays, size: number): Item[] =>
  (["farther", "nearer"] as const).flatMap((side) => {
    const box = l[side];
    return box === null ? [] : buttonItems(box, size, side === "farther" ? "←" : "→");
  });

function itemsOn(seen: View, l: Layout, over: Over): Item[] {
  const laid = laidOn(l);
  if (laid === null) return [];
  const { scene, state } = seen;
  const { days, car, walker, ends } = scene;
  const s = SIZES[l.device].days;
  const w = daysSaid(over.lang);
  const meet = meetNow(scene, state, over);
  const x = roadAt(laid, days, days.way - meet);
  const numbers = told(scene, state, over);
  const boxes = numberBoxes(laid, x, s, numbers);
  const words = todaySaid(scene, state, over);
  const two = meetingBoxes(laid, x, laid.today, s);
  const there = meetingBoxes(laid, laid.to, laid.usual, s);
  const left = ([laid.today.there, laid.today.back] as const).map((y) =>
    path("undriven", `M${x} ${y} L${laid.to} ${y}`),
  );
  return [
    aside("caption", laid.usual.words, s.size, w.usual, "left"),
    ...(days.usual === null
      ? []
      : [aside("caption", laid.usual.words, s.numberSize, timeWritten(days.usual), "right")]),
    ...roadItems(laid.usual, laid.from, laid.to, s.lanes),
    ...endItems(laid.usual),
    moverAt(there.car, car, "right"),
    ...laid.ends.map((box, i) =>
      aside("end-name", box, s.size, ends[i] as string, i === 0 ? "left" : "right"),
    ),
    aside("caption", laid.today.words, s.size, words.today, "left"),
    ...(words.walks === null
      ? []
      : [
          aside(
            words.answers ? "caption answer" : "caption",
            laid.today.words,
            s.size,
            words.walks,
            "right",
          ),
        ]),
    ...roadItems(laid.today, laid.from, x, s.lanes),
    ...(meet > 0 ? left : []),
    ...endItems(laid.today),
    ...(boxes.clock === null
      ? []
      : [roomed(lookOf(scene, "clock", over), boxes.clock, s.numberSize, numbers.clock)]),
    moverAt(two.car, car, "right"),
    ...(walker === null ? [] : [moverAt(two.walker, walker, "left")]),
    roomed(lookOf(scene, "sooner", over), boxes.sooner, s.size, numbers.sooner),
    ...(meet > 0
      ? [roomed(lookOf(scene, "short", over), boxes.short, s.numberSize, numbers.short)]
      : []),
    ...arrowButtons(laid, SIZES[l.device].road.gapSize * 1.2),
    ...optionItems(laid.options, chosenOf(scene, state)),
  ];
}

function partsOn(seen: View, l: Layout, over: Over): ReadonlyMap<string, Told> {
  const laid = laidOn(l);
  const parts = new Map<string, Told>();
  if (laid === null) return parts;
  const { scene, state } = seen;
  const { days } = scene;
  const s = SIZES[l.device].days;
  const w = daysSaid(over.lang);
  const x = roadAt(laid, days, days.way - meetNow(scene, state, { showing: over.showing }));
  const numbers = told(scene, state, over);
  const boxes = numberBoxes(laid, x, s, numbers);
  const words = todaySaid(scene, state, over);
  const two = meetingBoxes(laid, x, laid.today, s);
  const row = laid.today.box;
  const number = (of: Number, text: string): string => (asks(scene, of, over) ? "" : text);
  const set = (id: string, label: string, look: string, box: Box | null): void => {
    if (box !== null) parts.set(id, { label, look, box });
  };
  set("usual", w.usual, days.usual === null ? "" : timeWritten(days.usual), laid.usual.box);
  set("today", w.today(null), [words.today, words.walks ?? ""].join(", "), row);
  set("home", scene.ends[0] ?? w.home, "", laid.today.home);
  set("school", scene.ends[1] ?? w.school, "", laid.today.school);
  set("car", w.car, "", two.car);
  if (scene.walker !== null) set("walker", w.walker, words.walks ?? "", two.walker);
  set(MEETING, w.meeting, number("clock", boxes.clock === null ? "" : numbers.clock), {
    ...atLeast({ ...row, x, width: 0 }),
  });
  const short = number("short", numbers.short);
  set("undriven", w.undriven, short, atLeast({ ...row, x, width: laid.to - x }));
  set("sooner", w.won, number("sooner", numbers.sooner), boxes.sooner);
  set("clock", w.clock, number("clock", numbers.clock), boxes.clock);
  set("short", w.undriven, short, atLeast(boxes.short));
  for (const { option, box } of laid.options) {
    const chosen = option.number === chosenOf(scene, state) ? said(over.lang).chosen : "";
    set(optionPart(option.number), option.label, chosen, box);
  }
  set(FARTHER, w.left, "", laid.farther);
  set(NEARER, w.right, "", laid.nearer);
  return parts;
}

export const daysPanel: OwnPanel<DaysScene> = {
  items: itemsOn,
  parts: partsOn,

  targets(_seen, l) {
    const laid = laidOn(l);
    if (laid === null) return [];
    const aimed = (id: string, box: Box | null): Aimed[] => (box === null ? [] : [{ id, box }]);
    return [
      ...aimed(FARTHER, laid.farther),
      ...aimed(NEARER, laid.nearer),
      ...laid.options.map(({ option, box }) => ({ id: optionPart(option.number), box })),
    ];
  },

  act({ scene, state }, part, _chosen, lang): Act {
    const n = scene.box?.find((number) => optionPart(number) === part);
    if (n !== undefined) return { move: { choose: n } };
    const now = meetOf(scene, state);
    if (part === NEARER && now === 0) {
      return { choose: undefined, says: daysSaid(lang).farthest };
    }
    return { move: { meet: part === FARTHER ? now + 1 : now - 1 } };
  },

  moved({ scene, state }, move) {
    if ("choose" in move) return [optionPart(move.choose)];
    if (!("meet" in move)) return [];
    return [move.meet > meetOf(scene, state) ? FARTHER : NEARER];
  },

  // Where the buttons are not laid the place itself is ringed.
  rung: () => [MEETING],

  answered({ scene }, _l, over) {
    const { goal } = scene;
    if (goal === null || over.showing?.answer == null) return [];
    return { meet: ["short"], clock: ["clock"], foot: ["walker"], won: ["short"] }[goal.asks];
  },

  motion(scene, before, after) {
    if (!wentOn(before, after)) return undefined;
    const [from, to] = [meetOf(scene, before.state), meetOf(scene, after.state)];
    return from === to ? undefined : motionOf([[from], [to]], null, MEET_MS);
  },

  label(scene, lang) {
    const w = daysSaid(lang);
    return scene.box === null ? w.panel : w.riddle;
  },

  words(scene, lang) {
    const w = daysSaid(lang);
    if (!scene.meet) return [];
    return [w.roadEnds, w.farthest, ...(scene.days.walks === null ? [] : [w.notOut])];
  },

  refused(_scene, reason, lang) {
    const w = daysSaid(lang);
    return { "road-ends": w.roadEnds, "not-out": w.notOut }[reason] ?? "";
  },

  told(_seen, _l, move, parts) {
    const ids = "choose" in move ? [optionPart(move.choose)] : ["sooner", MEETING];
    const words = ids.map((id) => cursorSaid(parts.find((part) => part.id === id)));
    return { words: words.filter((text) => text !== "").join(". "), seen: false };
  },

  buttons: ({ meet }) => (meet ? [FARTHER, NEARER] : []),
  plays: ({ meet }) => meet,
};
