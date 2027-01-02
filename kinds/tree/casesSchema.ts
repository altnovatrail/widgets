// What the schema of the kind tree says of its three modes of equal cases: partners, the orders of
// names or the throws of two dice that an exchange joins; middle, the cases by their middle digit or
// town; and throws, the table of two throws or of two things drawn at once. The goals of each, their
// moves and what a state holds of them, and what may stand beside each. A scene the kind refuses for
// a reason a schema cannot say — a thing the scene does not name or none uses, two names of one
// first letter, a name in both rules, a road joined twice, a case the scene lacks, every cell lucky
// or none — may still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { type CasesMode, casesAsks, casesModes, casesMoves } from "./casesForms.js";
import { maxDigit, maxTownRoads, maxTowns, middleIs, minDigit, minTowns } from "./middle.js";
import { diceRules, maxDieFaces, maxNames, minFaces, minNames } from "./partners.js";
import { maxInCell, maxPlayed, maxSides, minSides, parities, writeNames } from "./throws.js";

type Schema = { readonly [keyword: string]: Json };
type Members = { readonly [name: string]: Schema };

const plain = (description: string): Schema => ({ description });
const flag = (description: string): Schema => ({ description, type: "boolean" });
const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});
const oneOfThese = (description: string, names: readonly string[]): Schema => ({
  description,
  enum: [...names],
});
const thingRef: Schema = { description: "A thing of the scene.", $ref: "#/$defs/thing-id" };

const list = (
  description: string,
  items: Schema,
  min: number,
  max: number,
  once = true,
): Schema => ({
  description,
  type: "array",
  items,
  minItems: min,
  maxItems: max,
  ...(once ? { uniqueItems: true } : {}),
});

const closed = (description: string, properties: Members, required: readonly string[]): Schema => ({
  description,
  type: "object",
  properties,
  required: [...required],
  unevaluatedProperties: false,
});

const having = (names: readonly string[]): Schema => ({
  description: `${names.join(" and ")}.`,
  properties: Object.fromEntries(names.map((name) => [name, plain(`${name}.`)])),
  required: [...names],
});

/** One form of a mode or another: the members each needs, and those of the other, which it may not have. */
const forms = (
  ...each: readonly { readonly needs: readonly string[]; readonly never: readonly string[] }[]
): Json[] =>
  each.map(({ needs, never }) => ({
    ...having(needs),
    not: { description: "A member of the other form.", anyOf: never.map((name) => having([name])) },
  }));

const partnersSchema: Schema = {
  description:
    'In place of the choices, the mode of partners: every order of three or four names on a card, each beside the order an exchange of two names makes of it, its partner; or every throw of two dice in a table, a throw and the one with the two numbers exchanged partners, a throw of two alike its own. A card is the part of its names joined by dots, "ana.ben.cem", or "throw-3-5", the red die\'s number first.',
  type: "object",
  properties: {
    names: list(
      `The names, ${minNames} to ${maxNames}, every thing of the scene, each with a first letter of its own, which a card writes.`,
      thingRef,
      minNames,
      maxNames,
    ),
    before: list(
      "With names, the statement's rules, one or two with no name in both: the first of the two names stands before the second, next to it or not. An exchange makes of a card that keeps a rule one that breaks it; two rules make fours in place of pairs.",
      list("The one before, and the other.", thingRef, 2, 2),
      1,
      2,
    ),
    dice: closed(
      "In place of names, two dice, one red and one blue.",
      {
        faces: whole("The faces of each, numbered from 1.", minFaces, maxDieFaces),
        red: oneOfThese(
          "The rule: more, the red die shows more than the blue; least, at least as much, which its own partners keep too.",
          diceRules,
        ),
      },
      ["faces", "red"],
    ),
  },
  oneOf: forms(
    { needs: ["names", "before"], never: ["dice"] },
    { needs: ["dice"], never: ["names", "before"] },
  ),
  unevaluatedProperties: false,
};

const middleSchema: Schema = {
  description:
    'In place of the choices, the mode of cases by the middle one: numbers of three digits whose middle digit is larger, or smaller, than both others, a case for each middle digit, or pairs of roads that meet in a town, a case for each town. A case holds its middle and the choices each of its two ends has, and is the part "case-5" or "case-<town>"; where the scene plays ends, a number a tap writes at the case open is the part "count-4".',
  type: "object",
  properties: {
    to: whole("The digits, from 1 to this one.", minDigit, maxDigit),
    is: oneOfThese("With to, what the middle digit is beside both others.", middleIs),
    alike: flag("With to, whether the two ends may be one digit; true where left out."),
    towns: list(
      `In place of digits, the towns of a map, ${minTowns} to ${maxTowns}, every thing of the scene, each a name with a first letter of its own; of four the first lies in the middle.`,
      thingRef,
      minTowns,
      maxTowns,
    ),
    roads: list(
      "With towns, the roads, each by the two towns it joins, one at most between two.",
      list("The two towns.", thingRef, 2, 2),
      2,
      maxTownRoads,
    ),
    order: flag(
      "With towns, whether a way is walked, in by one road and out by the other, so that a pair of roads is two ways; false where left out, a pair one way.",
    ),
    opens: list(
      "The cases alone a tap may open, by their middle digit in figures or their town; every one where left out.",
      plain("A case."),
      1,
      maxDigit,
    ),
    products: flag(
      "Whether an open case writes how many ways it has, and the line under them their sum with no total; false where left out.",
    ),
  },
  oneOf: forms(
    { needs: ["to", "is"], never: ["towns", "roads", "order"] },
    { needs: ["towns", "roads"], never: ["to", "is", "alike"] },
  ),
  unevaluatedProperties: false,
};

const bounds = (of: string): Schema => ({
  description: `The ${of} of the two numbers, within bounds or of a parity, one of them at least.`,
  type: "object",
  properties: {
    from: whole(`The least ${of}.`, 1, maxSides * maxSides),
    to: whole(`The greatest ${of}.`, 1, maxSides * maxSides),
    parity: oneOfThese(`The ${of}'s parity.`, parities),
  },
  minProperties: 1,
  unevaluatedProperties: false,
});

const cellPair: Schema = {
  description: "A cell, by its row and its column from 1.",
  type: "array",
  items: whole("The row, then the column.", 1, maxSides),
  minItems: 2,
  maxItems: 2,
};

const throwsSchema: Schema = {
  description:
    'In place of the choices, the mode of a table of equal cases: two throws, the first down the table and the second across, or two things drawn at once. A cell is the part "cell-4-6", its row first.',
  type: "object",
  properties: {
    sides: {
      description: `What a throw gives: the numbers from 1 to ${minSides} … ${maxSides}, or the things each way, where a thing may stand more than once, as two red balls do; every thing of the scene.`,
      oneOf: [
        whole("The greatest number.", minSides, maxSides),
        list("The things, by their IDs.", thingRef, minSides, maxSides, false),
      ],
    },
    drawn: flag(
      "Whether the two are drawn at once, so that nothing goes with itself and two in either order are one case: only the cells under the slanting line; false where left out.",
    ),
    lucky: {
      description:
        "What makes a case lucky, one rule, which marks nothing: sum or product of two numbers, alike, whether the two are alike, or both, each of them the thing named. A cell at least is lucky, and one is not.",
      type: "object",
      properties: {
        sum: bounds("sum"),
        product: bounds("product"),
        alike: flag("True for two alike, false for two unlike."),
        both: thingRef,
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    writes: oneOfThese(
      "What a cell writes of its two numbers; nothing where left out.",
      writeNames,
    ),
    fraction: flag(
      "Whether the line under the table gives the share of the cells marked in lowest terms, beside how many of how many; false where left out.",
    ),
    played: list(
      `Throws played, by their cells, a dot each, ${maxInCell} in one cell at most: to look at, and no goal reads them.`,
      cellPair,
      1,
      maxPlayed,
      false,
    ),
  },
  required: ["sides"],
  unevaluatedProperties: false,
};

/** The member of each mode. */
export const casesSchemas: Members = {
  partners: partnersSchema,
  middle: middleSchema,
  throws: throwsSchema,
};

const asked: { readonly [mode in CasesMode]: string } = {
  partners:
    "all, how many cards there are; keep, how many keep every rule; own, how many throws are their own partners, of two dice alone; each read off the scene. one, one card joined with its partners and no other, and every, each joined, only where the scene plays what joins them.",
  middle:
    "all, how many ways the cases make together; case, how many the case at makes; each read off the scene. open, the case at alone open, with the number of choices of each end where the scene plays ends; every, so each case that has a way; only where the scene plays case.",
  throws:
    "cases, how many cells there are; lucky, how many are lucky; chance, the lucky cells' share of all, its key the fraction's two numbers in lowest terms; each read off the scene. mark, every lucky cell marked and no other, only where the scene plays lucky.",
};

/** The goal of each mode. */
export const casesGoals: Members = Object.fromEntries(
  casesModes.map((mode) => {
    const ask = oneOfThese(asked[mode], casesAsks[mode]);
    const goal = closed(`What the goal asks of ${mode}.`, { ask }, ["ask"]);
    if (mode !== "middle") return [mode, goal];
    const at = plain("With case and open, the case, by its middle digit in figures or its town.");
    return [
      mode,
      {
        ...goal,
        properties: { ask, at },
        if: {
          description: "case or open.",
          properties: { ask: oneOfThese("case or open.", ["case", "open"]) },
          required: ["ask"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: having(["at"]),
        else: { description: "No case.", not: having(["at"]) },
      },
    ];
  }),
);

const thing = idPattern.source.slice(1, -1);
const caseName = `([1-${maxDigit}]|${thing})`;

/** The forms the modes add under $defs. */
export const casesDefs: Members = {
  card: {
    description:
      'A card of partners, by its part: its names\' IDs joined by dots, "ana.ben.cem", or a throw, the red die\'s number and the blue one\'s, "throw-3-5".',
    type: "string",
    pattern: `^(throw-[1-${maxDieFaces}]-[1-${maxDieFaces}]|${thing}(\\.${thing}){${minNames - 1},${maxNames - 1}})$`,
    maxLength: maxNames * (maxIdLength + 1) - 1,
  },
  case: {
    description: "A case, by its middle digit in figures or its town.",
    type: "string",
    pattern: `^${caseName}$`,
    maxLength: maxIdLength,
  },
  cell: {
    description: 'A cell of a table of throws, by its part: its row and its column, "cell-4-6".',
    type: "string",
    pattern: `^cell-[1-${maxSides}]-[1-${maxSides}]$`,
  },
};

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const choicesOfEnds = (description: string): Schema => whole(description, 0, maxDigit - 1);

const move = (description: string, name: string, value: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: value },
  required: [name],
});

/** The moves the modes add; suppose is the kind's own. */
export const casesMovesSchema: readonly Schema[] = [
  move(
    "On partners, a tap on a card: it is joined with its partner, or with the three the two exchanges make of it, or those joined let go.",
    "swap",
    ref("The card.", "card"),
  ),
  move(
    "On partners, a tap on the button: every card joined with its partners, or all let go.",
    "all",
    { description: "True, the move alone.", const: true },
  ),
  move(
    "On cases by the middle one, a tap on a case: it is opened, or folded back; where the scene plays ends, a case that has its number waits for another, and one that waits folds as another opens.",
    "case",
    ref("The case.", "case"),
  ),
  move(
    "On cases by the middle one, a tap on a number: it is written at the case that waits, as the choices each end has.",
    "ends",
    choicesOfEnds("The choices."),
  ),
  move(
    "On a table of throws, a tap on a cell: it is marked lucky, or its mark taken away.",
    "lucky",
    ref("The cell.", "cell"),
  ),
  move(
    "On a table of numbers, every cell of one sum marked at once, or its marks taken away, as a lesson's view lays them.",
    "sum",
    whole("The sum.", 2, 2 * maxSides),
  ),
];

/** The names the modes add to the moves. */
export const casesMoveNames = [...new Set(Object.values(casesMoves).flat())].filter(
  (name) => name !== "suppose",
);

/** The members the modes add to a state. */
export const casesState: Members = {
  joined: list(
    "On partners that plays swap or all, the pairs or fours joined, each by its first card, in the order they lie.",
    ref("A card.", "card"),
    0,
    (maxDieFaces * (maxDieFaces - 1)) / 2,
  ),
  opened: list(
    "On cases by the middle one that plays case, the cases open, in the order they lie.",
    ref("A case.", "case"),
    0,
    maxDigit,
  ),
  ends: {
    description:
      "On cases by the middle one that plays ends, the number written at each case open; a case that waits for its number left out.",
    type: "object",
    propertyNames: ref("A case.", "case"),
    additionalProperties: choicesOfEnds("The choices each end has."),
    maxProperties: maxDigit,
  },
  lucky: list(
    "On a table of throws that plays lucky or sum, the cells marked, row by row.",
    ref("A cell.", "cell"),
    0,
    maxSides * maxSides,
  ),
};

/** What a mode may hold: its own goal and moves, and none of another mode's members. */
const ownMode = (mode: CasesMode, others: readonly string[]): Schema => ({
  description: `Beside ${mode}, a goal of ${mode}, its own moves, and no member of another mode.`,
  if: having([mode]),
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "The mode's own goal and moves.",
    properties: {
      goal: {
        description: `Of ${mode}.`,
        properties: { [mode]: plain(`${mode}.`) },
        required: [mode],
        unevaluatedProperties: false,
      },
      moves: { description: "The mode's own.", items: oneOfThese("A move.", casesMoves[mode]) },
    },
    not: {
      description: "A member of another mode.",
      anyOf: others.map((name) => having([name])),
    },
  },
  else: {
    description: "No goal of the mode, nor a move of its own alone.",
    properties: {
      goal: { description: "Of another mode.", not: having([mode]) },
      moves: {
        description: "Those of other modes.",
        items: {
          description: "A move of another mode.",
          not: oneOfThese(
            "A move of this one.",
            casesMoves[mode].filter((name) => name !== "suppose"),
          ),
        },
      },
    },
  },
});

/** A goal that asks what only some moves reach, and the moves, one of which the scene plays. */
const asksMove = (mode: CasesMode, asks: readonly string[], moves: readonly string[]): Schema => ({
  description: `${asks.join(" and ")} asked only where the scene plays ${moves.join(" or ")}.`,
  if: {
    description: `A goal of ${asks.join(" or ")}.`,
    properties: {
      goal: {
        description: `Of ${mode}.`,
        properties: {
          [mode]: {
            description: `${asks.join(" or ")}.`,
            properties: { ask: oneOfThese(`${asks.join(" or ")}.`, asks), at: plain("at.") },
            required: ["ask"],
            unevaluatedProperties: false,
          },
        },
        required: [mode],
        unevaluatedProperties: false,
      },
    },
    required: ["goal"],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: plays(moves),
});

const plays = (moves: readonly string[]): Schema => ({
  description: `${moves.join(" or ")} played.`,
  properties: {
    moves: {
      description: `With ${moves.join(" or ")}.`,
      contains: oneOfThese(`${moves.join(" or ")}.`, moves),
    },
  },
  required: ["moves"],
});

/** What the schema's conditions say of the modes, beside the members of every other mode. */
export const casesConditions = (others: readonly string[]): readonly Schema[] => [
  ...casesModes.map((mode) =>
    ownMode(mode, [...others, ...casesModes.filter((other) => other !== mode)]),
  ),
  asksMove("partners", ["one"], ["swap"]),
  asksMove("partners", ["every"], ["swap", "all"]),
  asksMove("middle", ["open", "every"], ["case"]),
  asksMove("throws", ["mark"], ["lucky"]),
  {
    description: "ends only beside case.",
    if: plays(["ends"]),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: plays(["case"]),
  },
];
