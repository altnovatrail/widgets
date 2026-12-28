// Grade 5's lesson of last digits on its scene vectors, step by step: the parts its steps press and
// its hints name; the ring of the key written until its first digit comes again, by the step's own
// goal, and counted whole, as Шкатулка's is, each state a step expects reached by the panel's
// buttons and met there, and each state the lesson has words for beside it met by none; the fork's
// three answers and the step after it; and the four tasks of Сам, held to the products their
// statements tell, multiplied out whole.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): object =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/squares-and-powers-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: object }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, moves: readonly Move[], from: State = cycle.start(scene)): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from);
/** So many digits written, whole rounds and single factors counted, one press at a time. */
const presses = (digits: number, rounds = 0, ones = 0): Move[] => [
  ...Array.from({ length: digits }, () => ({ times: 1 })),
  ...Array.from({ length: rounds }, () => ({ jump: { rounds: 1 } })),
  ...Array.from({ length: ones }, () => ({ jump: { by: 1 } })),
];
const proofOf = (name: string) => proofJson(prove(cycle, given(name), "0"));
const idsOf = (name: string) => parts(sceneOf(name)).map((part) => part.id);
const lastDigit = (product: bigint): number => Number(product % 10n);

describe("the lesson's parts", () => {
  test("are the places its hints name and the buttons its steps press", () => {
    const named = [
      ["5-key", ["place-1", "place-4", "times", "round", "on"]],
      ["5-key-length", ["times"]],
      ["5-fork", ["place-1"]],
      ["5-fork-next", ["place-4"]],
      ["5-box", ["times", "round", "on"]],
    ] as const;
    for (const [name, ids] of named) {
      expect(idsOf(name), name).toEqual(expect.arrayContaining([...ids]));
    }
  });

  test("are the same on the key and on its step of the length, so nothing moves between them", () => {
    expect(idsOf("5-key-length")).toEqual(idsOf("5-key"));
  });
});

type Step = {
  readonly name: string;
  readonly scene: string;
  readonly key: number;
  /** The digits written and the factors counted that the step expects, and its presses. */
  readonly expected: { readonly times: number; readonly count: number };
  readonly made: readonly Move[];
  /** The presses that lead to each state the lesson has words for, with that state. */
  readonly wrong: readonly (readonly [readonly Move[], number, number])[];
};
const steps: readonly Step[] = [
  {
    name: "the key's ring written",
    scene: "5-key-length",
    key: 4,
    expected: { times: 5, count: 0 },
    made: presses(5),
    wrong: [0, 1, 2, 3, 4].map((digits) => [presses(digits), digits, 0]),
  },
  {
    name: "the key's 34 factors counted",
    scene: "5-key",
    key: 9,
    expected: { times: 5, count: 34 },
    made: presses(5, 8, 2),
    wrong: [
      [presses(5), 5, 0],
      [presses(5, 8), 5, 32],
    ],
  },
  {
    name: "the riddle's ten twos",
    scene: "5-box",
    key: 4,
    expected: { times: 5, count: 10 },
    made: presses(5, 2, 2),
    wrong: [
      [[], 0, 0],
      [presses(5), 5, 0],
      [presses(5, 2), 5, 8],
    ],
  },
];

describe("a step that expects a state", () => {
  test.each(steps)("$name: is met there, and by none of the states it has words for", (step) => {
    const scene = sceneOf(step.scene);
    expect(proofOf(step.scene)).toMatchObject({ key: step.key });
    const reached = play(scene, step.made);
    expect(reached).toEqual(step.expected);
    expect(cycle.meets(scene, reached)).toBe(true);
    for (const [moves, times, count] of step.wrong) {
      const state = play(scene, moves);
      expect(state).toEqual({ times, count });
      expect(cycle.meets(scene, state), `${times}, ${count}`).toBe(false);
    }
  });

  test("reaches the same state by ones as by whole rounds", () => {
    const scene = sceneOf("5-key");
    expect(play(scene, presses(5, 0, 34))).toEqual(play(scene, presses(5, 8, 2)));
  });

  test("refuses what the kind has words for: a ring not closed, a digit too many, one past 34", () => {
    const scene = sceneOf("5-key");
    const refused = [
      [presses(4), { jump: { rounds: 1 } }, "not-closed"],
      [presses(5), { times: 1 }, "closed"],
      [presses(5, 8, 2), { jump: { by: 1 } }, "too-far"],
      [presses(5, 8), { jump: { rounds: 1 } }, "too-far"],
    ] as const;
    for (const [moves, move, reason] of refused) {
      expect(cycle.play(scene, play(scene, moves), move, at)).toMatchObject({ ok: false, reason });
    }
  });
});

describe("the fork", () => {
  test("holds each answer against all 40 factors, and none of them meets the goal", () => {
    const scene = sceneOf("5-fork");
    expect(proofOf("5-fork")).toMatchObject({ key: 1, witness: { rounds: 10, left: 0 } });
    for (const answer of [7, 1, 0]) {
      const supposed = play(scene, [{ suppose: { answer } }]);
      expect(supposed).toEqual({ count: 40, supposed: answer });
      expect(cycle.meets(scene, supposed)).toBe(false);
    }
  });

  test("goes on ten rounds from the start, one factor short of 41", () => {
    const scene = sceneOf("5-fork-next");
    expect(proofOf("5-fork-next")).toMatchObject({ key: 7, witness: { rounds: 10, left: 1 } });
    const view = play(scene, [{ jump: { rounds: 10 } }]);
    expect(view).toEqual({ count: 40 });
    expect(cycle.meets(scene, view)).toBe(false);
    expect(cycle.meets(scene, play(scene, [{ jump: { by: 1 } }], view))).toBe(true);
  });

  test("holds the lesson's own products", () => {
    expect([53n ** 34n, 47n ** 40n, 47n ** 41n, 2n ** 10n].map(lastDigit)).toEqual([9, 1, 7, 4]);
    expect(String(53n ** 34n)).toHaveLength(59);
  });
});

describe("the tasks of Сам", () => {
  test.each([
    ["list-of-fours", 4, 4n ** 45n, 4, (part: bigint) => part],
    ["splitting-bubbles", 6, 12n ** 300n, 6, (part: bigint) => part],
    ["one-digit-lock", 2, 28n ** 35n, 8, (part: bigint) => 17n ** 42n * part],
    ["three-magic-pots", 7, 13n ** 75n, 2, (part: bigint) => part + 28n ** 50n + 19n ** 100n],
  ] as const)(
    "%s: its ring proves %d, and with the rest the answer",
    (name, key, part, answer, whole) => {
      const task = `cycle-${name}`;
      expect(proofOf(task)).toMatchObject({ key });
      expect(lastDigit(part)).toBe(key);
      expect(lastDigit(whole(part))).toBe(answer);
      expect(cycle.start(sceneOf(task))).toEqual({ times: 0, count: 0, supposed: null });
    },
  );
});
