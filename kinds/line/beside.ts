// The operation beside: number cards to lay in a row, with a rule for two neighbours — their sum is
// a square, one goes into the other, they differ by one of two numbers or by so much at least. A
// card that fits beside one other alone stands at an end, so the row is built from the card with the
// fewest lines. The learner draws the lines or lays the row, a scene one of the two. A row and its
// mirror are one answer, and where the rule leaves more rows than one, a goal asks only what is the
// same in all of them. The rows are found by laying on, from every card, each card that fits.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { aloneRules, askedOf, kept, oneMember, readSwitch, refuse, switchSchema } from "./alone.js";
import type { Line, State } from "./line.js";
import { type Goal, holding, type Operation, type Schema } from "./operation.js";

/** The name of the operation and of the member of the state it keeps. */
export const BESIDE = "beside";

export const leastCards = 4;
export const mostCards = 8;
export const mostCardNumber = 99;
/** The most pairs that fit where the learner draws the lines: a state is each way of having drawn them. */
export const mostLines = 12;
/** The most rows, each with its mirror, a goal is asked of: a lesson's step lists every right one. */
export const mostRows = 64;

/** The rule of two neighbours. */
export type Rule =
  | { readonly sum: "square" }
  | { readonly goes_into: true }
  | { readonly differ: readonly number[] }
  | { readonly apart: number };

const plays = ["link", "lay"] as const;

export interface BesideOptions {
  readonly cards: readonly number[];
  readonly rule: Rule;
  /** Whether the learner draws the lines between the cards that fit, or lays the cards in a row. */
  readonly play: (typeof plays)[number];
  /** Whether every line of a card may be drawn at once. */
  readonly all: boolean;
  /** Whether the scene draws every line under a row to lay. */
  readonly drawn: boolean;
}

/** Two cards, the one the scene gives first before the other. */
export type Pair = readonly [number, number];

/** The cards at a state: the lines drawn, or the row laid and the two a fork's option stands at its ends. */
export interface Cards {
  readonly lines: readonly Pair[];
  readonly row: readonly number[];
  readonly ends?: Pair;
}

const size = (n: number): number => (n < 0 ? -n : n);

function isSquare(n: number): boolean {
  let root = 1;
  while (root * root < n) root++;
  return root * root === n;
}

/** Whether two cards may stand beside each other. */
export function fits(rule: Rule, a: number, b: number): boolean {
  const apart = size(a - b);
  if ("sum" in rule) return isSquare(a + b);
  if ("goes_into" in rule) {
    return divideWithRemainder(Math.max(a, b), Math.min(a, b)).remainder === 0;
  }
  return "differ" in rule ? rule.differ.includes(apart) : apart >= rule.apart;
}

/** Every pair of cards that fits, in the scene's order of the cards. */
export const pairsOf = ({ cards, rule }: BesideOptions): readonly Pair[] =>
  cards.flatMap((a, i) =>
    cards.slice(i + 1).flatMap((b): Pair[] => (fits(rule, a, b) ? [[a, b]] : [])),
  );

/** The cards a card fits beside. */
export const besideOf = ({ cards, rule }: BesideOptions, card: number): readonly number[] =>
  cards.filter((other) => other !== card && fits(rule, card, other));

/**
 * Every row of all the cards that keeps the rule, each read both ways, from the card with the
 * fewest neighbours on; undefined past the most a goal is asked of.
 */
export function rowsOf(options: BesideOptions): readonly (readonly number[])[] | undefined {
  const { cards } = options;
  const beside = new Map(cards.map((card) => [card, besideOf(options, card)] as const));
  const few = (card: number): number => beside.get(card)?.length ?? 0;
  const rows: (readonly number[])[] = [];
  const grow = (row: readonly number[]): void => {
    if (rows.length > mostRows) return;
    if (row.length === cards.length) {
      rows.push(row);
      return;
    }
    for (const next of beside.get(row.at(-1) as number) ?? []) {
      if (!row.includes(next)) grow([...row, next]);
    }
  };
  for (const first of [...cards].sort((a, b) => few(a) - few(b) || a - b)) grow([first]);
  return rows.length > mostRows ? undefined : rows;
}

const samePair = (a: Pair, b: readonly unknown[]): boolean =>
  (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

/** Two different cards of the scene, as a move or a state names them. */
function twoCards({ cards }: BesideOptions, value: unknown): Pair | undefined {
  const [a, b] = Array.isArray(value) && value.length === 2 ? (value as readonly unknown[]) : [];
  const found = [a, b].flatMap((n) => cards.filter((card) => card === n));
  return found.length === 2 && a !== b ? (found as unknown as Pair) : undefined;
}

/** The cards at a state, or undefined where its member is none of the scene's. */
export function cardsOf(options: BesideOptions, state: State): Cards | undefined {
  const o = state[BESIDE];
  if (!isObject(o)) return undefined;
  const held = Array.isArray(o.lines) ? (o.lines as readonly unknown[]) : [];
  const lines = pairsOf(options).filter(
    (pair) =>
      (options.play === "lay" && options.drawn) ||
      held.some((line) => Array.isArray(line) && samePair(pair, line)),
  );
  const row = Array.isArray(o.row) ? (o.row as readonly unknown[]) : [];
  const laid = row.filter((card, i): card is number => {
    const before = row[i - 1];
    if (!options.cards.includes(card as number) || row.indexOf(card) !== i) return false;
    return i === 0 || fits(options.rule, before as number, card as number);
  });
  if (laid.length !== row.length) return undefined;
  const ends = twoCards(options, o.ends);
  return { lines, row: laid, ...(ends === undefined ? {} : { ends }) };
}

/** A state's member: the lines where the learner draws them, else the row. */
const written = ({ play }: BesideOptions, { lines, row, ends }: Cards): Json => ({
  ...(play === "link" ? { lines: lines.map((pair) => [...pair]) } : { row: [...row] }),
  ...(ends === undefined ? {} : { ends: [...ends] }),
});

/**
 * The row with a card laid on its next place: behind its last, or, where it fits only there, before
 * its first; undefined where it fits at neither end.
 */
export function laidOn(
  { rule }: BesideOptions,
  row: readonly number[],
  card: number,
): readonly number[] | undefined {
  const [first, last] = [row[0], row.at(-1)];
  if (first === undefined || last === undefined || fits(rule, last, card)) return [...row, card];
  return fits(rule, first, card) ? [card, ...row] : undefined;
}

/** The cards a fork's ends leave between them that could not stand there: they fit beside one alone. */
export const stuckBetween = (options: BesideOptions, ends: Pair): readonly number[] =>
  options.cards.filter((card) => !ends.includes(card) && besideOf(options, card).length < 2);

const number = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});
const cardNumber = (description: string): Schema => number(description, 1, mostCardNumber);
const pairSchema = (description: string): Schema => ({
  description,
  type: "array",
  items: cardNumber("A card, by its number."),
  minItems: 2,
  maxItems: 2,
  uniqueItems: true,
});

const ruleNames = ["sum", "goes_into", "differ", "apart"] as const;

const ruleSchema: Schema = {
  description: "What two neighbours keep, one rule.",
  type: "object",
  properties: {
    sum: { description: "What their sum is: the square of a whole number.", const: "square" },
    goes_into: { description: "One goes into the other with nothing left.", const: true },
    differ: {
      description: "They differ by one of these numbers.",
      type: "array",
      items: cardNumber("How much."),
      minItems: 1,
      maxItems: 2,
      uniqueItems: true,
    },
    apart: number("They differ by so much at the least.", 2, mostCardNumber),
  },
  minProperties: 1,
  maxProperties: 1,
  unevaluatedProperties: false,
};

/** The rule of a scene, or undefined with its errors added. */
function readRule(value: unknown, path: string, errors: SceneError[]): Rule | undefined {
  const o = object(value, path, errors, [], ruleNames);
  const names = Object.keys(o ?? {});
  if (o === undefined) return undefined;
  if (names.length !== 1) {
    errors.push({ path, message: `one rule: ${ruleNames.join(", ")}` });
    return undefined;
  }
  const at = pointer(path, names[0] as string);
  if (o.sum !== undefined) {
    return string(o.sum, at, errors, ["square"], "square") === undefined
      ? undefined
      : { sum: "square" };
  }
  if (o.goes_into !== undefined) {
    if (o.goes_into === true) return { goes_into: true };
    errors.push({ path: at, message: "true" });
    return undefined;
  }
  if (o.apart !== undefined) {
    const apart = integer(o.apart, at, errors, 2, mostCardNumber);
    return apart === undefined ? undefined : { apart };
  }
  const all = array(o.differ, at, errors, 1, 2);
  const differ = all?.flatMap(
    (n, i) => integer(n, pointer(at, i), errors, 1, mostCardNumber) ?? [],
  );
  if (differ === undefined || differ.length !== all?.length) return undefined;
  if (new Set(differ).size === differ.length) return { differ };
  errors.push({ path: at, message: "a number named twice" });
  return undefined;
}

/** The cards of a scene, or undefined with their errors added. */
function readCards(value: unknown, path: string, errors: SceneError[]): number[] | undefined {
  const all = array(value, path, errors, leastCards, mostCards);
  const cards = all?.flatMap(
    (n, i) => integer(n, pointer(path, i), errors, 1, mostCardNumber) ?? [],
  );
  if (cards === undefined || cards.length !== all?.length) return undefined;
  if (new Set(cards).size === cards.length) return cards;
  errors.push({ path, message: "each card once" });
  return undefined;
}

/** What a move of a scene whose learner draws the lines leads to. */
function linked(options: BesideOptions, state: State, now: Cards, name: string, held: unknown) {
  const all = pairsOf(options);
  const isDrawn = (pair: Pair) => now.lines.some((line) => samePair(line, pair));
  const keep = (lines: readonly Pair[]) =>
    kept(state, BESIDE, written(options, { lines, row: [] }));
  if (name === "link") {
    const two = twoCards(options, held);
    if (two === undefined) return refuse("no-card");
    if (!fits(options.rule, ...two)) return refuse("no-fit");
    return keep(all.filter((pair) => isDrawn(pair) !== samePair(pair, two)));
  }
  if (!options.all) return refuse("one-by-one");
  if (!options.cards.some((card) => card === held)) return refuse("no-card");
  const own = (pair: Pair) => pair.some((card) => card === held);
  return all.filter(own).every(isDrawn)
    ? refuse("all-drawn")
    : keep(all.filter((pair) => own(pair) || isDrawn(pair)));
}

/** What a move of a scene whose learner lays the row leads to. */
function laid(options: BesideOptions, state: State, now: Cards, name: string, held: unknown) {
  const { row } = now;
  const card = options.cards.find((one) => one === held);
  const keep = (next: readonly number[]) =>
    kept(state, BESIDE, written(options, { lines: [], row: next }));
  if (card === undefined) return refuse("no-card");
  if (name === "take") {
    if (!row.includes(card)) return refuse("not-laid");
    if (card !== row[0] && card !== row.at(-1)) return refuse("not-an-end");
    return keep(row.filter((one) => one !== card));
  }
  if (row.includes(card)) return refuse("laid");
  const next = laidOn(options, row, card);
  return next === undefined ? refuse("no-fit") : keep(next);
}

export const beside: Operation<BesideOptions> = {
  name: BESIDE,
  schema: {
    options: {
      description: `Number cards and a rule for two neighbours of a row of them all. The learner draws a line between two cards that fit, at most ${mostLines} lines, or lays the cards in the row.`,
      type: "object",
      properties: {
        cards: {
          description: "The cards, each once, in the order they stand round.",
          type: "array",
          items: cardNumber("A card's number."),
          minItems: leastCards,
          maxItems: mostCards,
          uniqueItems: true,
        },
        rule: ruleSchema,
        play: { description: "What the learner does: link, or lay.", enum: [...plays] },
        all: switchSchema(
          "Whether all the lines of a card may be drawn at once, where play is link.",
        ),
        drawn: switchSchema("Whether the scene draws every line, where play is lay."),
      },
      required: ["cards", "rule", "play"],
      allOf: (
        [
          ["all", "lay"],
          ["drawn", "link"],
        ] as const
      ).map(
        ([member, play]): Json => ({
          description: `No ${member} where play is ${play}.`,
          not: {
            properties: {
              [member]: { description: "Given." },
              play: { description: "The other.", const: play },
            },
            required: [member, "play"],
          },
        }),
      ),
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of five: a line drawn between two cards that fit, or taken away; all the lines of a card; a card laid on the row's next place, behind its last card or, where it fits only there, before its first; a card at an end of the row taken back; or the two cards a fork's option stands at the ends.",
      type: "object",
      properties: {
        link: pairSchema("The two cards."),
        all: cardNumber("The card whose lines are drawn."),
        lay: cardNumber("The card laid."),
        take: cardNumber("The card taken back."),
        suppose: pairSchema("The cards supposed at the ends."),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: BESIDE,
      schema: {
        description: "The lines drawn, or the row laid.",
        type: "object",
        properties: {
          lines: {
            description: "The lines, each by its two cards, in the scene's order.",
            type: "array",
            items: pairSchema("A line."),
            maxItems: mostLines,
          },
          row: {
            description: "The cards laid, from the row's first.",
            type: "array",
            items: cardNumber("A card."),
            maxItems: mostCards,
            uniqueItems: true,
          },
          ends: pairSchema("The cards a fork's option stands at the ends."),
        },
        oneOf: [
          holding("The lines.", "lines", { description: "Given." }),
          holding("The row.", "row", { description: "Given." }),
        ],
        unevaluatedProperties: false,
      },
    },
  },
  scene: aloneRules(BESIDE),

  read(value: unknown, _line: Line, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, ["cards", "rule", "play"], ["all", "drawn"]);
    if (o === undefined) return undefined;
    const cards = readCards(o.cards, pointer(path, "cards"), errors);
    const rule = readRule(o.rule, pointer(path, "rule"), errors);
    const playPath = pointer(path, "play");
    const play = string(o.play, playPath, errors, plays, `one of ${plays.join(", ")}`);
    const all = readSwitch(o.all, pointer(path, "all"), errors);
    const drawn = readSwitch(o.drawn, pointer(path, "drawn"), errors);
    if (all && play === "lay") {
      errors.push({ path: pointer(path, "all"), message: "lines at once only where play is link" });
    }
    if (drawn && play === "link") {
      errors.push({ path: pointer(path, "drawn"), message: "lines drawn only where play is lay" });
    }
    if (errors.length > before || cards === undefined || rule === undefined) return undefined;
    const options = { cards, rule, play: play as BesideOptions["play"], all, drawn };
    const pairs = pairsOf(options).length;
    if (play === "link" && pairs > mostLines) {
      errors.push({
        path,
        message: `at most ${mostLines} pairs that fit where the learner draws the lines, not ${pairs}`,
      });
      return undefined;
    }
    return options;
  },

  start: (_line: Line, options: BesideOptions): Json => written(options, { lines: [], row: [] }),

  play(_line: Line, options: BesideOptions, state: State, move: Json) {
    const [name = "", held] = oneMember(move) ?? [];
    const now = cardsOf(options, state);
    if (now === undefined) return refuse("no-cards");
    if (name === "suppose") {
      const ends = twoCards(options, held);
      if (ends === undefined) return refuse("no-card");
      const { lines } = now;
      return kept(state, BESIDE, written(options, { lines, row: [], ends }));
    }
    if (!["link", "all", "lay", "take"].includes(name)) return refuse("not-a-move");
    const links = name === "link" || name === "all";
    if (links !== (options.play === "link")) return refuse(links ? "no-links" : "no-row");
    return (links ? linked : laid)(options, state, now, name, held);
  },

  // A supposition is a fork's, no step of the learner's own way, so the search tries none.
  moves(_line: Line, options: BesideOptions, state: State) {
    const now = cardsOf(options, state);
    if (now === undefined) return [];
    if (options.play === "link") {
      const left = pairsOf(options).filter((pair) => !now.lines.some((l) => samePair(l, pair)));
      const more = options.cards.filter((card) => left.some((pair) => pair.includes(card)));
      return [
        ...pairsOf(options).map((pair) => ({ link: [...pair] })),
        ...(options.all ? more.map((all) => ({ all })) : []),
      ];
    }
    const { row } = now;
    const takes = [...new Set([row[0], row.at(-1)])].flatMap((take) =>
      take === undefined ? [] : [{ take }],
    );
    return [
      ...options.cards
        .filter((card) => !row.includes(card) && laidOn(options, row, card) !== undefined)
        .map((lay) => ({ lay })),
      ...takes,
    ];
  },
};

const asked = ["ends", "middle", "row"] as const;

export interface BesideValueOptions {
  readonly of: (typeof asked)[number];
  /** Every right row, each read both ways. */
  readonly rows: readonly (readonly number[])[];
  readonly options: BesideOptions;
}

const ascending = (two: readonly number[]): readonly number[] => [...two].sort((a, b) => a - b);

/** What a goal asks of a row: its two ends, the smaller first, or the card in its middle. */
function answerIn(of: BesideValueOptions["of"], row: readonly number[]): readonly number[] {
  if (of === "ends") return ascending([row[0], row.at(-1)] as number[]);
  return of === "middle" ? [row[(row.length - 1) / 2] as number] : [];
}

/** The cards at the ends of every right row, the one in its middle, or the row itself. */
export const besideValue: Goal<BesideValueOptions> = {
  name: "beside_value",
  schema: {
    description: `What stands in the row of all the cards that keeps the rule: the cards at its two ends, two numbers, the smaller first; the card in the middle of an odd count; or the row itself, the fewest moves to lay it. Every right row gives the same, and there are at most ${mostRows} of them, each read both ways. Met once such a row is laid, or, where the learner draws the lines, once every line is. The scene allows the operation beside.`,
    type: "object",
    properties: {
      of: { description: "What is asked of the row.", enum: [...asked] },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _line, path, errors, _counters, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    const options = askedOf<BesideOptions>(BESIDE, operations, path, errors);
    if (o === undefined) return undefined;
    const ofPath = pointer(path, "of");
    const named = string(o.of, ofPath, errors, asked, `one of ${asked.join(", ")}`);
    if (errors.length > before || options === undefined) return undefined;
    const of = named as BesideValueOptions["of"];
    const wrong = (message: string) => {
      errors.push({ path: ofPath, message });
      return undefined;
    };
    if (of === "row" && options.play === "link") return wrong("a row only where play is lay");
    if (of === "middle" && options.cards.length % 2 === 0) {
      return wrong("the middle only of an odd count of cards");
    }
    const rows = rowsOf(options);
    if (rows === undefined) return wrong(`at most ${mostRows} rows that keep the rule`);
    if (rows.length === 0) return wrong("cards that stand in a row by the rule");
    const answers = new Set(rows.map((row) => answerIn(of, row).join(" and ")));
    if (answers.size > 1) {
      return wrong(`an answer the same in every row, not ${[...answers].join("; ")}`);
    }
    return { of, rows, options };
  },
  meets(_line, { rows, options }, state) {
    const now = cardsOf(options, state);
    if (now === undefined) return false;
    if (now.ends !== undefined) {
      const ends = ascending(now.ends).join();
      return rows.some((row) => answerIn("ends", row).join() === ends);
    }
    return options.play === "link"
      ? now.lines.length === pairsOf(options).length
      : rows.some((row) => row.join() === now.row.join());
  },
  asks(_line, { of, rows, options }): Ask<State> {
    if (of === "row") return { key: "fewest" };
    const answer = answerIn(of, rows[0] as readonly number[]);
    const witness = {
      fit: options.cards.map((card) => [card, besideOf(options, card).length]),
      rows: rows
        .filter((row) => (row[0] as number) < (row.at(-1) as number))
        .map((row) => [...row]),
    };
    return of === "ends"
      ? { key: "values", values: answer, witness }
      : { key: "value", value: answer[0] as number, witness };
  },
};
