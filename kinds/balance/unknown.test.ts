// Things alike of which one differs and nobody knows which way: what a log leaves of each thing, by
// every way the one may differ; the weighings a scene gives made; the balance's answer against the
// learner, its fewest weighings held to a search over the things themselves; the goals of the kind, of
// both the thing and its kind, of which can still be the one and of the most things that weighings serve; the steps of grade 5's
// lesson, each right or one its words answer; the schema against the reading, of scenes, moves and
// states; and how many states such scenes have.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { maxAlike, maxLog, minAlike, type Weighing } from "./alike.ts";
import { balance } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";
import { classesOf, kindTold, possibleIn, stillOf } from "./still.ts";
import {
  canWeigh,
  possibleOf,
  servedBy,
  shownWeighing,
  type Trial,
  type TrialScene,
  trialMoves,
  trialOf,
} from "./trial.ts";

type Tilt = Weighing["tilt"];
const upTo = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const made = (left: number[], right: number[], tilt: Tilt) => ({ left, right, tilt });
const alike = (n: number, odd = "unknown", log = 4, more = {}) => ({
  look: { picture: "ring" },
  letters: [..."ABCDEFGHIJKLM"].slice(0, n),
  odd,
  log,
  ...more,
});
const w = (left: number[], right: number[]) => ({ weigh: { left, right } });
const put = (n: number, on: string) => ({ put: n, on });

const at = { version: 0, seed: "0" };
const read = (scene: unknown) => {
  const done = balance.read(scene);
  if (!done.ok) throw new Error(JSON.stringify(done.errors));
  return done.scene as TrialScene & Scene;
};
const errorsOf = (scene: unknown) => {
  const done = balance.read(scene);
  return done.ok ? [] : done.errors;
};
const play = (scene: Scene, state: unknown, ...moves: unknown[]): Trial =>
  moves.reduce((now, move) => {
    const done = balance.play(scene, now as State, move as Move, at);
    if (!done.ok) throw new Error(`${JSON.stringify(move)}: ${done.reason}`);
    return done.state;
  }, state) as Trial;
const keyOf = (scene: unknown) => {
  const proof = prove(balance, scene, "0") as { key?: unknown };
  return proof.key;
};

const ajv = new Ajv2020({ strict: false }).addSchema(balanceSchema());
const checks = (name?: string) => {
  const ref = name === undefined ? schemaId(version) : `${schemaId(version)}#/$defs/${name}`;
  const check = ajv.compile({ $ref: ref, unevaluatedProperties: false });
  return (value: unknown) => check(value) === true;
};
const valid = checks();

// The things themselves: the one, by its place, and which way it differs.
type Way = readonly [one: number, heavy: boolean];
const waysOf = (n: number): Way[] =>
  upTo(1, n).flatMap((one): Way[] => [
    [one, false],
    [one, true],
  ]);
const tiltOf = (left: readonly number[], right: readonly number[], [one, heavy]: Way): Tilt => {
  if (left.includes(one)) return heavy ? "left" : "right";
  if (right.includes(one)) return heavy ? "right" : "left";
  return "level";
};
/** Every weighing of so many things: as many on each pan, one of the two ways round. */
const weighings = (n: number): (readonly [number[], number[]])[] => {
  const found: [number[], number[]][] = [];
  const lay = (thing: number, left: number[], right: number[]): void => {
    if (thing > n) {
      const once = (left[0] ?? 0) < (right[0] ?? 0);
      if (left.length > 0 && left.length === right.length && once) found.push([left, right]);
      return;
    }
    lay(thing + 1, left, right);
    lay(thing + 1, [...left, thing], right);
    lay(thing + 1, left, [...right, thing]);
  };
  lay(1, [], []);
  return found;
};
/** The fewest weighings sure to reach what is asked of the ways left, by a search of every weighing. */
const fewest = (n: number, done: (ways: readonly Way[]) => boolean): number => {
  const all = weighings(n);
  const within = (ways: readonly Way[], left: number): boolean => {
    if (done(ways)) return true;
    if (left === 0) return false;
    return all.some(([l, r]) =>
      (["level", "left", "right"] as const).every((tilt) => {
        const rest = ways.filter((way) => tiltOf(l, r, way) === tilt);
        return rest.length === 0 || (rest.length < ways.length && within(rest, left - 1));
      }),
    );
  };
  return upTo(0, maxLog).find((most) => within(waysOf(n), most)) ?? Number.NaN;
};
const oneLeft = (ways: readonly Way[]) => new Set(ways.map(([one]) => one)).size <= 1;
const kindLeft = (ways: readonly Way[]) => new Set(ways.map(([, heavy]) => heavy)).size <= 1;
const wayLeft = (ways: readonly Way[]) => ways.length <= 1;

describe("what a log leaves", () => {
  test("is what every way the one may differ leaves", () => {
    const logs = weighings(5).flatMap(([left, right]) =>
      (["level", "left", "right"] as const).flatMap((tilt) =>
        [made([1, 2], [3, 4], "left"), made([1, 2], [3, 4], "level")].map((first) => [
          first,
          { left, right, tilt },
        ]),
      ),
    );
    for (const log of logs) {
      const ways = waysOf(5).filter((way) =>
        log.every(({ left, right, tilt }) => tiltOf(left, right, way) === tilt),
      );
      const still = stillOf(alike(5) as never, log);
      expect(still.light).toEqual(ways.filter(([, heavy]) => !heavy).map(([one]) => one));
      expect(still.heavy).toEqual(ways.filter(([, heavy]) => heavy).map(([one]) => one));
      expect(possibleIn(still)).toEqual([...new Set(ways.map(([one]) => one))]);
      if (ways.length > 0) expect(kindTold(still)).toBe(kindLeft(ways));
    }
  });

  test("puts every thing in one class", () => {
    const of = (odd: string, ...log: Weighing[]) => classesOf(alike(6, odd) as never, log);
    expect(of("unknown")).toEqual({ light: [], heavy: [], both: upTo(1, 6), cleared: [] });
    expect(of("unknown", made([1, 2], [3, 4], "left"))).toEqual({
      light: [3, 4],
      heavy: [1, 2],
      both: [],
      cleared: [5, 6],
    });
    expect(of("unknown", made([1, 2], [3, 4], "level"))).toEqual({
      light: [],
      heavy: [],
      both: [5, 6],
      cleared: [1, 2, 3, 4],
    });
    expect(of("lighter", made([1, 2], [3, 4], "left"))).toEqual({
      light: [3, 4],
      heavy: [],
      both: [],
      cleared: [1, 2, 5, 6],
    });
  });
});

describe("the balance's answer where nobody knows which way the one differs", () => {
  test.each([3, 4, 5, 6])(
    "makes the key of %i things the fewest weighings that are sure",
    (n) => {
      const scene = { alike: alike(n) };
      expect(keyOf({ ...scene, goal: { possible: 1 } })).toBe(fewest(n, oneLeft));
      expect(keyOf({ ...scene, goal: { kind: true } })).toBe(fewest(n, kindLeft));
      expect(keyOf({ ...scene, goal: { told: true } })).toBe(fewest(n, wayLeft));
    },
    60_000,
  );

  test("finds the one of four in two weighings, of up to twelve in three, its kind in two, both of three in two", () => {
    for (const n of upTo(minAlike, maxAlike)) {
      expect(keyOf({ alike: alike(n), goal: { possible: 1 } }), String(n)).toBe(n <= 4 ? 2 : 3);
      expect(keyOf({ alike: alike(n), goal: { kind: true } }), String(n)).toBe(2);
      expect(keyOf({ alike: alike(n), goal: { told: true } }), String(n)).toBe(n === 3 ? 2 : 3);
    }
  }, 60_000);

  test("leaves what a learner's best line still needs, whichever letters it weighs", () => {
    const scene = read({ alike: alike(6, "unknown", 3), goal: { kind: true } });
    const start = balance.start(scene);
    // Two and two: a tilt leaves four ways and level four, so the balance is level.
    const level = play(scene, start, w([1, 2], [3, 4]));
    expect(level.log[0]?.tilt).toBe("level");
    const told = play(scene, level, w([5, 6], [1, 2]));
    expect(told.log[1]?.tilt).toBe("left");
    expect(balance.meets(scene, told)).toBe(true);
    expect(balance.meets(scene, level)).toBe(false);
    const other = play(scene, start, w([2, 5], [3, 6]), w([1, 4], [2, 3]));
    expect(balance.meets(scene, other)).toBe(true);
    // Three and three leave no thing beside: a tilt.
    expect(play(scene, start, w([1, 2, 3], [4, 5, 6])).log[0]?.tilt).toBe("left");
  });
});

describe("the weighings a scene gives", () => {
  const tilted = { alike: alike(6, "unknown", 2, { made: [made([2, 1], [3, 4], "left")] }) };

  test("lie in the log from the start, the pans as the last left them", () => {
    const scene = read({ ...tilted, goal: { kind: true } });
    const start = balance.start(scene) as Trial;
    const first = made([1, 2], [3, 4], "left");
    expect(start).toEqual({ left: [1, 2], right: [3, 4], weighed: true, log: [first] });
    expect(shownWeighing(start)).toEqual(first);
    expect(canWeigh(scene, start)).toBe(false);
    const next = play(scene, start, put(1, "left"), put(2, "right"));
    expect(next).toEqual({ left: [1], right: [2], weighed: false, log: [first] });
    const level = play(scene, next, { weigh: true });
    expect(level.log).toEqual([first, made([1], [2], "level")]);
    expect(balance.meets(scene, level)).toBe(true);
    expect(keyOf({ ...tilted, goal: { kind: true } })).toBe(1);
  });

  test("are kept whole by every state: one without them counts as the start", () => {
    const scene = read({ ...tilted, goal: { kind: true } });
    const start = balance.start(scene);
    const pans = { left: [], right: [], weighed: false };
    for (const log of [
      [],
      [made([1, 2], [3, 4], "right")],
      [made([1, 2], [3, 5], "left")],
      [made([1], [2], "level"), made([1, 2], [3, 4], "left")],
    ]) {
      expect(trialOf(scene, { ...pans, log })).toEqual(start);
    }
    expect(trialOf(scene, null)).toEqual(start);
    expect(trialOf(scene, { ...pans, log: [made([1, 2], [3, 4], "left")] })).toMatchObject(pans);
  });

  test("lay none of the things a goal asks laid", () => {
    const scene = read({ ...tilted, goal: { laid: 2 } });
    const start = balance.start(scene);
    expect(balance.meets(scene, start)).toBe(false);
    const own = [put(1, "left"), put(3, "right"), put(2, "left"), put(4, "right")];
    expect(balance.meets(scene, play(scene, start, ...own))).toBe(true);
    expect(balance.meets(scene, play(scene, start, ...own, { weigh: true }))).toBe(true);
  });

  test("leave the things a goal asks laid within reach where they fill the log", () => {
    for (const odd of ["unknown", "lighter"]) {
      const given = alike(6, odd, 1, { made: [made([1, 2], [3, 4], "left")] });
      expect(keyOf({ alike: given, goal: { laid: 1 } }), odd).toBe(2);
      expect(keyOf({ alike: given, goal: { laid: 3 } }), odd).toBe(6);
    }
  });

  test("leave a way known narrowed too", () => {
    const given = alike(9, "lighter", 2, { made: [made([1, 2, 3], [4, 5, 6], "level")] });
    const scene = read({ alike: given, goal: { possible: 1 } });
    expect(possibleOf(scene.alike, (balance.start(scene) as Trial).log)).toEqual([7, 8, 9]);
    expect(keyOf({ alike: given, goal: { possible: 1 } })).toBe(1);
    expect(trialMoves(scene, balance.start(scene)).length).toBeGreaterThan(0);
  });
});

describe("the goals of such things", () => {
  test("ask both, the thing and its kind: a thing cleared of neither is weighed once more", () => {
    const level = alike(3, "unknown", 2, { made: [made([1], [2], "level")] });
    const found = read({ alike: level, goal: { possible: 1 } });
    expect(balance.meets(found, balance.start(found))).toBe(true);
    const scene = read({ alike: level, goal: { told: true } });
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
    expect(keyOf({ alike: level, goal: { told: true } })).toBe(1);
    expect(balance.meets(scene, play(scene, balance.start(scene), w([1], [3])))).toBe(true);
    // The kind alone is no answer to both: two things can still be the heavier one.
    const tilted = alike(6, "unknown", 2, {
      made: [made([1, 2], [3, 4], "left"), made([1, 2], [5, 6], "left")],
    });
    const kind = read({ alike: tilted, goal: { kind: true } });
    expect(balance.meets(kind, balance.start(kind))).toBe(true);
    const both = read({ alike: tilted, goal: { told: true } });
    expect(balance.meets(both, balance.start(both))).toBe(false);
  });

  test("ask which can still be the one, by their parts, and how", () => {
    const given = alike(8, "unknown", 2, {
      made: [made([1, 2, 3], [4, 5, 6], "left"), made([1, 4], [2, 7], "level")],
    });
    const proof = prove(balance, { alike: given, goal: { still: true } }, "0");
    expect(proof).toMatchObject({
      key: ["thing-3", "thing-5", "thing-6"],
      witness: { still: { lighter: [5, 6], heavier: [3] } },
    });
    const scene = read({ alike: given, goal: { still: true } });
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
  });

  test("ask how many a first weighing leaves: either pan's where nobody knows the way", () => {
    for (const [n, asked, value] of [
      [8, 3, 6],
      [8, 1, 6],
      [8, 2, 4],
      [12, 4, 8],
    ] as const) {
      const scene = { alike: alike(n), goal: { weighed: asked } };
      expect(keyOf(scene)).toBe(value);
      const { log } = play(
        read(scene),
        balance.start(read(scene)),
        w(upTo(1, asked), upTo(asked + 1, 2 * asked)),
      );
      expect(possibleOf(read(scene).alike, log)).toHaveLength(value);
    }
  });

  test("ask the most things so many weighings serve", () => {
    for (const [odd, most, value] of [
      ["lighter", 1, 3],
      ["heavier", 2, 9],
      ["unknown", 2, 4],
    ] as const) {
      const scene = { alike: alike(10, odd, 2), goal: { most } };
      expect(prove(balance, scene, "0")).toMatchObject({ key: value });
      const other = { alike: alike(3, odd, 1), goal: { most } };
      expect(prove(balance, other, "0")).toMatchObject({ key: value });
    }
    const things = read({ alike: alike(10, "lighter") }).alike;
    expect(servedBy(things, 2)).toEqual({ things: 9, next: 3 });
    expect(servedBy(things, 3)).toBeUndefined();
    expect(servedBy(read({ alike: alike(10) }).alike, 1)).toBeUndefined();
    const scene = read({ alike: alike(10, "lighter"), goal: { most: 2 } });
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
  });

  test("keep a graph within the kind's limits, however long the log", () => {
    for (const n of upTo(minAlike, maxAlike)) {
      for (const goal of [{ kind: true }, { possible: 1 }, { told: true }]) {
        const built = stateGraph(balance, { alike: alike(n), goal }, "0");
        if (!built.ok) throw new Error(JSON.stringify(built));
        expect(built.graph.nodes.length, `${n} ${JSON.stringify(goal)}`).toBeLessThanOrEqual(2000);
      }
    }
  }, 60_000);
});

// Each step's one expected state is the rings' by their letters; each other state its lesson has words
// for is one the taps reach.
describe("the steps of grade 5's lesson of weighings", () => {
  const scene = (name: string) =>
    (
      JSON.parse(
        readFileSync(new URL(`./vectors/weighings-5-${name}.json`, import.meta.url), "utf8"),
      ) as { scene: { alike: Record<string, unknown>; goal: unknown } }
    ).scene;

  test.each([
    ["riddle", 2],
    ["key", 2],
    ["key-tilted", 1],
    ["key-level", 1],
    ["fork", 3],
    ["most", 9],
    ["ten", 3],
    ["ten-most", 9],
    ["of-four", 2],
    ["kind-of-five", 2],
    ["weighed", 6],
    ["key-six", 2],
    ["key-four", 1],
    ["key-lower", 1],
    ["box", 2],
    ["rubber-ball-machine", ["thing-3"]],
    ["balls-of-soap", upTo(5, 9).map((n) => `thing-${n}`)],
    ["table-football-spare-balls", ["thing-5"]],
    ["crowns-for-a-play", 2],
  ])("%s: its key", (name, key) => {
    expect(keyOf(scene(name))).toEqual(key);
  });

  test("the fork's options leave eight, four and four of ten lanterns", () => {
    const given = read(scene("fork"));
    const start = balance.start(given);
    const leaves = (k: number) =>
      possibleOf(given.alike, play(given, start, w(upTo(1, k), upTo(k + 1, 2 * k))).log).length;
    expect([1, 3, 5].map(leaves)).toEqual([8, 4, 5]);
  });

  /** What each weighing of a scene's things tells after so many moves: the letters of those that meet it. */
  const told = (name: string, ...before: unknown[]) => {
    const given = read(scene(name));
    const from = play(given, balance.start(given), ...before);
    const letters = (ns: number[]) => ns.map((n) => given.alike.letters[n - 1]).join("");
    return weighings(given.alike.letters.length)
      .flatMap(([l, r]) => [[l, r] as const, [r, l] as const])
      .filter(([l, r]) => {
        // The weighing the pans still hold is refused, and tells nothing.
        const done = balance.play(given, from, w(l, r) as Move, at);
        return done.ok && balance.meets(given, done.state);
      })
      .map(([l, r]) => `${letters(l)} ${letters(r)}`)
      .sort();
  };

  test("the key's first step: two rings against two by the letters, and the states beside it", () => {
    const [given, own] = [read(scene("key-six")), read(scene("key-four"))];
    const start = balance.start(given);
    const taps = (n: number) => upTo(1, n).map((i) => put(i, i % 2 === 1 ? "left" : "right"));
    const four = play(given, start, ...taps(4));
    const weighed = play(given, four, { weigh: true });
    expect(weighed.log).toEqual([made([1, 3], [2, 4], "level")]);
    expect(balance.meets(own, weighed)).toBe(true);
    // A step's own goal is proven on the scene with that goal, so the balance must answer it alike.
    expect(play(own, balance.start(own), ...taps(4), { weigh: true })).toEqual(weighed);
    for (const n of [0, 1, 2, 3, 4, 5, 6]) {
      expect(balance.meets(own, play(given, start, ...taps(n))), String(n)).toBe(false);
    }
    expect(play(given, start, ...taps(2), { weigh: true }).log[0]?.tilt).toBe("level");
    expect(play(given, start, ...taps(6), { weigh: true }).log[0]?.tilt).toBe("left");
    // The third step's weighing, level before it: the two beside go down against two true ones.
    expect(play(given, weighed, w([5, 6], [1, 3])).log[1]?.tilt).toBe("left");
  });

  test("the key's fourth step: sixteen weighings tell the kind after a tilt, A against C among them", () => {
    const right = told("key-lower");
    expect(right).toHaveLength(16);
    expect(right).toEqual(expect.arrayContaining(["A C", "C A", "B D", "D B"]));
  });

  test("the box: after A went down against B, the ring beside against either of them", () => {
    expect(told("box", w([1], [2]))).toEqual(["A C", "B C", "C A", "C B"]);
  });

  test("the crowns: one more weighing is not enough for both, nor more than two for the crown alone", () => {
    const { alike: crowns } = scene("crowns-for-a-play");
    expect(keyOf({ alike: { ...crowns, log: 2 }, goal: { told: true } })).toBe("unreachable");
    expect(keyOf({ alike: crowns, goal: { possible: 1 } })).toBe(2);
  });
});

describe("the reading of such things and its schema", () => {
  const six = alike(6, "unknown", 3);
  const first = made([1, 2], [3, 4], "left");

  test.each([
    [{ alike: six }],
    [{ alike: { ...six, marks: true } }],
    [{ alike: { ...six, marks: false, made: [first] }, goal: { kind: true } }],
    [{ alike: { ...six, made: [first] }, goal: { told: true } }],
    [{ alike: { ...six, made: [first] }, goal: { still: true } }],
    [{ alike: { ...six, made: [first] }, goal: { possible: 1 } }],
    [{ alike: six, goal: { most: 2 } }],
    [{ alike: { ...six, odd: "lighter", made: [first] }, goal: { possible: 1 } }],
  ])("take %j, both", (scene) => {
    expect(errorsOf(scene)).toEqual([]);
    expect(valid(scene)).toBe(true);
  });

  test.each([
    ["marks of a word", { alike: { ...six, marks: "yes" } }, "/alike/marks"],
    ["no weighing in the list", { alike: { ...six, made: [] } }, "/alike/made"],
    ["a weighing made that is no object", { alike: { ...six, made: [1] } }, "/alike/made/0"],
    [
      "a weighing made that hangs up",
      { alike: { ...six, made: [{ ...first, tilt: "up" }] } },
      "/alike/made/0/tilt",
    ],
    [
      "a thing past the letters' most",
      { alike: { ...six, made: [made([1], [13], "left")] } },
      "/alike/made/0/right/0",
    ],
    [
      "a thing twice on a pan",
      { alike: { ...six, made: [made([1, 1], [2, 3], "left")] } },
      "/alike/made/0/left/1",
    ],
    ["a goal of no kind", { alike: six, goal: { kind: false } }, "/goal/kind"],
    ["a goal of both that is not", { alike: six, goal: { told: 1 } }, "/goal/told"],
    ["the most of no weighing", { alike: six, goal: { most: 0 } }, "/goal/most"],
  ])("refuse %s, both", (_, scene, path) => {
    expect(errorsOf(scene).map((e) => e.path)).toContain(path);
    expect(valid(scene)).toBe(false);
  });

  test.each([
    ["more on one pan", { ...six, made: [made([1, 2], [3], "left")] }, "/alike/made/0"],
    ["a thing on both pans", { ...six, made: [made([1, 2], [2, 3], "left")] }, "/alike/made/0"],
    [
      "a thing the scene lacks",
      { ...six, made: [made([1], [7], "left")] },
      "/alike/made/0/right/0",
    ],
    [
      "more than half on a pan",
      { ...alike(5), made: [made([1, 2, 3], [4, 5], "left")] },
      "/alike/made/0/left",
    ],
    ["more than the log holds", { ...six, log: 1, made: [first, first] }, "/alike/made"],
    [
      "answers no thing fits",
      { ...six, made: [first, made([1, 2], [3, 4], "level")] },
      "/alike/made",
    ],
    [
      "answers the known way does not fit",
      {
        ...six,
        odd: "lighter",
        made: [first, made([1, 2], [5, 6], "left"), made([3], [4], "level")],
      },
      "/alike/made",
    ],
  ])("are refused by the kind for weighings made with %s", (_, given, path) => {
    expect(errorsOf({ alike: given }).map((e) => e.path)).toContain(path);
  });

  test.each([
    [
      "a goal of the kind told",
      { alike: { ...six, odd: "lighter" }, goal: { kind: true } },
      "/goal/kind",
    ],
    [
      "a goal of both where the way is known",
      { alike: { ...six, odd: "heavier" }, goal: { told: true } },
      "/goal/told",
    ],
    ["which are left before any weighing", { alike: six, goal: { still: true } }, "/goal/still"],
    [
      "the most after a weighing",
      { alike: { ...six, made: [first] }, goal: { most: 2 } },
      "/goal/most",
    ],
    [
      "a first weighing after one made",
      { alike: { ...six, made: [first] }, goal: { weighed: 2 } },
      "/goal/weighed",
    ],
  ])("refuse by the kind alone %s", (_, scene, path) => {
    expect(errorsOf(scene).map((e) => e.path)).toEqual([path]);
  });

  test("refuse by the kind a number of weighings that serves twelve things or fewer than three", () => {
    const past = errorsOf({ alike: { ...six, odd: "lighter" }, goal: { most: 3 } });
    expect(past.map((e) => e.path)).toEqual(["/goal/most"]);
    expect(errorsOf({ alike: six, goal: { most: 1 } }).map((e) => e.path)).toEqual(["/goal/most"]);
  });

  test("hold every state the moves leave, and every move", () => {
    const [state, move] = [checks("state"), checks("move")];
    for (const name of ["key", "key-tilted", "of-four"]) {
      const file = new URL(`./vectors/weighings-5-${name}.json`, import.meta.url);
      const { scene } = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
      const built = stateGraph(balance, scene, "0");
      if (!built.ok) throw new Error(JSON.stringify(built));
      for (const node of built.graph.nodes) {
        expect(state(node.state), JSON.stringify(node.state)).toBe(true);
        for (const m of trialMoves(read(scene), node.state)) expect(move(m)).toBe(true);
      }
    }
  });
});
