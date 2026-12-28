// What the panel of balance shows of a state on rows of shapes and numbers, worked out with no DOM:
// the number chosen in the row of options, the number written inside every copy of a shape, a thing taken
// off both sides struck where it stands, a thing or a number supposed taken off one side faded, and
// the beam that supposition tips with its "=" ringed; each part's look in words, and the marks on
// parts — the shape the panel holds chosen, the number chosen, the "=" of a tipped row. A shape's
// number supposed is written in every copy of the shape, which is marked supposed, in place of one
// written, and the "=" of each row it breaks is ringed, with the word that it does not fit beside
// the row. Every item keeps the box the layout gives it, so a mark of the pen never has to follow
// one; the beam alone tips. Where the scene joins its rows the new row is drawn as they are, its
// place while it is empty and its button with their words; what one of each is supposed to come to
// stands at the "?", with what the new row then comes to under it, against the number it holds.
import {
  breaksOf,
  supposedOf,
  type Take,
  type Taken,
  takenOf,
  tipOf,
  togetherOf,
  type Values,
  valuesOf,
} from "../../kinds/balance/box.js";
import { isShared, joinedOf, supposedSum } from "../../kinds/balance/join.js";
import type { Scene, State } from "../../kinds/balance/kind.js";
import { SUM } from "../../kinds/balance/parts.js";
import { numberPart, type ThingLook } from "../../kinds/balance/scene.js";
import { LEADING, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, words } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import type { RowShown } from "./picture.js";
import { beamFigure, type LaidItem, type LaidRows, looksOf, rowsLaid } from "./rows.js";
import { type Language, type Side, said } from "./text.js";

/** What a state of the box holds: the number chosen, the numbers written, what is taken and supposed. */
export interface RowsHeld {
  readonly chosen: number | null;
  readonly values: Values;
  readonly taken: Taken;
  /** A shape or a number supposed taken off one side of a row. */
  readonly supposed: Take | null;
  /** A shape's number supposed, and the rows it breaks, counted from 1. */
  readonly guess: { readonly shape: string; readonly number: number } | null;
  readonly breaks: readonly number[];
  /**
   * What one of each is supposed to come to, and what that makes of the new row, null while it does
   * not hold as many of each.
   */
  readonly together: {
    readonly number: number;
    readonly sum: ReturnType<typeof supposedSum> | null;
  } | null;
}

/** Nothing chosen, written, taken or supposed: a scene of moves on the rows, drawn for the pen. */
const NOTHING: RowsHeld = {
  chosen: null,
  values: {},
  taken: {},
  supposed: null,
  guess: null,
  breaks: [],
  together: null,
};

/** What a state holds on rows: a scene of the box's, read as its rules read it; nothing otherwise. */
export function rowsHeldOf(scene: Scene, state: State): RowsHeld {
  if (scene.box.length === 0) return NOTHING;
  const chosen = (state as { readonly chosen?: unknown }).chosen;
  const supposed = supposedOf(scene, state);
  const guess = supposed !== null && "shape" in supposed ? supposed : null;
  const together = togetherOf(scene, state);
  return {
    chosen: typeof chosen === "number" && scene.box.includes(chosen) ? chosen : null,
    values: valuesOf(scene, state),
    taken: takenOf(scene, state),
    supposed: supposed !== null && "take" in supposed ? supposed : null,
    guess,
    breaks: guess === null ? [] : breaksOf(scene, guess, scene.found ?? []),
    together:
      together === null
        ? null
        : {
            number: together.together,
            sum: supposedSum(scene, joinedOf(scene, state), together) ?? null,
          },
  };
}

/**
 * How an item shows the state: the number written in it, or supposed, struck where taken, faded
 * where supposed taken off.
 */
export interface ItemHeld {
  readonly written: number | null;
  readonly guessed: boolean;
  readonly struck: boolean;
  readonly off: boolean;
}

/** Whether an item is the thing, or the number, a take or a supposition names. */
const isOf = (item: LaidItem, what: string | number): boolean =>
  typeof what === "string"
    ? "thing" in item.token && item.token.thing === what
    : "number" in item.token && item.token.number === what;

/** Whether an item is a term its side adds, never one it takes away. */
const added = (item: LaidItem): boolean => !("minus" in item.token && item.token.minus === true);

/**
 * How each item of the rows shows the state, by its ID: on each side of a row, the last copies of a
 * thing taken off both sides struck, as many as are taken; the last copy on the side supposed that
 * is not struck faded, a thing's or a number's; and every copy of a shape holding the number
 * written in it.
 */
export function itemsHeld(laid: LaidRows, held: RowsHeld): ReadonlyMap<string, ItemHeld> {
  const struck = new Set<string>();
  const off = new Set<string>();
  for (const row of rowsLaid(laid)) {
    const taken = held.taken[String(row.n)] ?? {};
    for (const side of ["left", "right"] as const) {
      const on = row.items.filter((it) => it.side === side);
      for (const [thing, count] of Object.entries(taken)) {
        for (const it of on.filter((i) => isOf(i, thing)).slice(-count)) struck.add(it.id);
      }
      const s = held.supposed;
      if (s !== null && s.row === row.n && s.from === side) {
        const last = on.filter((i) => isOf(i, s.take) && added(i) && !struck.has(i.id)).at(-1);
        if (last !== undefined) off.add(last.id);
      }
    }
  }
  return new Map(
    rowsLaid(laid).flatMap((row) =>
      row.items.map((it): [string, ItemHeld] => {
        const t = it.token;
        const guessed = "thing" in t && held.guess !== null && held.guess.shape === t.thing;
        return [
          it.id,
          {
            // A thing's ID may name a member every object has, as "constructor".
            written: guessed
              ? (held.guess?.number ?? null)
              : "thing" in t && Object.hasOwn(held.values, t.thing)
                ? (held.values[t.thing] as number)
                : null,
            guessed,
            struck: struck.has(it.id),
            off: off.has(it.id),
          },
        ];
      }),
    ),
  );
}

/** An item as the panel draws it: its box, what it shows, and whether it is struck or faded. */
export interface DrawnItem {
  readonly id: string;
  readonly box: Box;
  readonly shown: RowShown;
  readonly look: "" | "struck" | "off";
}

/**
 * The shapes, by their IDs, that only their colour tells from another of the scene: two squares,
 * one green and one red, whose colours' marks tell them without the hue.
 */
function alikeShapes(scene: Scene): ReadonlySet<string> {
  const shapes = [...scene.things].flatMap(([id, look]) =>
    "shape" in look ? [{ id, shape: look.shape }] : [],
  );
  return new Set(
    shapes
      .filter((a) => shapes.some((b) => b.id !== a.id && b.shape === a.shape))
      .map(({ id }) => id),
  );
}

/** Every item of the rows as the state shows it, in the rows' order, the new row's last. */
export function drawnItems(scene: Scene, laid: LaidRows, held: RowsHeld): readonly DrawnItem[] {
  const by = itemsHeld(laid, held);
  const alike = alikeShapes(scene);
  return rowsLaid(laid).flatMap((row) =>
    row.items.map((it): DrawnItem => {
      const h = by.get(it.id) as ItemHeld;
      const t = it.token;
      const shown: RowShown =
        "thing" in t
          ? {
              look: scene.things.get(t.thing) as ThingLook,
              written: h.written,
              ...(alike.has(t.thing) ? { marked: true as const } : {}),
            }
          : "asked" in t && held.together !== null
            ? { number: held.together.number }
            : t;
      return { id: it.id, box: it.box, shown, look: h.struck ? "struck" : h.off ? "off" : "" };
    }),
  );
}

/**
 * The side each row hangs lower on: the other side of a supposition's, whatever the shapes weigh,
 * else the scene's tilt of a balance; a level row and the "?" none.
 */
export function lowerOf(scene: Scene, laid: LaidRows, held: RowsHeld): ReadonlyMap<number, Side> {
  const lower = new Map<number, Side>();
  for (const row of laid.rows) {
    const tilt = scene.balances[row.n - 1]?.tilt;
    if (tilt === "left" || tilt === "right") lower.set(row.n, tilt);
  }
  if (held.supposed !== null) {
    const tip = tipOf(held.supposed);
    lower.set(tip.row, tip.lower);
  }
  return lower;
}

/**
 * What the rows draw over their items as the state stands: each row's beam, level or tipped, and a
 * stroke across each item struck.
 */
export function rowStrokes(scene: Scene, laid: LaidRows, held: RowsHeld): readonly Drawn[] {
  const lower = lowerOf(scene, laid, held);
  const by = itemsHeld(laid, held);
  const w = laid.sizes.stroke * laid.scale;
  return rowsLaid(laid).flatMap((row) => [
    beamFigure(row, lower.get(row.n) ?? null, laid.sizes),
    ...row.items
      .filter((it) => by.get(it.id)?.struck === true)
      .map((it) => {
        const { x, y, width, height } = it.box;
        return bar(
          "strike",
          x + width * 0.1,
          y + height * 0.9,
          x + width * 0.9,
          y + height * 0.1,
          w,
        );
      }),
  ]);
}

/**
 * What a state holds with the solver's numbers written over it: a shape's number supposed goes with
 * its rings and the rows it breaks where a showing writes that shape's number, since the rows then
 * read with the solver's; and so does what one of each is supposed to come to where a showing writes
 * the number asked.
 */
export function heldUnder(held: RowsHeld, shown: Values | undefined, asked?: number): RowsHeld {
  const covered =
    held.guess !== null && shown !== undefined && Object.hasOwn(shown, held.guess.shape);
  const under = covered ? { ...held, guess: null, breaks: [] } : held;
  return asked === undefined ? under : { ...under, together: null };
}

/** The word beside each row a shape's number supposed breaks, in the text language. */
export const rowNotes = (laid: LaidRows, held: RowsHeld, lang: Language): readonly Drawn[] =>
  laid.rows
    .filter((row) => held.breaks.includes(row.n))
    .map(({ note }) => words("row-note", note.x, note.y, laid.sizes.note.size, said(lang).misfit));

/**
 * What a supposition of one of each makes of the new row, "3 × 75 = 225,", and the number it holds where
 * that is another, "not 150"; nothing while the new row does not hold as many of each.
 */
function togetherSaid(laid: LaidRows, held: RowsHeld, lang: Language): readonly string[] {
  const made = held.together?.sum ?? null;
  if (made === null || held.together === null) return [];
  const { times, number, fits } = made;
  const reckoned = times === 1 ? `${number}` : `${times} × ${held.together.number} = ${number}`;
  return fits ? [reckoned] : [`${reckoned},`, said(lang).butIs(sumNumber(laid))];
}

/** What a supposition of one of each makes of the new row, under the "?", red where it does not fit. */
export function togetherNote(laid: LaidRows, held: RowsHeld, lang: Language): readonly Drawn[] {
  const lines = togetherSaid(laid, held, lang);
  const note = laid.sum?.note ?? null;
  if (note === null) return [];
  const widest = Math.max(1, ...lines.map((line) => reckon(line)));
  const size = Math.min(laid.sizes.note.size, note.width / widest);
  const fits = held.together?.sum?.fits === true ? " fits" : "";
  const top = note.y - ((lines.length - 1) * size * LEADING) / 2;
  return lines.map((line, i) =>
    words(`row-note${fits}`, note.x, top + i * size * LEADING, size, line),
  );
}

/** The number the new row holds, 0 while it is empty. */
const sumNumber = (laid: LaidRows): number =>
  laid.sum?.row?.items.reduce((n, { token }) => ("number" in token ? token.number : n), 0) ?? 0;

/** The words on the place of the new row while it is empty, and on its button, in the text language. */
export function sumWords(laid: LaidRows, lang: Language): readonly Drawn[] {
  const { sum } = laid;
  if (sum === null) return [];
  const w = said(lang);
  const middle = (b: Box) => [b.x + b.width / 2, b.y + b.height / 2] as const;
  const { button, sizes } = sum;
  const empty = sum.less ? w.emptyLess : w.emptyRow;
  const label = "shared" in sum.joined ? w.share : w.half;
  return [
    ...(sum.row === null ? [words("sum-words", ...middle(sum.box), sizes.words, empty)] : []),
    ...(button === null
      ? []
      : [
          words(
            `halve-words${looksOf(button.look)}`,
            ...middle(button.box),
            sizes.half.size,
            label,
          ),
        ]),
  ];
}

/**
 * What the new row and its button show, by their parts: a row that it is in it, or off its half or
 * off it; the place what it holds, or that it is empty; the button that a half or a share is taken,
 * or that none can be.
 */
function sumLooks(
  laid: LaidRows,
  held: RowsHeld,
  lang: Language,
): readonly (readonly [string, string])[] {
  const { sum } = laid;
  if (sum === null) return [];
  const w = said(lang);
  const { joined } = sum;
  const { rows, off } = joined;
  const taken = "shared" in joined ? w.sharedBy(joined.shared) : w.halved(joined.halves);
  const offSaid = "shared" in joined ? w.offRow : w.offHalf;
  const buttonSaid = [
    ...(isShared(joined) ? [taken] : []),
    ...(sum.button?.look === "cannot" ? [w.notNow] : []),
  ];
  const holds = sum.row === null ? w.empty : w.holdsRow(sum.row.items.length - 1, sumNumber(laid));
  const supposed = togetherSaid(laid, held, lang).join(" ");
  return [
    ...rows.map((n) => [`row-${n}`, off.includes(n) ? offSaid : w.joined] as const),
    ...off.map((n) => [`row-${n}`, offSaid] as const),
    [sum.id, supposed === "" ? holds : `${holds}, ${w.supposed} ${supposed}`],
    ...(sum.button === null || sum.button.look === "can"
      ? []
      : [[sum.button.id, buttonSaid.join(", ")] as const]),
  ];
}

/** The "?" of the rows, by its part. */
const askedItems = (laid: LaidRows): readonly string[] =>
  laid.rows.flatMap((row) => row.items).flatMap((it) => ("asked" in it.token ? [it.id] : []));

/**
 * What each part shows of the state, in words, by its ID: a shape the number written in it, an
 * item taken off both sides or supposed taken off, a row that tips and which side is lower or that
 * a shape's number supposed breaks, what the new row and its button show, and the number chosen in
 * the box. Every other part shows nothing.
 */
export function rowLooks(
  scene: Scene,
  laid: LaidRows,
  held: RowsHeld,
  lang: Language,
): ReadonlyMap<string, string> {
  const w = said(lang);
  const looks = new Map<string, string>();
  for (const [id, h] of itemsHeld(laid, held)) {
    const look = [
      h.written === null ? "" : `${h.guessed ? w.supposed : w.written} ${h.written}`,
      h.struck ? w.taken : "",
      h.off ? w.off : "",
    ].filter((x) => x !== "");
    if (look.length > 0) looks.set(id, look.join(", "));
  }
  for (const [n, side] of lowerOf(scene, laid, held)) looks.set(`row-${n}`, w.tips[side]);
  for (const n of held.breaks) looks.set(`row-${n}`, w.misfit);
  for (const [id, look] of sumLooks(laid, held, lang)) looks.set(id, look);
  if (held.together !== null) {
    for (const id of askedItems(laid)) looks.set(id, `${w.supposed} ${held.together.number}`);
  }
  if (held.chosen !== null) looks.set(numberPart(held.chosen), w.chosen);
  return looks;
}

/**
 * The marks the state and the panel lay on the rows, in order, the last over the others: the "=" of
 * a row a supposition tips, or that a shape's number supposed breaks, and every copy of that shape;
 * what one of each is supposed to come to, and the new row's "=" where it does not fit; the number chosen; and every copy of the shape the panel holds chosen.
 */
export function rowMarks(laid: LaidRows, held: RowsHeld, shape: string | null): readonly Mark[] {
  const items = rowsLaid(laid).flatMap((row) => row.items);
  const guess = held.guess;
  return [
    ...(held.supposed === null ? [] : [{ id: `row-${held.supposed.row}-eq`, kind: "break" }]),
    ...held.breaks.map((n) => ({ id: `row-${n}-eq`, kind: "break" })),
    ...(held.together?.sum?.fits === false ? [{ id: `${SUM}-eq`, kind: "break" }] : []),
    ...(held.together === null ? [] : askedItems(laid).map((id) => ({ id, kind: "supposed" }))),
    ...(guess === null
      ? []
      : items.filter((it) => isOf(it, guess.shape)).map((it) => ({ id: it.id, kind: "supposed" }))),
    ...(held.chosen === null ? [] : [{ id: numberPart(held.chosen), kind: "chosen" }]),
    ...(shape === null
      ? []
      : items.filter((it) => isOf(it, shape)).map((it) => ({ id: it.id, kind: "picked" }))),
  ];
}
