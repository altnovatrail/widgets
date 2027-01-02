// Ties between tellers on the panel: a card of each, in a ring or in a row, and an arrow from the one
// who speaks to the one spoken of, with the word said beside it and on it the sign the learner sets,
// "=" for two alike and "≠" for two different. A card coloured takes the tint of its group, and a mark
// of its own shape, so that no group is told by its colour alone. A fork's supposition writes on the
// cards who lies, or sends the two colours round, and the first sentence that breaks is red, with what
// breaks said under the picture.
import type { Move } from "../../kinds/logic/kind.js";
import {
  answers,
  type Group,
  groups,
  type Saying,
  supposedLaid,
  TIES,
  type Tie,
  type TiesGoal,
  type TiesOptions,
  tellerPart,
  tiedOf,
  tiePart,
  ties,
} from "../../kinds/logic/ties.js";
import { button, buttonRow, type Fitted, said } from "../cells/alonePicture.js";
import type { Box, Point } from "../frame.js";
import { circle, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type AlonePicture,
  about,
  linesRoom,
  middle,
  type PictureRoom,
  type PictureTarget,
  type PictureView,
  type Verdict,
  verdictShown,
} from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import type { Language } from "./text.js";

const SIZES = {
  phone: {
    card: { wide: 54, tall: 42 },
    /** The most a ring's cards stand from its middle, sideways and up. */
    ring: { x: 112, y: 92 },
    square: { x: 86, y: 62 },
    row: { wide: 64, pitch: 84, drop: 30, under: 21 },
    sign: 14,
    name: 14,
    word: 12,
    wordWide: 42,
    mark: 5,
    head: 7,
  },
  ipad: {
    card: { wide: 100, tall: 62 },
    ring: { x: 230, y: 130 },
    square: { x: 170, y: 90 },
    row: { wide: 110, pitch: 150, drop: 46, under: 32 },
    sign: 21,
    name: 21,
    word: 18,
    wordWide: 66,
    mark: 8,
    head: 11,
  },
} as const;

/** An arrow: its line, in two stretches where the sign stands on it, and what stands beside it. */
interface Arrow {
  readonly id: string;
  readonly line: string;
  readonly head: string;
  /** The middle of its sign. */
  readonly at: Point;
  readonly word: Box;
}

interface Figure {
  readonly cards: readonly Box[];
  readonly arrows: readonly Arrow[];
  readonly bottom: number;
}

const point = ({ x, y }: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** An arrow's head at a point, its tip there, looking along a direction of length 1. */
function headAt(tip: Point, along: Point, size: number): string {
  const side = { x: -along.y, y: along.x };
  const back = (turn: number): Point => ({
    x: tip.x - along.x * size + side.x * size * 0.6 * turn,
    y: tip.y - along.y * size + side.y * size * 0.6 * turn,
  });
  return `M${point(back(1))}L${point(tip)}L${point(back(-1))}Z`;
}

/** Where a straight line from the middle of a card leaves it, a little outside. */
function leaves(card: Box, along: Point): Point {
  const from = middle(card);
  const room = 3;
  const share = Math.min(
    (card.width / 2 + room) / Math.max(Math.abs(along.x), 1e-9),
    (card.height / 2 + room) / Math.max(Math.abs(along.y), 1e-9),
  );
  return { x: from.x + along.x * share, y: from.y + along.y * share };
}

/** The cards at the corners of a ring, the first at the top, or at the top left of a square. */
function ringOf(options: TiesOptions, { width, on, margins }: PictureRoom): Figure {
  const z = SIZES[on];
  const count = options.tellers.length;
  const turned = count === 4 ? Math.PI / 4 : 0;
  // A square's corners lie on the diagonals, so its radii are those of the circle round it.
  const wide = Math.min(
    count === 4 ? z.square.x * Math.SQRT2 : z.ring.x,
    (width / 2 - margins.edge - z.card.wide / 2) / (count === 4 ? Math.SQRT1_2 : 1),
  );
  const tall = count === 4 ? z.square.y * Math.SQRT2 : z.ring.y;
  const corners = Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count - turned;
    return { x: wide * Math.sin(angle), y: -tall * Math.cos(angle) };
  });
  const top = Math.min(...corners.map(({ y }) => y));
  const centre = { x: width / 2, y: margins.top + z.card.tall / 2 - top };
  const cards = corners.map(({ x, y }) =>
    about(centre.x + x, centre.y + y, z.card.wide, z.card.tall),
  );
  const arrows = options.says.map(({ by, of }): Arrow => {
    const [from, to] = [cards[by] as Box, cards[of] as Box];
    const [a, b] = [middle(from), middle(to)];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const along = { x: (b.x - a.x) / long, y: (b.y - a.y) / long };
    const start = leaves(from, along);
    const tip = leaves(to, { x: -along.x, y: -along.y });
    const at = { x: (start.x + tip.x) / 2, y: (start.y + tip.y) / 2 };
    // The word lies within the ring, but of three, whose slanting sides leave no room there.
    const inward = Math.sign((centre.x - at.x) * -along.y + (centre.y - at.y) * along.x) || 1;
    const turn = count === 3 && Math.abs(along.y) > 0.1 ? -inward : inward;
    const out = { x: -along.y * turn, y: along.x * turn };
    // As near as the box of the word and the sign's stand clear of each other.
    const off = Math.min(
      (z.sign + z.wordWide / 2 + 2) / Math.max(Math.abs(out.x), 1e-9),
      (z.sign + z.word / 2 + 3) / Math.max(Math.abs(out.y), 1e-9),
    );
    const end = { x: tip.x - along.x * z.head, y: tip.y - along.y * z.head };
    return {
      id: tiePart((options.tellers[by] as { id: string }).id),
      line: `M${point(start)}L${point(end)}`,
      head: headAt(tip, along, z.head),
      at,
      word: about(at.x + out.x * off, at.y + out.y * off, z.wordWide, z.word + 2),
    };
  });
  return {
    cards,
    arrows,
    bottom: Math.max(...[...cards, ...arrows.map(({ word }) => word)].map((b) => b.y + b.height)),
  };
}

/** The cards in a row, each arrow bent under the two it joins. */
function rowOf(options: TiesOptions, { width, on, margins }: PictureRoom): Figure {
  const z = SIZES[on];
  const count = options.tellers.length;
  const pitch = Math.min(z.row.pitch, (width - 2 * margins.edge) / count);
  const wide = Math.min(z.row.wide, pitch - 8);
  const first = width / 2 - ((count - 1) * pitch) / 2;
  const cards = options.tellers.map((_, i) =>
    about(first + i * pitch, margins.top + z.card.tall / 2, wide, z.card.tall),
  );
  const under = margins.top + z.card.tall;
  const y = under + z.row.drop;
  const arrows = options.says.map(({ by, of }): Arrow => {
    const turn = Math.sign(of - by);
    const from = { x: middle(cards[by] as Box).x + turn * (wide / 4), y: under + 3 };
    const tip = { x: middle(cards[of] as Box).x - turn * (wide / 4), y: under + 3 };
    const at = { x: (from.x + tip.x) / 2, y };
    const end = { x: tip.x, y: tip.y + z.head };
    return {
      id: tiePart((options.tellers[by] as { id: string }).id),
      line: `M${point(from)}Q${point({ x: from.x, y })} ${point(at)}Q${point({ x: tip.x, y })} ${point(end)}`,
      head: headAt(tip, { x: 0, y: -1 }, z.head),
      at,
      word: about(at.x, y + z.row.under, Math.min(z.wordWide, pitch - 4), z.word + 2),
    };
  });
  return { cards, arrows, bottom: y + z.row.under + z.word / 2 + 1 };
}

/** A group's mark under a name: a dot of the first, a triangle of the second. */
function markOf(group: Group, { x, y }: Point, r: number): Fitted {
  if (group === "first") return circle("pic-group first", x, y, r);
  const at = (dx: number, dy: number): string => point({ x: x + dx * r, y: y + dy * r });
  return path("pic-group second", `M${at(0, -1.1)}L${at(1.15, 0.9)}L${at(-1.15, 0.9)}Z`);
}

/** The sign of a tie, drawn by strokes, so that no face of a letter decides how it looks. */
function signOf(tie: Tie, { x, y }: Point, r: number, look: string): readonly Fitted[] {
  const [half, gap] = [r * 0.48, r * 0.2];
  const line = (dy: number): string =>
    `M${point({ x: x - half, y: y + dy })}L${point({ x: x + half, y: y + dy })}`;
  const slash = `M${point({ x: x - half * 0.6, y: y + half })}L${point({ x: x + half * 0.6, y: y - half })}`;
  return [
    path(`pic-stroke${look}`, `${line(-gap)}${line(gap)}${tie === "different" ? slash : ""}`),
  ];
}

/** What a tap sets a mark to: each in turn, then none. */
const after = <Value extends string>(
  values: readonly Value[],
  held: Value | undefined,
): Value | "none" => (held === undefined ? values[0] : values[values.indexOf(held) + 1]) ?? "none";

function verdictOf(
  options: TiesOptions,
  laid: ReturnType<typeof supposedLaid>,
  lang: Language,
): Verdict {
  const w = aloneWords(lang).ties;
  if (laid.pair !== null) {
    return { lines: w.broken[laid.pair.tie](...laid.pair.names), holds: false };
  }
  return laid.miscount === null
    ? { lines: w.holds, holds: true }
    : { lines: w.miscount(laid.miscount, options.liars as number), holds: false };
}

/** The ties of a scene laid on a panel. */
export function tiesLaid(
  options: TiesOptions,
  goal: TiesGoal | null,
  room: PictureRoom,
): AlonePicture {
  const { width, on, margins, hidden, hosted } = room;
  const z = SIZES[on];
  const figure = options.ring ? ringOf(options, room) : rowOf(options, room);
  const under = figure.bottom + margins.gap;
  const answered = goal?.asks === "possible";
  // The solver's own supposition writes them under a question too, whichever its answer.
  const lined = !hosted && (answered || options.play.includes("suppose"));
  const afterLines = lined ? under + linesRoom(on) + margins.gap : under;
  const asked = answered && !hosted ? answers.filter((id) => !hidden.includes(id)) : [];
  const texts = answers.map((id) => [aloneWords("en").ties[id], aloneWords("ru").ties[id]]);
  const row = buttonRow(texts, width, afterLines, on, margins.edge);
  const buttons = answers.flatMap((id, i) =>
    asked.includes(id) ? [{ id, box: row.boxes[i] as Box }] : [],
  );
  const ids = options.tellers.map(({ id }) => id);
  const signBox = ({ at }: Arrow): Box => about(at.x, at.y, 2 * z.sign, 2 * z.sign);
  const laidOf = ({ state }: PictureView) => {
    const held = tiedOf(options, state.ties);
    return { held, laid: held.supposed === null ? null : supposedLaid(options, held.supposed) };
  };

  return {
    bottom: buttons.length > 0 ? row.bottom : afterLines - margins.gap,

    shown(view) {
      const { held, laid } = laidOf(view);
      const w = aloneWords(view.lang).ties;
      const look = view.shown === true ? " shown" : "";
      const tied = options.play.includes("tie");
      return [
        ...figure.arrows.flatMap((arrow, i): readonly Fitted[] => {
          const breaks = laid?.breaks.includes(arrow.id) === true ? " breaks" : "";
          const { by, is } = options.says[i] as TiesOptions["says"][number];
          const tie = held.tied[ids[by] as string];
          const set = tie === undefined ? " empty" : look;
          return [
            path(`pic-arrow${breaks}`, arrow.line),
            path(`pic-arrow-head${breaks}`, arrow.head),
            ...(tied
              ? [
                  circle(`pic-sign-ground${set}${breaks}`, arrow.at.x, arrow.at.y, z.sign),
                  ...(tie === undefined ? [] : signOf(tie, arrow.at, z.sign, look)),
                ]
              : []),
            said(`pic-word${breaks}`, arrow.word, z.word, w.is[is]),
          ];
        }),
        ...figure.cards.flatMap((card, i): readonly Fitted[] => {
          const id = ids[i] as string;
          const lies = laid?.liars?.includes(id);
          const group = laid === null ? held.groups[id] : laid.groups.get(id);
          const supposed = laid === null ? look : " supposed";
          const { x, y } = middle(card);
          const name = {
            ...card,
            x: card.x + 3,
            width: card.width - 6,
            height: card.height * 0.58,
          };
          const mark = { x, y: y + card.height * 0.24 };
          const tint = group === undefined || lies !== undefined ? "" : ` ${group}`;
          return [
            rect(`pic-teller${tint}${supposed}`, card.x, card.y, card.width, card.height, 9),
            said("pic-name", name, z.name, (options.tellers[i] as { name: string }).name),
            ...(lies === undefined && group !== undefined ? [markOf(group, mark, z.mark)] : []),
            ...(lies === undefined
              ? []
              : [words(kindLook(lies), mark.x, mark.y, z.word, w.is[kind(lies)])]),
          ];
        }),
        ...(laid === null ? [] : verdictShown(verdictOf(options, laid, view.lang), under, room)),
        ...buttons.flatMap(({ id, box }) =>
          button(box, row.type, w[id], held.said === id ? "chosen" : ""),
        ),
      ];
    },

    parts(view) {
      const { held, laid } = laidOf(view);
      const w = aloneWords(view.lang).ties;
      const name = (place: number): string => (options.tellers[place] as { name: string }).name;
      return [
        ...figure.cards.map((box, i): StagePart => {
          const id = ids[i] as string;
          const lies = laid?.liars?.includes(id);
          const group = laid === null ? held.groups[id] : laid.groups.get(id);
          const is = lies === undefined ? group && w.group[group] : w.is[kind(lies)];
          const look = [is, laid === null || is === undefined ? undefined : w.supposed];
          return { id: tellerPart(id), label: name(i), look: joined(look), box };
        }),
        ...figure.arrows.map((arrow, i): StagePart => {
          const { by, of, is } = options.says[i] as TiesOptions["says"][number];
          const tie = held.tied[ids[by] as string];
          const breaks = laid?.breaks.includes(arrow.id) === true ? w.breaks : undefined;
          return {
            id: arrow.id,
            label: w.says(name(by), name(of), w.is[is]),
            look: joined([tie && w.tie[tie], breaks]),
            box: signBox(arrow),
          };
        }),
        ...buttons.map(
          ({ id, box }): StagePart => ({
            id,
            label: w[id],
            look: held.said === id ? w.chosen : "",
            box,
          }),
        ),
      ];
    },

    targets(view) {
      const { held } = laidOf(view);
      const plays = (move: object): Move => ({ [TIES]: move }) as unknown as Move;
      const tap = (id: string, box: Box, move: object): PictureTarget => ({
        id,
        box,
        plays: plays(move),
      });
      return [
        ...(options.play.includes("tie")
          ? figure.arrows.map((arrow, i) => {
              const by = ids[(options.says[i] as { by: number }).by] as string;
              return tap(arrow.id, signBox(arrow), { tie: { by, as: after(ties, held.tied[by]) } });
            })
          : []),
        ...(options.play.includes("group")
          ? figure.cards.map((box, i) => {
              const who = ids[i] as string;
              return tap(tellerPart(who), box, {
                group: { who, as: after(groups, held.groups[who]) },
              });
            })
          : []),
        ...buttons.map(({ id, box }) => tap(id, box, { say: id })),
      ];
    },
  };
}

/** What a teller is, by whether they lie, and the look of that word on a card. */
const kind = (lies: boolean): Saying => (lies ? "liar" : "knight");
const kindLook = (lies: boolean): string => `pic-is${lies ? " lies" : ""}`;

const joined = (looks: readonly (string | undefined)[]): string =>
  looks.filter((look) => look !== undefined && look !== "").join(", ");
