// The cases a sentence heard crosses out. Each who speaks sees a part of what is hidden — a card of
// their own, the sum of two, the caps of those in front —, and everybody hears what is said: "I do
// not know" leaves the cases in which the speaker could not have known, "I know" those in which they
// could. So each sentence has a row of what its speaker may see, the learner crosses in it what the
// words rule out, and the next sentence is heard on what is left.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  closed,
  isNamed,
  isWhole,
  namedSchema,
  oneMember,
  oneOfMoves,
  type Picture,
  type PictureGoal,
  type PicturePart,
  refuse,
  type Schema,
  wholeSchema,
} from "./alone.js";

/** The picture's name, in a scene, a move and a state. */
export const HEARD = "heard";

const leastCards = 3;
/** A phone's panel holds so many cards in a line, each a target. */
const mostCards = 8;
/** The most cards whose sums of two are told: eleven sums, in two lines of a phone. */
const mostSummed = 7;
const largestCard = 99;
/** What two cards add up to at most. */
export const largestSum = 2 * largestCard - 1;
/** The most cases of a sentence's row: two lines of a phone. */
const mostCases = 16;
/** The most sentences: each is a row of the panel under a step's words. */
export const mostHeard = 2;
/** The most characters of a speaker's name. */
const mostName = 12;
/** A speaker sees two caps at most, those of the two in front. */
const people = { least: 2, most: 3 } as const;
const mostCaps = 5;
export const capColours = ["white", "blue", "red"] as const;
export type Cap = (typeof capColours)[number];

/** What a speaker may see: a number, with the ways two cards make it, or caps from the front on. */
export interface Case {
  readonly id: string;
  readonly number: number | null;
  readonly ways: readonly (readonly [number, number])[];
  readonly caps: readonly Cap[];
}

/** A sentence heard, with the row of what its speaker may see. */
export interface Heard {
  readonly name: string;
  readonly knows: boolean;
  readonly cases: readonly Case[];
  /** The cases left once it is heard, after all those before. */
  readonly left: ReadonlySet<string>;
  /** Of each case that may still be, whether who sees it knows the answer. */
  readonly tells: ReadonlyMap<string, boolean>;
}

export interface HeardOptions {
  readonly sees: "card" | "sum" | "caps";
  readonly says: readonly Heard[];
  /** Whether the panel writes under each sum the pairs of cards that make it. */
  readonly ways: boolean;
  /** Whether a fork may suppose the cases left. */
  readonly suppose: boolean;
}

export interface HeardGoal extends PictureGoal {
  readonly asks: "left" | "left-count" | "left-number";
  /** The sentence it asks after, from 1. */
  readonly after: number;
}

/** What a state holds, read: how many sentences are heard, the cases crossed, a fork's supposition. */
export interface Hearing {
  readonly at: number;
  readonly crossed: readonly string[];
  readonly supposed: readonly string[] | null;
}

/** A case of a sentence's row: "1:6", by the sentence from 1 and what its speaker sees. */
export const caseAt = (row: number, id: string): string => `${row}:${id}`;
export const casePart = (at: string): string => `case:${at}`;
export const sentencePart = (row: number): string => `says:${row}`;
/** The button that lets the next sentence be heard. */
export const NEXT = "next";

/** One way the hidden things may lie: what each who speaks sees, and what each is asked. */
interface World {
  readonly sees: readonly Case[];
  readonly knows: readonly string[];
}

const number = (n: number, ways: Case["ways"] = []): Case => ({
  id: String(n),
  number: n,
  ways,
  caps: [],
});

/** Two people each with a card of their own, asked whose is larger. */
const cardWorlds = (cards: readonly number[]): readonly World[] =>
  cards.flatMap((a) =>
    cards
      .filter((b) => b !== a)
      .map((b) => {
        const larger = a > b ? "first" : "second";
        return { sees: [number(a), number(b)], knows: [larger, larger] };
      }),
  );

/** Two of the cards hidden, one person told their sum and asked which they are. */
function sumWorlds(cards: readonly number[]): readonly World[] {
  const pairs = cards.flatMap((a, i) => cards.slice(i + 1).map((b) => [a, b] as const));
  return pairs.map(([a, b]) => {
    const sum = a + b;
    const ways = pairs.filter(([c, d]) => c + d === sum);
    return { sees: [number(sum, ways)], knows: [`${a} ${b}`] };
  });
}

/** People one behind another, a cap on each, the last asked first: each sees those in front. */
function capWorlds(caps: readonly (readonly [Cap, number])[], count: number): readonly World[] {
  const rows = Array.from({ length: count }).reduce<readonly (readonly Cap[])[]>(
    (all) => all.flatMap((row) => caps.map(([colour]) => [...row, colour])),
    [[]],
  );
  return rows
    .filter((row) =>
      caps.every(([colour, most]) => row.filter((one) => one === colour).length <= most),
    )
    .map((row) => {
      const behind = row.map((own, place) => ({ own, front: row.slice(0, place) })).slice(1);
      behind.reverse();
      return {
        sees: behind.map(({ front }) => ({
          id: front.join("-"),
          number: null,
          ways: [],
          caps: front,
        })),
        knows: behind.map(({ own }) => own),
      };
    });
}

/** Each sentence on the cases those before it leave; null for the first that could not be said. */
function hear(
  worlds: readonly World[],
  said: readonly { readonly name: string; readonly knows: boolean }[],
): readonly (Heard | null)[] {
  let live = worlds;
  return said.map(({ name, knows }, row) => {
    const seen = (world: World): Case => world.sees[row] as Case;
    const asked = new Map<string, Set<string>>();
    for (const world of live) {
      const { id } = seen(world);
      asked.set(id, (asked.get(id) ?? new Set()).add(world.knows[row] as string));
    }
    const tells = new Map([...asked].map(([id, answers]) => [id, answers.size === 1] as const));
    const left = new Set([...tells].flatMap(([id, sure]) => (sure === knows ? [id] : [])));
    live = live.filter((world) => left.has(seen(world).id));
    const cases = new Map(worlds.map((world) => [seen(world).id, seen(world)]));
    const all = [...cases.values()].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    return left.size === 0 ? null : { name, knows, cases: all, left, tells };
  });
}

const casesOf = ({ says }: HeardOptions, rows: number = says.length): readonly string[] =>
  says.slice(0, rows).flatMap(({ cases }, i) => cases.map(({ id }) => caseAt(i + 1, id)));
/** What the first `rows` sentences cross out. */
const ruledOut = ({ says }: HeardOptions, rows: number): readonly string[] =>
  says
    .slice(0, rows)
    .flatMap(({ cases, left }, i) =>
      cases.filter(({ id }) => !left.has(id)).map(({ id }) => caseAt(i + 1, id)),
    );
const rowOf = (at: string): number => Number(at.split(":")[0]);

/** Whether the row of a sentence has a case to cross and none crossed: the next waits for it. */
const unheard = (options: HeardOptions, row: number, crossed: readonly string[]): boolean =>
  ruledOut(options, row).some((one) => rowOf(one) === row) &&
  !crossed.some((one) => rowOf(one) === row);

/** The most sets of crosses the solver goes through, well within the kind's limit of states. */
const mostSets = 2_000;
/**
 * How many wrong crosses at once the solver finds its way from, beside any of the right ones, in
 * the rows up to a sentence: as many as the room takes; undefined where not even the right ones fit.
 */
function slipsHeld(options: HeardOptions, rows: number): number | undefined {
  const right = ruledOut(options, rows);
  const wrong = casesOf(options, rows).length - right.length;
  let held: number | undefined;
  let sets = right.reduce((count) => 2 * count, 1);
  let all = sets;
  for (let slips = 0; slips <= wrong && all <= mostSets; slips += 1) {
    held = slips;
    sets = (sets * (wrong - slips)) / (slips + 1);
    all += sets;
  }
  return held;
}

/** The cases a supposition leaves of one sentence's row, in the row's order; null where it is none. */
function supposedOf(options: HeardOptions, at: number, value: unknown): readonly string[] | null {
  const left = Array.isArray(value) ? value : [];
  const [first] = left;
  if (typeof first !== "string" || new Set(left).size !== left.length) return null;
  const row = rowOf(first);
  const its = casesOf(options, at).filter((one) => rowOf(one) === row);
  return left.every((one) => its.includes(one)) ? its.filter((one) => left.includes(one)) : null;
}

export function hearingOf(options: HeardOptions, state: unknown): Hearing {
  const held = isObject(state) ? state : {};
  const at = isWhole(held.at, 1, options.says.length) ? held.at : 1;
  const crossed = Array.isArray(held.crossed) ? held.crossed : [];
  const left = isObject(held.supposed) ? held.supposed.left : undefined;
  return {
    at,
    crossed: casesOf(options, at).filter((one) => crossed.includes(one)),
    supposed: supposedOf(options, at, left),
  };
}

const written = ({ at, crossed, supposed }: Hearing): Json => ({
  at,
  crossed,
  ...(supposed === null ? {} : { supposed: { left: supposed } }),
});

/** A case a supposition gets wrong: left though the words rule it out, or crossed though they do not. */
export interface WrongCase {
  readonly at: string;
  readonly case: Case;
  readonly left: boolean;
  /** Whether who sees it would know; null where the sentences before rule it out. */
  readonly tells: boolean | null;
}

/** What a supposition lays in its row, and every case it gets wrong there. */
export interface SupposedLeft {
  readonly row: number;
  readonly crossed: readonly string[];
  readonly wrong: readonly WrongCase[];
}

export function supposedLeft(options: HeardOptions, supposed: readonly string[]): SupposedLeft {
  const row = rowOf(supposed[0] as string);
  const { cases, left, tells } = options.says[row - 1] as Heard;
  const all = cases.map((one) => ({ at: caseAt(row, one.id), case: one }));
  return {
    row,
    crossed: all.filter(({ at }) => !supposed.includes(at)).map(({ at }) => at),
    wrong: all
      .map((one) => ({
        ...one,
        left: supposed.includes(one.at),
        tells: tells.get(one.case.id) ?? null,
      }))
      .filter((one) => one.left !== left.has(one.case.id)),
  };
}

const error = (errors: SceneError[], path: string, message: string): undefined => {
  errors.push({ path, message });
  return undefined;
};

function readCards(value: unknown, most: number, path: string, errors: SceneError[]) {
  const cards = Array.isArray(value) ? value : [];
  const ok =
    cards.length >= leastCards &&
    cards.length <= most &&
    cards.every((n, i) => isWhole(n, 0, largestCard) && (i === 0 || n > cards[i - 1]));
  return ok
    ? (cards as readonly number[])
    : error(
        errors,
        path,
        `${leastCards} to ${most} whole numbers from 0 to ${largestCard}, each larger than the one before`,
      );
}

function readCaps(value: unknown, count: number, path: string, errors: SceneError[]) {
  const held = isObject(value) ? value : {};
  // In the kind's own order, so that no order of a scene's members changes the row.
  const caps = capColours.flatMap((colour): [Cap, unknown][] =>
    Object.hasOwn(held, colour) ? [[colour, held[colour]]] : [],
  );
  const ok =
    Object.keys(held).length === 2 &&
    caps.length === 2 &&
    caps.every(([, n]) => isWhole(n, 1, mostCaps)) &&
    caps.reduce((sum, [, n]) => sum + (n as number), 0) >= count;
  return ok
    ? (caps as [Cap, number][])
    : error(
        errors,
        path,
        `caps of two colours of ${capColours.join(", ")}, 1 to ${mostCaps} of each, one at least for each person`,
      );
}

function readSays(value: unknown, most: number, path: string, errors: SceneError[]) {
  const all = Array.isArray(value) ? value : [];
  const said = all.flatMap((one) => {
    if (!isObject(one) || !isNamed(one.name, mostName)) return [];
    const { name, knows = false, ...rest } = one;
    return typeof knows === "boolean" && Object.keys(rest).length === 0
      ? [{ name: name as string, knows }]
      : [];
  });
  return said.length === all.length && said.length >= 1 && said.length <= most
    ? said
    : error(
        errors,
        path,
        `${most === 1 ? "one sentence, an" : `1 to ${most} sentences, each an`} object {"name", "knows"}, a name of 1 to ${mostName} characters`,
      );
}

/** What is hidden, and how many of those who see a part of it may speak. */
function readHidden(
  value: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): { worlds: readonly World[]; sees: HeardOptions["sees"]; speak: number } | undefined {
  if (Object.hasOwn(value, "caps")) {
    const count = value.people ?? people.most;
    if (!isWhole(count, people.least, people.most)) {
      return error(errors, `${path}/people`, `${people.least} or ${people.most} people`);
    }
    const caps = readCaps(value.caps, count, `${path}/caps`, errors);
    return caps && { worlds: capWorlds(caps, count), sees: "caps", speak: count - 1 };
  }
  const sum = value.sum === true;
  const cards = readCards(value.cards, sum ? mostSummed : mostCards, `${path}/cards`, errors);
  if (cards === undefined) return undefined;
  if (!sum) return { worlds: cardWorlds(cards), sees: "card", speak: 2 };
  const worlds = sumWorlds(cards);
  return new Set(worlds.map(({ sees }) => sees[0]?.id)).size > mostCases
    ? error(errors, `${path}/cards`, `cards whose sums of two are ${mostCases} at most`)
    : { worlds, sees: "sum", speak: 1 };
}

const members: Readonly<Record<string, readonly string[]>> = {
  cards: ["cards", "says", "suppose"],
  sum: ["cards", "sum", "ways", "says", "suppose"],
  caps: ["caps", "people", "says", "suppose"],
};

function read(value: unknown, path: string, errors: SceneError[]): HeardOptions | undefined {
  if (!isObject(value)) return error(errors, path, "an object");
  const form = ["caps", "sum"].find((name) => Object.hasOwn(value, name)) ?? "cards";
  const extra = Object.keys(value).find((name) => !members[form]?.includes(name));
  if (extra !== undefined) return error(errors, `${path}/${extra}`, `no member beside ${form}`);
  for (const name of ["sum", "ways", "suppose"]) {
    if (Object.hasOwn(value, name) && value[name] !== true) {
      return error(errors, `${path}/${name}`, "true");
    }
  }
  const hidden = readHidden(value, path, errors);
  if (hidden === undefined) return undefined;
  const said = readSays(value.says, hidden.speak, `${path}/says`, errors);
  if (said === undefined) return undefined;
  const says = hear(hidden.worlds, said);
  const never = says.indexOf(null);
  if (never >= 0) {
    return error(errors, `${path}/says/${never}`, "a sentence that could be said in some case");
  }
  return {
    sees: hidden.sees,
    says: says as readonly Heard[],
    ways: value.ways === true,
    suppose: value.suppose === true,
  };
}

const asks = ["left", "left-count", "left-number"] as const;

const nameOf: Schema = namedSchema(
  "Who says it, in the lesson's language, as the panel writes it before the words.",
  mostName,
);
const caseSchema = (description: string): Schema => ({ description, $ref: "#/$defs/case-at" });
const caseList = (description: string, minItems: number, maxItems: number): Schema => ({
  description,
  type: "array",
  items: caseSchema("A case."),
  minItems,
  maxItems,
  uniqueItems: true,
});

export const caseAtSchema = {
  description:
    'A case of a sentence\'s row: the sentence by its number from 1 and what its speaker sees, "1:6" a card or a sum, "1:white-blue" the caps from the front on. Its part is "case:1:6".',
  type: "string",
  pattern: `^[1-${mostHeard}]:([0-9]{1,3}|(${capColours.join("|")})(-(${capColours.join("|")}))?)$`,
} as const;

const supposedSchema = closed(
  "What a fork's option supposes: the cases one sentence leaves, one at least, and every other crossed.",
  { left: caseList("The cases left, all of one row.", 1, mostCases) },
);

const after = (description: string): Schema =>
  wholeSchema(`Of heard, a sentence by its number from 1: ${description}`, 1, mostHeard);

export const heardPicture: Picture<HeardOptions, HeardGoal> = {
  schema: {
    options: {
      description:
        "What is hidden, and what those who see a part of it say aloud, each hearing what was said before: cards, of which two people take one each, and the question is whose is larger; or two of the cards hidden and one person told their sum, and the question is which two; or people one behind another, a cap on each, and the question is the speaker's own. The panel has a row for each sentence, of what its speaker may see.",
      type: "object",
      properties: {
        cards: {
          description: `The numbers of the cards, each once, from the smallest, ${leastCards} to ${mostCards}, or to ${mostSummed} beside sum.`,
          type: "array",
          items: wholeSchema("A number.", 0, largestCard),
          minItems: leastCards,
          maxItems: mostCards,
          uniqueItems: true,
        },
        sum: {
          description: "Two of the cards are hidden, and the one who speaks is told their sum.",
          const: true,
        },
        ways: {
          description: "Beside sum: the panel writes under each sum the cards that make it.",
          const: true,
        },
        caps: {
          description:
            "How many caps there are of each of two colours, which everybody knows, one at least for each person.",
          type: "object",
          properties: Object.fromEntries(
            capColours.map((colour) => [colour, wholeSchema(`The ${colour} ones.`, 1, mostCaps)]),
          ),
          minProperties: 2,
          maxProperties: 2,
          unevaluatedProperties: false,
        },
        people: wholeSchema(
          `Beside caps: how many stand one behind another, each seeing those in front; ${people.most} where left out.`,
          people.least,
          people.most,
        ),
        says: {
          description: `The sentences in their order, 1 to ${mostHeard}, one of a person: of cards the first person's, then the second's; of a sum one; of caps the last one's, then that of the one in front, and the first sees none and says nothing here.`,
          type: "array",
          items: closed(
            "A sentence.",
            {
              name: nameOf,
              knows: {
                description: '"I know" where true, "I do not know" where false or left out.',
                type: "boolean",
              },
            },
            ["knows"],
          ),
          minItems: 1,
          maxItems: mostHeard,
        },
        suppose: {
          description:
            "A fork's options may suppose which cases a sentence leaves; the panel keeps a line for what is wrong with them.",
          const: true,
        },
      },
      required: ["says"],
      oneOf: [
        {
          description: "Cards, a person's own.",
          properties: { cards: { description: "The cards." } },
          required: ["cards"],
          not: {
            description: "A sum, its ways, or people.",
            anyOf: ["sum", "ways", "people", "caps"].map((name) => ({
              description: `"${name}".`,
              properties: { [name]: { description: "It." } },
              required: [name],
            })),
          },
        },
        {
          description: "A sum of two cards, and one sentence.",
          properties: {
            cards: { description: "The cards.", type: "array", maxItems: mostSummed },
            sum: { description: "The sum." },
            says: { description: "One sentence.", type: "array", maxItems: 1 },
          },
          required: ["cards", "sum"],
          not: {
            description: "People.",
            properties: { people: { description: "They." } },
            required: ["people"],
          },
        },
        {
          description: "Caps.",
          properties: { caps: { description: "The caps." } },
          required: ["caps"],
          not: {
            description: "Cards, or the ways of a sum.",
            anyOf: ["cards", "sum", "ways"].map((name) => ({
              description: `"${name}".`,
              properties: { [name]: { description: "It." } },
              required: [name],
            })),
          },
        },
      ],
      unevaluatedProperties: false,
    },
    move: oneOfMoves("A move on the rows of cases.", {
      cross: caseSchema(
        "A case crossed out in the row of a sentence heard, or its cross taken off.",
      ),
      next: {
        description: "The next sentence is heard, once a case of the one before is crossed.",
        const: true,
      },
      suppose: supposedSchema,
    }),
    state: closed(
      "How many sentences are heard, the cases crossed in their rows, in the rows' order, and what a fork's option supposes, until the next move of the learner.",
      {
        at: wholeSchema("The sentences heard.", 1, mostHeard),
        crossed: caseList("The cases crossed.", 0, 2 * mostCases),
        supposed: supposedSchema,
      },
      ["supposed"],
    ),
    goals: {
      left: after(
        "the cases it leaves, after all those before it; the key is their parts, and a state meets it where just the others are crossed in every row up to it.",
      ),
      "left-count": after("how many cases it leaves; the key is the number."),
      "left-number": after("the one card or sum it leaves; the key is the number."),
    },
  },

  read,

  readGoal(name, value, options, errors) {
    const path = `/goal/${name}`;
    const asked = asks.find((one) => one === name) as HeardGoal["asks"];
    if (!isWhole(value, 1, options.says.length)) {
      return error(errors, path, `a sentence, from 1 to ${options.says.length}`);
    }
    if (ruledOut(options, value).length === 0) {
      return error(errors, path, "a sentence that, with those before it, crosses out a case");
    }
    const { cases, left } = options.says[value - 1] as Heard;
    const kept = cases.filter(({ id }) => left.has(id));
    const [only] = kept;
    if (asked === "left-number" && (kept.length !== 1 || only?.number === null)) {
      return error(errors, path, "a sentence that leaves one number");
    }
    const witness = {
      rounds: options.says
        .slice(0, value)
        .map(({ cases: all, left: own }) => all.map(({ id }) => id).filter((id) => own.has(id))),
    };
    return {
      asks: asked,
      after: value,
      ask:
        asked === "left"
          ? { key: "parts", parts: kept.map(({ id }) => casePart(caseAt(value, id))), witness }
          : {
              key: "value",
              value: asked === "left-count" ? kept.length : (only?.number as number),
              witness,
            },
      steps: Array.from({ length: value }, (_, i) =>
        written({ at: i + 1, crossed: ruledOut(options, i + 1), supposed: null }),
      ),
    };
  },

  start: () => ({ at: 1, crossed: [] }),

  play(options, _goal, state, move): Played<Json> {
    const now = { ...hearingOf(options, state), supposed: null };
    const [name, held] = oneMember(move) ?? [];
    if (name === "cross") {
      if (!casesOf(options).includes(held as string)) return refuse("no-case");
      if (rowOf(held as string) > now.at) return refuse("not-heard");
      const without = now.crossed.filter((one) => one !== held);
      const crossed = without.length < now.crossed.length ? without : [...without, held as string];
      // In the rows' order, so that one position is one JSON.
      return { ok: true, state: written(hearingOf(options, { at: now.at, crossed })) };
    }
    if (name === NEXT && held === true) {
      if (now.at === options.says.length) return refuse("no-more");
      if (unheard(options, now.at, now.crossed)) return refuse("cross-first");
      return { ok: true, state: written({ ...now, at: now.at + 1 }) };
    }
    if (name !== "suppose" || !isObject(held) || Object.keys(held).join() !== "left") {
      return refuse("not-a-move");
    }
    if (!options.suppose) return refuse("op-not-in-scene");
    const supposed = supposedOf(options, now.at, held.left);
    return supposed === null
      ? refuse("no-case")
      : { ok: true, state: written({ ...now, supposed }) };
  },

  // A wrong cross taken off, each case ruled out crossed, in any order, the next sentence heard, and
  // the wrong crosses made, so that the graph holds where a slip leads; the first brings the goal
  // closer, row by row. Where the orders pass the room for them, the first alone: a line.
  moves(options, goal, state) {
    if (goal === null) return [];
    const { at, crossed } = hearingOf(options, state);
    const right = ruledOut(options, goal.after);
    const open = casesOf(options, Math.min(at, goal.after));
    const slips = open.filter((one) => crossed.includes(one) && !right.includes(one));
    const rest = open.filter((one) => !crossed.includes(one) && right.includes(one));
    const cross = (all: readonly string[]): Json[] => all.map((one) => ({ cross: one }));
    const hears = at < goal.after && !unheard(options, at, crossed) ? [{ [NEXT]: true }] : [];
    const closer = [...cross(slips), ...cross(rest), ...hears];
    const held = slipsHeld(options, goal.after);
    if (held === undefined) return closer.slice(0, 1);
    if (slips.length >= held) return closer;
    const wrong = open.filter((one) => !crossed.includes(one) && !right.includes(one));
    return [...closer, ...cross(wrong)];
  },

  meets(options, goal, state) {
    const { at, crossed } = hearingOf(options, state);
    const right = ruledOut(options, goal.after);
    const own = crossed.filter((one) => rowOf(one) <= goal.after);
    return at >= goal.after && own.join() === right.join();
  },

  // What follows the goal's sentence changes nothing of it.
  graph(options, goal, state) {
    const { at, crossed } = hearingOf(options, state);
    const after = goal?.after ?? options.says.length;
    return written({
      at: Math.min(at, after),
      crossed: crossed.filter((one) => rowOf(one) <= after),
      supposed: null,
    });
  },

  parts(options): readonly PicturePart[] {
    return [
      ...options.says.flatMap(({ cases }, i) => [
        { id: sentencePart(i + 1), of: "picture" } as const,
        ...cases.map(({ id }) => ({ id: casePart(caseAt(i + 1, id)), of: "picture" }) as const),
      ]),
      ...(options.says.length > 1 ? [{ id: NEXT, of: "button" } as const] : []),
    ];
  },
};
