// The picture of partners, with no DOM. Orders of names: a card for each, the names' first letters
// on tiles, a card and the one its two names exchanged make of it side by side, two such pairs in a
// line, which the second exchange joins in a four; a pair or a four joined has one frame round it and
// the names exchanged coloured, each exchange its own colour. Two dice: a table, the red die down and
// the blue one across, a cell for each throw; the cells joined are tinted, a stroke between the two
// while they are few, and once any is joined the throws of two alike stand dashed, joined with none.
// Nothing here says how many pairs there are: that is the learner's to count.

import type { WithCases } from "../../kinds/tree/cases.js";
import type { CasesClaim } from "../../kinds/tree/casesForms.js";
import { initialOf } from "../../kinds/tree/casesForms.js";
import {
  ALL,
  type Card,
  groupNames,
  type PartnersScene,
  partnersClaimed,
} from "../../kinds/tree/partners.js";
import type { Thing } from "../../kinds/tree/scene.js";
import type { Device } from "../cards/picture.js";
import { device, reckon } from "../cards/picture.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { path, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { saidOf } from "./boardText.js";
import {
  around,
  boxFigure,
  buttonAt,
  type CasesPicture,
  type CaseTap,
  faceIn,
  grownBy,
  type Now,
  ROOM,
  underAt,
  workingAt,
} from "./casesPicture.js";
import { casesWords, joinTexts } from "./casesText.js";
import { type Language, treeThingName } from "./text.js";

/** A card: its height, its greatest width, the room between two of a pair, two pairs and two lines. */
interface Cards {
  readonly tall: number;
  readonly wide: number;
  readonly near: number;
  readonly apart: number;
  readonly between: number;
}

const CARDS: Readonly<Record<Device, { readonly three: Cards; readonly four: Cards }>> = {
  phone: {
    three: { tall: 42, wide: 112, near: 6, apart: 0, between: 12 },
    four: { tall: 30, wide: 72, near: 4, apart: 10, between: 8 },
  },
  ipad: {
    three: { tall: 58, wide: 170, near: 8, apart: 0, between: 18 },
    four: { tall: 46, wide: 132, near: 6, apart: 20, between: 13 },
  },
};

/** The table of the throws: its heads' room, and a cell at most. */
const TABLE: Readonly<
  Record<Device, { side: number; over: number; wide: number; tall: number; size: number }>
> = {
  phone: { side: 22, over: 20, wide: 44, tall: 31, size: 16 },
  ipad: { side: 36, over: 30, wide: 76, tall: 48, size: 22 },
};

/** The most pairs joined that a stroke each joins: more would hide the table. */
const maxStrokes = 3;

/** Each card's box, in the cards' order, and where they end. */
function ordersLaid({ cards, names }: PartnersScene, width: number, on: Device) {
  const s = CARDS[on][names.length === 3 ? "three" : "four"];
  const columns = names.length === 3 ? 2 : 4;
  const room = width - 2 * ROOM[on].edge - (columns / 2) * s.near - (columns / 2 - 1) * s.apart;
  const wide = Math.min(s.wide, room / columns);
  const whole = columns * wide + (columns / 2) * s.near + (columns / 2 - 1) * s.apart;
  const top = ROOM[on].edge;
  const boxes = cards.map((_, i): Box => {
    const column = i % columns;
    const gaps = Math.ceil(column / 2) * s.near + Math.floor(column / 2) * s.apart;
    return {
      x: (width - whole) / 2 + column * wide + gaps,
      y: top + Math.floor(i / columns) * (s.tall + s.between),
      width: wide,
      height: s.tall,
    };
  });
  const rows = cards.length / columns;
  return { boxes, heads: [], bottom: top + rows * s.tall + (rows - 1) * s.between };
}

/** Each throw's cell, the heads of the rows and the columns, and where the table ends. */
function throwsLaid({ cards, faces }: PartnersScene, width: number, on: Device) {
  const s = TABLE[on];
  const { edge } = ROOM[on];
  const wide = Math.min(s.wide, (width - 2 * edge - s.side) / faces);
  const left = (width - s.side - faces * wide) / 2 + s.side;
  const top = edge + s.over;
  const boxes = cards.map(
    (_, i): Box => ({
      x: left + (i % faces) * wide,
      y: top + Math.floor(i / faces) * s.tall,
      width: wide,
      height: s.tall,
    }),
  );
  const numbers = Array.from({ length: faces }, (_, i) => i);
  const heads = numbers.flatMap((i): Fitted[] => [
    words("case-head red", left - s.side / 2, top + (i + 0.5) * s.tall, s.size, `${i + 1}`),
    words("case-head blue", left + (i + 0.5) * wide, edge + s.over / 2, s.size, `${i + 1}`),
  ]);
  return { boxes, heads, bottom: top + faces * s.tall };
}

/** The working of a claim, or of the answer a goal asks. */
export function partnersLine(scene: PartnersScene, claim: CasesClaim): string {
  const { cards, groups, own, rules, dice } = scene;
  const count = partnersClaimed(scene, claim);
  if (claim === "every") return String(count);
  const size = 2 * Math.max(1, rules.length);
  if (claim === "half" || own.length === 0) {
    const by = claim === "half" ? 2 : size;
    return `${cards.length} ÷ ${by} = ${cards.length / by}`;
  }
  const added = dice === "least" ? ` + ${own.length}` : "";
  return `(${cards.length} − ${own.length}) ÷ 2${added} = ${groups.length + (added === "" ? 0 : own.length)}`;
}

/** The working of the whole count: 4 × 3 × 2 × 1 = 24, or 6 × 6 = 36. */
const allLine = ({ cards, names, faces }: PartnersScene): string => {
  const factors = names.length > 0 ? names.map((_, i) => names.length - i) : [faces, faces];
  return `${factors.join(" × ")} = ${cards.length}`;
};

function lineOf(scene: PartnersScene, { supposed, answered }: Now): string | null {
  if (!answered) return supposed === null ? null : partnersLine(scene, supposed);
  const ask = scene.goal?.cases;
  if (ask === "keep") return partnersLine(scene, "pairs");
  if (ask === "all") return allLine(scene);
  return ask === "own" ? String(scene.own.length) : null;
}

/** The names of an order, or the numbers of a throw, as a screen reader hears them. */
const cardLabel = (
  scene: PartnersScene,
  things: ReadonlyMap<string, Thing>,
  { of }: Card,
  lang: Language,
): string => {
  const w = casesWords(lang);
  if (scene.dice !== null) return `${w.red} ${of[0]}, ${w.blue} ${of[1]}`;
  return of.map((name) => treeThingName(things.get(name) as Thing, lang)).join(", ");
};

/** The groups joined at a state: a claim that halves joins them all to show what it halves. */
const joinedNow = (scene: PartnersScene, { held, supposed }: Now): ReadonlySet<string> =>
  new Set(supposed === "pairs" ? groupNames(scene) : (held.joined ?? []));

export function partnersPicture(
  { things, cases }: WithCases & { readonly cases: PartnersScene },
  width: number,
  hosted: boolean,
): CasesPicture {
  const on = device(width);
  const scene = cases;
  const { cards, groups, own, dice, rules } = scene;
  const laid = dice === null ? ordersLaid(scene, width, on) : throwsLaid(scene, width, on);
  const boxOf = new Map(cards.map(({ id }, i) => [id, laid.boxes[i] as Box] as const));
  const groupOf = new Map(groups.flatMap((ids) => ids.map((id) => [id, ids] as const)));
  const fours = rules.length === 2;
  const joins = scene.plays.has("all") && !hosted;
  const under = underAt(laid.bottom, width, on, joins);
  const { size, button: tall } = ROOM[on];
  const wide = Math.min(
    width - 2 * ROOM[on].edge,
    Math.max(...joinTexts(fours).map((text) => reckon(text))) * size + 2 * size,
  );
  const button: Box | null = joins
    ? { x: (width - wide) / 2, y: under.row, width: wide, height: tall }
    : null;
  /** Whether the button lets go: by what the learner joined, since a claim's pairs are let go by any tap. */
  const allJoined = ({ held }: Now): boolean => (held.joined ?? []).length === groups.length;
  const isJoined = (joined: ReadonlySet<string>, id: string) =>
    joined.has(groupOf.get(id)?.[0] ?? "");

  /** Which cards the answer shows: those that keep the rule, or the throws that are their own. */
  const isAnswer = ({ id, keeps }: Card, { answered }: Now): boolean => {
    const ask = scene.goal?.cases;
    return answered && ((ask === "keep" && keeps) || (ask === "own" && own.includes(id)));
  };

  const lookOf = (card: Card, now: Now, joined: ReadonlySet<string>): string => {
    if (isAnswer(card, now)) return " shown";
    if (now.supposed === "half") return " joined";
    if (own.includes(card.id)) return joined.size > 0 ? " own" : "";
    return dice !== null && isJoined(joined, card.id) ? " joined" : "";
  };

  /** An order's letters on their tiles, those an exchange moved in its colour once it is joined. */
  const order = (card: Card, b: Box, joined: boolean): Fitted[] => {
    const step = Math.min(b.height, (b.width - 5) / card.of.length);
    const [across, down] = [step - 1, b.height - 6];
    const left = b.x + (b.width - card.of.length * step + 1) / 2;
    return card.of.flatMap((name, i): Fitted[] => {
      const rule = rules.findIndex((two) => two.includes(name));
      const look = joined && rule >= 0 ? ` ${rule === 0 ? "one" : "two"}` : "";
      const tile = { x: left + i * step, y: b.y + 3, width: across, height: down };
      const letter = initialOf(things.get(name)) as string;
      return [
        boxFigure(`case-tile${look}`, tile, 3),
        faceIn(`case-letter${look}`, tile, Math.min(across, down * 0.62), letter),
      ];
    });
  };

  /** A throw's two numbers; clear of the stroke that passes under them, in a cell it may cross. */
  const thrown = ({ of }: Card, b: Box, crossed: boolean): Fitted[] => [
    words(
      `case-head red${crossed ? " crossed" : ""}`,
      b.x + b.width * 0.3,
      b.y + b.height / 2,
      TABLE[on].size,
      of[0] as string,
    ),
    words(
      `case-head blue${crossed ? " crossed" : ""}`,
      b.x + b.width * 0.7,
      b.y + b.height / 2,
      TABLE[on].size,
      of[1] as string,
    ),
  ];

  /** The strokes that join few throws with their partners, under their numbers. */
  const strokes = (joined: ReadonlySet<string>): Fitted[] =>
    dice === null || joined.size > maxStrokes
      ? []
      : groups
          .filter((ids) => joined.has(ids[0] as string))
          .map((ids) => {
            const [a, b] = ids.map((id) => boxOf.get(id) as Box) as [Box, Box];
            const upper = `${a.x + a.width} ${a.y}`;
            return path("case-stroke", `M${upper} L${b.x} ${b.y + b.height}`);
          });

  return {
    height: under.height,
    stamps: [],

    figures(now: Now): readonly Fitted[] {
      const joined = joinedNow(scene, now);
      const frames =
        dice === null
          ? groups
              .filter((ids) => joined.has(ids[0] as string))
              .map((ids) =>
                boxFigure(
                  "case-join",
                  grownBy(around(ids.map((id) => boxOf.get(id) as Box)), on === "phone" ? 2.5 : 4),
                  8,
                ),
              )
          : [];
      const free = allJoined(now);
      const w = casesWords(now.lang);
      const join = fours ? w.joinFours : w.join;
      const lines = strokes(joined);
      return [
        ...laid.heads,
        ...cards.map((card) =>
          boxFigure(
            `case-card${lookOf(card, now, joined)}`,
            boxOf.get(card.id) as Box,
            dice === null ? 6 : 0,
          ),
        ),
        ...lines,
        ...cards.flatMap((card) => {
          const b = boxOf.get(card.id) as Box;
          return dice === null
            ? order(card, b, isJoined(joined, card.id))
            : thrown(card, b, lines.length > 0 && !isJoined(joined, card.id));
        }),
        ...frames,
        ...workingAt(under.line, lineOf(scene, now), on, now.answered),
        ...(button === null ? [] : buttonAt(button, free ? w.free : join, size)),
      ];
    },

    parts(now: Now): readonly StagePart[] {
      const w = casesWords(now.lang);
      const joined = joinedNow(scene, now);
      const free = allJoined(now);
      const line = lineOf(scene, now);
      return [
        ...cards.map(
          (card, i): StagePart => ({
            id: card.id,
            label: cardLabel(scene, things, card, now.lang),
            look: saidOf(
              own.includes(card.id) && joined.size > 0 && w.own,
              isJoined(joined, card.id) && (fours ? w.joinedFour : w.joined),
              isAnswer(card, now) && `${w.answer}: ${own.includes(card.id) ? w.own : w.keeps}`,
              i === 0 && line !== null && line,
            ),
            box: boxOf.get(card.id) as Box,
          }),
        ),
        ...(button === null
          ? []
          : [
              {
                id: ALL,
                label: free ? w.free : fours ? w.joinFours : w.join,
                look: "",
                box: button,
              },
            ]),
      ];
    },

    taps: (): readonly CaseTap[] => [
      ...(scene.plays.has("swap") ? cards : []).map(({ id }) => ({
        id,
        box: boxOf.get(id) as Box,
        move: { swap: id },
      })),
      ...(button === null ? [] : [{ id: ALL, box: button, move: { all: true as const } }]),
    ],
  };
}
