// The goals of counts of the kind cards and the counts a tap lays, read off the scene with no
// search: how many cards of the range meet a condition, how many kinds of a sign they give, the sum
// of a number for each kind, the kind or the group with the most or the fewest, the group that
// holds so many. A count's key is its whole number; the key of a kind or a group is the option that
// names it, since the widget knows no language to name either by. The witness is the cards counted
// in the scene's order, which a showing numbers, with the counts of each kind or group.
import type { Json } from "../../cores/kind.js";
import type { Card, Condition, Count, Counts, Option, Scene } from "./scene.js";

/** Whether a card meets a condition, every card where there is none. */
export function holds(card: Pick<Card, "signs">, condition: Condition | null): boolean {
  if (condition === null) return true;
  if ("all" in condition) return condition.all.every((c) => holds(card, c));
  if ("any" in condition) return condition.any.some((c) => holds(card, c));
  const value = card.signs.get(condition.sign);
  return "is" in condition ? value === condition.is : value !== condition.not;
}

/** A condition as the scene's JSON gives it. */
export function conditionJson(condition: Condition): Json {
  if ("all" in condition) return { all: condition.all.map(conditionJson) };
  if ("any" in condition) return { any: condition.any.map(conditionJson) };
  return "is" in condition
    ? { sign: condition.sign, is: condition.is }
    : { sign: condition.sign, not: condition.not };
}

/** A count as the move and the state give it, its members in one order. */
export function countJson(count: Count): Json {
  const json: { [member: string]: Json } =
    count.by === "things" ? { by: "things" } : { by: "kinds", sign: count.sign };
  if (count.of !== null) json.of = conditionJson(count.of);
  return json;
}

/** The first card of each value of a sign among the cards, in their order, and the others. */
function firsts(cards: readonly Card[], sign: string): { first: Card[]; rest: Card[] } {
  const seen = new Set<string | undefined>();
  const first: Card[] = [];
  const rest: Card[] = [];
  for (const card of cards) {
    const value = card.signs.get(sign);
    if (seen.has(value)) rest.push(card);
    else {
      seen.add(value);
      first.push(card);
    }
  }
  return { first, rest };
}

/** What a count lays: the cards it numbers, 1 on the first, and the cards it fades. */
export interface Laid {
  readonly numbered: readonly string[];
  readonly faded: readonly string[];
}

/** What a count lays on the cards of every group, in the scene's order. */
export function lay(scene: Scene, count: Count): Laid {
  const cards = scene.groups.flatMap((g) => g.cards).filter((card) => holds(card, count.of));
  if (count.by === "things") return { numbered: cards.map((card) => card.id), faded: [] };
  const { first, rest } = firsts(cards, count.sign);
  return { numbered: first.map((card) => card.id), faded: rest.map((card) => card.id) };
}

/**
 * The answer of a goal of counts: the IDs a state holds to meet it — the cards counted, for a count
 * a tap lays or chooses, or the option that names the answer —, sorted by UTF-16 code units; the
 * whole number where the key is one, null where the key is the option; the option that names
 * the answer where one does; and the witness. A message
 * in place of it where the scene cannot answer: no option, or two, name a kind's or a group's
 * answer, or options name numbers and none the count.
 */
export type Tally =
  | {
      readonly parts: readonly string[];
      readonly value: number | null;
      readonly option: string | null;
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly refused: string };

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));

/** The one option whose names are the answer; a message where none or two are. */
function named(
  options: readonly Option[],
  fits: (option: Option) => boolean,
): { readonly option: string } | { readonly refused: string } {
  const found = options.filter(fits);
  if (found.length === 1) return { option: (found[0] as Option).id };
  return {
    refused:
      found.length === 0 ? "an option that names the answer" : "one option that names the answer",
  };
}

/**
 * The option that names a whole number answer, where options name numbers, as the numbers to choose for
 * the pen: one of them must; none where no option names a number.
 */
export function numberOption(
  scene: Scene,
  value: number,
): { readonly option: string | null } | { readonly refused: string } {
  const numbers = scene.options.filter((o) => o.names !== null && "number" in o.names);
  if (numbers.length === 0) return { option: null };
  return named(numbers, (o) => o.names !== null && "number" in o.names && o.names.number === value);
}

/** The ones whose count is the greatest, or the least, of those counted. */
export function extremes<T>(counted: readonly (readonly [T, number])[], most: boolean): T[] {
  const counts = counted.map(([, n]) => n);
  const best = most ? Math.max(...counts) : Math.min(...counts);
  return counted.filter(([, n]) => n === best).map(([id]) => id);
}

export function tally(scene: Scene, counts: Counts, among: readonly string[]): Tally {
  const range = scene.groups.filter((g) => among.includes(g.id));
  const cards = range.flatMap((g) => g.cards);
  const ids = (list: readonly Card[]) => list.map((card) => card.id);

  if (counts.form === "count" || counts.form === "kinds" || counts.form === "parts") {
    let counted: Card[];
    let value: number;
    let witness: { [member: string]: Json };
    if (counts.form === "parts") {
      counted = cards.filter((card) => counts.each.has(card.signs.get(counts.sign) ?? ""));
      const each = counted.map((card) => counts.each.get(card.signs.get(counts.sign) ?? "") ?? 0);
      value = each.reduce((a, b) => a + b, 0);
      witness = { cards: ids(counted), each };
    } else if (counts.form === "kinds") {
      counted = firsts(
        cards.filter((card) => holds(card, counts.of)),
        counts.sign,
      ).first;
      value = counted.length;
      witness = {
        cards: ids(counted),
        values: counted.map((card) => card.signs.get(counts.sign) ?? ""),
      };
    } else {
      counted = cards.filter((card) => holds(card, counts.of));
      value = counted.length;
      witness = { cards: ids(counted) };
    }
    const found = numberOption(scene, value);
    if ("refused" in found) return found;
    if (found.option !== null) witness = { ...witness, option: found.option };
    return { parts: ids(counted).sort(byCodeUnits), value, option: found.option, witness };
  }

  if (counts.form === "most" || counts.form === "fewest") {
    const counted = cards.filter((card) => holds(card, counts.of));
    const sign = scene.signs.find((s) => s.id === counts.sign);
    const given = (sign?.values ?? [])
      .map((v): [string, number] => [
        v.id,
        counted.filter((c) => c.signs.get(counts.sign) === v.id).length,
      ])
      .filter(([, n]) => n > 0);
    const answer = given.length === 0 ? [] : extremes(given, counts.form === "most");
    const found = named(
      scene.options,
      (o) =>
        o.names !== null &&
        "values" in o.names &&
        o.names.sign === counts.sign &&
        sameSet(o.names.values, answer),
    );
    if ("refused" in found) return found;
    return {
      parts: [found.option],
      option: found.option,
      value: null,
      witness: {
        cards: ids(counted),
        values: given.map(([value, count]) => ({ value, count })),
        option: found.option,
      },
    };
  }

  const counted = cards.filter((card) => holds(card, counts.of));
  const given = range.map((g): [string, number] => [
    g.id,
    g.cards.filter((c) => holds(c, counts.of)).length,
  ]);
  const answer =
    counts.form === "group-holds"
      ? given.filter(([, n]) => n === counts.number).map(([id]) => id)
      : extremes(given, counts.form === "group-most");
  const found = named(
    scene.options,
    (o) => o.names !== null && "groups" in o.names && sameSet(o.names.groups, answer),
  );
  if ("refused" in found) return found;
  return {
    parts: [found.option],
    option: found.option,
    value: null,
    witness: {
      cards: ids(counted),
      groups: given.map(([group, count]) => ({ group, count })),
      option: found.option,
    },
  };
}
