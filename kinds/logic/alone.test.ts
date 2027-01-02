// The pictures of logic that take the whole panel: what their keys are read off, against a count made
// here by brute force; what each refuses to read; what a state given from outside counts for; how a
// move plays; the states their graphs hold; and that the kind's schema takes and refuses what the
// kind does, but for what a schema cannot say.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import { hearingOf, supposedLeft } from "./heard.ts";
import { limit, logic, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { offered, parts } from "./parts.ts";
import { stepsAlone } from "./pictures.ts";
import { logicSchema } from "./schema.ts";
import { supposedLaid } from "./ties.ts";

const read = (input: unknown): Scene => {
  const r = logic.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly string[] => {
  const r = logic.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const keyOf = (input: unknown): unknown => {
  const proof = prove(logic, input as never, "0");
  if ("undecided" in proof) throw new Error(JSON.stringify(proof));
  return proof.key;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, ...moves: unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const played = logic.play(scene, state, move as Move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, logic.start(scene));
const refusal = (scene: Scene, state: unknown, move: unknown): string | null => {
  const played = logic.play(scene, state as State, move as Move, at);
  return played.ok ? null : played.reason;
};
const ids = (input: unknown, hidden: readonly string[] = []): readonly string[] =>
  parts(read(input), hidden).map(({ id }) => id);

const names = ["Ada", "Ben", "Cem", "Dot", "Eli"];
const id = (place: number): string => (names[place] as string).toLowerCase();
const tellers = (count: number) =>
  names.slice(0, count).map((name) => ({ id: name.toLowerCase(), name }));
/** Each speaks of the next, "-" a liar and "+" a knight; as many signs as tellers close the ring. */
const ties = (count: number, signs: string, more: object = {}) => ({
  tellers: tellers(count),
  says: [...signs].map((sign, by) => ({
    by: id(by),
    is: sign === "-" ? "liar" : "knight",
    of: id((by + 1) % count),
  })),
  ...(signs.length === count ? { ring: true } : {}),
  play: ["tie", "group", "suppose"],
  ...more,
});

/** Who may lie, each judged by their own words: a knight's are true and a liar's false. */
function judged(count: number, signs: string): readonly (readonly number[])[] {
  return Array.from({ length: 2 ** count }, (_, mask) =>
    Array.from({ length: count }, (_, place) => Math.floor(mask / 2 ** place) % 2),
  ).filter((lie) =>
    [...signs].every((sign, by) => {
      const true_ = (lie[(by + 1) % count] === 1) === (sign === "-");
      return true_ === (lie[by] === 0);
    }),
  );
}
const signsOf = (length: number): readonly string[] =>
  Array.from({ length: 2 ** length }, (_, mask) =>
    mask.toString(2).padStart(length, "0").replaceAll("0", "-").replaceAll("1", "+"),
  );

describe("ties between tellers", () => {
  test("have the keys that judging each one's words gives, in every row and every ring", () => {
    for (const [count, length] of [
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
      [3, 3],
      [4, 4],
      [5, 5],
    ] as const) {
      for (const signs of signsOf(length)) {
        const scene = (goal: object) => ({ ties: ties(count, signs), goal });
        const ways = judged(count, signs);
        expect(keyOf(scene({ possible: true })), signs).toEqual([
          ways.length > 0 ? "can" : "never",
        ]);
        if (ways.length === 0) {
          expect(errorsOf(scene({ "how-many": "liars" })), signs).toEqual(["/goal/how-many"]);
          continue;
        }
        const lie = [...new Set(ways.map((way) => way.filter((one) => one === 1).length))].sort();
        expect(keyOf(scene({ "how-many": "liars" })), signs).toEqual(
          lie.length === 1 ? lie[0] : lie,
        );
        const alike = names
          .slice(1, count)
          .map((_, i) => i + 1)
          .filter((place) => ways.every((way) => way[place] === way[0]));
        if (alike.length > 0) {
          expect(keyOf(scene({ alike: "ada" })), signs).toEqual(
            alike.map((place) => `teller:${id(place)}`),
          );
        } else expect(errorsOf(scene({ alike: "ada" })), signs).toEqual(["/goal/alike"]);
      }
    }
  });

  test("tell who lies where the number of liars leaves one way", () => {
    const key = (liars: number, sort: string) =>
      keyOf({ ties: ties(5, "-+---", { liars }), goal: { which: sort } });
    expect(key(3, "liars")).toEqual(["teller:ben", "teller:cem", "teller:eli"]);
    expect(key(3, "knights")).toEqual(["teller:ada", "teller:dot"]);
    expect(key(2, "liars")).toEqual(["teller:ada", "teller:dot"]);
    expect(errorsOf({ ties: ties(5, "-+---", { liars: 4 }), goal: { which: "liars" } })).toEqual([
      "/goal/which",
    ]);
    // All of them knights: the question of the liars has no part to answer with.
    expect(errorsOf({ ties: ties(2, "+", { liars: 0 }), goal: { which: "liars" } })).toEqual([
      "/goal/which",
    ]);
    // A number that no way gives makes the sentences impossible as a break does.
    expect(keyOf({ ties: ties(3, "--", { liars: 3 }), goal: { possible: true } })).toEqual([
      "never",
    ]);
  });

  test("are met by either colouring, and by no other", () => {
    const scene = read({ ties: ties(3, "-+"), goal: { groups: true } });
    const met = (...as: string[]) =>
      logic.meets(
        scene,
        play(scene, ...as.map((one, i) => ({ ties: { group: { who: id(i), as: one } } }))),
      );
    expect(met("first", "second", "second")).toBe(true);
    expect(met("second", "first", "first")).toBe(true);
    expect(met("first", "second", "first")).toBe(false);
    expect(met("first", "second")).toBe(false);
  });

  test("write one position one way, whatever the order of the moves", () => {
    const scene = read({ ties: ties(3, "-+"), goal: { groups: true } });
    const moves = [
      { ties: { group: { who: "cem", as: "first" } } },
      { ties: { tie: { by: "ben", as: "alike" } } },
      { ties: { tie: { by: "ada", as: "alike" } } },
    ];
    expect(JSON.stringify(play(scene, ...moves))).toBe(
      JSON.stringify(play(scene, ...[...moves].reverse())),
    );
    expect(play(scene, moves[1], { ties: { tie: { by: "ben", as: "none" } } })).toEqual(
      logic.start(scene),
    );
  });

  test("lay what a fork supposes, and say which sentence breaks", () => {
    const scene = read({ ties: ties(5, "-----"), goal: { possible: true } });
    if (scene.alone?.name !== "ties") throw new Error("no ties");
    const { options } = scene.alone;
    const laid = supposedLaid(options, { liars: ["ben", "dot"] });
    expect(laid.breaks).toEqual(["tie:eli"]);
    expect(laid.pair).toEqual({ names: ["Eli", "Ada"], tie: "different" });
    const round = supposedLaid(options, { from: "cem" });
    expect([...round.groups]).toHaveLength(5);
    expect(round.groups.get("cem")).toBe("first");
    expect(round.breaks).toHaveLength(1);
    const told = read({ ties: ties(3, "--", { liars: 1 }) });
    if (told.alone?.name !== "ties") throw new Error("no ties");
    expect(supposedLaid(told.alone.options, { liars: ["ada", "cem"] })).toMatchObject({
      breaks: [],
      pair: null,
      miscount: [2],
    });
    // Sent round, the colours leave either to lie, and those no sentence joins to them too.
    const counts = (count: number, says: readonly (readonly [number, number])[], liars: number) => {
      const scene = read({
        ties: {
          tellers: tellers(count),
          says: says.map(([by, of]) => ({ by: id(by), is: "liar", of: id(of) })),
          liars,
          play: ["suppose"],
        },
      });
      if (scene.alone?.name !== "ties") throw new Error("no ties");
      return supposedLaid(scene.alone.options, { from: "ada" }).miscount;
    };
    const row = [
      [0, 1],
      [1, 2],
    ] as const;
    expect(counts(3, row, 3)).toEqual([1, 2]);
    expect(counts(3, row, 2)).toBeNull();
    const apart = [
      [0, 1],
      [2, 3],
    ] as const;
    expect(counts(4, apart, 3)).toEqual([2]);
    expect(counts(4, apart, 2)).toBeNull();
  });

  test("read a state from outside by what a move could write", () => {
    const scene = read({ ties: ties(3, "--") });
    const played = logic.play(
      scene,
      {
        ties: {
          tied: { ada: "alike", cem: "alike", ben: "odd" },
          groups: { zoe: "first", ben: "second" },
          said: "maybe",
          supposed: { liars: ["ben"], from: "ada" },
        },
      } as never,
      { ties: { group: { who: "ada", as: "first" } } },
      at,
    );
    expect(played).toEqual({
      ok: true,
      state: { ties: { tied: { ada: "alike" }, groups: { ada: "first", ben: "second" } } },
    });
    expect(logic.meets(scene, { ties: 3 } as never)).toBe(false);
  });

  test("refuse what is no scene of theirs, each at its path", () => {
    const of = (more: object, goal?: object) =>
      errorsOf({ ties: { ...ties(3, "--"), ...more }, ...(goal === undefined ? {} : { goal }) });
    expect(of({ tellers: tellers(1) })).toEqual(["/ties/tellers"]);
    expect(of({ tellers: [...tellers(2), { id: "ada", name: "Ann" }] })).toEqual(["/ties/tellers"]);
    expect(of({ tellers: [...tellers(2), { id: "cem", name: "Wilhelmina" }] })).toEqual([
      "/ties/tellers",
    ]);
    expect(of({ tellers: [...tellers(2), { id: "cem", name: " " }] })).toEqual(["/ties/tellers"]);
    expect(of({ says: [] })).toEqual(["/ties/says"]);
    expect(of({ says: [{ by: "ada", is: "liar", of: "ada" }] })).toEqual(["/ties/says"]);
    expect(of({ says: [{ by: "ada", is: "odd", of: "ben" }] })).toEqual(["/ties/says"]);
    expect(of({ ring: "yes" })).toEqual(["/ties/ring"]);
    expect(errorsOf({ ties: ties(2, "-", { ring: true }) })).toEqual(["/ties/ring"]);
    expect(of({ liars: 4 })).toEqual(["/ties/liars"]);
    expect(of({ play: [] })).toEqual(["/ties/play"]);
    expect(of({ play: ["tie", "tie"] })).toEqual(["/ties/play"]);
    expect(of({ more: 1 })).toEqual(["/ties/more"]);
    expect(errorsOf({ ties: 5 })).toEqual(["/ties"]);
    expect(of({}, { ties: false })).toEqual(["/goal/ties"]);
    expect(of({}, { groups: 1 })).toEqual(["/goal/groups"]);
    expect(of({}, { possible: "yes" })).toEqual(["/goal/possible"]);
    expect(of({}, { alike: "zoe" })).toEqual(["/goal/alike"]);
    expect(of({}, { "how-many": "tellers" })).toEqual(["/goal/how-many"]);
    expect(of({ play: ["group"] }, { ties: true })).toEqual(["/goal/ties"]);
    expect(of({ play: ["tie"] }, { groups: true })).toEqual(["/goal/groups"]);
    expect(of({}, { left: 1 })).toEqual(["/goal"]);
    expect(of({}, { ties: true, groups: true })).toEqual(["/goal"]);
    // Two pairs that no sentence joins have four colourings, not two.
    expect(
      errorsOf({
        ties: {
          ...ties(4, "---"),
          says: [
            { by: "ada", is: "liar", of: "ben" },
            { by: "cem", is: "liar", of: "dot" },
          ],
        },
        goal: { groups: true },
      }),
    ).toEqual(["/goal/groups"]);
  });
});

const heard = (hidden: object, ...says: readonly string[]) => ({
  ...hidden,
  says: says.map((one) =>
    one.endsWith("!") ? { name: one.slice(0, -1), knows: true } : { name: one },
  ),
});
const to = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("the cases a sentence heard crosses out", () => {
  test("of two cards are those each speaker's own list of the other's leaves", () => {
    for (const count of [4, 5, 6, 7, 8]) {
      for (const first of [true, false]) {
        for (const second of [true, false]) {
          const sure = (own: number, others: readonly number[]) =>
            others.every((n) => n > own) || others.every((n) => n < own);
          const without = (n: number, from: readonly number[]) => from.filter((one) => one !== n);
          const ida = to(count).filter((n) => sure(n, without(n, to(count))) === first);
          const jon = to(count)
            .filter((n) => without(n, ida).length > 0)
            .filter((n) => sure(n, without(n, ida)) === second);
          const scene = {
            heard: heard({ cards: to(count) }, first ? "Ida!" : "Ida", second ? "Jon!" : "Jon"),
          };
          const name = `${count} ${first} ${second}`;
          if (jon.length === 0) {
            expect(errorsOf(scene), name).toEqual(["/heard/says/1"]);
            continue;
          }
          expect(keyOf({ ...scene, goal: { left: 1 } }), name).toEqual(
            ida.map((n) => `case:1:${n}`),
          );
          expect(keyOf({ ...scene, goal: { "left-count": 2 } }), name).toBe(jon.length);
        }
      }
    }
  });

  test("of a sum are those two cards make one way, or more", () => {
    const cards = [1, 2, 4, 7, 9];
    const sums = cards.flatMap((a) => cards.filter((b) => b > a).map((b) => a + b));
    const ways = (sum: number) => sums.filter((one) => one === sum).length;
    const all = [...new Set(sums)].sort((a, b) => a - b);
    const key = (name: string) =>
      keyOf({ heard: heard({ cards, sum: true }, name), goal: { left: 1 } });
    expect(key("Kim")).toEqual(all.filter((n) => ways(n) > 1).map((n) => `case:1:${n}`));
    // The parts of a key stand by their names.
    expect(key("Kim!")).toEqual(
      all
        .filter((n) => ways(n) === 1)
        .map((n) => `case:1:${n}`)
        .sort(),
    );
  });

  test("of caps are those in front, the colours in the kind's own order", () => {
    const row = { heard: heard({ caps: { blue: 2, white: 3 } }, "Cem", "Ben"), goal: { left: 2 } };
    expect(keyOf(row)).toEqual(["case:2:white"]);
    expect(ids(row).slice(0, 5)).toEqual([
      "says:1",
      "case:1:white-white",
      "case:1:white-blue",
      "case:1:blue-white",
      "case:1:blue-blue",
    ]);
    // The last one sees two blue, all there are, and knows; so the one in the middle is blue too.
    expect(
      keyOf({ heard: heard({ caps: { blue: 2, white: 3 } }, "Cem!"), goal: { left: 1 } }),
    ).toEqual(["case:1:blue-blue"]);
  });

  test("are met by just the cases ruled out, in every row up to the goal's", () => {
    const scene = read({ heard: heard({ cards: to(6) }, "Ida", "Jon"), goal: { left: 2 } });
    const cross = (...cases: string[]) => cases.map((one) => ({ heard: { cross: one } }));
    const next = { heard: { next: true } };
    const first = [...cross("1:6", "1:1"), next];
    expect(logic.meets(scene, play(scene, ...first, ...cross("2:5", "2:1", "2:6", "2:2")))).toBe(
      true,
    );
    expect(logic.meets(scene, play(scene, ...first, ...cross("2:1", "2:6")))).toBe(false);
    expect(
      logic.meets(scene, play(scene, ...first, ...cross("1:3", "2:5", "2:1", "2:6", "2:2"))),
    ).toBe(false);
    // A goal of the first sentence reads nothing of the second's row.
    const one = read({ heard: heard({ cards: to(6) }, "Ida", "Jon"), goal: { left: 1 } });
    expect(logic.meets(one, play(one, ...first, ...cross("2:3")))).toBe(true);
  });

  test("lay the answer at the end of the steps shown, from any state", () => {
    const scene = read({ heard: heard({ cards: to(6) }, "Ida", "Jon"), goal: { left: 2 } });
    if (scene.alone === null) throw new Error("no picture");
    const steps = stepsAlone(scene.alone);
    expect(steps).toHaveLength(2);
    expect(logic.meets(scene, steps[1] as State)).toBe(true);
    // The solver takes a wrong cross off on its way, whatever the order of the learner's.
    let state = play(scene, { heard: { cross: "1:3" } });
    for (let i = 0; i < 20 && !logic.meets(scene, state); i += 1) {
      const [move] = logic.moves(scene, state);
      const played = logic.play(scene, state, move as Move, at);
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(logic.meets(scene, state)).toBe(true);
  });

  test("say what a supposition gets wrong", () => {
    const scene = read({ heard: heard({ cards: to(5), sum: true }, "Kim") });
    expect(refusal(scene, logic.start(scene), { heard: { suppose: { left: ["1:6"] } } })).toBe(
      "op-not-in-scene",
    );
    if (scene.alone?.name !== "heard") throw new Error("no cases");
    const wrong = (...left: string[]) =>
      scene.alone?.name === "heard"
        ? supposedLeft(scene.alone.options, left).wrong.map((one) => [one.at, one.left])
        : [];
    expect(wrong("1:5", "1:6", "1:7")).toEqual([]);
    expect(wrong("1:6")).toEqual([
      ["1:5", false],
      ["1:7", false],
    ]);
    expect(wrong("1:3", "1:5", "1:6", "1:7")).toEqual([["1:3", true]]);
  });

  test("read a state from outside by what a move could write", () => {
    const scene = read({ heard: heard({ cards: to(5) }, "Ida", "Jon") });
    if (scene.alone?.name !== "heard") throw new Error("no cases");
    const { options } = scene.alone;
    expect(
      hearingOf(options, { at: 1, crossed: ["2:1", "1:5", "1:1", "1:9", 3], supposed: 4 }),
    ).toEqual({ at: 1, crossed: ["1:1", "1:5"], supposed: null });
    expect(hearingOf(options, { at: 7, crossed: "1:1" })).toEqual({
      at: 1,
      crossed: [],
      supposed: null,
    });
    expect(hearingOf(options, null)).toEqual({ at: 1, crossed: [], supposed: null });
  });

  test("refuse what is no scene of theirs, each at its path", () => {
    const of = (value: object, goal?: object) =>
      errorsOf({ heard: value, ...(goal === undefined ? {} : { goal }) });
    const cards = heard({ cards: to(5) }, "Ida", "Jon");
    expect(errorsOf({ heard: 5 })).toEqual(["/heard"]);
    expect(of({ ...cards, cards: [1, 2] })).toEqual(["/heard/cards"]);
    expect(of({ ...cards, cards: to(9) })).toEqual(["/heard/cards"]);
    expect(of({ ...cards, cards: [1, 2, 2] })).toEqual(["/heard/cards"]);
    expect(of({ ...cards, cards: [1, 2, 100] })).toEqual(["/heard/cards"]);
    expect(of({ ...cards, ways: true })).toEqual(["/heard/ways"]);
    expect(of({ ...cards, people: 2 })).toEqual(["/heard/people"]);
    expect(of(heard({ cards: to(8), sum: true }, "Kim"))).toEqual(["/heard/cards"]);
    expect(of(heard({ cards: to(4), sum: false }, "Kim"))).toEqual(["/heard/sum"]);
    expect(of(heard({ cards: to(4), sum: true, ways: 1 }, "Kim"))).toEqual(["/heard/ways"]);
    expect(of(heard({ caps: { blue: 1, white: 1 } }, "Cem"))).toEqual(["/heard/caps"]);
    expect(of(heard({ caps: { blue: 2, green: 2 } }, "Cem"))).toEqual(["/heard/caps"]);
    expect(of(heard({ caps: { blue: 2, white: 2 }, people: 4 }, "Cem"))).toEqual(["/heard/people"]);
    expect(of(heard({ caps: { blue: 2, white: 2 }, people: 2 }, "Cem", "Ben"))).toEqual([
      "/heard/says",
    ]);
    expect(of({ ...cards, says: [] })).toEqual(["/heard/says"]);
    expect(of({ ...cards, says: [{ name: "Ida", knows: 1 }] })).toEqual(["/heard/says"]);
    expect(of({ ...cards, says: [{ name: "Ida", sure: true }] })).toEqual(["/heard/says"]);
    expect(of({ ...cards, says: [{ name: "A name too long" }] })).toEqual(["/heard/says"]);
    expect(of({ ...cards, suppose: false })).toEqual(["/heard/suppose"]);
    expect(of(cards, { left: 3 })).toEqual(["/goal/left"]);
    expect(of(cards, { left: true })).toEqual(["/goal/left"]);
    expect(of(cards, { "left-number": 1 })).toEqual(["/goal/left-number"]);
    // Whoever sees one of two caps knows their own: the words cross nothing out, and ask nothing.
    expect(of(heard({ caps: { blue: 1, white: 1 }, people: 2 }, "Cem!"), { left: 1 })).toEqual([
      "/goal/left",
    ]);
    expect(of(heard({ caps: { blue: 2, white: 3 } }, "Cem", "Ben"), { "left-number": 2 })).toEqual([
      "/goal/left-number",
    ]);
  });
});

describe("the solver on the most the pictures take", () => {
  test("knows the way on from crosses in any order, from a slip and from beyond the goal", () => {
    const wayOn = (after: number, ...moves: object[]): readonly [number | null, unknown] => {
      const input = { heard: heard({ cards: to(6) }, "Ida", "Jon"), goal: { left: after } };
      const result = stateGraph(logic, input, at.seed);
      if (!result.ok) throw new Error(result.undecided);
      const scene = read(input);
      const state = play(scene, ...moves.map((move) => ({ heard: move })));
      const node = result.graph.at(logic.graphState?.(scene, state) ?? state);
      if (node === undefined) throw new Error(JSON.stringify(state));
      const closer = node.next.find(
        ({ to: next }) => result.graph.nodes[next]?.distance === (node.distance as number) - 1,
      );
      return [node.distance, closer?.move];
    };
    const cross = (one: string) => ({ cross: one });
    const next = { next: true };
    expect(wayOn(2)).toEqual([7, { heard: cross("1:1") }]);
    expect(wayOn(2, cross("1:6"))).toEqual([6, { heard: cross("1:1") }]);
    expect(wayOn(2, cross("1:6"), cross("1:3"))).toEqual([7, { heard: cross("1:3") }]);
    expect(wayOn(2, cross("1:6"), next, cross("2:2"))).toEqual([4, { heard: cross("1:1") }]);
    // What is crossed in a row after the goal's sentence changes nothing.
    expect(wayOn(1, cross("1:6"), next, cross("2:3"))).toEqual([1, { heard: cross("1:1") }]);
  });

  test.each([
    ["five tied", { ties: ties(5, "-+---"), goal: { ties: true } }, 3 ** 5],
    [
      "two rows of six cards, two slips at most",
      { heard: heard({ cards: to(6) }, "Ida", "Jon"), goal: { left: 2 } },
      1452,
    ],
    ["five coloured", { ties: ties(5, "-+---"), goal: { groups: true } }, 3 ** 5],
    [
      "two rows of eight cards, one slip at most",
      { heard: heard({ cards: to(8) }, "Ida", "Jon"), goal: { left: 2 } },
      732,
    ],
    [
      "two rows with too many to cross, one way alone",
      { heard: heard({ cards: to(8) }, "Ida!", "Jon!"), goal: { left: 2 } },
      14,
    ],
    [
      "the sums of seven cards, any cross",
      { heard: heard({ cards: to(7), sum: true }, "Kim"), goal: { left: 1 } },
      1920,
    ],
  ] as const)("%s", (_, input, states) => {
    const result = stateGraph(logic, input, at.seed);
    if (!result.ok) throw new Error(result.undecided);
    expect(result.graph.nodes).toHaveLength(states);
    expect(result.graph.nodes.length).toBeLessThan(limit);
    expect(result.graph.work).toBeLessThan(workLimit);
  });
});

describe("the parts of a picture of its own", () => {
  test("are its tellers and their sentences, and the two answers, which a step hides", () => {
    const scene = { ties: ties(3, "--"), goal: { possible: true } };
    const figure = ["teller:ada", "teller:ben", "teller:cem", "tie:ada", "tie:ben"];
    expect(ids(scene)).toEqual([...figure, "can", "never"]);
    expect(ids(scene, ["can", "never", "tie:ada"])).toEqual(figure);
    expect(offered(read(scene))).toEqual(["can", "never"]);
    expect(offered(read({ ties: ties(3, "--") }))).toEqual([]);
  });

  test("are the rows of cases, and the next sentence's button where there are two", () => {
    expect(ids({ heard: heard({ cards: to(3) }, "Ida") })).toEqual([
      "says:1",
      "case:1:1",
      "case:1:2",
      "case:1:3",
    ]);
    const two = { heard: heard({ cards: to(5) }, "Ida", "Jon") };
    expect(ids(two).at(-1)).toBe("next");
    expect(ids(two, ["next"]).at(-1)).toBe("case:2:5");
  });
});

describe("the schema of a picture of its own", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  const valid = ajv.compile(logicSchema());
  const cards = heard({ cards: to(5) }, "Ida", "Jon");
  const match = {
    who: [{ id: "a", name: "A" }],
    what: [{ id: "b", name: "B" }],
  };
  test.each([
    ["ties", { ties: ties(3, "--"), goal: { which: "liars" } }, false],
    ["ties that ask how many", { ties: ties(3, "--"), goal: { "how-many": "liars" } }, true],
    ["ties with no goal", { ties: ties(3, "--") }, true],
    ["ties with a row of options", { ties: ties(3, "--"), box: ["ada"] }, false],
    ["ties beside a match", { ties: ties(3, "--"), ...match }, false],
    ["ties with a goal of the cases", { ties: ties(3, "--"), goal: { left: 1 } }, false],
    ["ties of six", { ties: { ...ties(5, "----"), tellers: [...tellers(5), {}] } }, false],
    ["ties beside the cases", { ties: ties(3, "--"), heard: cards }, false],
    ["cases", { heard: cards, goal: { left: 2 } }, true],
    ["cases with a goal of ties", { heard: cards, goal: { ties: true } }, false],
    ["cases of cards and caps", { heard: { ...cards, caps: { blue: 1, white: 2 } } }, false],
    [
      "a sum with people",
      { heard: { ...heard({ cards: to(4), sum: true }, "Kim"), people: 2 } },
      false,
    ],
    ["two sentences of a sum", { heard: heard({ cards: to(4), sum: true }, "Kim", "Lev") }, false],
    ["a sum", { heard: heard({ cards: to(4), sum: true, ways: true }, "Kim") }, true],
    ["caps", { heard: heard({ caps: { blue: 2, white: 3 } }, "Cem") }, true],
    [
      "caps with the ways of a sum",
      { heard: heard({ caps: { blue: 1, white: 2 }, ways: true }, "Cem") },
      false,
    ],
    ["nothing at all", {}, false],
  ] as const)("%s", (name, scene, takes) => {
    // Whether a goal of ties has one answer no schema can say.
    if (name !== "ties") expect(valid(scene), JSON.stringify(valid.errors)).toBe(takes);
    expect(logic.read(scene).ok).toBe(takes);
  });

  test("takes the keys of a picture, and no other form of them", () => {
    const keys = ajv.compile({ $ref: `${(logicSchema() as { $id: string }).$id}#/$defs/key` });
    const good: Json[] = [
      ["teller:ada"],
      ["case:1:6"],
      ["case:2:white-blue"],
      ["never"],
      [2, 3],
      9,
    ];
    for (const key of good) expect(keys(key), JSON.stringify(key)).toBe(true);
    const bad: Json[] = [["tie:ada"], ["case:3:6"], ["can", "never"], [2], [], ["case:1:6", 2]];
    for (const key of bad) expect(keys(key), JSON.stringify(key)).toBe(false);
  });

  test("refuses a move of two pictures, or of none", () => {
    const scene = read({ ties: ties(3, "--") });
    const start = logic.start(scene);
    const tie = { tie: { by: "ada", as: "alike" } };
    expect(refusal(scene, start, { ties: tie, heard: { next: true } })).toBe("not-a-move");
    expect(refusal(scene, start, { ties: { ...tie, say: "can" } })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: "ada" })).toBe("op-not-in-scene");
    expect(refusal(scene, start, null)).toBe("not-a-move");
    expect(refusal(scene, null, { ties: tie })).toBe(null);
  });
});
