// The panel of digits laid in the places of a date or a time, worked out with no DOM: the cards,
// the two pairs of places with a name over each, the button that writes what stands into the list,
// what is wrong with an order a fork's option lays, and the list, every entry in a place of its own.

import { KEEP_PART, keptPart, LIST_PART } from "../../kinds/cards/modeForms.js";
import {
  givenSlots,
  guessOf,
  listOf,
  markOf,
  openSlots,
  type PlacesScene,
  type PlacesState,
  pairsIn,
  pairsOf,
  slotsIn,
  standsOf,
  trayOf,
  wrongOf,
} from "../../kinds/cards/places.js";
import { cardParts, pairPart } from "../../kinds/cards/placesParts.js";
import { type Fitted, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import {
  across,
  button,
  buttonWidth,
  type CardLook,
  card,
  type Entry,
  entry,
  face,
  fitting,
  inset,
  MODE,
  type ModeLaid,
  type ModeLook,
  type ModeNow,
  type ModePanel,
  type ModeTarget,
  part,
  place,
  row,
  sheet,
} from "./modePanel.js";
import { type Device, device } from "./picture.js";

/** The room of the mark between two pairs, and the entries of a line of the list, by the device. */
const MARK: Readonly<Record<Device, number>> = { phone: 14, ipad: 30 };
const LINE: Readonly<Record<Device, number>> = { phone: 4, ipad: 6 };
/** The fewest lines the list keeps, so that its room tells no count. */
const LINES = 3;

interface PlacesLayout {
  readonly on: Device;
  readonly cards: readonly Box[];
  readonly names: readonly Box[];
  readonly slots: ReadonlyMap<string, Box>;
  readonly mark: Box;
  readonly keep: Box | null;
  /** What is wrong with a guess. */
  readonly line: Box | null;
  readonly list: {
    readonly words: Box;
    readonly ground: Box;
    readonly entries: readonly Entry[];
  } | null;
  readonly height: number;
}

function layout(scene: PlacesScene, width: number, look: ModeLook): PlacesLayout {
  const on = device(width);
  const m = MODE[on];
  const room = across(width, m);
  const shown = scene.keeps && !look.hidden.includes(LIST_PART);
  const box = { width: m.card.width, height: m.card.height };
  let y = m.edge;
  const cards = row(scene.digits.length, box, m.gap * 2, room, y);
  y += m.card.height + m.row;
  const names = y;
  y += m.words + m.gap;
  const wide = shown ? buttonWidth(look.says.keep, m) : 0;
  const beside = shown ? wide + m.gap * 2 : 0;
  const mark = MARK[on];
  const slot = Math.min(m.card.width, (room.width - beside - mark - 2 * m.gap) / 4);
  const two = 2 * slot + m.gap;
  const left = room.x + (room.width - beside - 2 * two - mark) / 2;
  const at = [left, left + two + mark];
  const slots = new Map(
    pairsOf[scene.of].flatMap((pair, i) =>
      slotsIn(pair).map(
        (id, k) =>
          [
            id,
            { x: (at[i] as number) + k * (slot + m.gap), y, width: slot, height: m.card.height },
          ] as const,
      ),
    ),
  );
  const keep = {
    x: left + 2 * two + mark + m.gap * 2,
    y: y + (m.card.height - m.button.height) / 2,
    width: wide,
    height: m.button.height,
  };
  const between = { x: left + two, y, width: mark, height: m.card.height };
  y += m.card.height;
  let line: Box | null = null;
  if (scene.guesses) {
    line = { ...room, y: y + m.gap, height: m.words };
    y += m.gap + m.words;
  }
  let list: PlacesLayout["list"] = null;
  if (shown) {
    y += m.row;
    const words = { ...room, y, height: m.words };
    y += m.words;
    const cols = LINE[on];
    const lines = Math.max(LINES, Math.ceil(scene.found.length / cols));
    const cell = fitting(cols, room.width, 0, room.width - 8);
    const ground = { ...room, y, height: lines * m.entry.height + 6 };
    const entries = scene.found.map((text, i) => ({
      id: keptPart(text),
      text,
      box: {
        x: room.x + 4 + (i % cols) * cell,
        y: y + 3 + Math.floor(i / cols) * m.entry.height,
        width: cell,
        height: m.entry.height,
      },
    }));
    list = { words, ground, entries };
    y += ground.height;
  }
  return {
    on,
    cards,
    names: at.map((x) => ({ x: x - mark / 2, y: names, width: two + mark, height: m.words })),
    slots,
    mark: between,
    keep: shown && !look.hosted ? keep : null,
    line,
    list,
    height: y + m.edge,
  };
}

/** The cards that stand in no place, by their places in the row: of a digit's cards the last. */
function inTray(scene: PlacesScene, left: readonly number[]): readonly boolean[] {
  const count = (digits: readonly number[], digit: number) =>
    digits.filter((d) => d === digit).length;
  return scene.digits.map((digit, i) => count(scene.digits.slice(i), digit) <= count(left, digit));
}

function laid(
  scene: PlacesScene,
  state: PlacesState,
  width: number,
  look: ModeLook,
  now: ModeNow,
): ModeLaid {
  const l = layout(scene, width, look);
  const m = MODE[l.on];
  const { says } = look;
  const figures: Fitted[] = [];
  const parts: StagePart[] = [];
  const targets: ModeTarget[] = [];
  const guess = guessOf(scene, state);
  const wrong = guess === null ? null : wrongOf(scene.of, pairsIn(guess));
  const given = givenSlots(scene);
  const stands = standsOf(scene, state);
  // Under a guess every card lies in a place, and a tap still takes up what the learner has not laid.
  const left = inTray(scene, trayOf(scene, stands));
  const free = left.map((one) => one && guess === null);
  const open = openSlots(scene);
  const ids = cardParts(scene);
  const taken = ids.indexOf(now.taken ?? "");
  const digitAt = new Map(
    guess === null
      ? [...given, ...stands]
      : pairsOf[scene.of].flatMap(slotsIn).map((id, i) => [id, guess[i] as number] as const),
  );
  scene.digits.forEach((digit, i) => {
    const [id, box] = [ids[i] as string, l.cards[i] as Box];
    const how: CardLook = i === taken ? "taken" : free[i] === true ? "" : "away";
    figures.push(...card(box, m.card.size, `${digit}`, how));
    parts.push(
      part(id, `${digit}`, box, i === taken ? says.taken : "", free[i] === true ? "" : says.given),
    );
    if (scene.lays && left[i] === true) targets.push({ id, box, tap: { take: id } });
  });
  pairsOf[scene.of].forEach((pair, i) => {
    const name = l.names[i] as Box;
    const asked = scene.only === null || scene.only === pair;
    figures.push(said(`play-head ${asked ? "" : "off"}`.trim(), name, m.type, says.pairs[pair]));
    const boxes = slotsIn(pair).map((id) => l.slots.get(id) as Box);
    const [a, b] = [boxes[0] as Box, boxes[1] as Box];
    const whole = { ...a, width: b.x + b.width - a.x };
    const two = slotsIn(pair).map((id) => digitAt.get(id) ?? "_");
    const look2 = asked ? "" : given.size > 0 ? says.given : says.spare;
    parts.push(part(pairPart(pair), says.pairs[pair], whole, two.join(" "), look2));
    slotsIn(pair).forEach((id, k) => {
      const box = boxes[k] as Box;
      const digit = digitAt.get(id);
      const aim = taken >= 0 && open.includes(id) ? "aim" : asked ? "" : "off";
      const how: CardLook = given.has(id) ? "off" : "on";
      figures.push(
        ...(digit === undefined ? [place(box, aim)] : card(box, m.card.size, `${digit}`, how)),
      );
      parts.push(
        part(id, `${says.pairs[pair]}, ${says.place(k + 1)}`, box, `${digit ?? says.empty}`),
      );
      if (!scene.lays || !open.includes(id)) return;
      const card1 = scene.digits[taken];
      const tap =
        card1 !== undefined
          ? { play: { lay: { digit: card1, at: id } } }
          : digit !== undefined && guess === null
            ? { play: { back: id } }
            : { tell: says.slotFirst };
      targets.push({ id, box, tap });
    });
    if (wrong?.pair === pair) figures.push(face("play-wrong", inset(whole, -3), 9));
  });
  figures.push(said("play-sign", l.mark, m.card.size, markOf[scene.of]));
  if (l.line !== null && guess !== null && wrong !== null) {
    const [first] = pairsOf[scene.of];
    const text = pairsIn(guess)[wrong.pair === first ? 0 : 1];
    figures.push(
      said("play-words lone", l.line, m.type, says.wrong[wrong.reason]?.(text) ?? says.refused),
    );
  }
  if (l.keep !== null) {
    figures.push(...button(l.keep, says.keep, m));
    parts.push(part(KEEP_PART, says.keep, l.keep));
    targets.push({ id: KEEP_PART, box: l.keep, tap: { play: { keep: "one" } } });
  }
  if (l.list !== null) {
    const { words, ground, entries } = l.list;
    const kept = now.answered ? scene.found : listOf(scene, state);
    const text = says.list(kept.length);
    figures.push(said("play-words", words, m.type, text), sheet(ground));
    parts.push(part(LIST_PART, text, ground));
    for (const one of entries) {
      const how = !kept.includes(one.text) ? "none" : now.answered ? "right" : "found";
      figures.push(...entry(one, m.entry.size, how));
      const shows = { none: says.notKept, found: says.kept, right: says.answer };
      parts.push(part(one.id, one.text, one.box, shows[how]));
    }
  }
  return { figures, parts, targets };
}

export const placesPanel: ModePanel<PlacesScene, PlacesState> = {
  size: (scene, width, look) => ({ width, height: layout(scene, width, look).height }),
  laid,
  tapped: (scene, move, state) => {
    if ("keep" in move) return move.keep === "one" ? [KEEP_PART] : [];
    if ("back" in move) return [move.back];
    if (!("lay" in move)) return [];
    const { digit, at } = move.lay;
    const free = inTray(scene, trayOf(scene, standsOf(scene, state)));
    const left = scene.digits.findIndex((d, i) => d === digit && free[i] === true);
    return [cardParts(scene)[left < 0 ? scene.digits.indexOf(digit) : left] as string, at];
  },
  refuses: ({ lays }) => lays,
  answered: (scene) => (scene.keeps ? LIST_PART : null),
};
