// Ties between tellers: each says of one beside it that it is a liar or a knight. Whoever says it,
// "a liar" means that the two are different and "a knight" that they are alike, so a sentence ties
// them before anybody knows which one lies, and the tellers fall into two groups. The learner sets
// the ties and colours the groups; the answer is read off every way some of them may be liars.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import {
  closed,
  exactly,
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
export const TIES = "ties";

export const leastTied = 2;
export const mostTied = 5;
/** A ring has a place between each two of its tellers, so it takes three or more. */
const leastRing = 3;
/** The most characters of a teller's name: a phone writes five on cards in a ring. */
const mostName = 8;

/** What is said of a teller, and what it makes of the two. */
export const sayings = ["liar", "knight"] as const;
export type Saying = (typeof sayings)[number];
export const ties = ["different", "alike"] as const;
export type Tie = (typeof ties)[number];
export const groups = ["first", "second"] as const;
export type Group = (typeof groups)[number];
/** What a tie or a colour taken off is set to. */
const OFF = "none";
/** What a tap does on the picture, and whether a fork may suppose. */
export const plays = ["tie", "group", "suppose"] as const;
export type Plays = (typeof plays)[number];
/** The answers of whether all the sentences can be said, by the parts of their buttons. */
export const answers = ["can", "never"] as const;
export type Answer = (typeof answers)[number];
const asked = ["liars", "knights"] as const;

/** A sentence: who says it and of whom, by their places from 0. */
export interface Telling {
  readonly by: number;
  readonly of: number;
  readonly is: Saying;
}

/** Who lies, teller by teller. */
type World = readonly boolean[];

export interface TiesOptions {
  readonly tellers: readonly { readonly id: string; readonly name: string }[];
  readonly ring: boolean;
  /** In the order of those who say them, at most one each. */
  readonly says: readonly Telling[];
  /** How many of them lie, where the scene tells it. */
  readonly liars: number | null;
  readonly play: readonly Plays[];
  /** Every way some of them may be liars with each sentence holding. */
  readonly worlds: readonly World[];
}

export interface TiesGoal extends PictureGoal {
  readonly asks: "ties" | "groups" | "alike" | "which" | "how-many" | "possible";
}

/** What a fork supposes: which of them lie, or the colours that go round from one of them. */
export type SupposedTies = { readonly liars: readonly string[] } | { readonly from: string };

/** What a state holds, read: the rest of a state from outside counts as nothing. */
export interface Tied {
  readonly tied: Readonly<Record<string, Tie>>;
  readonly groups: Readonly<Record<string, Group>>;
  readonly said: Answer | null;
  readonly supposed: SupposedTies | null;
}

export const tellerPart = (id: string): string => `teller:${id}`;
/** The part of a tie, by the teller whose sentence makes it. */
export const tiePart = (id: string): string => `tie:${id}`;

export const tieOf = (is: Saying): Tie => (is === "liar" ? "different" : "alike");
const other = (group: Group): Group => (group === "first" ? "second" : "first");
const idAt = (options: TiesOptions, place: number): string =>
  (options.tellers[place] as { id: string }).id;
const liarsIn = (world: World): number => world.filter(Boolean).length;

/** Whether what two of them are is what a sentence between them makes them. */
const holds = ({ by, of, is }: Telling, same: (a: number, b: number) => boolean): boolean =>
  same(by, of) === (is === "knight");

function worldsOf(count: number, says: readonly Telling[], liars: number | null): World[] {
  const all = Array.from({ length: count }).reduce<readonly World[]>(
    (worlds) =>
      worlds.flatMap((world) => [
        [...world, false],
        [...world, true],
      ]),
    [[]],
  );
  return all.filter(
    (world) =>
      (liars === null || liarsIn(world) === liars) &&
      says.every((one) => holds(one, (a, b) => world[a] === world[b])),
  );
}

/** Each number of liars there is in the worlds, from the least. */
const countsOf = (worlds: readonly World[]): readonly number[] =>
  [...new Set(worlds.map(liarsIn))].sort((a, b) => a - b);

/** The groups as they go along the sentences from a teller, round the row or the ring, by places. */
function spread({ tellers, says }: TiesOptions, from: number): ReadonlyMap<number, Group> {
  const found = new Map<number, Group>([[from, "first"]]);
  const turn = [...says.filter(({ by }) => by >= from), ...says.filter(({ by }) => by < from)];
  for (let round = 0; round < tellers.length; round += 1) {
    for (const { by, of, is } of turn) {
      const [a, b] = [found.get(by), found.get(of)];
      const next = (group: Group): Group => (is === "knight" ? group : other(group));
      if (a !== undefined && b === undefined) found.set(of, next(a));
      if (b !== undefined && a === undefined) found.set(by, next(b));
    }
  }
  return found;
}

/** The sentences that do not hold with the groups laid, by the parts of their ties. */
function broken(options: TiesOptions, laid: ReadonlyMap<number, Group>): readonly string[] {
  return options.says
    .filter(({ by, of }) => laid.has(by) && laid.has(of))
    .filter((one) => !holds(one, (a, b) => laid.get(a) === laid.get(b)))
    .map(({ by }) => tiePart(idAt(options, by)));
}

/** What a supposition lays: the group or the kind of each teller, and the ties that break. */
export interface SupposedLaid {
  readonly groups: ReadonlyMap<string, Group>;
  /** Who lies, where the supposition says it; null where it only goes round. */
  readonly liars: readonly string[] | null;
  readonly breaks: readonly string[];
  /** The first two whose sentence breaks, by their names, and what it makes them. */
  readonly pair: { readonly names: readonly [string, string]; readonly tie: Tie } | null;
  /** How many may lie with it, where every sentence holds and none of the numbers is the scene's. */
  readonly miscount: readonly number[] | null;
}

export function supposedLaid(options: TiesOptions, supposed: SupposedTies): SupposedLaid {
  const { tellers, says } = options;
  const liars = "liars" in supposed ? supposed.liars : null;
  const laid =
    "from" in supposed
      ? spread(
          options,
          tellers.findIndex(({ id }) => id === supposed.from),
        )
      : new Map(
          tellers.map(
            ({ id }, i) => [i, supposed.liars.includes(id) ? "second" : "first"] as const,
          ),
        );
  const breaks = broken(options, laid);
  const first = says.find(({ by }) => tiePart(idAt(options, by)) === breaks[0]);
  const name = (place: number): string => (tellers[place] as { name: string }).name;
  // Where the colours only go round, either may lie, and so may those no sentence joins to them.
  const counts = liars === null ? countsOf(worldsOf(tellers.length, says, null)) : [liars.length];
  const miscounts = breaks.length === 0 && options.liars !== null;
  return {
    groups: new Map([...laid].map(([place, group]) => [idAt(options, place), group])),
    liars,
    breaks,
    pair:
      first === undefined
        ? null
        : { names: [name(first.by), name(first.of)], tie: tieOf(first.is) },
    miscount: miscounts && !counts.includes(options.liars as number) ? counts : null,
  };
}

/** The members of a map of a state whose names and values the scene knows, in the scene's order. */
function kept<Value extends string>(
  value: unknown,
  ids: readonly string[],
  values: readonly Value[],
): Readonly<Record<string, Value>> {
  const held = isObject(value) ? value : {};
  return Object.fromEntries(
    ids.flatMap((id) => {
      const one = Object.hasOwn(held, id) ? held[id] : undefined;
      return values.includes(one as Value) ? [[id, one as Value]] : [];
    }),
  );
}

const speakers = (options: TiesOptions): readonly string[] =>
  options.says.map(({ by }) => idAt(options, by));
const idsOf = ({ tellers }: TiesOptions): readonly string[] => tellers.map(({ id }) => id);

function supposedOf(options: TiesOptions, value: unknown): SupposedTies | null {
  const ids = idsOf(options);
  const [name, held] = oneMember(value) ?? [];
  if (name === "from" && ids.includes(held as string)) return { from: held as string };
  if (name !== "liars" || !Array.isArray(held) || new Set(held).size !== held.length) return null;
  return held.every((id) => ids.includes(id))
    ? { liars: ids.filter((id) => held.includes(id)) }
    : null;
}

export function tiedOf(options: TiesOptions, state: unknown): Tied {
  const held = isObject(state) ? state : {};
  return {
    tied: kept(held.tied, speakers(options), ties),
    groups: kept(held.groups, idsOf(options), groups),
    said: answers.find((answer) => answer === held.said) ?? null,
    supposed: supposedOf(options, held.supposed),
  };
}

/** A state as JSON: only what it holds, so that one position is one JSON. */
const written = ({ tied, groups: colours, said, supposed }: Tied): Json => ({
  ...(Object.keys(tied).length > 0 ? { tied } : {}),
  ...(Object.keys(colours).length > 0 ? { groups: colours } : {}),
  ...(said === null ? {} : { said }),
  ...(supposed === null ? {} : { supposed: supposed as unknown as Json }),
});

/** A map with one of its members set, or taken off. */
function put<Value extends string>(
  before: Readonly<Record<string, Value>>,
  id: string,
  value: Value | typeof OFF,
): Readonly<Record<string, Value>> {
  const { [id]: _, ...rest } = before;
  return value === OFF ? (rest as Record<string, Value>) : { ...before, [id]: value };
}

function played(
  options: TiesOptions,
  goal: TiesGoal | null,
  now: Tied,
  move: unknown,
): Tied | string {
  const [name, held] = oneMember(move) ?? [];
  const sets = (member: string, values: readonly string[]) => {
    const one = exactly(held, [member, "as"]);
    return one !== undefined &&
      typeof one[member] === "string" &&
      [...values, OFF].includes(one.as as string)
      ? { id: one[member], as: one.as as string }
      : undefined;
  };
  if (name === "tie") {
    const one = sets("by", ties);
    if (one === undefined) return "not-a-move";
    if (!options.play.includes("tie")) return "op-not-in-scene";
    if (!speakers(options).includes(one.id)) return "no-sentence";
    return { ...now, tied: put(now.tied, one.id, one.as as Tie) };
  }
  if (name === "group") {
    const one = sets("who", groups);
    if (one === undefined) return "not-a-move";
    if (!options.play.includes("group")) return "op-not-in-scene";
    if (!idsOf(options).includes(one.id)) return "no-teller";
    return { ...now, groups: put(now.groups, one.id, one.as as Group) };
  }
  if (name === "say") {
    const answer = answers.find((one) => one === held);
    if (answer === undefined) return "not-a-move";
    if (goal?.asks !== "possible") return "op-not-in-scene";
    return { ...now, said: now.said === answer ? null : answer };
  }
  if (name !== "suppose") return "not-a-move";
  if (!options.play.includes("suppose")) return "op-not-in-scene";
  const supposed = supposedOf(options, held);
  return supposed === null ? "no-teller" : { ...now, supposed };
}

/** Whether every teller has a colour and every sentence holds with them, whichever colour is whose. */
const coloured = (options: TiesOptions, { groups: colours }: Tied): boolean => {
  const laid = new Map(
    options.tellers.flatMap(({ id }, i) => {
      const group = colours[id];
      return group === undefined ? [] : [[i, group] as const];
    }),
  );
  return laid.size === options.tellers.length && broken(options, laid).length === 0;
};

/** The ties as the sentences make them, those of the first `count`. */
const rightTies = (options: TiesOptions, count: number): Readonly<Record<string, Tie>> =>
  Object.fromEntries(
    options.says.slice(0, count).map(({ by, is }) => [idAt(options, by), tieOf(is)]),
  );

/** The solver's way: the ties one by one where the scene plays them, then the groups or the answer. */
function stepsOf(options: TiesOptions, asks: TiesGoal["asks"]): readonly Json[] {
  const set = options.play.includes("tie") ? options.says.length : 0;
  const nothing: Tied = { tied: {}, groups: {}, said: null, supposed: null };
  const laid = Array.from({ length: set }, (_, i) =>
    written({ ...nothing, tied: rightTies(options, i + 1) }),
  );
  if (asks === "ties") return laid;
  const all: Tied = { ...nothing, tied: rightTies(options, set) };
  const world = options.worlds[0];
  if (world === undefined) {
    const from = idAt(options, 0);
    return [...laid, written({ ...all, said: "never", supposed: { from } })];
  }
  // The first teller's group is the first, whoever of the two lies.
  const colours = Object.fromEntries(
    options.tellers.map(({ id }, i) => [id, world[i] === world[0] ? "first" : "second"] as const),
  );
  return [...laid, written({ ...all, groups: colours, said: asks === "possible" ? "can" : null })];
}

const error = (errors: SceneError[], path: string, message: string): undefined => {
  errors.push({ path, message });
  return undefined;
};

function readTellers(value: unknown, path: string, errors: SceneError[]) {
  const all = Array.isArray(value) ? value : [];
  const read = all.map((one) => exactly(one, ["id", "name"]));
  const ids = read.map((one) => one?.id);
  const ok =
    all.length >= leastTied &&
    all.length <= mostTied &&
    read.every(
      (one, i) =>
        isNamed(one?.name, mostName) &&
        typeof one?.id === "string" &&
        idPattern.test(one.id) &&
        one.id.length <= maxIdLength &&
        ids.indexOf(one.id) === i,
    );
  return ok
    ? (read as unknown as TiesOptions["tellers"])
    : error(
        errors,
        path,
        `${leastTied} to ${mostTied} tellers, each {"id", "name"}, an ID once, a name of 1 to ${mostName} characters`,
      );
}

/** The sentences, each of one beside its teller, no two between the same two. */
function readSays(
  value: unknown,
  tellers: TiesOptions["tellers"],
  ring: boolean,
  path: string,
  errors: SceneError[],
): readonly Telling[] | undefined {
  const all = Array.isArray(value) ? value : [];
  const count = tellers.length;
  const place = (id: unknown): number => tellers.findIndex((one) => one.id === id);
  const read = all.map((one): Telling | undefined => {
    const held = exactly(one, ["by", "is", "of"]);
    const is = sayings.find((saying) => saying === held?.is);
    const [by, of] = [place(held?.by), place(held?.of)];
    return is === undefined || by < 0 || of < 0 || by === of ? undefined : { by, of, is };
  });
  const says = read.flatMap((one) => (one === undefined ? [] : [one]));
  if (says.length !== all.length || says.length === 0) {
    return error(
      errors,
      path,
      'sentences, each {"by", "is": "liar" or "knight", "of"}, of another',
    );
  }
  const apart = ({ by, of }: Telling): number => Math.abs(by - of);
  if (!says.every((one) => apart(one) === 1 || (ring && apart(one) === count - 1))) {
    return error(errors, path, "sentences of the one beside the teller alone");
  }
  const pairs = says.map(({ by, of }) => `${Math.min(by, of)} ${Math.max(by, of)}`);
  if (new Set(pairs).size < pairs.length || new Set(says.map(({ by }) => by)).size < says.length) {
    return error(errors, path, "one sentence of a teller, and one between two of them");
  }
  if (tellers.some((_, i) => !says.some(({ by, of }) => by === i || of === i))) {
    return error(errors, path, "every teller says a sentence or is spoken of");
  }
  return [...says].sort((a, b) => a.by - b.by);
}

function readPlay(value: unknown, path: string, errors: SceneError[]) {
  if (value === undefined) return [];
  const all = Array.isArray(value) ? value : [];
  return all.length > 0 && all.every((one, i) => plays.includes(one) && all.indexOf(one) === i)
    ? (all as readonly Plays[])
    : error(errors, path, `one or more of ${plays.join(", ")}, each once`);
}

const members = ["tellers", "says", "ring", "liars", "play"] as const;

function read(value: unknown, path: string, errors: SceneError[]): TiesOptions | undefined {
  if (!isObject(value)) return error(errors, path, "an object");
  const extra = Object.keys(value).filter((name) => !members.includes(name as never));
  if (extra.length > 0) return error(errors, `${path}/${extra[0]}`, "no such member");
  const tellers = readTellers(value.tellers, `${path}/tellers`, errors);
  const play = readPlay(value.play, `${path}/play`, errors);
  if (tellers === undefined || play === undefined) return undefined;
  const ring = value.ring ?? false;
  if (typeof ring !== "boolean" || (ring && tellers.length < leastRing)) {
    return error(errors, `${path}/ring`, `true or false, true of ${leastRing} tellers or more`);
  }
  const liars = value.liars ?? null;
  if (liars !== null && !isWhole(liars, 0, tellers.length)) {
    return error(errors, `${path}/liars`, `a whole number from 0 to ${tellers.length}`);
  }
  const says = readSays(value.says, tellers, ring, `${path}/says`, errors);
  if (says === undefined) return undefined;
  return { tellers, ring, says, liars, play, worlds: worldsOf(tellers.length, says, liars) };
}

/** The liars of each world, by the tellers' IDs, as a witness lists them. */
const worldsJson = (options: TiesOptions): Json =>
  options.worlds.map((world) => idsOf(options).filter((_, i) => world[i]));

/** What the goal asks, or why the scene leaves it no answer. */
function askOf(options: TiesOptions, name: string, value: unknown): Ask<never> | string {
  const { worlds, play, tellers } = options;
  const witness = { worlds: worldsJson(options) };
  const parts = (found: readonly boolean[]): Ask<never> => ({
    key: "parts",
    parts: idsOf(options)
      .filter((_, i) => found[i])
      .map(tellerPart),
    witness,
  });
  if (name === "ties") {
    if (value !== true) return "true";
    return play.includes("tie") ? { key: "fewest" } : "ties the learner sets";
  }
  if (name === "possible") {
    if (value !== true) return "true";
    if (worlds.length > 0) return { key: "parts", parts: ["can"], witness };
    const breaks = broken(options, spread(options, 0));
    return { key: "parts", parts: ["never"], witness: { breaks: [...breaks] } };
  }
  if (worlds.length === 0) return "sentences that can all be said";
  if (name === "groups") {
    if (value !== true) return "true";
    if (!play.includes("group")) return "groups the learner colours";
    return spread(options, 0).size === tellers.length
      ? { key: "fewest" }
      : "sentences that join all the tellers";
  }
  if (name === "alike") {
    const of = tellers.findIndex(({ id }) => id === value);
    if (of < 0) return "a teller, by its ID";
    const sure = tellers.map((_, i) => i !== of && worlds.every((world) => world[i] === world[of]));
    return sure.includes(true) ? parts(sure) : "another teller sure to be like this one";
  }
  const sort = asked.find((one) => one === value);
  if (sort === undefined) return `"${asked.join('" or "')}"`;
  const lie = sort === "liars";
  if (name === "which") {
    const [only, more] = worlds;
    const found = (only as World).map((liar) => liar === lie);
    return more === undefined && found.includes(true)
      ? parts(found)
      : "one way to tell them, and one of them at least";
  }
  const counts = worlds.map((world) => (lie ? liarsIn(world) : tellers.length - liarsIn(world)));
  const values = [...new Set(counts)].sort((a, b) => a - b);
  return values.length === 1
    ? { key: "value", value: values[0] as number, witness }
    : { key: "values", values, witness };
}

const setSchema = (
  description: string,
  member: string,
  of: string,
  values: readonly string[],
): Schema =>
  closed(description, {
    [member]: { description: of, $ref: "#/$defs/member-id" },
    as: { description: `What it is set to, or "${OFF}", taken off.`, enum: [...values, OFF] },
  });

const supposedSchema = oneOfMoves(
  "What a fork's option supposes: which of the tellers lie, none of them too, or a teller the two colours go round from, sentence by sentence.",
  {
    liars: {
      description: "Those who lie.",
      type: "array",
      items: { description: "A teller, by its ID.", $ref: "#/$defs/member-id" },
      maxItems: mostTied,
      uniqueItems: true,
    },
    from: { description: "The teller, by its ID.", $ref: "#/$defs/member-id" },
  },
);

const mapSchema = (description: string, of: string, values: readonly string[]): Schema => ({
  description,
  type: "object",
  propertyNames: { description: "A teller, by its ID.", $ref: "#/$defs/member-id" },
  additionalProperties: { description: of, enum: [...values] },
  maxProperties: mostTied,
});

const always = (description: string): Schema => ({ description, const: true });

export const tiesPicture: Picture<TiesOptions, TiesGoal> = {
  schema: {
    options: closed(
      "Tellers in a row or a ring, each a knight, who always tells the truth, or a liar, who always lies, and what some say of the one beside them.",
      {
        tellers: {
          description: `The tellers, ${leastTied} to ${mostTied}, from the left, or clockwise from the top. Each is the part "teller:<id>".`,
          type: "array",
          items: closed("A teller.", {
            id: { description: "Its ID.", $ref: "#/$defs/member-id" },
            name: namedSchema("The name on its card, in the lesson's language.", mostName),
          }),
          minItems: leastTied,
          maxItems: mostTied,
        },
        says: {
          description:
            'The sentences, one of a teller at most and one between two at most, each of a teller beside the one who says it; every teller says one or is spoken of. Each is the part "tie:<id>", by the one who says it.',
          type: "array",
          items: closed("A sentence.", {
            by: { description: "Who says it, by its ID.", $ref: "#/$defs/member-id" },
            is: { description: "What it says the other is.", enum: [...sayings] },
            of: { description: "Of whom, by its ID.", $ref: "#/$defs/member-id" },
          }),
          minItems: 1,
          maxItems: mostTied,
        },
        ring: {
          description: `Whether the last stands beside the first, of ${leastRing} tellers or more; a row where left out.`,
          type: "boolean",
        },
        liars: wholeSchema("How many of them lie, where the statement tells it.", 0, mostTied),
        play: {
          description:
            'What a tap does: "tie", on a sentence sets what it makes of the two, different, alike or nothing; "group", on a teller its colour, one of two or none. And "suppose", a fork\'s options may suppose. A picture to look at where left out.',
          type: "array",
          items: { description: "A move.", enum: [...plays] },
          minItems: 1,
          uniqueItems: true,
        },
      },
      ["ring", "liars", "play"],
    ),
    move: oneOfMoves("A move on the ties.", {
      tie: setSchema("A tie set.", "by", "Who says the sentence, by its ID.", ties),
      group: setSchema("A teller coloured.", "who", "The teller, by its ID.", groups),
      say: {
        description:
          "Whether all the sentences can be said at once, where the goal asks it; the same again takes it back.",
        enum: [...answers],
      },
      suppose: supposedSchema,
    }),
    state: closed(
      "The ties set, the tellers coloured, the answer said, and what a fork's option supposes, until the next move of the learner; each left out where there is none.",
      {
        tied: mapSchema("The ties, each by who says its sentence.", "The tie.", ties),
        groups: mapSchema("The colours, each by its teller.", "The group.", groups),
        said: { description: "The answer said.", enum: [...answers] },
        supposed: supposedSchema,
      },
      ["tied", "groups", "said", "supposed"],
    ),
    goals: {
      ties: always(
        "Of ties: every sentence's tie set, different for a liar and alike for a knight; the key is the fewest moves.",
      ),
      groups: always(
        "Of ties: every teller coloured, those who are alike in one colour, whichever it is; the key is the fewest moves.",
      ),
      alike: {
        description:
          "Of ties, a teller by its ID: which others are sure to be what it is, a liar or a knight; the key is their parts.",
        $ref: "#/$defs/member-id",
      },
      possible: always(
        'Of ties: whether all the sentences can be said at once, with the number of liars told; the key is the part of the button, "can" or "never".',
      ),
    },
  },

  read,

  readGoal(name, value, options, errors) {
    const asks = name as TiesGoal["asks"];
    const ask = askOf(options, name, value);
    if (typeof ask === "string") return error(errors, `/goal/${name}`, ask);
    return { asks, ask, steps: stepsOf(options, asks) };
  },

  start: () => ({}),

  play(options, goal, state, move): Played<Json> {
    const now = tiedOf(options, state);
    const next = played(options, goal, { ...now, supposed: null }, move);
    if (typeof next === "string") return refuse(next);
    // A map set in any order is one JSON.
    return { ok: true, state: written(tiedOf(options, written(next))) };
  },

  // A tie or a colour set to each of its two values, and each answer: no goal is nearer by one
  // taken off, and a supposition is a fork's.
  moves(options, goal, state) {
    const { tied, groups: colours, said } = tiedOf(options, state);
    if (goal === null) return [];
    if (goal.asks === "possible") {
      return answers.filter((answer) => answer !== said).map((answer) => ({ say: answer }));
    }
    if (goal.asks === "ties") {
      return speakers(options).flatMap((by) =>
        ties.filter((tie) => tied[by] !== tie).map((tie) => ({ tie: { by, as: tie } })),
      );
    }
    if (!options.play.includes("group")) return [];
    return idsOf(options).flatMap((who) =>
      groups.filter((group) => colours[who] !== group).map((as) => ({ group: { who, as } })),
    );
  },

  meets(options, goal, state) {
    const now = tiedOf(options, state);
    if (goal.asks === "possible") return now.said === (options.worlds.length > 0 ? "can" : "never");
    if (goal.asks === "ties") {
      return options.says.every(({ by, is }) => now.tied[idAt(options, by)] === tieOf(is));
    }
    // Of every other goal the groups are the working that gives its answer.
    return coloured(options, now);
  },

  graph(options, goal, state) {
    const now = tiedOf(options, state);
    const [tied, groups, said] = [
      goal?.asks === "ties" ? now.tied : {},
      goal !== null && goal.asks !== "ties" && goal.asks !== "possible" ? now.groups : {},
      goal?.asks === "possible" ? now.said : null,
    ];
    return written({ tied, groups, said, supposed: null });
  },

  parts(options, goal): readonly PicturePart[] {
    const of = "picture";
    return [
      ...idsOf(options).map((id) => ({ id: tellerPart(id), of }) as const),
      ...speakers(options).map((id) => ({ id: tiePart(id), of }) as const),
      ...(goal?.asks === "possible" ? answers.map((id) => ({ id, of: "button" }) as const) : []),
    ];
  },
};
