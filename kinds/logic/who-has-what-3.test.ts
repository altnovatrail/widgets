// Two lists of things, each name one thing of each, as grade 3's lesson of who has what gives them:
// the scene and its refusals, the parts of both tables, the derivation that carries a cross and a
// tick from one table into the other, the question of what goes with a thing, told where its owner
// is not, and the fork's supposition whose ring lies in the other table. The lesson's marks and the
// four tasks of Сам are read on their scene vectors.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit, derive, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { logic } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { matchOf, TABLES } from "./match.ts";
import { parts } from "./parts.ts";
import { isJoined, joinedHeld, thingsOf } from "./scene.ts";
import { pairsSupposed, supposedOf, supposition } from "./suppose.ts";

const given = (name: string): Record<string, Json> =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: Record<string, Json>;
    }
  ).scene;
const readOf = (scene: unknown): Scene => {
  const r = logic.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const sceneOf = (name: string): Scene => readOf(given(name));
const errorsOf = (scene: unknown): string[] => {
  const r = logic.read(scene);
  return r.ok ? [] : r.errors.map((e) => e.path);
};
const supposed = (scene: Scene, pairs: Record<string, string>) => {
  const read = pairsSupposed(scene, { pairs });
  if (typeof read === "string") throw new Error(read);
  return supposition(scene, read);
};
interface StepJson {
  readonly name?: string;
  readonly thing?: string;
  readonly left: readonly string[];
  readonly lost: readonly string[];
  readonly by?: readonly string[];
  readonly tried?: readonly StepJson[];
}
const proofOf = (scene: unknown) =>
  proofJson(prove(logic, scene, "0")) as unknown as {
    readonly key: Json;
    readonly witness: { readonly steps: readonly StepJson[]; readonly matches: readonly Json[] };
  };

const key = given("who-has-what-3-key");
const names = (...all: string[]) => all.map((name) => ({ id: name.toLowerCase(), name }));

describe("a scene of two lists", () => {
  test("counts a clue's things over both lists, whichever of the two a clue of two things names first", () => {
    const turned = { ...key, clues: [{ id: "a", thing: "green", with: "turtle" }] };
    const [clue] = readOf({ ...turned, goal: undefined, box: ["cat"] }).clues;
    expect(clue).toEqual({ id: "a", form: "with", first: 2, second: 3 });
    expect(thingsOf(sceneOf("who-has-what-3-key")).map((t) => t.id)).toEqual(
      "parrot cat turtle green yellow white".split(" "),
    );
  });

  test("holds a clue of two things of a name with both or neither, and one of never with both", () => {
    const joined = { id: "a", form: "with", first: 0, second: 3 } as const;
    const never = { ...joined, form: "not-with" } as const;
    const pairs = [
      [0, 3],
      [0, 4],
      [1, 3],
      [1, 4],
    ] as const;
    expect(pairs.map(([a, b]) => joinedHeld(joined, a, b))).toEqual([true, false, false, true]);
    expect(pairs.map(([a, b]) => joinedHeld(never, a, b))).toEqual([false, true, true, true]);
  });

  const box = ["parrot", "cat", "turtle"];
  test.each<[string, Record<string, Json | undefined>, string[]]>([
    ["with a row", { what: { row: { picture: "house", count: 3 } } }, ["/second"]],
    ["with no table", { table: false }, ["/table"]],
    ["with a pair given", { given: { rita: "parrot" } }, ["/given"]],
    ["with slots", { operations: { fill: { into: "who" } } }, ["/operations/fill"]],
    ["of fewer things", { second: [{ id: "green", bead: "green" }] }, ["/second"]],
    [
      "with one ID in both",
      { second: ["cat", "yellow", "white"].map((id) => ({ id, bead: "green" })) },
      ["/second/0/id"],
    ],
    ["of a box of both", { box: ["cat", "green"] }, ["/box"]],
    ["of a box of neither", { box: ["cat", "dog"] }, ["/box/1"]],
    ["with a goal of a row", { goal: { match: { at: "1" } } }, ["/goal/match"]],
    ["with a goal of no thing", { goal: { match: { with: "rita" } } }, ["/goal/match/with"]],
    [
      "with a goal of a thing by no name",
      { goal: { match: { what: "cat" } } },
      ["/goal/match/what"],
    ],
  ])("is refused %s", (_, change, paths) => {
    const { goal, ...rest } = key;
    const at = errorsOf({ ...rest, ...change });
    expect(at).toEqual(expect.arrayContaining(paths));
    expect(errorsOf({ ...rest, goal: goal as Json, box })).toEqual([]);
  });

  test.each<[string, Json, string]>([
    ["two things of one list", { id: "a", thing: "cat", with: "parrot" }, "/clues/0/with"],
    ["a thing no list has", { id: "a", thing: "dog", with: "green" }, "/clues/0/thing"],
    ["a thing with none", { id: "a", thing: "cat", "not-with": "blue" }, "/clues/0/not-with"],
    ["a name", { id: "a", who: "rita", with: "green" }, "/clues/0"],
    [
      "things of both lists",
      { id: "a", who: "rita", "one-of": ["cat", "green"] },
      "/clues/0/one-of/1",
    ],
    ["a place of a row", { id: "a", who: "rita", at: ["1"] }, "/clues/0"],
    ["an ID of the kind's", { id: "one-each", thing: "cat", with: "green" }, "/clues/0/id"],
  ])("refuses a clue of %s", (_, clue, path) => {
    expect(errorsOf({ ...key, clues: [clue] })[0]?.startsWith(path)).toBe(true);
  });

  test("refuses a clue of two things and a question of what goes with a thing on one list", () => {
    const { second: _, goal: __, ...one } = key;
    const alone = { ...one, clues: [{ id: "rita-cat", who: "rita", has: "cat" }] };
    expect(errorsOf(alone)).toEqual([]);
    expect(errorsOf({ ...alone, clues: [{ id: "a", thing: "cat", with: "parrot" }] })).toEqual([
      "/clues/0",
    ]);
    expect(errorsOf({ ...alone, goal: { match: { with: "cat" } } })).toEqual(["/goal/match"]);
  });

  test("has a row through both tables, a column and a cell for each thing of either", () => {
    const scene = sceneOf("who-has-what-3-key");
    const ids = parts(scene, ["box"]).map((p) => p.id);
    const things = thingsOf(scene).map((t) => t.id);
    expect(ids).toEqual([
      ...["rita", "lukas", "omid", ...things].map((id) => `head:${id}`),
      ...["rita", "lukas", "omid"].map((id) => `row:${id}`),
      ...things.map((id) => `col:${id}`),
      ...["rita", "lukas", "omid"].flatMap((name) => things.map((id) => `cell:${name}:${id}`)),
    ]);
  });
});

describe("the derivation through both tables", () => {
  const { key: told, witness } = proofOf(key);
  const steps = witness.steps;

  test("carries the clue that names no child, a cross and then a tick, with no try", () => {
    expect(told).toEqual(["box-cat"]);
    expect(steps.every((s) => s.by !== undefined)).toBe(true);
    // Rita, whose house is yellow, has no turtle, and Lukas, who has the cat, no green house.
    const joined = steps.filter((s) => s.by?.includes("turtle-green"));
    expect(joined.some((s) => s.name === "rita" && s.lost.includes("turtle"))).toBe(true);
    expect(joined.some((s) => s.name === "lukas" && s.lost.includes("green"))).toBe(true);
    const of = (name: string) =>
      steps.filter((s) => s.name === name && s.left.length === 1).map((s) => s.left[0]);
    expect(new Set(of("rita"))).toEqual(new Set(["yellow", "parrot"]));
    expect(new Set(of("omid"))).toEqual(new Set(["turtle", "green"]));
  });

  test("ends with the house asked, its pets struck by the clue and by the two tables together", () => {
    expect(steps.at(-1)).toEqual({
      thing: "white",
      lost: ["parrot", "turtle"],
      left: ["cat"],
      by: ["turtle-green", TABLES],
    });
  });

  test("tells what goes with a thing where no name is told to have it", () => {
    const { key: fruit, witness: way } = proofOf(given("who-has-what-fruit-green-bowl"));
    expect(fruit).toEqual(["box-banana"]);
    const last = way.steps.at(-1);
    expect([last?.thing, last?.left]).toEqual(["green", ["banana"]]);
    expect(
      way.steps.filter((s) => s.name !== undefined && s.left[0] === "green" && s.left.length === 1),
    ).toEqual([]);
  });

  test("tries what goes with a thing where the tables leave it two", () => {
    // Nobody is told a thing, and each pet but the parrot is kept from the white house by two
    // colours in turn, so the derivation has to try one.
    const scene = {
      who: names("Rita", "Lukas", "Omid"),
      what: ["parrot", "cat", "turtle"].map((id) => ({ id, picture: id })),
      second: ["green", "yellow", "white"].map((id) => ({ id, bead: id })),
      clues: [
        { id: "parrot-not-green", thing: "parrot", "not-with": "green" },
        { id: "cat-not-white", thing: "cat", "not-with": "white" },
        { id: "cat-not-green", thing: "cat", "not-with": "green" },
      ],
      table: true,
      box: ["parrot", "cat", "turtle"],
      goal: { match: { with: "white" } },
    };
    const { key: answer, witness: way } = proofOf(scene);
    expect(answer).toEqual(["box-parrot"]);
    expect(way.steps.some((s) => s.tried !== undefined)).toBe(true);
    expect(way.steps.at(-1)?.thing).toBe("white");
    // What a clue says of the house asked is its own step, never a try's.
    const cat = way.steps.find((s) => s.thing === "white" && s.lost.includes("cat"));
    expect(cat?.by).toEqual(["cat-not-white"]);
  });

  test("gives two matches of both lists where the clues leave the question open", () => {
    const { key: answer, witness: way } = proofOf(given("logic-lists-untold"));
    expect(answer).toBe("untold");
    expect(way.matches).toHaveLength(2);
    for (const match of way.matches as Record<string, string[]>[]) {
      expect(match.rita?.[1]).toBe("yellow");
      expect(
        Object.values(match).filter(([pet, house]) => pet === "turtle" && house === "green"),
      ).toHaveLength(1);
    }
  });

  test("answers whose a thing of the second list is and what of it a name has", () => {
    expect(proofOf(given("who-has-what-3-riddle")).key).toEqual(["box-malik"]);
    expect(proofOf(given("logic-lists-name")).key).toEqual(["box-green"]);
    expect(proofOf(given("logic-lists-four")).key).toEqual(["box-nadia"]);
  });

  test("is far under the core's limit of work on two lists of four with six clues", () => {
    const four = {
      ...given("logic-lists-four"),
      clues: ["shell", "rock", "boat", "crab"]
        .map(
          (id, i): Json => ({
            id: `a-${i}`,
            thing: id,
            "not-with": ["red", "blue", "green", "yellow"][i] as string,
          }),
        )
        .concat([
          { id: "b-1", who: "eva", not: "boat" },
          { id: "b-2", who: "juan", not: "red" },
        ]),
      box: ["shell", "rock", "boat", "crab", "untold"],
      goal: { match: { with: "red" } },
    };
    const { problem } = matchOf(readOf(four));
    expect(problem.domains).toHaveLength(8);
    // Every match, the most a search does; and the question's own derivation, by its answer.
    const solved = solve(problem, constraintsLimit, true);
    expect(solved.work).toBeLessThan(constraintsLimit / 100);
    expect(proofOf(four).key).toBe("untold");
    // Two tables add no state: an option chosen, or none.
    const graph = stateGraph(logic, four, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(6);
  });
});

describe("the lesson's marks", () => {
  // The marks of the brief's steps 2 to 4, each ticks and crosses, a name with a thing.
  const steps = [
    [
      ["rita yellow", "lukas cat"],
      [
        "rita green",
        "rita white",
        "lukas yellow",
        "omid yellow",
        "lukas parrot",
        "lukas turtle",
        "rita cat",
        "omid cat",
      ],
    ],
    [[], ["rita turtle", "lukas green"]],
    [
      ["omid turtle", "omid green", "rita parrot", "lukas white"],
      ["omid parrot", "omid white"],
    ],
  ] as const;

  test("fill both tables of Ключ once, by what its derivation leaves each name", () => {
    const scene = sceneOf("who-has-what-3-key");
    const end = derive(matchOf(scene).problem, constraintsLimit);
    if ("undecided" in end) throw new Error("undecided");
    const things = thingsOf(scene).map((t) => t.id);
    const has = new Set(
      end.domains.flatMap((d, i) => {
        expect(d).toHaveLength(1);
        return [`${scene.who[i % 3]?.id} ${things[d[0] as number]}`];
      }),
    );
    const ticks = steps.flatMap(([yes]) => [...yes]);
    const crosses = steps.flatMap(([, no]) => [...no]);
    expect(new Set(ticks)).toEqual(has);
    expect(crosses.filter((pair) => has.has(pair))).toEqual([]);
    expect(new Set([...ticks, ...crosses]).size).toBe(18);
    const cells = new Set(parts(scene).map((p) => p.id));
    for (const pair of [...ticks, ...crosses]) {
      expect(cells).toContain(`cell:${pair.replace(" ", ":")}`);
    }
  });

  test("of Шкатулка tell the football's column and the red cap's whole, and no other cell", () => {
    const { witness } = proofOf(given("who-has-what-3-riddle"));
    const left = new Map<string, readonly string[]>();
    const list = (thing: string) => (thing.includes("ball") ? "balls" : "caps");
    for (const { name, left: kept } of witness.steps) {
      if (name !== undefined) left.set(`${name} ${list(kept[0] as string)}`, kept);
    }
    const marks = ["malik", "priya", "bruno"].flatMap((name) =>
      ["football", "red"].map((thing) => {
        const kept = left.get(`${name} ${list(thing)}`) as readonly string[];
        return [name, thing, kept.length === 1 && kept[0] === thing, kept.includes(thing)];
      }),
    );
    expect(marks).toEqual([
      ["malik", "football", true, true],
      ["malik", "red", true, true],
      ["priya", "football", false, false],
      ["priya", "red", false, false],
      ["bruno", "football", false, false],
      ["bruno", "red", false, false],
    ]);
    for (const name of ["priya", "bruno"]) {
      expect(left.get(`${name} balls`)).toHaveLength(2);
      expect(left.get(`${name} caps`)).toHaveLength(2);
    }
  });
});

describe("the fork's supposition", () => {
  const jsonFork = given("who-has-what-3-fork");
  const fork = readOf(jsonFork);

  test("of the star Sara's rings her notebook in the other table, with the tick a clue gives there", () => {
    expect(supposed(fork, { sara: "star" })).toEqual({
      laid: [["sara", "star"]],
      derived: [["sara", "green"]],
      breaks: { clue: "star-not-green", rings: [["sara", "green"]], stranded: "sara" },
    });
  });

  test("breaks alike whichever clue the statement says first", () => {
    const turned = readOf({ ...jsonFork, clues: [...(jsonFork.clues as Json[])].reverse() });
    for (const sara of ["star", "moon", "sun"]) {
      expect(supposed(turned, { sara }), sara).toEqual(supposed(fork, { sara }));
    }
  });

  test("of the moon Sara's rings Arjun's moon, which she holds, under the tick his clue gives there", () => {
    expect(supposed(fork, { sara: "moon" })).toEqual({
      laid: [["sara", "moon"]],
      derived: [["arjun", "moon"]],
      breaks: { clue: "arjun-moon", rings: [["arjun", "moon"]], stranded: "arjun" },
    });
  });

  test("of the sun Sara's holds every clue, fills the stickers and leaves two notebooks open", () => {
    expect(supposed(fork, { sara: "sun" })).toEqual({
      laid: [["sara", "sun"]],
      derived: [
        ["arjun", "moon"],
        ["tess", "star"],
        ["sara", "green"],
      ],
      breaks: null,
    });
  });

  test("waits for the clue about Arjun's notebook, which would show the next scene's answer", () => {
    const { clues, goal: _, ...asked } = given("who-has-what-3-fork-answer");
    const { clues: fewer, operations: __, ...rest } = jsonFork;
    expect(rest).toEqual(asked);
    expect(fewer).toEqual((clues as { id: string }[]).filter((c) => c.id !== "arjun-no-purple"));
    const all = readOf({ ...jsonFork, clues: clues as Json });
    expect(supposed(all, { sara: "sun" }).derived).toContainEqual(["tess", "purple"]);
  });

  test("breaks a clue on a name by the pair of its own list alone, and takes a thing of either", () => {
    expect(supposed(fork, { sara: "orange" }).breaks).toEqual({
      clue: "sara-green",
      rings: [["sara", "orange"]],
      stranded: null,
    });
    expect(supposedOf(fork, { supposed: { pairs: { tess: "purple" } } })).toEqual({
      tess: "purple",
    });
    expect(pairsSupposed(fork, { pairs: { sara: "sun", tess: "sun" } })).toBe("twice");
    expect(pairsSupposed(fork, { pairs: { sara: "blue" } })).toBe("no-member");
  });

  test("breaks a clue of two things by two pairs, of one name never with both and of two that go together", () => {
    const { goal: _, ...rest } = key;
    const joined = readOf({ ...rest, operations: { suppose: {} } });
    // Two names, one with each of the two that go together.
    expect(supposed(joined, { rita: "turtle", omid: "green" }).breaks).toEqual({
      clue: "turtle-green",
      rings: [
        ["omid", "green"],
        ["rita", "turtle"],
      ],
      stranded: null,
    });
    // One of the two alone breaks nothing by itself: the core carries it.
    expect(supposed(joined, { omid: "green" }).breaks).toBeNull();
    // Two names apart keep "never with".
    expect(supposed(fork, { tess: "star", sara: "green" }).breaks).toBeNull();
  });
});

describe("the answers", () => {
  test.each([
    ["who-has-what-3-riddle", "malik"],
    ["who-has-what-3-key", "cat"],
    ["who-has-what-3-fork-answer", "star"],
    ["who-has-what-park-toy-bags", "kite"],
    ["who-has-what-fruit-green-bowl", "banana"],
    ["who-has-what-cherry-cake-candle", "mina"],
    ["who-has-what-book-about-horses", "untold"],
    ["who-has-what-bus-garage-colour", "blue"],
  ])("of %s: %s alone meets it", (name, answer) => {
    const scene = sceneOf(name);
    const met = scene.box.filter((item) => {
      const move: Move = { choose: item };
      const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
      return played.ok && logic.meets(scene, played.state);
    });
    expect(met).toEqual([answer]);
  });

  test("need every clue of the lesson's scenes: with one left out the question is open", () => {
    for (const name of [
      "who-has-what-3-riddle",
      "who-has-what-3-key",
      "who-has-what-3-fork-answer",
    ]) {
      const scene = given(name);
      const clues = scene.clues as { id: string }[];
      for (const { id } of clues) {
        const open = {
          ...scene,
          clues: clues.filter((c) => c.id !== id),
          words: { untold: "It cannot be told" },
          box: [...(scene.box as string[]), "untold"],
        };
        expect(proofOf(open).key, `${name} without ${id}`).toBe("untold");
      }
    }
  });

  test("hold a clue of two things in every vector of the lesson", () => {
    for (const name of ["riddle", "key", "fork", "fork-answer"]) {
      expect(sceneOf(`who-has-what-3-${name}`).clues.filter(isJoined)).toHaveLength(1);
    }
  });
});
