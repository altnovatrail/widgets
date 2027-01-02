// What a state of a river with its stream lays on the panel, worked out with no DOM over its layout:
// the switch of the two views, the stream's pace, the banks with their tufts and the water with its
// ripples, the bridge, what floats and the boats, a point where each was every step, the flag where
// they meet with the metres from the bridge, and the minutes out, back and in all; every part with
// its label and what it shows; and what a tap on a button does. From the bank all is carried along
// and the bank stands; from the water the bank goes by and what floats stands. At a moment of a
// motion the river stands between two minutes, or between the two views.
import { chosenOf, type State } from "../../kinds/moves/kind.js";
import {
  BRIDGE,
  MINUTE,
  optionPart,
  rowerPart,
  type StreamNumber,
  streamNumbers,
  streamTold,
} from "../../kinds/moves/parts.js";
import type { StreamScene } from "../../kinds/moves/scene.js";
import { carried, rowed, split, type ViewFrom, views } from "../../kinds/moves/stream.js";
import { stepFrom, streamAt } from "../../kinds/moves/streamKind.js";
import { foundOf } from "../../kinds/moves/streamScene.js";
import type { Box } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { circle, rect } from "../line/shapes.js";
import { type Aimed, cursorSaid } from "../panel.js";
import { aboutBox, atLeast } from "./foot.js";
import {
  ASKED,
  arrow,
  buttonItems,
  gapArrow,
  type Item,
  type Over,
  optionItems,
  roomed,
  type Told,
} from "./items.js";
import { type Layout, SIZES } from "./layout.js";
import { motionOf } from "./moment.js";
import { type Act, answerState, type Of, type OwnPanel, wentOn } from "./ownPanel.js";
import type { LaidStream, StreamSizes } from "./streamLayout.js";
import { crossingFigures, floatsAt, rippleFigures, tuftFigures } from "./streamPictures.js";
import { boatSaid, floatsSaid, streamSaid } from "./streamText.js";
import { said } from "./text.js";
import { flagFigures } from "./trainPictures.js";

type View = Of<StreamScene>;

/** How long a minute of the river and the change of the view take. */
export const STREAM_MS = 300;
export const VIEW_MS = 900;

const VIEW = "view";
const FLOATS = "floats";

const laidOn = (l: Layout): LaidStream | null => (l.own?.mode === "stream" ? l.own : null);

const otherView = (now: ViewFrom): ViewFrom => (now === "bank" ? "water" : "bank");

/** The minute and the view the picture stands at: the state's, or the one the answer comes to. */
function standsAt(scene: StreamScene, state: State, over: Pick<Over, "showing">) {
  const now = streamAt(scene, answerState(over) ?? state);
  const found = over.showing?.answer != null && scene.goal?.asks !== "seen";
  return found ? { ...now, minute: scene.meeting } : now;
}

/** The river at a moment: the minute, and how far the look has gone over from the bank to the water. */
interface Seeing {
  readonly minute: number;
  readonly share: number;
}

function seeing(scene: StreamScene, state: State, over: Pick<Over, "showing" | "moment">): Seeing {
  const [minute, share] = over.moment?.at ?? [];
  if (minute !== undefined && share !== undefined) return { minute, share };
  const now = standsAt(scene, state, over);
  return { minute: now.minute, share: now.view === "water" ? 1 : 0 };
}

/** Where a place of the bank is laid, in metres from the bridge. */
const bankX = (l: LaidStream, { stream }: StreamScene, at: Seeing, place: number): number =>
  l.start + l.scale * (place - at.share * carried(stream, at.minute));

/** Where a place of the water is laid, as it was at a minute. */
const waterX = (
  l: LaidStream,
  { stream }: StreamScene,
  at: Seeing,
  place: number,
  minute = at.minute,
): number => l.start + l.scale * (place + (1 - at.share) * carried(stream, minute));

/** The square of a picture on its lane about a middle. */
const onLane = (lane: Box, x: number, side: number): Box => ({
  x: x - side / 2,
  y: lane.y + (lane.height - side) / 2,
  width: side,
  height: side,
});

/** The minutes a point is left at: each step's, and the turn's. */
const steps = ({ step, stream }: StreamScene, minute: number): readonly number[] =>
  Array.from({ length: Math.floor(minute) + 1 }, (_, at) => at).filter(
    (at) => at % step === 0 || at === stream.turns,
  );

/** Whether a number is a question mark: hidden, or the one the goal asks until the answer is shown. */
const asks = ({ goal }: StreamScene, of: StreamNumber, over: Over): boolean =>
  over.hidden.has(of) ||
  ((of === "pace" || of === "metres") &&
    goal?.asks === "finds" &&
    goal.of === of &&
    over.showing?.answer == null);

/** The numbers the panel writes, each as it writes it. */
function numbersSaid(
  scene: StreamScene,
  state: State,
  over: Over,
): Readonly<Record<StreamNumber, string>> {
  const w = streamSaid(over.lang);
  const { minute } = standsAt(scene, state, over);
  const [out, back] = split(scene.stream.turns, minute);
  const all = {
    pace: scene.stream.pace,
    metres: foundOf(scene, "metres"),
    out,
    back,
    all: minute,
  };
  const write = (of: StreamNumber) => w[of](asks(scene, of, over) ? ASKED : all[of]);
  return {
    pace: write("pace"),
    metres: write("metres"),
    out: write("out"),
    back: write("back"),
    all: write("all"),
  };
}

/** The look of a number: asked, in green where the answer writes it, or plain. */
function lookOf(scene: StreamScene, of: StreamNumber, over: Over): string {
  if (asks(scene, of, over)) return "caption asked";
  const { goal } = scene;
  const answers =
    over.showing?.answer != null &&
    ((goal?.asks === "finds" && goal.of === of) || (goal?.asks === "meet" && of === "all"));
  return answers ? "caption answer" : "caption";
}

/** The room of each of the minutes told, side by side in their line. */
function minuteBoxes(scene: StreamScene, l: LaidStream): ReadonlyMap<StreamNumber, Box> {
  const told = streamTold(scene).filter((of) => of !== "pace" && of !== "metres");
  const wide = l.minutes.width / told.length;
  return new Map(
    told.map((of, i) => [of, { ...l.minutes, x: l.minutes.x + i * wide, width: wide }]),
  );
}

/** The room of the metres, about the middle of the way from the bridge. */
function metresBox(scene: StreamScene, l: LaidStream, at: Seeing, text: string, size: number): Box {
  const line = l.metres as Box;
  const [from, to] = [bankX(l, scene, at, 0), bankX(l, scene, at, foundOf(scene, "metres"))];
  return aboutBox({ ...line, y: line.y + 6, height: line.height - 6 }, size, text, (from + to) / 2);
}

/**
 * The switch of the two views, the one the river is seen from on its ground; where no tap changes
 * it, that one's name alone.
 */
function viewItems(l: LaidStream, now: ViewFrom, size: number, over: Over): Item[] {
  if (l.views === null) return [];
  const w = streamSaid(over.lang);
  const strip = l.views;
  const { x, y, width, height } = strip;
  const half = (view: ViewFrom): Box => ({
    ...strip,
    x: x + (views.indexOf(view) * width) / 2,
    width: width / 2,
  });
  const name = roomed("view-on", l.switches ? half(now) : strip, size, w.views[now]);
  if (!l.switches) return [name];
  const on = half(now);
  return [
    rect("button", x, y, width, height, height / 2),
    rect("button button-on", on.x + 3, y + 3, on.width - 6, height - 6, height / 2 - 3),
    name,
    roomed("button-face", half(otherView(now)), size, w.views[otherView(now)]),
  ];
}

/** The banks, the water and the bridge, all that stands still where the river does not. */
function groundItems(scene: StreamScene, l: LaidStream, at: Seeing, s: StreamSizes): Item[] {
  const apart = s.mover * 1.5;
  const bank = bankX(l, scene, at, 0) - l.start;
  const water = waterX(l, scene, at, 0) - l.start;
  return [
    ...l.banks.flatMap((box) => [
      rect("bank", box.x, box.y, box.width, box.height, 3),
      ...tuftFigures(box, apart, bank),
    ]),
    rect("river", l.water.x, l.water.y, l.water.width, l.water.height, 0),
    ...rippleFigures(l.water, apart, water),
    ...(scene.floats === null
      ? []
      : crossingFigures(bankX(l, scene, at, 0), l.water, s.bank, s.mover * 0.4)),
  ];
}

/** What floats and the boats, each with its points and a boat with the arrow of where it rows. */
function aboutItems(scene: StreamScene, l: LaidStream, at: Seeing, s: StreamSizes): Item[] {
  const { stream, floats } = scene;
  const point = (lane: Box, place: (minute: number) => number): Item[] =>
    steps(scene, at.minute).map((minute) =>
      circle(
        "step afloat",
        waterX(l, scene, at, place(minute), minute),
        lane.y + lane.height / 2,
        2.5,
      ),
    );
  const items: Item[] = [];
  if (floats !== null && l.floats !== null) {
    items.push(...point(l.floats, () => 0));
    items.push(floatsAt(onLane(l.floats, waterX(l, scene, at, 0), s.mover * 0.8), floats));
  }
  stream.boats.forEach((boat, i) => {
    const lane = l.boats[i] as Box;
    const x = waterX(l, scene, at, rowed(boat, stream.turns, at.minute));
    const turned = stream.turns !== null && at.minute >= stream.turns;
    const up = (boat.goes === "up") !== turned;
    const beside = (up ? -1 : 1) * (s.mover + s.arrow) * 0.5;
    items.push(...point(lane, (minute) => rowed(boat, stream.turns, minute)));
    items.push({ look: "thing", box: onLane(lane, x, s.mover), figures: PICTURES[boat.picture] });
    const course = arrow(x + beside, lane.y + lane.height * 0.62, s.arrow, up);
    items.push({ ...course, look: "sign-arrow afloat" });
    if (boat.name !== null) {
      const over = { ...lane, x: x - s.mover, y: lane.y - s.name + 2, width: 2 * s.mover };
      items.push(roomed("boat-name", { ...over, height: s.name }, s.size, boat.name));
    }
  });
  return items;
}

/** The flag where they meet and the metres to it from the bridge. */
function meetingItems(
  scene: StreamScene,
  l: LaidStream,
  at: Seeing,
  s: StreamSizes,
  said: string,
  look: string,
): Item[] {
  if (l.metres === null) return [];
  const [from, to] = [bankX(l, scene, at, 0), bankX(l, scene, at, foundOf(scene, "metres"))];
  const [, lower] = l.banks;
  const side = s.bank * 1.1;
  const flag = { x: to, y: lower.y - side, width: side, height: side + lower.height };
  return [
    ...flagFigures(to, flag).map((drawn) => ({ ...drawn, look: `${drawn.look} afloat` })),
    gapArrow(from, to, l.metres.y + 3, 4),
    roomed(look, metresBox(scene, l, at, said, s.numberSize), s.numberSize, said),
  ];
}

/** How many minutes the button runs: those to the turn or to the meeting where they are fewer. */
const runs = (scene: StreamScene, minute: number): number => stepFrom(scene, minute) || scene.step;

function itemsOn(seen: View, l: Layout, over: Over): Item[] {
  const laid = laidOn(l);
  if (laid === null) return [];
  const { scene, state } = seen;
  const sizes = SIZES[l.device];
  const s = sizes.stream;
  const at = seeing(scene, state, over);
  const now = standsAt(scene, state, over);
  const texts = numbersSaid(scene, state, over);
  const look = (of: StreamNumber) => lookOf(scene, of, over);
  const minutes = [...minuteBoxes(scene, laid)].map(([of, box]) =>
    roomed(look(of), { ...box, x: box.x + 2, width: box.width - 4 }, s.size, texts[of]),
  );
  const face = streamSaid(over.lang).button(runs(scene, now.minute));
  return [
    ...viewItems(laid, now.view, s.size, over),
    ...(laid.pace === null ? [] : [roomed(look("pace"), laid.pace, s.size, texts.pace)]),
    ...groundItems(scene, laid, at, s),
    ...meetingItems(scene, laid, at, s, texts.metres, look("metres")),
    ...aboutItems(scene, laid, at, s),
    ...minutes,
    ...(laid.button === null ? [] : buttonItems(laid.button, sizes.road.buttonSize, face)),
    ...optionItems(laid.options, chosenOf(scene, state)),
  ];
}

/** What the numbers are, for a screen reader. */
function numberLabels(over: Over): Readonly<Record<StreamNumber, string>> {
  const w = streamSaid(over.lang);
  const { paceSaid: pace, metresSaid: metres, minutesSaid: minutes } = w;
  return { pace, metres, out: minutes, back: minutes, all: minutes };
}

function partsOn(seen: View, l: Layout, over: Over): ReadonlyMap<string, Told> {
  const laid = laidOn(l);
  const parts = new Map<string, Told>();
  if (laid === null) return parts;
  const { scene, state } = seen;
  const { stream, floats } = scene;
  const s = SIZES[l.device].stream;
  const w = streamSaid(over.lang);
  const at = seeing(scene, state, { showing: over.showing });
  const now = standsAt(scene, state, over);
  const set = (id: string, label: string, look: string, box: Box | null): void => {
    if (box !== null) parts.set(id, { label, look, box });
  };
  if (floats !== null && laid.floats !== null) {
    const x = bankX(laid, scene, at, 0);
    set(BRIDGE, w.bridge, "", atLeast({ ...laid.water, x, width: 0 }));
    const box = onLane(laid.floats, waterX(laid, scene, at, 0), s.mover);
    set(FLOATS, floatsSaid(floats, over.lang), "", box);
  }
  stream.boats.forEach((boat, i) => {
    const x = waterX(laid, scene, at, rowed(boat, stream.turns, now.minute));
    const turned = stream.turns !== null && now.minute >= stream.turns;
    const course = (boat.goes === "up") !== turned ? w.upstream : w.downstream;
    set(rowerPart(boat.id), boatSaid(boat, over.lang), course, {
      ...onLane(laid.boats[i] as Box, x, s.mover),
    });
  });
  const texts = numbersSaid(scene, state, over);
  const labels = numberLabels(over);
  const minutes = minuteBoxes(scene, laid);
  for (const of of streamNumbers) {
    const line =
      laid.metres === null ? null : metresBox(scene, laid, at, texts.metres, s.numberSize);
    const cell = of === "pace" ? laid.pace : minutes.get(of);
    const own = cell && aboutBox(cell, s.size, texts[of], cell.x + cell.width / 2);
    const look = asks(scene, of, over) ? "" : texts[of];
    set(of, labels[of], look, (of === "metres" ? line : own) ?? null);
  }
  for (const { option, box } of laid.options) {
    const chosen = option.number === chosenOf(scene, state) ? said(over.lang).chosen : "";
    set(optionPart(option.number), option.label, chosen, box);
  }
  set(MINUTE, w.button(runs(scene, now.minute)), "", laid.button);
  if (scene.moves.includes(VIEW)) set(VIEW, w.view, w.views[now.view], laid.views);
  return parts;
}

export const streamPanel: OwnPanel<StreamScene> = {
  items: itemsOn,
  parts: partsOn,

  targets(_seen, l) {
    const laid = laidOn(l);
    if (laid === null) return [];
    const aimed = (id: string, box: Box | null): Aimed[] => (box === null ? [] : [{ id, box }]);
    return [
      ...aimed(VIEW, laid.switches ? laid.views : null),
      ...aimed(MINUTE, laid.button),
      ...laid.options.map(({ option, box }) => ({ id: optionPart(option.number), box })),
    ];
  },

  act({ scene, state }, part): Act {
    const n = scene.box?.find((number) => optionPart(number) === part);
    if (n !== undefined) return { move: { choose: n } };
    const now = streamAt(scene, state);
    if (part === VIEW) return { move: { view: otherView(now.view) } };
    return { move: { minute: runs(scene, now.minute) } };
  },

  moved(_seen, move) {
    if ("choose" in move) return [optionPart(move.choose)];
    return "view" in move ? [VIEW] : [MINUTE];
  },

  // Where the button is not laid the minutes it adds to are ringed.
  rung: (move) => ("minute" in move ? ["all"] : []),

  answered({ scene }, _l, over) {
    const { goal } = scene;
    if (goal === null || over.showing?.answer == null) return [];
    if (goal.asks === "finds") return [goal.of];
    return [goal.asks === "meet" ? "all" : VIEW];
  },

  motion(scene, before, after) {
    if (!wentOn(before, after)) return undefined;
    const [from, to] = [streamAt(scene, before.state), streamAt(scene, after.state)];
    const look = (view: ViewFrom): number => (view === "water" ? 1 : 0);
    if (from.minute === to.minute) {
      const path = [from, to].map(({ minute, view }) => [minute, look(view)]);
      return from.view === to.view ? undefined : motionOf(path, null, VIEW_MS);
    }
    const path = Array.from({ length: to.minute - from.minute + 1 }, (_, i) => [
      from.minute + i,
      look(to.view),
    ]);
    return motionOf(path, null, STREAM_MS);
  },

  label(scene, lang) {
    const w = streamSaid(lang);
    return scene.box === null ? w.panel : w.riddle;
  },

  words: (scene, lang) => (scene.moves.includes("minute") ? [streamSaid(lang).met] : []),

  refused: (_scene, reason, lang) => (reason === "met" ? streamSaid(lang).met : ""),

  told(_seen, _l, move, parts) {
    const ids = {
      view: [VIEW],
      minute: ["out", "back", "all"],
      choose: "choose" in move ? [optionPart(move.choose)] : [],
    };
    const of = "view" in move ? ids.view : "minute" in move ? ids.minute : ids.choose;
    const words = of.map((id) => cursorSaid(parts.find((part) => part.id === id)));
    return { words: words.filter((text) => text !== "").join(". "), seen: false };
  },

  buttons: ({ moves }) => [
    ...(moves.includes("view") ? [VIEW] : []),
    ...(moves.includes("minute") ? [MINUTE] : []),
  ],
  plays: ({ moves }) => moves.length > 0,
};
