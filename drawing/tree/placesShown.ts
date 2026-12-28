// What a state of places lays on the panel of tree, worked out with no DOM over its layout: the
// choices of every place that stands open, one the places before took struck through; the choice
// the branch takes at each place with the next open ringed, the branch drawn from it to each choice
// of the next, and a tuft of three short lines under every other choice, whose branches are alike;
// the count at the right of a place once the next is open, "× 4"; a place still to open as an empty
// dashed row; the button; and the orders of one set, in one frame or each in its own, with the
// numbers a fork's option makes of them. And the solver's showings: the count of every place in
// green, and the working of the answer at the foot; the parts, with what each shows; and the taps.

import { type Claim, claimed, OPEN, SAME, SET } from "../../kinds/tree/choices.js";
import {
  allOpen,
  type ChoicesScene,
  claimOf,
  isFramed,
  openOf,
} from "../../kinds/tree/choicesPlay.js";
import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import { buttonOf, ordersLaid } from "../../kinds/tree/parts.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { chosenFigures, lineFigure, optionParts, optionTaps } from "./board.js";
import { boardWords, choiceLabel, placeLabel, saidOf } from "./boardText.js";
import { type LaidPick, type LaidPlace, PLACE_SIZES, type PlacesLayout } from "./placesLayout.js";
import type { Language } from "./text.js";

type Places = Scene & ChoicesScene;

/** The numbers of the choices, place by place, put together by a sign: "5 × 4 × 3". */
const joinedBy = (scene: Places, sign: string): string =>
  scene.choices.places.map((place) => place.count).join(` ${sign} `);

/** The working of a claim: "5 + 4 + 3 = 12", "5 × 4 × 3 = 60", "60 ÷ 6 = 10". */
export function claimLine(scene: Places, claim: Claim): string {
  const { choices } = scene;
  const total = claimed(choices, claim);
  if (claim === "sets") return `${choices.ends} ÷ ${choices.orders} = ${total}`;
  return `${joinedBy(scene, claim === "added" ? "+" : "×")} = ${total}`;
}

/** The working of the goal's number; null for a goal no number answers. */
export function answerLine(scene: Places): string | null {
  const { goal, choices } = scene;
  if (goal?.choices === "orders") {
    const down = choices.places.map((_, i) => choices.places.length - i);
    return `${down.join(" × ")} = ${choices.orders}`;
  }
  if (goal?.choices === "ends" || (goal?.choices === "count" && choices.ways === "lists")) {
    return claimLine(scene, "ends");
  }
  return goal?.choices === "count"
    ? `${joinedBy(scene, "×")} ÷ ${choices.orders} = ${claimed(choices, "sets")}`
    : null;
}

/** The middle of a box across. */
const middle = (box: Box): number => box.x + box.width / 2;

/** A pick's foot and head, where the branches meet it. */
const footOf = ({ stamp: { box } }: LaidPick, row: Box): number =>
  Math.min(row.y + row.height, box.y + box.height) + 3;

/** The branch from the choice taken at a place to each choice left at the next. */
function fanOf(from: LaidPlace, to: LaidPlace): Drawn[] {
  const taken = from.picks[from.place.takes] as LaidPick;
  const x = middle(taken.box);
  const y = footOf(taken, from.box);
  return to.picks
    .filter((_, i) => !to.place.gone.includes(i))
    .map((pick) => path("branch", `M${x} ${y}L${middle(pick.box)} ${to.box.y - 2}`));
}

/** The tuft under each choice of a place that the branch does not take: its branches go on alike. */
function tuftsOf({ picks, place, box }: LaidPlace, long: number): Drawn[] {
  return picks
    .filter((_, i) => i !== place.takes && !place.gone.includes(i))
    .map((pick) => {
      const x = middle(pick.box);
      const y = footOf(pick, box);
      const lines = [-0.6, 0, 0.6].map((lean) => `M${x} ${y}L${x + lean * long} ${y + long}`);
      return path("branch tuft", lines.join(""));
    });
}

/** The count at a place's right: the first alone, each after it by its sign. */
const countFigure = (l: PlacesLayout, laid: LaidPlace, look: string): Drawn[] => {
  const text = laid.n === 1 ? String(laid.place.count) : `× ${laid.place.count}`;
  const at = laid.count;
  const size = PLACE_SIZES[l.device].countType;
  return [words(look, middle(at), at.y + at.height / 2, size, text)];
};

/** A label from its left end, which the look sets, on a halo of the stage over the branches. */
const labelFigure = ({ label }: LaidPlace): Drawn[] =>
  label === null ? [] : [words("place-label", label.x, label.y, label.size, label.text)];

/** The width a figure of the panel keeps to where it is a place's label, which a wide face may pass. */
export const labelRoom = (l: PlacesLayout, drawn: Drawn): number | null =>
  drawn.el === "text" && drawn.look === "place-label"
    ? (l.places.find(({ label }) => label?.y === drawn.y)?.label?.room ?? null)
    : null;

/** What a state lays over the layout. */
export function placesFigures(
  l: PlacesLayout,
  scene: Places,
  state: State,
  lang: Language,
): { figures: Drawn[]; stamps: Stamp[] } {
  const open = openOf(scene, state);
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const { gap } = PLACE_SIZES[l.device];
  for (const [i, laid] of l.places.entries()) {
    const { box, picks, place } = laid;
    if (i >= open) {
      figures.push(rect("place-closed", box.x, box.y, box.width, box.height, 8));
      figures.push(...labelFigure(laid));
      continue;
    }
    const next = i + 1 < open ? l.places[i + 1] : undefined;
    if (next !== undefined) {
      figures.push(...fanOf(laid, next), ...tuftsOf(laid, gap * 0.3));
      const { box: b } = (picks[place.takes] as LaidPick).stamp;
      const high = Math.min(b.height, box.height);
      const y = b.y + (b.height - high) / 2;
      figures.push(rect("place-taken", b.x - 2, y - 2, b.width + 4, high + 4, 7));
      if (scene.open) figures.push(...countFigure(l, laid, "place-count"));
    }
    figures.push(...labelFigure(laid));
    picks.forEach(({ stamp }, k) => {
      const gone = place.gone.includes(k);
      stamps.push(gone ? { ...stamp, look: "thing faded" } : stamp);
    });
    for (const k of place.gone) {
      const { box: b } = (picks[k] as LaidPick).stamp;
      const [top, foot] = [Math.max(b.y, box.y), Math.min(b.y + b.height, box.y + box.height)];
      figures.push(path("place-gone", `M${b.x} ${foot}L${b.x + b.width} ${top}`));
    }
  }
  const button = buttonOf(scene, state);
  if (l.button !== null && button !== null) {
    const w = boardWords(lang);
    const quiet = button === OPEN && allOpen(scene, state) ? " quiet" : "";
    const { x, y, width, height } = l.button;
    const framed = isFramed(scene, state) ? w.unframe : w.same;
    const text = button === OPEN ? w.open : framed;
    figures.push(
      rect(`button${quiet}`, x, y, width, height, height / 2),
      words(
        `button-face${quiet}`,
        x + width / 2,
        y + height / 2,
        PLACE_SIZES[l.device].button.size,
        text,
      ),
    );
  }
  const claim = claimOf(scene, state);
  if (claim !== null && l.claim !== null) {
    figures.push(lineFigure("claim", l.claim, claimLine(scene, claim), l.device));
  }
  if (l.set !== null && ordersLaid(scene, state)) {
    const { box: b, orders } = l.set;
    if (claim === "ends") {
      figures.push(
        ...orders.map(({ box: o }) => rect("set-frame", o.x, o.y, o.width, o.height, 8)),
      );
    } else figures.push(rect("set-frame", b.x, b.y, b.width, b.height, 12));
    stamps.push(...orders.flatMap((order) => order.stamps));
  }
  figures.push(...chosenFigures(l, scene, state));
  return { figures, stamps };
}

/** Every part the panel reports at a state, in the keys' order, as the kind gives them. */
export function placesPartsOf(
  l: PlacesLayout,
  scene: Places,
  state: State,
  lang: Language,
): StagePart[] {
  const w = boardWords(lang);
  const open = openOf(scene, state);
  const button = buttonOf(scene, state);
  const claim = claimOf(scene, state);
  const name = (choice: string) => choiceLabel(scene.things, choice, lang);
  return [
    ...l.places.flatMap(({ id, n, place, box, picks }, i): StagePart[] => {
      const on = i + 1 < open;
      const look =
        i < open ? saidOf(on && `${w.choices}: ${place.count}`, on && w.alike) : w.closed;
      const laid = i < open ? picks : [];
      return [
        { id, label: placeLabel(n, place.label, lang), look, box },
        ...laid.map((pick, k) => ({
          id: pick.id,
          label: name(pick.choice),
          look: saidOf(place.gone.includes(k) && w.gone, on && k === place.takes && w.taken),
          box: pick.box,
        })),
      ];
    }),
    ...(l.button === null || button === null
      ? []
      : [
          {
            id: button,
            label: button === OPEN ? w.open : isFramed(scene, state) ? w.unframe : w.same,
            look: "",
            box: l.button,
          },
        ]),
    ...(l.set === null || !ordersLaid(scene, state)
      ? []
      : [
          { id: SET, label: w.set, look: claim === "ends" ? w.apart : w.framed, box: l.set.box },
          ...l.set.orders.map((order, i) => ({
            id: order.id,
            label: `${w.order} ${i + 1}`,
            look: order.choices.map(name).join(", "),
            box: order.box,
          })),
        ]),
    ...optionParts(l, scene, state, lang),
  ];
}

/** The taps of a state: the button, but for one with no place left to open, and the options. */
export function placesTaps(
  l: PlacesLayout,
  scene: Places,
  state: State,
): { id: string; box: Box; move: Move }[] {
  const button = buttonOf(scene, state);
  const idle = button === null || (button === OPEN && allOpen(scene, state));
  const move: Move = button === SAME ? { same: true } : { open: true };
  return [
    ...(l.button === null || idle ? [] : [{ id: button, box: l.button, move }]),
    ...optionTaps(l, scene),
  ];
}

/** The count of every place, in green, where the solver shows the ways. */
export const countsShown = (l: PlacesLayout): Drawn[] =>
  l.places.flatMap((laid) => countFigure(l, laid, "place-count shown"));
