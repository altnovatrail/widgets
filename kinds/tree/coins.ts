// The kind tree's mode of coins: holders of coins — an open hand, a purse, a piggy bank —, the goods
// on the shelf with their prices, and the tray. A tap on a coin takes one coin of its value from
// its holder to the tray, step by step, a payment a branch of the tree of payments, and a tap on a
// kind of the strip takes a coin of it, as many as the tray holds; the coins taken are kept for each
// holder biggest first, so that one payment in any order of taps is one state, the leaves of the
// tree joined by their meaning. A hidden coin shows a "?", and a guess puts a kind of the strip on
// every hidden coin at once. The goals of a total, the most or the least, a difference and change
// are read off the holders' coins, the counting on of each, with no search; change is answered too
// by the tray, whose coins, counted on from the price, make the money paid. Where the goal asks how
// many ways there are to pay a price, the scene may lay a table, a line for each payment kept.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, type Picture, pictures } from "../line/things.js";
import { kindsOf, maxColumns, maxTable, minTable } from "./table.js";

/** The greatest value of a coin, any whole number from 1: three figures, which its disc holds. */
export const maxCoin = 999;

/** Whether a value is one a coin may have. */
export const isCoin = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= maxCoin;

/** A hidden coin, a "?" in a dashed ring: its value is what a guess or the goal finds. */
export const HIDDEN = "?";

/** A coin of a holder: its value, or hidden. */
export type Coin = number | typeof HIDDEN;

/**
 * The strip of coin kinds: its name among a state's holders, and the beginning of a kind's part,
 * "strip-5".
 */
export const STRIP = "strip";

/** How a holder looks: an open hand, a purse, a piggy bank, or no frame at all. */
export const holderLooks = ["hand", "purse", "piggy", "none"] as const;
export type HolderLook = (typeof holderLooks)[number];

/** The most coins a holder of each look holds, as the topic's pictures hold them. */
export const maxCoinsIn: Readonly<Record<HolderLook, number>> = {
  hand: 6,
  piggy: 12,
  purse: 20,
  none: 20,
};

/** The most coins any holder holds. */
export const maxCoins = Math.max(...Object.values(maxCoinsIn));

/** The most money a holder's coins shown make: numbers to 1000, which a badge of the count holds. */
export const maxMoney = 1000;

/** The most kinds of the strip: as many coins as a phone lays in a row. */
export const maxKinds = 6;

export const maxHolders = 4;
export const maxGoods = 6;

/** The most slots of the tray: eight of them fill a phone's stage. */
export const maxTray = 8;

/** The most slots of the tray beside the table of ways, where it lies in two lines. */
export const maxTrayBeside = 10;

/** The highest price of a good, and of a price or a total a goal names. */
export const maxPrice = 1000;

/**
 * A holder's ID: a letter of the statement, "A", or a word in kebab-case, at most maxHolderId
 * characters, so that a coin's part, "purse.12", stays short. A coin's part is its holder's ID, a
 * dot and its place in figures, and a node's ID is things from a lowercase letter joined by dots,
 * so the two never read as each other.
 */
export const holderPattern = /^([A-Z]|[a-z][a-z0-9]*(-[a-z0-9]+)*)$/;
export const maxHolderId = 8;

/**
 * The words a holder's ID may not be: the tray, whose slots are the parts "tray.1" …, and the
 * strip of coin kinds, which a state names beside the holders.
 */
export const reservedHolders = ["tray", "strip"] as const;

/**
 * What a goal of coins asks: the fewest coins that pay a price exactly; the value of the hidden
 * coins, all alike, that makes the money with the coins shown; the money of a holder or of all; the
 * holder of the most or the least; how much more one holder has than another; and the change a
 * holder's coins get back for a good; and how many ways there are to pay a price exactly.
 */
export const coinAskNames = [
  "fewest",
  "missing",
  "total",
  "most",
  "least",
  "difference",
  "change",
  "ways",
] as const;
export type CoinAsk = (typeof coinAskNames)[number];

/** The goals read off the holders' coins with no search, none of them hidden. */
export const countedAsks = ["total", "most", "least", "difference", "change"] as const;

/** Whether a goal is read off the holders' coins. */
export const isCounted = (ask: CoinAsk): boolean =>
  (countedAsks as readonly string[]).includes(ask);

/**
 * The members each goal of coins may name beside ask: fewest, ways and missing a good or their
 * money, one of them; total the holder it counts, every holder where it names none; difference the
 * holder with more, a, and the other, b; change the good and the holder whose coins pay for it,
 * paid.
 */
export const coinGoalMembers: Readonly<Record<CoinAsk, readonly string[]>> = {
  fewest: ["good", "price"],
  missing: ["good", "total"],
  total: ["in"],
  most: [],
  least: [],
  difference: ["a", "b"],
  change: ["good", "paid"],
  ways: ["good", "price"],
};

/** The members of a goal of coins that name a holder, in the order the goal reads them. */
export const holderMembers = ["in", "a", "b", "paid"] as const;

/** A holder: its ID, its look, its label, the module's words, and its coins' values in its order. */
export interface Holder {
  readonly id: string;
  readonly look: HolderLook;
  readonly label: string | null;
  readonly coins: readonly Coin[];
}

/** A good on the shelf: its ID, a picture of the line's set, and its price. */
export interface Good {
  readonly id: string;
  readonly picture: Picture;
  readonly price: number;
}

/**
 * The mode of coins: its holders, none where the strip stands alone, its goods, the strip's kinds
 * in their order, the slots of the tray and the lines of the table of ways; the strip, the tray and
 * the table null where the scene has none.
 */
export interface Coins {
  readonly holders: readonly Holder[];
  readonly goods: readonly Good[];
  readonly strip: readonly number[] | null;
  readonly tray: number | null;
  readonly table: number | null;
}

/**
 * A goal of coins: the money — the good's price, or the price named, or, of missing, the total
 * named; null where the goal names none —, the good, null where none is named, and the holders it
 * names: total's in, difference's a then b, change's paid; none where it reads every holder.
 */
export interface CoinsGoal {
  readonly coins: CoinAsk;
  readonly price: number | null;
  readonly good: string | null;
  readonly holders: readonly string[];
  readonly ways?: undefined;
  readonly shown?: undefined;
  readonly choices?: undefined;
  readonly matches?: undefined;
}

/** The coins taken, by their holder's ID, each list biggest first. */
export type Taken = ReadonlyMap<string, readonly number[]>;

/** A coin's part: its holder's ID and its place in the holder, from 1. */
export const coinPart = (holder: string, place: number): string => `${holder}.${place}`;

/** A holder's part: its frame, its label and its coins, "holder-purse". */
export const holderPart = (holder: string): string => `holder-${holder}`;

/** A good's part and its tag's. */
export const goodPart = (good: string): string => `good-${good}`;
export const tagPart = (good: string): string => `tag-${good}`;

/** The tray's part, and a slot's, from 1. */
export const TRAY = "tray";
export const slotPart = (place: number): string => `${TRAY}.${place}`;

/** Values biggest first. */
export const biggestFirst = (a: number, b: number): number => b - a;

/** A kind's part on the strip. */
export const kindPart = (value: number): string => `${STRIP}-${value}`;

/** How many coins of a value, or hidden, a list holds. */
export const countOf = (list: readonly Coin[], value: Coin): number =>
  list.filter((coin) => coin === value).length;

/** Whether a holder of the scene has a hidden coin. */
export const hasHidden = (coins: Coins): boolean =>
  coins.holders.some((holder) => holder.coins.includes(HIDDEN));

/** The money the coins taken make. */
export const paidBy = (taken: Taken): number =>
  [...taken.values()].flat().reduce((sum, coin) => sum + coin, 0);

/** How many coins are taken. */
export const takenCount = (taken: Taken): number =>
  [...taken.values()].reduce((sum, list) => sum + list.length, 0);

/** The holder and value of the coin a part names, or null where the part is no coin of a holder. */
export function coinAt(
  coins: Coins,
  part: string,
): { readonly holder: Holder; readonly value: Coin } | null {
  const dot = part.lastIndexOf(".");
  const place = part.slice(dot + 1);
  if (dot < 0 || !/^[1-9]\d?$/.test(place)) return null;
  const holder = coins.holders.find((h) => h.id === part.slice(0, dot));
  const value = holder?.coins[Number(place) - 1];
  return holder === undefined || value === undefined ? null : { holder, value };
}

/** The value of the kind a part of the strip names, or null where it is no kind of the strip. */
export function kindAt(coins: Coins, part: string): number | null {
  const value = Number(part.slice(STRIP.length + 1));
  return coins.strip?.includes(value) === true && kindPart(value) === part ? value : null;
}

/**
 * The coins a state holds taken; from outside, what is no payment the holders and the strip allow —
 * a holder the scene lacks, a list empty or not biggest first, a coin hidden, more of a value than
 * the holder holds, a kind the strip lacks, or more coins than the tray's slots — counts as nothing
 * taken.
 */
export function takenOf(coins: Coins, value: unknown): Taken {
  const none = new Map<string, readonly number[]>();
  if (!isObject(value)) return none;
  const taken = new Map<string, readonly number[]>();
  for (const [id, list] of Object.entries(value)) {
    const room: readonly Coin[] | undefined =
      id === STRIP ? (coins.strip ?? undefined) : coins.holders.find((h) => h.id === id)?.coins;
    if (room === undefined || !Array.isArray(list) || list.length === 0) return none;
    const ordered = list.every(
      (coin, i) =>
        typeof coin === "number" &&
        room.includes(coin) &&
        (id === STRIP || countOf(list, coin) <= countOf(room, coin)) &&
        (i === 0 || (list[i - 1] as number) >= coin),
    );
    if (!ordered) return none;
    taken.set(id, list as number[]);
  }
  return coins.tray !== null && takenCount(taken) > coins.tray ? none : taken;
}

/**
 * The coins taken as a state writes them: the holders in the scene's order, then the strip, none
 * left empty.
 */
export const takenJson = (coins: Coins, taken: Taken): { [holder: string]: number[] } =>
  Object.fromEntries(
    [...coins.holders.map((holder) => holder.id), STRIP].flatMap((id) => {
      const list = taken.get(id);
      return list === undefined || list.length === 0 ? [] : [[id, [...list]]];
    }),
  );

/**
 * The parts a tap may take from: for each holder, each value shown not all taken, biggest first, by
 * its first coin; then each kind of the strip, in its order.
 */
export function takeable(coins: Coins, taken: Taken): string[] {
  if (coins.tray !== null && takenCount(taken) >= coins.tray) return [];
  const held = coins.holders.flatMap((holder) => {
    const list = taken.get(holder.id) ?? [];
    return [...new Set(holder.coins)]
      .filter((value): value is number => value !== HIDDEN)
      .sort(biggestFirst)
      .filter((value) => countOf(list, value) < countOf(holder.coins, value))
      .map((value) => coinPart(holder.id, holder.coins.indexOf(value) + 1));
  });
  return [...held, ...(coins.strip ?? []).map(kindPart)];
}

/**
 * The value of the hidden coins, all alike, that makes the money with the coins shown, and the
 * counting up from what the coins shown are worth to the money; null where no coin's value does.
 */
export function hiddenValue(
  coins: Coins,
  money: number,
): { readonly value: number; readonly counting: readonly number[] } | null {
  const all = coins.holders.flatMap((holder) => holder.coins);
  const hidden = countOf(all, HIDDEN);
  const shown = all.reduce<number>((sum, coin) => (coin === HIDDEN ? sum : sum + coin), 0);
  const value = (money - shown) / hidden;
  if (hidden === 0 || !isCoin(value)) return null;
  return { value, counting: countingUp(shown, money) };
}

/** The counting up from a number to another, both of them in it: 12 to 15 is [12, 13, 14, 15]. */
const countingUp = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** The counting on of a holder's coins, none hidden, biggest first: [5, 10, 12, 13]. */
export function countingOn(holder: Holder): number[] {
  const sorted = [...(holder.coins as readonly number[])].sort(biggestFirst);
  return sorted.map((_, i) => sorted.slice(0, i + 1).reduce((sum, coin) => sum + coin, 0));
}

/** What a holder's coins, none hidden, are worth. */
export const worth = (holder: Holder): number => countingOn(holder).at(-1) ?? 0;

/**
 * A goal read off the holders' coins: the number it asks, or the ID of the holder it asks, and its
 * witness — the counting on of each holder it reads and, of a difference and of change, the
 * counting up from the less money to the more —; or why it is no question.
 */
export type Counted =
  | {
      readonly ok: true;
      readonly value: number | null;
      readonly holder: string | null;
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly ok: false; readonly errors: SceneError[] };

const refused = (message: string): Counted => ({
  ok: false,
  errors: [{ path: "/goal/coins", message }],
});

/**
 * A goal of a total, the most or the least, a difference or change, read off the holders' coins of
 * a scene with none hidden, as readCoinsGoal has read it. Refused where two holders tie for the most
 * or the least, where a has no more money than b, and where the coins paid make less than the price.
 */
export function counted(coins: Coins, goal: CoinsGoal): Counted {
  const named = goal.holders.flatMap((id) => coins.holders.filter((holder) => holder.id === id));
  const holders = named.length === 0 ? coins.holders : named;
  const witness = {
    holders: Object.fromEntries(holders.map((holder) => [holder.id, countingOn(holder)])),
  };
  const money = holders.map(worth);
  if (goal.coins === "total") {
    return { ok: true, value: money.reduce((sum, m) => sum + m, 0), holder: null, witness };
  }
  if (goal.coins === "most" || goal.coins === "least") {
    const best = goal.coins === "most" ? Math.max(...money) : Math.min(...money);
    if (money.filter((m) => m === best).length > 1) {
      return refused(`one holder alone with the ${goal.coins} money`);
    }
    return { ok: true, value: null, holder: holders[money.indexOf(best)]?.id ?? null, witness };
  }
  const change = goal.coins === "change";
  const [more = 0, less = 0] = change ? [money[0], goal.price ?? 0] : money;
  if (change ? more < less : more <= less) {
    return refused(change ? "coins paid that make the price at least" : "a with more money than b");
  }
  const counting = countingUp(less, more);
  return { ok: true, value: more - less, holder: null, witness: { ...witness, counting } };
}

/** The message of a coin's value of no form. */
const valueMessage = `a coin's value, a whole number from 1 to ${maxCoin}`;

type Label = (value: unknown, path: string, errors: SceneError[]) => string | undefined;

function readHolder(item: unknown, at: string, errors: SceneError[], label: Label) {
  const members = object(item, at, errors, ["id", "look", "coins"], ["label"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const id = members.id;
  if (
    typeof id !== "string" ||
    id.length > maxHolderId ||
    !holderPattern.test(id) ||
    (reservedHolders as readonly string[]).includes(id)
  ) {
    errors.push({
      path: pointer(at, "id"),
      message: `a holder's ID: a capital letter or kebab-case of at most ${maxHolderId} characters, neither ${reservedHolders.join(" nor ")}`,
    });
  }
  const look = string(
    members.look,
    pointer(at, "look"),
    errors,
    holderLooks,
    `one of ${holderLooks.join(", ")}`,
  ) as HolderLook | undefined;
  const text =
    members.label === undefined ? null : label(members.label, pointer(at, "label"), errors);
  const most = look === undefined ? maxCoins : maxCoinsIn[look];
  const list = array(members.coins, pointer(at, "coins"), errors, 1, most);
  for (const [i, coin] of (list ?? []).entries()) {
    if (coin !== HIDDEN && !isCoin(coin)) {
      errors.push({
        path: pointer(pointer(at, "coins"), i),
        message: `${valueMessage}, or ${HIDDEN} where hidden`,
      });
    }
  }
  if (errors.length > before || look === undefined || text === undefined || list === undefined) {
    return undefined;
  }
  const money = (list as Coin[]).reduce<number>((m, coin) => (coin === HIDDEN ? m : m + coin), 0);
  if (money > maxMoney) {
    const message = `coins shown that make at most ${maxMoney}`;
    errors.push({ path: pointer(at, "coins"), message });
    return undefined;
  }
  return { id: id as string, look, label: text, coins: list as Coin[] };
}

/** The strip: 1 to maxKinds kinds, each a coin's value once, in the scene's order. */
function readStrip(value: unknown, at: string, errors: SceneError[]): number[] | undefined {
  const list = array(value, at, errors, 1, maxKinds);
  if (list === undefined) return undefined;
  const before = errors.length;
  for (const [i, coin] of list.entries()) {
    if (!isCoin(coin)) {
      errors.push({ path: pointer(at, i), message: valueMessage });
    } else if (list.indexOf(coin) < i) {
      errors.push({ path: pointer(at, i), message: "a kind of coin once" });
    }
  }
  return errors.length > before ? undefined : (list as number[]);
}

/**
 * What a scene of coins may not hold beside its table: a hidden coin, whose value no line can take;
 * and more kinds of coins than the table has columns for.
 */
function tableErrors(coins: Coins, path: string): SceneError[] {
  if (coins.table === null) return [];
  const at = pointer(path, "table");
  const errors: SceneError[] = [];
  if (hasHidden(coins))
    errors.push({ path: at, message: "the table only where no coin is hidden" });
  if (kindsOf(coins).length > maxColumns) {
    errors.push({ path: at, message: `the table beside at most ${maxColumns} kinds of coins` });
  }
  return errors;
}

function readGood(item: unknown, at: string, errors: SceneError[]): Good | undefined {
  const members = object(item, at, errors, ["id", "picture", "price"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const id = members.id;
  if (typeof id !== "string" || id.length > maxIdLength || !idPattern.test(id)) {
    errors.push({
      path: pointer(at, "id"),
      message: `a good's ID in kebab-case of 1 to ${maxIdLength} characters`,
    });
  }
  const picture = string(
    members.picture,
    pointer(at, "picture"),
    errors,
    pictures,
    "a picture of the set",
  );
  const price = integer(members.price, pointer(at, "price"), errors, 1, maxPrice);
  return errors.length > before || picture === undefined || price === undefined
    ? undefined
    : { id: id as string, picture: picture as Picture, price };
}

/**
 * The member coins: 1 to maxHolders holders of IDs of their own, or none beside the strip, 0 to
 * maxGoods goods, the strip, the tray, of more slots where it lies beside the table, and the table.
 */
export function readCoins(value: unknown, errors: SceneError[], label: Label): Coins | undefined {
  const path = "/coins";
  const members = object(value, path, errors, [], ["holders", "goods", "strip", "tray", "table"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  if (members.holders === undefined && members.strip === undefined) {
    errors.push({ path, message: "the holders or the strip, one at least" });
  }
  const holders: Holder[] = [];
  const items =
    members.holders === undefined
      ? []
      : array(members.holders, pointer(path, "holders"), errors, 1, maxHolders);
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer(pointer(path, "holders"), i);
    const holder = readHolder(item, at, errors, label);
    if (holder !== undefined && holders.some((h) => h.id === holder.id)) {
      errors.push({ path: pointer(at, "id"), message: "a holder's ID of its own" });
    } else if (holder !== undefined) {
      holders.push(holder);
    }
  }
  const goods: Good[] = [];
  const shelf =
    members.goods === undefined
      ? []
      : array(members.goods, pointer(path, "goods"), errors, 0, maxGoods);
  for (const [i, item] of (shelf ?? []).entries()) {
    const at = pointer(pointer(path, "goods"), i);
    const good = readGood(item, at, errors);
    if (good !== undefined && goods.some((g) => g.id === good.id)) {
      errors.push({ path: pointer(at, "id"), message: "a good's ID of its own" });
    } else if (good !== undefined) {
      goods.push(good);
    }
  }
  const strip =
    members.strip === undefined ? null : readStrip(members.strip, pointer(path, "strip"), errors);
  const tray =
    members.tray === undefined
      ? null
      : integer(
          members.tray,
          pointer(path, "tray"),
          errors,
          1,
          members.table === undefined ? maxTray : maxTrayBeside,
        );
  const table =
    members.table === undefined
      ? null
      : integer(members.table, pointer(path, "table"), errors, minTable, maxTable);
  if (errors.length > before || strip === undefined || tray === undefined || table === undefined) {
    return undefined;
  }
  const coins = { holders, goods, strip, tray, table };
  errors.push(...tableErrors(coins, path));
  return errors.length > before ? undefined : coins;
}

/** A list's words joined by commas and a last "or". */
const either = (words: readonly string[]): string =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;

/**
 * What a goal of coins may not name for what it asks: a member another ask names; of fewest, ways
 * and missing, both the good and the money or neither; of difference and change, a member missing;
 * of difference, a and b one holder.
 */
function shapeErrors(
  members: { readonly [name: string]: unknown },
  at: string,
  ask: CoinAsk,
): SceneError[] {
  const has = (name: string) => Object.hasOwn(members, name);
  const allowed = coinGoalMembers[ask];
  // A name no ask allows is the reading's own refusal, no member of this name.
  const errors: SceneError[] = Object.keys(members).flatMap((name) => {
    const where = coinAskNames.filter((other) => coinGoalMembers[other].includes(name));
    return where.length === 0 || allowed.includes(name)
      ? []
      : [{ path: pointer(at, name), message: `${name} only where ${either(where)} asks` }];
  });
  if (ask === "fewest" || ask === "ways" || ask === "missing") {
    const money = allowed[1] as string;
    if (has("good") === has(money)) {
      errors.push({ path: at, message: `the good or the ${money}, one of them` });
    }
  } else if (ask === "difference" || ask === "change") {
    for (const name of allowed.filter((member) => !has(member))) {
      errors.push({ path: at, message: `the member "${name}" is missing` });
    }
  }
  if (ask === "difference" && has("a") && members.a === members.b) {
    errors.push({ path: pointer(at, "b"), message: "a holder other than a" });
  }
  return errors;
}

/**
 * What a scene of coins may not hold for a goal read off its holders: a hidden coin, no holder to
 * count, or fewer than two holders to compare.
 */
function countedErrors(coins: Coins, at: string, goal: CoinsGoal): SceneError[] {
  if (!isCounted(goal.coins)) return [];
  const errors: SceneError[] = [];
  if (hasHidden(coins)) {
    errors.push({ path: at, message: `${goal.coins} only where no coin is hidden` });
  }
  const compares = goal.coins === "most" || goal.coins === "least";
  if (compares ? coins.holders.length < 2 : coins.holders.length === 0) {
    const holders = compares ? "two holders" : "a holder";
    errors.push({
      path: at,
      message: `${goal.coins} only where the scene has ${holders} at least`,
    });
  }
  return errors;
}

/**
 * A goal of coins: fewest and ways, with the good whose price is paid or a price of its own, one;
 * missing, with the good whose price the coins pay or the total they make, one of them; total, with
 * the holder it counts, in, or none for all; most and least; difference, with the holder of more
 * money, a, and the other, b; change, with the good and the holder whose coins pay for it, paid.
 */
export function readCoinsGoal(
  value: unknown,
  at: string,
  errors: SceneError[],
  coins: Coins | undefined,
): CoinsGoal | undefined {
  const members = object(value, at, errors, ["ask"], ["good", "price", "total", ...holderMembers]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const ask = string(
    members.ask,
    pointer(at, "ask"),
    errors,
    coinAskNames,
    `one of ${coinAskNames.join(", ")}`,
  ) as CoinAsk | undefined;
  if (ask !== undefined) errors.push(...shapeErrors(members, at, ask));
  const has = (name: string) => Object.hasOwn(members, name);
  const money = ["price", "total"].find(has);
  const price =
    money === undefined
      ? undefined
      : integer(members[money], pointer(at, money), errors, 1, maxPrice);
  const good = has("good") ? coins?.goods.find((g) => g.id === members.good) : undefined;
  if (has("good") && coins !== undefined && good === undefined) {
    errors.push({ path: pointer(at, "good"), message: "a good of the scene" });
  }
  const holders = holderMembers.filter(has).map((name) => {
    const holder = coins?.holders.find((h) => h.id === members[name]);
    if (coins !== undefined && holder === undefined) {
      errors.push({ path: pointer(at, name), message: "a holder of the scene" });
    }
    return members[name] as string;
  });
  if (errors.length > before || ask === undefined) return undefined;
  const goal = { coins: ask, price: good?.price ?? price ?? null, good: good?.id ?? null, holders };
  if (coins !== undefined) errors.push(...countedErrors(coins, at, goal));
  return errors.length > before ? undefined : goal;
}
