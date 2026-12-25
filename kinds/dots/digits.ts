// The digits and signs of a scene of dots: a text of digits and of + − =, each symbol laid with
// sticks as a digital clock draws it, one after the other. A symbol is named by its place in the
// text from 1, s1, and a place of a stick by its symbol and its name there, s1:top. A digit has
// seven places and is read by the table below; a plus has two, an equals two and a minus one. A
// move lays a stick on a place with none, or lifts a stick and puts it on such a place of its own
// number, a number being the digits that stand side by side; or, where the scene says a stick goes
// across, on such a place of any symbol, so that a minus has a place for the stick that makes it a
// plus. What a goal asks is worked out here,
// with no solver: the sticks that lie, every text one stick moved makes, whether a sum is true, and
// the moves that bring a layout of sticks nearer to another.
import { string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { byCodeUnits } from "./sticks.js";

/** The most symbols of a text: a sum of two numbers up to 20, as "12+8=20", and one more. */
export const maxSymbols = 8;

const numberPattern = "(0|[1-9][0-9]*)";
const sidePattern = `${numberPattern}([+-]${numberPattern})*`;

/**
 * A text, for the schema: a number, numbers joined by + and -, or two such sides of one =; no
 * number of several digits begins with 0, and the minus is the hyphen of ASCII.
 */
export const textPattern = `^${sidePattern}(=${sidePattern})?$`;

/** A sum, for the schema: a text with its =. */
export const sumPattern = `^${sidePattern}=${sidePattern}$`;

/** The places of a digit, in the order a child counts its sticks: from the top down, left first. */
export const digitPlaces = [
  "top",
  "upper-left",
  "upper-right",
  "middle",
  "lower-left",
  "lower-right",
  "bottom",
] as const;

/** The sticks of each sign: a plus less its upright stick reads as a minus. */
const signSticks: Readonly<Record<string, readonly string[]>> = {
  "+": ["across", "upright"],
  "-": ["across"],
  "=": ["upper", "lower"],
};

/** The places of a sign: of a minus where a stick goes across, a plus's two. */
const placesOf = (sign: string, across: boolean): readonly string[] | undefined =>
  signSticks[across && sign === "-" ? "+" : sign];

/** Every name a place has in a symbol, a digit's and then a sign's. */
export const placeNames = [...digitPlaces, "across", "upright", "upper", "lower"] as const;

/** A symbol's ID and a place's part, for the schema. */
export const symbolPattern = `^s[1-${maxSymbols}]$`;
export const symbolPlacePattern = `^s([1-${maxSymbols}]):(${placeNames.join("|")})$`;

/**
 * The topic's table: the sticks of each digit from 0 to 9, as a digital clock draws it — a 1 the
 * two right sticks, a 6 with its top, a 7 of three sticks, a 9 with its bottom. Any other set of a
 * digit's places is no digit.
 */
const digitSticks: readonly (readonly string[])[] = [
  ["top", "upper-left", "upper-right", "lower-left", "lower-right", "bottom"],
  ["upper-right", "lower-right"],
  ["top", "upper-right", "middle", "lower-left", "bottom"],
  ["top", "upper-right", "middle", "lower-right", "bottom"],
  ["upper-left", "upper-right", "middle", "lower-right"],
  ["top", "upper-left", "middle", "lower-right", "bottom"],
  ["top", "upper-left", "middle", "lower-left", "lower-right", "bottom"],
  ["top", "upper-right", "lower-right"],
  [...digitPlaces],
  ["top", "upper-left", "upper-right", "middle", "lower-right", "bottom"],
];

export interface TextSymbol {
  /** Its part: s and its place in the text, from 1. */
  readonly id: string;
  /** The digit or the sign the text gives it. */
  readonly char: string;
  /** Every place of it, in the order a child counts them. */
  readonly places: readonly string[];
  /** Which number of the text it is a digit of, from 0 at the left; null for a sign. */
  readonly number: number | null;
}

export interface Digits {
  readonly text: string;
  /** Whether a stick goes from any symbol to any other, a sign too, not within one number alone. */
  readonly across: boolean;
  readonly symbols: readonly TextSymbol[];
}

/**
 * Where the sticks lie: for each symbol of a text, in its order, the places that hold a stick, by
 * their names in the order of their code units, as a state holds them.
 */
export type Layout = readonly (readonly string[])[];

/** A place of a text: its symbol, from 0, and its name there. */
interface Spot {
  readonly symbol: number;
  readonly place: string;
}

/** The part of a place of a symbol. */
export const placePart = (symbol: TextSymbol, place: string): string => `${symbol.id}:${place}`;

/** The symbols of a text the pattern matches. */
function symbolsOf(text: string, across: boolean): TextSymbol[] {
  let number = 0;
  return [...text].map((char, i): TextSymbol => {
    const sign = placesOf(char, across);
    if (sign !== undefined) {
      number++;
      return { id: `s${i + 1}`, char, places: sign, number: null };
    }
    return { id: `s${i + 1}`, char, places: digitPlaces, number };
  });
}

/** The sticks a symbol has as its text gives it. */
const sticksOf = ({ char, number }: TextSymbol): readonly string[] =>
  (number === null ? signSticks[char] : digitSticks[Number(char)]) as readonly string[];

/**
 * A text read from a scene, at the path given; undefined with its error added where it is none:
 * no string, longer than a text may be, or not by the pattern.
 */
export function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  across = false,
): Digits | undefined {
  const text = string(
    typeof value === "string" && value.length <= maxSymbols ? value : undefined,
    path,
    errors,
    new RegExp(textPattern),
    `a text of 1 to ${maxSymbols} symbols: a number, or numbers joined by + and - with at most one =, as "5+3=7"`,
  );
  return text === undefined ? undefined : { text, across, symbols: symbolsOf(text, across) };
}

/** The layout of a text as it is given. */
export const given = (digits: Digits): Layout =>
  digits.symbols.map((symbol) => [...sticksOf(symbol)].sort(byCodeUnits));

/** Whether two lists hold the same places, each once. */
const same = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((place) => b.includes(place));

/** Whether two layouts of one text are one. */
export const sameLayout = (a: Layout, b: Layout): boolean =>
  a.every((held, i) => same(held, b[i] as readonly string[]));

/**
 * What a symbol reads as with sticks on the places given: a digit by the table, or a sign, a plus
 * with its stick across alone a minus and a minus with an upright one a plus; null where it is no
 * digit and no sign.
 */
export function readsAs(symbol: TextSymbol, held: readonly string[]): string | null {
  if (symbol.number !== null) {
    const digit = digitSticks.findIndex((sticks) => same(sticks, held));
    return digit === -1 ? null : String(digit);
  }
  const signs = symbol.char === "=" ? ["="] : ["+", "-"];
  return signs.find((sign) => same(held, signSticks[sign] as readonly string[])) ?? null;
}

/**
 * Where a symbol's sticks lie in each of its readings, as a layout holds them: of each digit from
 * 0, of the two of a sign a stick more or less makes, or of the one a sign keeps.
 */
export const readingsOf = (symbol: TextSymbol): readonly (readonly string[])[] =>
  (symbol.number === null ? Object.values(signSticks) : digitSticks)
    .filter((sticks) => readsAs(symbol, sticks) !== null)
    .filter((sticks) => sticks.every((place) => symbol.places.includes(place)))
    .map((sticks) => [...sticks].sort(byCodeUnits));

/**
 * The text a layout reads as; null where a symbol is no digit and no sign, or a number of several
 * digits begins with 0.
 */
export function textAt(digits: Digits, layout: Layout): string | null {
  const chars = digits.symbols.map((symbol, i) => readsAs(symbol, layout[i] as readonly string[]));
  const text = chars.join("");
  return chars.includes(null) || text.search(new RegExp(textPattern)) === -1 ? null : text;
}

/** The place a part names in a text; undefined where it names none of it. */
function spotOf(digits: Digits, part: unknown): Spot | undefined {
  const found = typeof part === "string" ? new RegExp(symbolPlacePattern).exec(part) : null;
  if (found === null) return undefined;
  const symbol = Number(found[1]) - 1;
  const place = found[2] as string;
  return digits.symbols[symbol]?.places.includes(place) ? { symbol, place } : undefined;
}

const holds = (layout: Layout, { symbol, place }: Spot): boolean =>
  (layout[symbol] as readonly string[]).includes(place);

/** The layout with a stick on a place more, or with the stick of a place gone. */
const changed = (layout: Layout, { symbol, place }: Spot, lies: boolean): Layout =>
  layout.map((held, i) => {
    if (i !== symbol) return held;
    return lies ? [...held, place].sort(byCodeUnits) : held.filter((one) => one !== place);
  });

/** Whether two places are of one number: digits that stand side by side, and no sign. */
function ofOneNumber(digits: Digits, a: Spot, b: Spot): boolean {
  const number = digits.symbols[a.symbol]?.number ?? null;
  return number !== null && number === digits.symbols[b.symbol]?.number;
}

/** The layout a move leads to, or the code of its refusal. */
export type Changed =
  { readonly ok: true; readonly layout: Layout } | { readonly ok: false; readonly reason: string };

const refuse = (reason: string): Changed => ({ ok: false, reason });

/**
 * A stick laid on a place of the text, by its part: refused at what is no place of the text,
 * no-place, and where a stick lies, taken.
 */
export function layStick(digits: Digits, layout: Layout, at: unknown): Changed {
  const to = spotOf(digits, at);
  if (to === undefined) return refuse("no-place");
  if (holds(layout, to)) return refuse("taken");
  return { ok: true, layout: changed(layout, to, true) };
}

/**
 * A stick lifted from one place and put on another, each by its part: refused where the first
 * holds no stick, no-stick; where the second is no place of the text, no-place; where the two are
 * not of one number, other-number, a sign being of none; and where the second holds a stick,
 * taken, the place the stick was lifted from too. Where a stick goes across the two may be of any
 * symbols, but an equals keeps its two sticks, equals-stays, without which a text is no sum, and a
 * symbol keeps its last one, last-stick: a symbol gone would leave a gap that reads as nothing, or
 * another number of the digits beside it.
 */
export function moveStick(digits: Digits, layout: Layout, from: unknown, to: unknown): Changed {
  const lifted = spotOf(digits, from);
  if (lifted === undefined || !holds(layout, lifted)) return refuse("no-stick");
  const put = spotOf(digits, to);
  if (put === undefined) return refuse("no-place");
  if (digits.across && digits.symbols[lifted.symbol]?.char === "=") return refuse("equals-stays");
  if (!digits.across && !ofOneNumber(digits, lifted, put)) return refuse("other-number");
  if (holds(layout, put)) return refuse("taken");
  if (digits.across && lifted.symbol !== put.symbol && layout[lifted.symbol]?.length === 1) {
    return refuse("last-stick");
  }
  return { ok: true, layout: changed(changed(layout, lifted, false), put, true) };
}

/** Every place of a text, or those of them a layout holds a stick on or leaves empty. */
function spots(digits: Digits, layout: Layout, lies: boolean): Spot[] {
  return digits.symbols.flatMap((symbol, i) =>
    symbol.places
      .filter((place) => (layout[i] as readonly string[]).includes(place) === lies)
      .map((place): Spot => ({ symbol: i, place })),
  );
}

const partOf = (digits: Digits, { symbol, place }: Spot): string =>
  placePart(digits.symbols[symbol] as TextSymbol, place);

/** One stick moved: its two places by their parts, the text made, and whether within one number. */
export interface OneMove {
  readonly from: string;
  readonly to: string;
  readonly text: string;
  readonly within: boolean;
}

/**
 * Every text one stick of the text as given makes, moved to any empty place of any symbol, with
 * the move that makes it: the sticks from the left and each symbol's from the top, each tried in
 * the empty places in that order. A move that leaves a symbol no digit and no sign makes no text.
 */
export function oneMoves(digits: Digits): OneMove[] {
  const start = given(digits);
  const empty = spots(digits, start, false);
  return spots(digits, start, true).flatMap((from) =>
    empty.flatMap((to): OneMove[] => {
      const text = textAt(digits, changed(changed(start, from, false), to, true));
      if (text === null) return [];
      const within = ofOneNumber(digits, from, to);
      return [{ from: partOf(digits, from), to: partOf(digits, to), text, within }];
    }),
  );
}

/** What a side of a sum comes to: its numbers added and taken away in turn. */
function sideValue(side: string): number {
  let total = 0;
  let sign = 1;
  let number = "";
  for (const char of `${side}+`) {
    if (char === "+" || char === "-") {
      total += sign * Number(number);
      sign = char === "+" ? 1 : -1;
      number = "";
    } else {
      number += char;
    }
  }
  return total;
}

/** Whether a text is a sum that is true: it has an =, and both its sides come to one number. */
export function sumHolds(text: string): boolean {
  const [left, right] = text.split("=");
  return left !== undefined && right !== undefined && sideValue(left) === sideValue(right);
}

/** The sticks of the text as given, each symbol's by their parts in the order a child counts them. */
export const countedSticks = (digits: Digits): string[][] =>
  digits.symbols.map((symbol) => {
    const sticks = sticksOf(symbol);
    return symbol.places
      .filter((place) => sticks.includes(place))
      .map((place) => placePart(symbol, place));
  });

/**
 * The layout a goal's text asks of a scene's; undefined with its error added where no move makes
 * it: a text of another length, a sign where the scene's has another symbol — but a plus for a
 * minus, or a minus for a plus, where a stick goes across —, or the scene's own text, which is made
 * before a move.
 */
export function readTarget(
  digits: Digits,
  value: unknown,
  path: string,
  errors: SceneError[],
): Layout | undefined {
  const target = readText(value, path, errors, digits.across);
  if (target === undefined) return undefined;
  const alike =
    target.symbols.length === digits.symbols.length &&
    target.symbols.every((symbol, i) => {
      const { char, number } = digits.symbols[i] as TextSymbol;
      if (number !== null) return symbol.number !== null;
      return symbol.char === char || (digits.across && [char, symbol.char].every(isPlusOrMinus));
    });
  if (!alike || target.text === digits.text) {
    errors.push({
      path,
      message: digits.across
        ? "another text of the scene's symbols: a digit for each digit, a plus or a minus for each of the two, and each = as it is"
        : "another text of the scene's symbols: a digit for each digit and each sign as it is, which no move changes",
    });
    return undefined;
  }
  return given(target);
}

const isPlusOrMinus = (char: string): boolean => char === "+" || char === "-";

/** A move of a stick or a stick laid, as the kind's moves have them. */
export type StickMove =
  { readonly move: { readonly from: string; readonly to: string } } | { readonly lay: string };

/**
 * The moves that bring a layout nearer to the one asked, for the solver: each stick on a place
 * the layout asked leaves empty, moved to each place it may go to that the layout asked fills and
 * this one does not, the sticks from the left and each symbol's from the top; then a stick laid on
 * each such place of a number that holds fewer sticks than it is asked. So every move listed is
 * one of the fewest, and the scene's graph holds the ways to the text and nothing beside them.
 */
export function towards(
  digits: Digits,
  layout: Layout,
  target: Layout,
  plays: { readonly move: boolean; readonly lay: boolean },
): StickMove[] {
  // A number's digits are counted together, and a sign by itself; the whole text where a stick
  // goes across it.
  const group = (spot: Spot): number =>
    digits.across ? 0 : ((digits.symbols[spot.symbol] as TextSymbol).number ?? -1 - spot.symbol);
  const off = spots(digits, layout, true).filter((spot) => !holds(target, spot));
  const on = spots(digits, target, true).filter((spot) => !holds(layout, spot));
  const count = (of: Layout, number: number): number =>
    spots(digits, of, true).filter((spot) => group(spot) === number).length;
  const moves = off.flatMap((from) =>
    on
      .map((to) => ({ from: partOf(digits, from), to: partOf(digits, to) }))
      .filter(({ from, to }) => moveStick(digits, layout, from, to).ok)
      .map((move): StickMove => ({ move })),
  );
  const lays = on
    .filter((to) => count(layout, group(to)) < count(target, group(to)))
    .map((to): StickMove => ({ lay: partOf(digits, to) }));
  return [...(plays.move ? moves : []), ...(plays.lay ? lays : [])];
}
