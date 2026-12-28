// A ring of places: what is left over by so many as it has places and the last digits that come
// round, held to a count made another way; the moves of each form, an answer supposed, the goals,
// what a scene is refused for, and what the schema takes of it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cycle, limit } from "./index.ts";
import { type Move, onDial, onRing, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { digitPlace, digitsOf, landsOn, maxCounted, maxDigits, maxTaken } from "./ring.ts";
import { claimed, digitsWritten, jumpsMade, ringGraphState, timesCounted } from "./ringPlay.ts";
import type { DigitsScene, RestsScene, RingScene } from "./ringScene.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const ring = (
  places: number,
  by: readonly number[],
  jumps: readonly object[],
  more: object = {},
) => ({
  ring: { places },
  operations: { jump: { by }, ...more },
  goal: { rest: { jumps } },
});
const digits = (times: number, taken: number, more: object = {}) => ({
  ring: { times, taken },
  operations: { times: {}, jump: {} },
  goal: { "last-digit": {} },
  ...more,
});

const read = (input: unknown): RingScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onRing(r.scene)) throw new Error("no ring, where these tests read one");
  return r.scene;
};
const errorsAt = (input: unknown): string[] => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors.map((error) => error.path);
};
const at = { version: 0, seed: "0" };
const play = (scene: RingScene, ...moves: Move[]): State =>
  moves.reduce((state: State, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));
const refusal = (scene: RingScene, state: unknown, move: unknown) => {
  const played = cycle.play(scene, state as State, move as Move, at);
  return played.ok ? null : played.reason;
};
const proofOf = (input: unknown) => proofJson(prove(cycle, input, "0"));
const statesOf = (input: unknown): number => {
  const graph = stateGraph(cycle, input, "0");
  if (!graph.ok) throw new Error("no graph");
  return graph.graph.nodes.length;
};

describe("the places", () => {
  test("are left over by a count told off one by one", () => {
    for (let places = 3; places <= 12; places++) {
      const jumps = [places - 1, 1, 2, places - 1, places - 2];
      let counted = 0;
      const stops = jumps.map((by) => {
        for (let step = 0; step < by; step++) counted = counted === places - 1 ? 0 : counted + 1;
        return counted;
      });
      expect(landsOn(places, jumps), String(places)).toEqual(stops);
    }
  });

  test("of last digits are those of the powers themselves", () => {
    for (let times = 2; times <= 9; times++) {
      const round = digitsOf(times);
      expect(round.length).toBeLessThanOrEqual(maxDigits);
      let power = 1n;
      for (let count = 1; count <= 60; count++) {
        power *= BigInt(times + 10);
        expect(round[digitPlace(round.length, count) - 1], `${times} taken ${count} times`).toBe(
          Number(power % 10n),
        );
      }
    }
  });

  test("are the parts of the scene, with the strip and the buttons", () => {
    const ids = (input: unknown) => parts(read(input)).map((part) => part.id);
    expect(onDial(read(ring(3, [2], [{ by: 2 }])))).toBe(false);
    expect(ids(ring(3, [2, 1], [{ by: 2 }]))).toEqual([
      "place-0",
      "place-1",
      "place-2",
      "jumps",
      "jump-2",
      "jump-1",
    ]);
    expect(ids({ ring: { places: 3 } })).toEqual(["place-0", "place-1", "place-2"]);
    const buttons = ["times", "round", "round-10", "round-100", "on"];
    expect(ids(digits(9, 1001))).toEqual(["place-1", "place-2", ...buttons]);
    // Ten rounds of four at once only where the count holds two such jumps.
    expect(ids(digits(7, 79))).not.toContain("round-10");
    expect(ids(digits(7, 80))).toContain("round-10");
    expect(ids({ ring: { times: 7 } })).toHaveLength(4);
  });
});

describe("the moves", () => {
  test("jump on by a size offered, as many as the scene takes, in any order", () => {
    const scene = read(ring(9, [7, 5], [{ by: 7 }, { by: 5 }]));
    const jump = (by: number): Move => ({ jump: { by } });
    expect(play(scene, jump(5), jump(7))).toEqual({ jumps: [5, 7] });
    expect(cycle.meets(scene, play(scene, jump(5), jump(7)))).toBe(true);
    expect(cycle.meets(scene, play(scene, jump(7), jump(7)))).toBe(false);
    // The place alone meets nothing: 7 and 5 stop at 3, and so do six jumps of 5.
    const six = play(scene, ...Array.from({ length: 6 }, () => jump(5)));
    expect(landsOn(9, jumpsMade(scene as RestsScene, six)).at(-1)).toBe(3);
    expect(cycle.meets(scene, six)).toBe(false);
    expect(refusal(scene, { jumps: [] }, jump(3))).toBe("no-jump");
    expect(refusal(scene, { jumps: Array(8).fill(5) }, jump(5))).toBe("too-far");
    expect(refusal(scene, { jumps: [] }, { times: 1 })).toBe("op-not-in-scene");
    expect(refusal(scene, { jumps: [] }, { begin: "mon" })).toBe("op-not-in-scene");
    for (const state of [null, {}, { jumps: "7" }, { jumps: [3] }, { jumps: Array(9).fill(5) }])
      expect(jumpsMade(scene as RestsScene, state), JSON.stringify(state)).toEqual([]);
  });

  test("write the digits until the first comes again, and then count", () => {
    const scene = read(digits(7, 35)) as DigitsScene;
    expect(play(scene, { times: 5 }, { jump: { rounds: 8 } })).toEqual({ times: 5, count: 32 });
    expect(refusal(scene, { times: 4, count: 0 }, { jump: { by: 1 } })).toBe("not-closed");
    expect(refusal(scene, { times: 5, count: 0 }, { times: 1 })).toBe("closed");
    expect(refusal(scene, { times: 5, count: 32 }, { jump: { rounds: 1 } })).toBe("too-far");
    expect(refusal(scene, { times: 5, count: 32 }, { jump: { back: 1 } })).toBe("not-a-move");
    expect(refusal(scene, { times: 5, count: 0 }, { suppose: { answer: 7 } })).toBe(
      "op-not-in-scene",
    );
    // A count on a ring not closed, or past the times taken, is none.
    expect(timesCounted(scene, { times: 4, count: 3 })).toBe(0);
    expect(timesCounted(scene, { times: 5, count: 36 })).toBe(0);
    expect(digitsWritten(scene, { times: 6 })).toBe(0);
    // A ring given whole is closed from the start.
    const whole = read({ ring: { times: 7, taken: 35 }, operations: { jump: {} } });
    expect(play(whole, { jump: { by: 3 } })).toEqual({ count: 3 });
  });

  test("suppose an answer over the goal's whole count, which the next move lets go", () => {
    const rests = read(ring(5, [4, 3], [{ by: 4 }, { by: 3 }, { by: 4 }], { suppose: {} }));
    const claim = play(rests, { jump: { by: 3 } }, { suppose: { answer: 11 } });
    expect(claim).toEqual({ jumps: [4, 3, 4], supposed: 11 });
    expect(cycle.meets(rests, claim)).toBe(false);
    expect(cycle.meets(rests, play(rests, { suppose: { answer: 1 } }))).toBe(false);
    expect(ringGraphState(rests, claim)).toEqual({ jumps: [], supposed: null });
    expect(refusal(rests, claim, { suppose: { answer: 1000 } })).toBe("not-a-move");
    expect(refusal(rests, claim, { suppose: {} })).toBe("not-a-move");
    expect(claimed(rests, { supposed: "11" })).toBeNull();
    const eights = read({
      ...digits(8, 20),
      operations: { times: {}, jump: {}, suppose: {} },
    });
    const first = play(eights, { suppose: { answer: 8 } });
    expect(first).toEqual({ times: 5, count: 20, supposed: 8 });
    // Its digits are the learner's to write, and what was laid for the option writes none.
    expect(refusal(eights, first, { jump: { rounds: 1 } })).toBe("not-closed");
    expect(play(eights, { suppose: { answer: 8 } }, { times: 1 })).toMatchObject({ times: 1 });
  });
});

describe("a goal", () => {
  test("asks what a sum, so many alike and a chain leave over", () => {
    expect(proofOf(ring(9, [7, 5], [{ by: 7 }, { by: 5 }]))).toMatchObject({
      key: 3,
      witness: { lands: [7, 3], total: 12, rounds: 1 },
    });
    expect(proofOf(ring(9, [7], [{ by: 7, times: 5 }]))).toMatchObject({
      key: 8,
      witness: { lands: [7, 5, 3, 1, 8], total: 35, rounds: 3 },
    });
    expect(proofOf(ring(7, [5, 3], [{ by: 5, times: 4 }, { by: 3 }]))).toMatchObject({ key: 2 });
  });

  test("asks the last digit so many times taken, and how many come round", () => {
    expect(proofOf(digits(7, 35))).toMatchObject({
      key: 3,
      witness: { digits: [7, 9, 3, 1], rounds: 8, left: 3 },
    });
    expect(proofOf(digits(8, 20))).toMatchObject({ key: 6, witness: { left: 0 } });
    const length = { ring: { times: 4 }, operations: { times: {} }, goal: { length: {} } };
    expect(proofOf(length)).toMatchObject({ key: 2, witness: { digits: [4, 6] } });
    const far = { ring: { times: 7, taken: maxTaken }, goal: { "last-digit": {} } };
    expect(cycle.read(far).ok).toBe(true);
  });

  test("keeps the largest rings within the limits of states and work", () => {
    expect(statesOf(ring(12, [11, 7, 4], [{ by: 11 }]))).toBe(1 + 3 + 9 + 27 + 81 + 243 + 729);
    expect(statesOf(ring(12, [11, 7], [{ by: 11 }]))).toBe(2 ** 9 - 1);
    for (const times of [5, 9, 7]) {
      const states = statesOf(digits(times, maxCounted));
      expect(states).toBe(maxCounted + digitsOf(times).length + 2);
      expect(states).toBeLessThan(limit);
    }
  });
});

const refused: readonly (readonly [string, unknown, readonly string[]])[] = [
  ["a ring of two places", ring(2, [1], [{ by: 1 }]), ["/ring/places"]],
  ["a jump of a whole round", ring(5, [5], [{ by: 1 }]), ["/operations/jump/by/0"]],
  ["a size named twice", ring(5, [2, 2], [{ by: 2 }]), ["/operations/jump/by/1"]],
  ["no size", ring(5, [], [{ by: 2 }]), ["/operations/jump/by"]],
  ["digits on a ring of rests", ring(5, [2], [{ by: 2 }], { times: {} }), ["/operations/times"]],
  ["a jump of no size offered", ring(5, [2], [{ by: 3 }]), ["/goal/rest/jumps/0/by"]],
  ["a term past a round", ring(5, [2], [{ by: 5 }]), ["/goal/rest/jumps/0/by"]],
  ["a term taken no times", ring(5, [2], [{ by: 2, times: 0 }]), ["/goal/rest/jumps/0/times"]],
  ["a term of another form", ring(5, [2], [3 as unknown as object]), ["/goal/rest/jumps/0"]],
  ["more jumps than go", ring(5, [2, 1], [{ by: 2, times: 9 }]), ["/goal/rest/jumps"]],
  ["no term", ring(5, [2], []), ["/goal/rest/jumps"]],
  ["a goal of digits on a ring of rests", { ring: { places: 5 }, goal: { length: {} } }, ["/goal"]],
  ["two goals", digits(3, 5, { goal: { length: {}, "last-digit": {} } }), ["/goal"]],
  ["the times taken of rests", { ring: { places: 5, taken: 3 } }, ["/ring"]],
  ["no ring's member", { ring: {} }, ["/ring"]],
  ["a digit of one", digits(1, 5), ["/ring/times"]],
  ["a count past the token's", digits(3, maxCounted + 1), ["/ring/taken"]],
  ["times taken past the most", { ring: { times: 3, taken: maxTaken + 1 } }, ["/ring/taken"]],
  ["a count with no times taken", { ring: { times: 3 }, operations: { jump: {} } }, ["/ring"]],
  [
    "a jump of digits with a size",
    digits(3, 5, { operations: { jump: { by: [1] } } }),
    ["/operations/jump/by"],
  ],
  [
    "a claim of the length",
    digits(3, 5, { operations: { jump: {}, suppose: {} }, goal: { length: {} } }),
    ["/operations/suppose"],
  ],
  [
    "a claim with no jump",
    digits(3, 5, { operations: { times: {}, suppose: {} } }),
    ["/operations/suppose"],
  ],
  [
    "a claim with a member",
    ring(5, [2], [{ by: 2 }], { suppose: { answer: 1 } }),
    ["/operations/suppose/answer"],
  ],
  ["a hop", { ...digits(3, 5), operations: { hop: {} } }, ["/operations/hop"]],
  ["a member of another mode", { ...digits(3, 5), dial: {} }, ["/dial"]],
  ["a number for a ring", { ring: 8 }, ["/ring"]],
];

test.each(refused)("a scene is refused %s", (_, input, paths) => {
  expect(errorsAt(input)).toEqual(paths);
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  const moveValid = ajv.compile({ $ref: `${schemaId(version)}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schemaId(version)}#/$defs/state` });

  test("takes every ring the kind reads", () => {
    for (const scene of [
      ring(9, [7, 5], [{ by: 7 }, { by: 5, times: 2 }], { suppose: {} }),
      { ring: { places: 12 } },
      digits(7, maxCounted),
      digits(8, 20, { operations: { jump: {}, suppose: {} } }),
      { ring: { times: 7, taken: maxTaken }, goal: { "last-digit": {} } },
      { ring: { times: 3 }, operations: { times: {} }, goal: { length: {} } },
    ]) {
      expect(errorsAt(scene), JSON.stringify(scene)).toEqual([]);
      expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(true);
    }
  });

  // A jump against the ring's places, a size against the goal's and their sum no schema can say.
  const unsaid = ["a jump of a whole round", "a jump of no size offered", "a term past a round"];
  test.each(refused.filter(([what]) => !unsaid.includes(what)))("refuses %s too", (what, input) => {
    expect(sceneValid(input), what).toBe(what === "more jumps than go");
  });

  test("takes the moves and the states of a ring, and no others", () => {
    for (const move of [{ jump: { by: 7 } }, { jump: { rounds: 100 } }, { times: 5 }])
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    expect(moveValid({ suppose: { answer: 0 } })).toBe(true);
    for (const move of [{ jump: {} }, { jump: { by: 1, rounds: 1 } }, { jump: 7 }, { times: 6 }])
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    for (const state of [{ jumps: [7, 5] }, { times: 5, count: 32 }, { count: 0, supposed: 11 }])
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    for (const state of [{ jumps: [12] }, { times: 6 }, { count: -1 }, { supposed: 1000 }])
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
  });
});
