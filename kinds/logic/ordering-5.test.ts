// The learner's own supposition, clues of a condition, things known by words alone and rows of five,
// as grade 5's lesson of ordering gives them: the scenes and their refusals, a condition held to every
// match there is, what a supposition takes with it when it goes, what a state from outside may hold
// there, the parts, and the solver's work on the most the kind takes. The lesson's scenes are read on
// their vectors.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { logic } from "./index.ts";
import { assumingIn, type Move, type Scene, type State } from "./kind.ts";
import { matchOf } from "./match.ts";
import { assumeShown, parts } from "./parts.ts";
import { consequence, isWorded } from "./scene.ts";

type Node = Record<string, Json>;
const given = (name: string): Node =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: Node;
    }
  ).scene;
const readOf = (scene: unknown): Scene => {
  const r = logic.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (scene: unknown): string[] => {
  const r = logic.read(scene);
  return r.ok ? [] : r.errors.map((e) => e.path);
};
const keyOf = (scene: unknown) => (proofJson(prove(logic, scene, "0")) as { key: Json }).key;
/** Every match of a scene's clues, each variable's value. */
const matches = (scene: unknown): readonly (readonly number[])[] => {
  const solved = solve(matchOf(readOf(scene)).problem, constraintsLimit, true);
  if ("undecided" in solved) throw new Error("past the limit of work");
  return solved.solutions;
};
/** The states of a scene's graph. */
const states = (scene: Json): number => {
  const walked = stateGraph(logic, scene, "0");
  if (!walked.ok) throw new Error(JSON.stringify(walked));
  return walked.graph.nodes.length;
};
const at = { version: 0, seed: "0" };
/** The state moves lead to, each of them taken. */
const played = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce<State>((state, move) => {
    const next = logic.play(scene, state, move, at);
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    return next.state;
  }, logic.start(scene));
const refusal = (scene: Scene, state: State, move: unknown) => {
  const next = logic.play(scene, state, move as Move, at);
  return next.ok ? undefined : next.reason;
};
const fill = (at: string, thing: string): Move => ({ fill: { at, thing } });
const assume = (at: string): Move => ({ assume: { at } });
const drop: Move = { drop: {} };

const key = given("ordering-5-key");
const riddle = given("ordering-5-riddle");
const fork = given("ordering-5-fork");
const words = given("ordering-5-words");

/** Every order of the first n numbers. */
const orders = (n: number): number[][] =>
  n === 0
    ? [[]]
    : orders(n - 1).flatMap((order) =>
        Array.from({ length: n }, (_, i) => [...order.slice(0, i), n - 1, ...order.slice(i)]),
      );

describe("a clue of a condition", () => {
  test("holds in a match where its first part fails or its second holds, and in no other", () => {
    // Every match of three names with three things, against each pair of parts a condition may have.
    const forms = [{ has: "kite" }, { not: "drum" }, { "one-of": ["kite", "ball"] }] as Node[];
    const things = ["kite", "drum", "ball"];
    const has = (said: Node, thing: string) =>
      said.has === thing ||
      (said.not !== undefined && said.not !== thing) ||
      ((said["one-of"] as string[] | undefined)?.includes(thing) ?? false);
    for (const when of forms) {
      for (const then of forms) {
        const clue = {
          id: "a",
          if: { who: "mia", ...when },
          [consequence]: { who: "leo", ...then },
        };
        const found = matches({ ...fork, clues: [clue] }).map((s) => s.join(" "));
        const fits = orders(3).filter(
          ([mia, leo]) =>
            !has(when, things[mia as number] as string) ||
            has(then, things[leo as number] as string),
        );
        expect(found.sort(), JSON.stringify(clue)).toEqual(fits.map((o) => o.join(" ")).sort());
      }
    }
  });

  test("of one name is read as a choice of its places, and refused where every place or none meets it", () => {
    const ends = given("logic-if-one-name");
    expect(readOf(ends).clues[0]).toEqual({
      id: "bea-ends",
      form: "at",
      name: "bea",
      places: [0, 2],
    });
    const [first, ...rest] = riddle.clues as Node[];
    const self = (then: Json) => ({
      ...riddle,
      clues: [
        {
          ...first,
          if: { who: "ida", at: ["1"] },
          [consequence]: { who: "ida", ...(then as Node) },
        },
        ...rest,
      ],
    });
    expect(errorsOf(self({ at: ["1"] }))).toEqual(["/clues/0"]);
    expect(errorsOf(self({ "not-at": ["1"] }))).toEqual([]);
  });

  test("tells the riddle's answer with the other clue, and leaves the fork's untold", () => {
    expect(keyOf(riddle)).toEqual(["box-kai"]);
    expect(keyOf(given("ordering-5-fork-untold"))).toEqual("untold");
    expect(keyOf(given("ordering-5-fork-answer"))).toEqual(["box-kite"]);
    expect(keyOf(words)).toEqual(["box-mon"]);
  });

  test.each<[string, Json, string[]]>([
    ["with no second part", { id: "a", if: { who: "mia", has: "kite" } }, ["/clues/0"]],
    [
      "of a name the scene lacks",
      { id: "a", if: { who: "zed", has: "kite" }, [consequence]: { who: "leo", has: "drum" } },
      ["/clues/0/if/who"],
    ],
    [
      "of a place on a table",
      { id: "a", if: { who: "mia", at: ["1"] }, [consequence]: { who: "leo", has: "drum" } },
      ["/clues/0/if"],
    ],
    [
      "of two forms at once",
      {
        id: "a",
        if: { who: "mia", has: "kite", not: "drum" },
        [consequence]: { who: "leo", has: "drum" },
      },
      ["/clues/0/if"],
    ],
  ])("is refused %s", (_, clue, paths) => {
    expect(errorsOf({ ...fork, clues: [clue] })).toEqual(paths);
  });
});

describe("a clue of a thing with one of several", () => {
  const clue = { id: "a", thing: "kite", "with-one-of": ["mon", "fri"] };
  const alone = { ...words, clues: [clue], goal: undefined };

  test("leaves the thing's name those alone, from either list", () => {
    const { goal: _, ...lists } = alone;
    const days = { id: "a", thing: "mon", "with-one-of": ["kite", "ball"] };
    for (const [said, fits] of [
      [clue, ([kite, , , , ,]: string[]) => kite !== "tue"],
      [days, (day: string[]) => day[1] !== "mon"],
    ] as const) {
      const found = matches({ ...lists, clues: [said] });
      // Six orders of the things by six of the days, a third of which the clue refuses.
      expect(found, JSON.stringify(said)).toHaveLength(24);
      for (const s of found) {
        const day = [0, 1, 2].map((thing) => {
          const name = [0, 1, 2].find((n) => s[n] === thing) as number;
          return (["mon", "tue", "fri"] as const)[(s[3 + name] as number) - 3] as string;
        });
        expect(fits(day)).toBe(true);
      }
    }
  });

  test.each<[string, Json, string[]]>([
    ["of its own list", ["drum", "ball"], ["/clues/0/with-one-of/0", "/clues/0/with-one-of/1"]],
    ["named twice", ["mon", "mon"], ["/clues/0/with-one-of/1"]],
    ["alone", ["mon"], ["/clues/0/with-one-of"]],
  ])("is refused with things %s", (_, several, paths) => {
    const { goal: __, ...lists } = alone;
    expect(errorsOf({ ...lists, clues: [{ ...clue, "with-one-of": several }] })).toEqual(paths);
  });
});

describe("a clue of a name after another", () => {
  test("puts it in the next place, or in any place behind", () => {
    const { goal: _, operations: __, ...row } = key;
    const fits = (form: string) => {
      return matches({ ...row, clues: [{ id: "a", who: "ben", [form]: "ana" }] }).map(
        (s) => (s[1] as number) - (s[0] as number),
      );
    };
    expect(new Set(fits("right-after"))).toEqual(new Set([1]));
    expect(fits("right-after")).toHaveLength(6);
    expect(new Set(fits("after"))).toEqual(new Set([1, 2, 3]));
    expect(fits("after")).toHaveLength(12);
  });
});

describe("a thing known by words alone", () => {
  test("is read with its words, of 16 characters at most, and beside no look", () => {
    const second = words.second as Node[];
    expect(readOf(words).second.every(isWorded)).toBe(true);
    const withDay = (day: Json) => ({ ...words, second: [day, ...second.slice(1)] });
    expect(errorsOf(withDay({ id: "mon", words: "x".repeat(16) }))).toEqual([]);
    expect(errorsOf(withDay({ id: "mon", words: "x".repeat(17) }))).toEqual(["/second/0/words"]);
    expect(errorsOf(withDay({ id: "mon", words: " " }))).toEqual(["/second/0/words"]);
    expect(errorsOf(withDay({ id: "mon", words: "Monday", picture: "kite" }))).not.toEqual([]);
  });

  test("stands in a second list of four names at most, a first of five", () => {
    const five = given("ordering-5-days");
    expect(readOf(five).what).toHaveLength(5);
    expect(errorsOf({ ...five, second: five.what as Json })).not.toEqual([]);
  });
});

describe("the learner's supposition", () => {
  const scene = readOf(key);

  test("is asked by a name of a row filled with names, and beside no fork", () => {
    const operations = key.operations as Node;
    const asked = (change: Node, scene: Node = key) =>
      errorsOf({ ...scene, operations: { ...operations, ...change } });
    expect(asked({ assume: { who: "zed" } })).toEqual(["/operations/assume/who"]);
    expect(asked({ suppose: {} })).toContain("/operations/assume");
    expect(errorsOf({ ...key, operations: { assume: { who: "ana" } } })).toEqual([
      "/operations/assume",
    ]);
    expect(asked({}, { ...key, given: { ana: "2" } })).toEqual(["/operations/assume/who"]);
    // A state holds no pair of a name the options lack, so its supposition would be gone at once.
    const others = (key.box as string[]).filter((id) => id !== "ana");
    expect(asked({}, { ...key, box: others })).toEqual(["/operations/assume/who"]);
    expect(
      errorsOf({ ...fork, operations: { fill: { into: "who" }, assume: { who: "mia" } } }),
    ).toEqual(["/operations/assume"]);
  });

  test("is held by the name and by every name put after it, and goes with them all, its place crossed", () => {
    const before = played(scene, fill("4", "dot"), assume("1"), fill("2", "ben"));
    expect(before).toEqual({
      pairs: { ana: "1", ben: "2", dot: "4" },
      chosen: null,
      assumed: ["ana", "ben"],
      crossed: [],
    });
    // What stood before the supposition stays.
    expect(played(scene, fill("4", "dot"), assume("1"), fill("2", "ben"), drop)).toEqual({
      pairs: { dot: "4" },
      chosen: null,
      assumed: null,
      crossed: ["1"],
    });
  });

  test("crosses each place it is taken back from, in the row's order, and none it is put at again", () => {
    const twice = [assume("2"), drop, assume("1"), drop];
    expect(played(scene, ...twice)).toMatchObject({ crossed: ["1", "2"] });
    expect(played(scene, ...twice, assume("2"))).toMatchObject({
      assumed: ["ana"],
      crossed: ["1"],
    });
    expect(played(scene, ...twice, fill("1", "ana"))).toMatchObject({
      assumed: null,
      crossed: ["2"],
    });
  });

  test("is made once, moved by no fill, and taken back only while it stands", () => {
    const start = logic.start(scene);
    expect(refusal(scene, start, drop)).toBe("nothing-assumed");
    expect(refusal(scene, start, assume("5"))).toBe("no-slot");
    const stands = played(scene, assume("1"));
    expect(refusal(scene, stands, assume("2"))).toBe("assumed");
    expect(refusal(scene, stands, fill("1", "dot"))).toBe("assumed");
    expect(refusal(scene, stands, fill("3", "ana"))).toBe("assumed");
    expect(refusal(readOf(riddle), logic.start(readOf(riddle)), drop)).toBe("op-not-in-scene");
  });

  test("of a state from outside counts only what stands: a name with no pair, a place of another row", () => {
    const pairs = { ana: "1", ben: "2" };
    const of = (assumed: unknown, crossed: unknown) =>
      assumingIn(scene, { pairs, chosen: null, assumed, crossed } as unknown as State);
    expect(of(["ben", "ana"], ["4", "2"])).toEqual({ names: ["ana", "ben"], crossed: ["2", "4"] });
    expect(of(["ana", "cy"], [])).toEqual({ names: null, crossed: [] });
    expect(of(["ben"], ["1", "7", 3])).toEqual({ names: null, crossed: [] });
    expect(of("ana", "2")).toEqual({ names: null, crossed: [] });
    expect(assumingIn(scene, null as unknown as State)).toEqual({ names: null, crossed: [] });
  });

  test("meets the goal by the row in its order, whether or not a supposition stands", () => {
    const order = [fill("1", "dot"), assume("2"), fill("3", "ben"), fill("4", "cy")];
    expect(logic.meets(scene, played(scene, ...order))).toBe(true);
    expect(logic.meets(scene, played(scene, ...order.slice(0, 3)))).toBe(false);
  });

  test("has a button, a part of its own that a lesson's step hides alone", () => {
    const all = parts(scene, []).map((p) => p.id);
    expect(all).toContain("assume");
    expect(parts(scene, ["assume"]).map((p) => p.id)).toEqual(all.filter((id) => id !== "assume"));
    expect(assumeShown(scene, ["box"])).toBe(true);
    expect(parts(readOf(riddle), []).map((p) => p.id)).not.toContain("assume");
  });
});

describe("the lesson's Key on its two scenes, the button of the supposition hidden", () => {
  /** Every row the learner's taps can fill from a view, each by the text of its state. */
  const reached = (scene: Scene, from: State): Map<string, State> => {
    const found = new Map([[JSON.stringify(from), from]]);
    for (const state of found.values()) {
      for (const place of ["1", "2", "3", "4"]) {
        for (const thing of scene.box) {
          const next = logic.play(scene, state, fill(place, thing), at);
          if (next.ok) found.set(JSON.stringify(next.state), next.state);
        }
      }
    }
    return found;
  };
  const guess = readOf(given("ordering-5-guess"));
  const rest = readOf(given("ordering-5-rest"));
  const row = (state: State) =>
    Object.entries((state as { pairs: Record<string, string> }).pairs)
      .map(([name, place]) => `${place}${name}`)
      .sort()
      .join(" ");

  test.each([
    ["Ana supposed first", guess, [assume("1")], { ana: "1", ben: "2", cy: "3", dot: "4" }],
    ["Ana second for certain", rest, [], { ben: "3", cy: "4", dot: "1" }],
  ] as const)(
    "with %s has one state a row, and one row that is right",
    (_, scene, moves, pairs) => {
      const found = [...reached(scene, played(scene, ...moves)).values()];
      // The ways to put some of three names in three places: 1 + 9 + 18 + 6.
      expect(found).toHaveLength(34);
      expect(new Set(found.map(row)).size).toBe(34);
      const right = found.filter((state) => logic.meets(scene, state));
      expect(right).toHaveLength(1);
      expect(right[0]).toMatchObject({ pairs, chosen: null });
    },
  );

  test("goes from the case supposed to the one left by its options' moves", () => {
    const full = played(guess, assume("1"), fill("2", "ben"), fill("3", "cy"), fill("4", "dot"));
    expect(full).toMatchObject({ assumed: ["ana", "ben", "cy", "dot"], crossed: [] });
    expect(
      played(guess, assume("1"), fill("2", "ben"), fill("3", "cy"), fill("4", "dot"), drop),
    ).toEqual({
      pairs: {},
      chosen: null,
      assumed: null,
      crossed: ["1"],
    });
  });

  test("needs each of the statement's four clues to tell who is first", () => {
    const { given: _, goal: __, operations: ___, ...scene } = given("ordering-5-rest");
    const clues = scene.clues as Node[];
    const firsts = (kept: Node[]) =>
      new Set(matches({ ...scene, clues: kept }).map((places) => places.indexOf(0)));
    expect(firsts(clues)).toEqual(new Set([3]));
    for (const clue of clues) {
      expect(firsts(clues.filter((c) => c !== clue)).size, String(clue.id)).toBeGreaterThan(1);
    }
  });
});

describe("the solver on the most the kind takes", { timeout: 60_000 }, () => {
  test("walks a row of five filled by taps, its choices apart from its pairs", () => {
    const five = given("ordering-5-row-of-five");
    // 1,546 ways to put some of five names in five places, each but the empty one with the answer
    // chosen beside it too, and a choice of each name with no pair.
    const count = states(five);
    expect(count).toBeGreaterThan(1_546);
    expect(count).toBeLessThanOrEqual(2 * 1_546 + 7);
  });

  test("leaves no filled row of five a dead end: its answer is one move away, told or untold", () => {
    const told = given("ordering-5-row-of-five");
    const { goal, operations, box } = told as { goal: Json; operations: Node; box: string[] };
    const untold: Node = {
      ...told,
      clues: [{ id: "ola-after-ned", who: "ola", after: "ned" }],
      box: [...box.filter((id) => id !== "untold"), "untold"],
      words: { untold: "It cannot be told" },
      operations: { fill: operations.fill as Json },
      goal,
    };
    expect(keyOf(untold)).toBe("untold");
    for (const input of [told, untold]) {
      const walked = stateGraph(logic, input, "0");
      if (!walked.ok) throw new Error(JSON.stringify(walked));
      const { graph } = walked;
      const far = graph.nodes.filter((n) => n.distance === null || n.distance > 1);
      expect(far.map((n) => n.state)).toEqual([]);
      const scene = readOf(input);
      const wrong = box.find(
        (id) => id !== "untold" && !logic.meets(scene, played(scene, { choose: id })),
      );
      // Another item chosen beside the pairs is answered as the pairs alone.
      const beside = played(scene, fill("1", "ola"), { choose: wrong as string });
      expect(graph.at(beside)).toBe(graph.at(played(scene, fill("1", "ola"))));
    }
  });

  test("answers at no state whose supposition stands short of the goal, for its fills are refused there", () => {
    const walked = stateGraph(logic, key, "0");
    if (!walked.ok) throw new Error(JSON.stringify(walked));
    const { graph } = walked;
    const scene = readOf(key);
    expect(graph.at(played(scene, assume("1"), fill("2", "ben")))).toBeUndefined();
    expect(graph.at(played(scene, assume("1"), drop))).toBe(graph.at(logic.start(scene)));
    const row = [fill("1", "dot"), assume("2"), fill("3", "ben"), fill("4", "cy")];
    expect(graph.at(played(scene, ...row))?.distance).toBe(0);
  });

  test("lists at a state of its graph only moves the rules take there", () => {
    for (const input of [key, given("ordering-5-row-of-five")]) {
      const scene = readOf(input);
      const walked = stateGraph(logic, input, "0");
      if (!walked.ok) throw new Error(JSON.stringify(walked));
      for (const { state, next } of walked.graph.nodes) {
        const listed = logic.moves(scene, state);
        expect(next.map((edge) => edge.move)).toEqual(listed);
        expect(listed.every((move) => logic.play(scene, state, move, at).ok)).toBe(true);
      }
    }
  });

  test("walks a row of four with a supposition by its pairs, who stands on it and what is crossed", () => {
    expect(states(key)).toBeGreaterThan(1_000);
  });
});
