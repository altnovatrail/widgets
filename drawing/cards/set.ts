// The panel of digits picked with no order, worked out with no DOM: the digits in a row, under them
// the number's places with the signs of its order between, which a picking fills by itself, and the
// button that writes it into the list beside; the orders one picking may be taken in, where a
// fork's option shows them; and the list, a line for each first digit, every number in a place of
// its own, so that none moves as others are found.

import { KEEP_PART, keptPart, LIST_PART } from "../../kinds/cards/modeForms.js";
import {
  askedOf,
  foundOf,
  ordersIn,
  ordersOf,
  pickedOf,
  type SetScene,
  type SetState,
  withoutOf,
} from "../../kinds/cards/set.js";
import {
  digitPart,
  firstPart,
  firstsOf,
  hasList,
  orderPart,
  slotPart,
} from "../../kinds/cards/setParts.js";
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
  fitting,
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

/** The room of a sign between two places, and the height of a line of the orders. */
const SIGN: Readonly<Record<Device, number>> = { phone: 16, ipad: 30 };
const ORDER: Readonly<Record<Device, number>> = { phone: 24, ipad: 38 };

/** The least type of a number in the list. */
const LEAST = 12;

interface SetLayout {
  readonly on: Device;
  readonly digits: readonly Box[];
  readonly slots: readonly Box[];
  readonly signs: readonly Box[];
  readonly keep: Box | null;
  readonly orders: { readonly words: Box; readonly boxes: readonly Box[] } | null;
  readonly list: {
    readonly words: Box;
    readonly ground: Box;
    readonly lines: readonly { readonly digit: string; readonly box: Box }[];
    readonly entries: readonly Entry[];
    readonly size: number;
  } | null;
  readonly height: number;
}

function layout(scene: SetScene, width: number, look: ModeLook): SetLayout {
  const on = device(width);
  const m = MODE[on];
  const room = across(width, m);
  const { digits, pick, keeps, orders, found } = scene;
  const shown = hasList(scene) && !look.hidden.includes(LIST_PART);
  const card = {
    width: fitting(digits.length, m.card.width, m.gap, room.width),
    height: m.card.height,
  };
  let y = m.edge;
  const row1 = row(digits.length, card, m.gap, room, y);
  y += m.card.height + m.row;
  const sign = SIGN[on];
  const asks = keeps && shown;
  const wide = asks ? buttonWidth(look.says.keep, m) : 0;
  const beside = asks ? wide + m.gap * 2 : 0;
  const slot = { ...card, width: fitting(pick, m.card.width, sign, room.width - beside) };
  const slots = row(pick, slot, sign, { x: room.x, width: room.width - beside }, y);
  const signs = slots.slice(1).map((box) => ({ ...box, x: box.x - sign, width: sign }));
  const last = slots[pick - 1] as Box;
  const keep = {
    x: last.x + last.width + m.gap * 2,
    y: y + (m.card.height - m.button.height) / 2,
    width: wide,
    height: m.button.height,
  };
  y += m.card.height;
  const line = (height: number): Box => {
    const box = { ...room, y, height };
    y += height;
    return box;
  };
  let taken: SetLayout["orders"] = null;
  if (orders) {
    y += m.row;
    const words = line(m.words);
    const count = ordersOf(digits.slice(0, pick)).length;
    const size = { width: fitting(count, m.card.width, m.gap, room.width), height: ORDER[on] };
    taken = { words, boxes: row(count, size, m.gap, room, y + 2) };
    y += ORDER[on] + 2;
  }
  let list: SetLayout["list"] = null;
  if (shown) {
    y += m.row;
    const words = line(m.words);
    const firsts = firstsOf(scene);
    const of = (digit: string) => found.filter((text) => text.startsWith(digit));
    const inner = { x: room.x + 4, width: room.width - 8 };
    // Ten numbers of three digits stand in a line of a phone; of four, a first digit takes two.
    const wide = 0.6 * pick + 0.4;
    const size = Math.min(m.entry.size, Math.max(LEAST, inner.width / 10 / wide));
    const cols = Math.floor(inner.width / (size * wide) + 0.01);
    const cell = Math.min(size * wide * 1.3, inner.width / cols);
    let at = y + 3;
    const lines: { digit: string; box: Box }[] = [];
    const entries: Entry[] = [];
    for (const digit of firsts) {
      const own = of(digit);
      const height = Math.ceil(own.length / cols) * m.entry.height;
      lines.push({ digit, box: { ...inner, y: at, height } });
      own.forEach((text, k) => {
        const line = at + Math.floor(k / cols) * m.entry.height;
        const box = {
          x: inner.x + (k % cols) * cell,
          y: line,
          width: cell,
          height: m.entry.height,
        };
        entries.push({ id: keptPart(text), text, box });
      });
      at += height;
    }
    const ground = { ...room, y, height: at + 3 - y };
    list = { words, ground, lines, entries, size };
    y += ground.height;
  }
  return {
    on,
    digits: row1,
    slots,
    signs,
    keep: asks && !look.hosted ? keep : null,
    orders: taken,
    list,
    height: y + m.edge,
  };
}

function laid(
  scene: SetScene,
  state: SetState,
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
  const supposed = ordersIn(scene, state);
  const picked = supposed ?? pickedOf(scene, state);
  scene.digits.forEach((digit, i) => {
    const box = l.digits[i] as Box;
    const id = digitPart(digit);
    const on: CardLook = picked.includes(digit) ? "on" : "";
    figures.push(...card(box, m.card.size, `${digit}`, on));
    parts.push(part(id, `${digit}`, box, on === "" ? "" : says.picked));
    if (scene.picks) targets.push({ id, box, tap: { play: { pick: digit } } });
  });
  l.slots.forEach((box, i) => {
    const digit = picked[i];
    figures.push(
      ...(digit === undefined ? [place(box)] : card(box, m.card.size, `${digit}`, "on")),
    );
    parts.push(part(slotPart(i + 1), says.place(i + 1), box, `${digit ?? says.empty}`));
  });
  const sign = scene.order === "rising" ? "<" : ">";
  figures.push(...l.signs.map((box) => said("play-sign", box, m.card.size * 0.8, sign)));
  if (l.orders !== null) {
    const { words, boxes } = l.orders;
    const orders = supposed === null ? [] : ordersOf(supposed);
    if (supposed !== null) {
      figures.push(said("play-words", words, m.type, says.orders(orders.length)));
    }
    boxes.forEach((box, i) => {
      const order = orders[i];
      if (order !== undefined) {
        figures.push(...card(box, m.entry.size, order, i === 0 ? "right" : "off"));
      }
      parts.push(
        part(
          orderPart(i + 1),
          order ?? says.empty,
          box,
          i === 0 && order !== undefined ? says.stands : "",
        ),
      );
    });
  }
  if (l.keep !== null) {
    figures.push(...button(l.keep, says.keep, m));
    parts.push(part(KEEP_PART, says.keep, l.keep));
    targets.push({ id: KEEP_PART, box: l.keep, tap: { play: { keep: "one" } } });
  }
  if (l.list !== null) {
    const { words, ground, lines, entries, size } = l.list;
    const without = withoutOf(scene, state);
    const kept = now.answered ? askedOf(scene) : foundOf(scene, state);
    const missed = (text: string) => text.includes(`${without}`);
    const more = entries.filter(({ text }) => missed(text)).length;
    const text =
      without === null || now.answered
        ? says.list(kept.length)
        : says.without(without, entries.length - more, more);
    figures.push(said("play-words", words, m.type, text), sheet(ground));
    parts.push(part(LIST_PART, text, ground));
    for (const { digit, box } of lines) {
      const here = kept.filter((one) => one.startsWith(digit));
      parts.push(part(firstPart(digit), says.begins(digit), box, `${here.length}`));
    }
    for (const one of entries) {
      const found = kept.includes(one.text);
      const how = now.answered
        ? found
          ? "right"
          : "none"
        : without !== null
          ? missed(one.text)
            ? "missed"
            : "found"
          : found
            ? "found"
            : "none";
      figures.push(...entry(one, size, how));
      const shows = {
        none: says.notKept,
        found: says.kept,
        right: says.answer,
        missed: says.missed,
      };
      parts.push(part(one.id, one.text, one.box, shows[how]));
    }
  }
  return { figures, parts, targets };
}

export const setPanel: ModePanel<SetScene, SetState> = {
  size: (scene, width, look) => ({ width, height: layout(scene, width, look).height }),
  laid,
  tapped: (_, move) =>
    "pick" in move
      ? [digitPart(move.pick)]
      : "keep" in move && move.keep === "one"
        ? [KEEP_PART]
        : [],
  refuses: ({ picks }) => picks,
  answered: (scene) => (hasList(scene) ? LIST_PART : null),
};
