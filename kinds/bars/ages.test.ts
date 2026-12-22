// The rows of bars as people's ages: the operation year, one more in every row at once and one
// fewer gone back, its bounds, its state and its count of states; the goals age, age-gap,
// sum-of-ages, years-until and years-ago, their answers, their witnesses and the states that meet
// them; and what the reading refuses of both, held to the schema where a schema can say it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { countsJson, countsOf, yearsOf, yearsRange } from "./counts.ts";
import { bars, limit, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { barsSchema } from "./schema.ts";

const valid = new Ajv2020({ strict: true, strictTypes: false }).compile(barsSchema());

const read = (input: unknown): Scene => {
  const r = bars.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = bars.read(input);
  return r.ok ? [] : r.errors;
};

const year = (count: number): Move => ({ year: { count } });

const played = (scene: Scene, moves: readonly Move[]): State | string => {
  let state: State = bars.start(scene);
  for (const move of moves) {
    const r = bars.play(scene, state, move, { version: 0, seed: "0" });
    if (!r.ok) return r.reason;
    state = r.state;
  }
  return state;
};

/** Rows of candles, a person each by their age. */
const people = (ages: Readonly<Record<string, number>>, goal?: object, operations?: object) => ({
  bars: {
    things: { candle: { picture: "candle" } },
    groups: Object.entries(ages).map(([id, candle]) => ({ id, items: { candle } })),
    rows: "aligned",
  },
  ...(operations === undefined ? {} : { operations }),
  ...(goal === undefined ? {} : { goal }),
});

const years = { year: {} };

describe("the operation year", () => {
  test("puts one more in every row at once, and takes one from each gone back", () => {
    const scene = read(people({ mia: 11, tom: 5 }, undefined, years));
    expect(bars.start(scene)).toEqual({ years: 0 });
    const on = played(scene, [year(1), year(3)]);
    expect(on).toEqual({ years: 4 });
    expect(countsJson(countsOf(scene, on))).toEqual({ mia: { candle: 15 }, tom: { candle: 9 } });
    const back = played(scene, [year(1), year(-3)]);
    expect(back).toEqual({ years: -2 });
    expect(countsJson(countsOf(scene, back))).toEqual({ mia: { candle: 9 }, tom: { candle: 3 } });
    expect(bars.moves(scene, bars.start(scene))).toEqual([year(1), year(-1)]);
  });

  test("goes back to the first year of the youngest, on to its most or what the rows hold", () => {
    const range = (ages: Record<string, number>, most?: number) =>
      yearsRange(read(people(ages, undefined, { year: most === undefined ? {} : { most } })));
    // Twenty-four candles a row.
    expect(range({ mia: 11, tom: 5 })).toEqual({ back: -4, on: 13 });
    expect(range({ mia: 11, tom: 5 }, 6)).toEqual({ back: -4, on: 6 });
    expect(range({ mia: 11, tom: 1 })).toEqual({ back: -0, on: 13 });
    // A hundred in all: 85 now, three more a year.
    const old = {
      bars: {
        things: { ten: { picture: "candle", packs: true } },
        groups: [40, 35, 10].map((ten, i) => ({ id: `p${i}`, items: { ten } })),
        rows: "aligned",
      },
      operations: years,
    };
    expect(yearsRange(read(old))).toEqual({ back: -9, on: 5 });
    // Fifty years at most, either way.
    const one = { ...old, bars: { ...old.bars, groups: [{ id: "gran", items: { ten: 52 } }] } };
    expect(yearsRange(read(one))).toEqual({ back: -50, on: 48 });
    expect(yearsRange(read(people({ mia: 11 })))).toEqual({ back: 0, on: 0 });
  });

  test("is refused past its bounds, out of its form and where the scene plays none", () => {
    const scene = read(people({ mia: 11, tom: 5 }, undefined, { year: { most: 6 } }));
    expect(played(scene, [year(6), year(1)])).toBe("too-many");
    expect(played(scene, [year(-4), year(-1)])).toBe("not-born");
    // Fifty years back everyone is born, and the years go no further.
    const old = {
      bars: {
        things: { ten: { picture: "candle", packs: true } },
        groups: [{ id: "gran", items: { ten: 61 } }],
        rows: "aligned",
      },
      operations: years,
    };
    expect(played(read(old), [year(-50), year(-1)])).toBe("too-many");
    for (const value of [{}, { count: 0 }, { count: 51 }, { count: 1.5 }, { count: 1, more: 1 }]) {
      expect(played(scene, [{ year: value } as unknown as Move])).toBe("not-a-move");
    }
    expect(played(read(people({ mia: 11 })), [year(1)])).toBe("op-not-in-scene");
  });

  test("reads the years of a state from outside, and keeps them beside a choice", () => {
    const base = people({ mia: 11, tom: 5 }, undefined, years);
    const options = ["6", "10"].map((id) => ({ id, label: id }));
    const scene = read({ ...base, bars: { ...base.bars, options } });
    for (const state of [{ years: 14 }, { years: -5 }, { years: 1.5 }, { years: "2" }, null]) {
      expect(yearsOf(scene, state)).toBe(0);
    }
    expect(played(scene, [year(2), { choose: "6" }, year(1)])).toEqual({ years: 3, chosen: "6" });
  });

  test("gives its two buttons and the places its years reach as parts", () => {
    const base = people({ mia: 11, tom: 5 }, undefined, { year: { most: 4 } });
    const ids = parts(read(base)).map((p) => p.id);
    expect(ids).toContain("mia-15");
    expect(ids).not.toContain("mia-16");
    expect(ids.slice(-2)).toEqual(["year-back", "year"]);
  });

  test("has a state a year, times the choices: far within the limits", () => {
    const options = Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), label: "x" }));
    const packed = {
      bars: {
        things: { ten: { picture: "candle", packs: true } },
        groups: [{ id: "gran", items: { ten: 50 } }],
        rows: "aligned",
        options,
      },
      operations: years,
    };
    const graph = stateGraph(bars, packed, "0");
    // The most years a scene reaches: 49 back and 50 on, with now 100, by seven choices.
    expect(graph.ok && graph.graph.nodes.length).toBe(700);
    expect(700).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 10);
  });
});

describe("the goals of ages", () => {
  const ages = { mia: 11, tom: 5, ben: 8 };
  const answer = (goal: object) => {
    const { answer, witness } = read(people(ages, goal));
    return { answer, witness };
  };

  test("age and sum-of-ages add the years once for each person, on and back", () => {
    expect(answer({ age: { who: "mia" } })).toEqual({
      answer: 11,
      witness: { people: ["mia"], ages: [11], years: 0, reached: [11] },
    });
    expect(answer({ age: { who: "mia", in: 4 } }).answer).toBe(15);
    expect(answer({ age: { who: "mia", ago: 4 } }).answer).toBe(7);
    expect(answer({ "sum-of-ages": { of: ["mia", "tom"], in: 4 } })).toEqual({
      answer: 24,
      witness: { people: ["mia", "tom"], ages: [11, 5], years: 4, reached: [15, 9] },
    });
    expect(answer({ "sum-of-ages": { of: ["mia", "tom", "ben"], ago: 2 } }).answer).toBe(18);
  });

  test("age-gap is the same at every time", () => {
    for (const time of [{}, { in: 1 }, { in: 30 }, { ago: 4 }]) {
      expect(answer({ "age-gap": { a: "mia", b: "tom", ...time } }).answer).toBe(6);
    }
  });

  test("years-until and years-ago count the years to an age or a sum", () => {
    expect(answer({ "years-until": { who: "tom", age: 12 } }).answer).toBe(7);
    expect(answer({ "years-until": { sum: ["mia", "tom"], is: 30 } })).toEqual({
      answer: 7,
      witness: { people: ["mia", "tom"], ages: [11, 5], years: 7, reached: [18, 12] },
    });
    expect(answer({ "years-ago": { who: "mia", age: 8 } })).toEqual({
      answer: 3,
      witness: { people: ["mia"], ages: [11], years: -3, reached: [8] },
    });
    expect(answer({ "years-ago": { sum: ["mia", "ben"], is: 13 } }).answer).toBe(3);
  });

  test("are met by the years asked or found, and by the option that answers", () => {
    const met = (goal: object, counts: readonly number[], operations: object = years) => {
      const scene = read(people(ages, goal, operations));
      return counts.map((count) => bars.meets(scene, { years: count }));
    };
    expect(met({ "age-gap": { a: "mia", b: "tom", in: 4 } }, [0, 3, 4, 5])).toEqual([
      ...[false, false, true, false],
    ]);
    expect(met({ "years-ago": { who: "mia", age: 8 } }, [0, 3, -3])).toEqual([false, false, true]);
    expect(met({ "years-until": { sum: ["mia", "tom"], is: 30 } }, [7])).toEqual([true]);
    // An age now is met by an option alone, and so is a time the scene's years do not reach.
    expect(met({ age: { who: "mia" } }, [0, 1])).toEqual([false, false]);
    expect(met({ age: { who: "mia", in: 4 } }, [3, 4], { year: { most: 3 } })).toEqual([
      ...[false, false],
    ]);
    const base = people(ages, { "age-gap": { a: "mia", b: "tom", in: 4 } }, years);
    const options = ["6", "10"].map((id) => ({ id, label: id }));
    const scene = read({ ...base, bars: { ...base.bars, options } });
    expect(bars.meets(scene, { years: 0, chosen: "6" })).toBe(true);
    expect(bars.meets(scene, { years: 4, chosen: "10" })).toBe(false);
    expect(bars.meets(scene, { years: 4, chosen: null })).toBe(true);
  });

  test("are refused where they have no answer", () => {
    const refusal = (goal: object) => {
      expect(valid(people(ages, goal)), JSON.stringify(goal)).toBe(true);
      return errorsOf(people(ages, goal));
    };
    const born = "a time when everyone is a year old at least";
    expect(refusal({ age: { who: "mia", ago: 5 } })).toEqual([
      { path: "/goal/age", message: born },
    ]);
    expect(refusal({ "years-ago": { who: "mia", age: 6 } })).toEqual([
      { path: "/goal/years-ago", message: born },
    ]);
    expect(refusal({ "age-gap": { a: "tom", b: "mia" } })).toEqual([
      { path: "/goal/age-gap", message: "a person a older than b" },
    ]);
    const until = {
      path: "/goal/years-until",
      message: "a number reached in 1 to 50 whole years, one more a year for each person",
    };
    expect(refusal({ "years-until": { sum: ["mia", "tom"], is: 17 } })).toEqual([until]);
    expect(refusal({ "years-until": { who: "mia", age: 11 } })).toEqual([until]);
    expect(refusal({ "years-until": { who: "mia", age: 62 } })).toEqual([until]);
    expect(refusal({ "years-ago": { who: "mia", age: 12 } })).toEqual([
      { path: "/goal/years-ago", message: until.message.replace("more", "fewer") },
    ]);
    expect(refusal({ "sum-of-ages": { of: ["mia", "tom"], in: 50 } })).toEqual([
      { path: "/goal", message: "an answer of 100 at most" },
    ]);
    expect(refusal({ age: { who: "ann" } })).toEqual([
      { path: "/goal/age/who", message: "a group of the scene" },
    ]);
    expect(refusal({ "age-gap": { a: "mia", b: "mia" } })).toEqual([
      { path: "/goal/age-gap", message: "two groups apart" },
    ]);
  });
});

describe("the reading and the schema", () => {
  const both = (input: unknown) => ({ schema: valid(input), errors: errorsOf(input) });

  test("take a scene of years and each goal's forms", () => {
    const { mia, tom } = { mia: 11, tom: 5 };
    for (const goal of [
      { age: { who: "mia", in: 50 } },
      { "age-gap": { a: "mia", b: "tom", ago: 4 } },
      { "sum-of-ages": { of: ["mia", "tom"] } },
      { "years-until": { who: "mia", age: 12 } },
      { "years-ago": { sum: ["mia", "tom"], is: 14 } },
    ]) {
      const scene = people({ mia, tom }, goal, { year: { most: 13 } });
      expect(both(scene), JSON.stringify(goal)).toEqual({ schema: true, errors: [] });
    }
  });

  test("refuse a goal or an operation out of its form", () => {
    for (const goal of [
      { age: { who: "mia", in: 2, ago: 2 } },
      { age: { who: "mia", in: 0 } },
      { age: { who: "mia", ago: 51 } },
      { age: { in: 2 } },
      { "sum-of-ages": { of: ["mia"] } },
      { "sum-of-ages": { of: ["mia", "mia"] } },
      { "years-until": { who: "mia" } },
      { "years-until": { who: "mia", age: 12, is: 12 } },
      { "years-until": { sum: ["mia", "tom"], is: 0 } },
      { "years-ago": { sum: ["mia", "tom"], is: 101 } },
    ]) {
      const { schema, errors } = both(people({ mia: 11, tom: 5 }, goal));
      expect(schema, JSON.stringify(goal)).toBe(false);
      expect(errors.length, JSON.stringify(goal)).toBeGreaterThan(0);
    }
    for (const operations of [
      { year: { most: 0 } },
      { year: { most: 51 } },
      { year: { least: 1 } },
      { year: {}, add: [{ to: "mia", thing: "candle" }] },
      { year: {}, move: [{ from: "mia", to: "tom" }] },
    ]) {
      const { schema, errors } = both(people({ mia: 11, tom: 5 }, undefined, operations));
      expect(schema, JSON.stringify(operations)).toBe(false);
      expect(errors.length, JSON.stringify(operations)).toBeGreaterThan(0);
    }
    expect(errorsOf(people({ mia: 11 }, undefined, { year: {}, pair: {} })).at(0)).toBeDefined();
  });

  test("refuse rows that are no ages, for the operation and for a goal", () => {
    const base = people({ mia: 11, tom: 5 }, undefined, years);
    const age = {
      path: "/bars/groups/1",
      message: "an age: things of one kind, one or more, no fence hiding them",
    };
    const withTom = (tom: object, more: object = { operations: years }) => ({
      bars: { ...base.bars, groups: [base.bars.groups[0], { id: "tom", items: {}, ...tom }] },
      ...more,
    });
    expect(errorsOf(withTom({}))).toEqual([age]);
    expect(errorsOf(withTom({ items: { candle: 5 }, holder: "fence" }))).toEqual([age]);
    expect(errorsOf(withTom({}, { goal: { age: { who: "mia" } } }))).toEqual([age]);
    // Rows by kind, and no rows at all.
    const rows = "rows of groups, each an age";
    const kinds = { ...base, bars: { ...base.bars, by: "kind" } };
    expect(both(kinds)).toEqual({
      schema: false,
      errors: [{ path: "/operations/year", message: rows }],
    });
    const { rows: _, ...plain } = base.bars;
    expect(both({ ...base, bars: plain }).schema).toBe(false);
    expect(errorsOf({ bars: plain, goal: { age: { who: "mia" } } })).toEqual([
      { path: "/goal/age", message: rows },
    ]);
    // A group standing for copies plays nothing.
    expect(errorsOf(withTom({ items: { candle: 5 }, copies: 2 }))).toEqual([
      { path: "/operations", message: "copies beside no operation" },
    ]);
    // No group's ID is the button's part.
    const named = { ...base.bars, groups: [{ id: "year", items: { candle: 3 } }] };
    expect(both({ bars: named }).schema).toBe(false);
    expect(errorsOf({ bars: named })).toHaveLength(1);
  });

  // Compiled once, outside the test, whose time is not for a compiler.
  const ajv = new Ajv2020({ strict: true, strictTypes: false }).addSchema(barsSchema());
  const of = (name: string) => ajv.compile({ $ref: `${barsSchema().$id}#/$defs/${name}` });
  const [move, state] = [of("move"), of("state")];

  test("hold a move and a state to their forms", () => {
    for (const count of [1, -1, 50, -50]) expect(move({ year: { count } })).toBe(true);
    for (const count of [0, 51, -51, 0.5]) expect(move({ year: { count } })).toBe(false);
    expect(state({ years: -4, chosen: null })).toBe(true);
    expect(state({ years: 51 })).toBe(false);
  });
});
