// Two wrong clocks: what each shows and how far apart they are, held to a count of minutes made
// another way; the goals by their two faces, minutes supposed apart, and what a scene is refused
// for by the kind and by its schema.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { timeText } from "./dial.ts";
import { driftApart, driftLines, driftTime } from "./drift.ts";
import { apartFits, apartSupposed, driftSupposed } from "./driftPlay.ts";
import { type DriftScene, maxApart } from "./driftScene.ts";
import { cycle } from "./index.ts";
import { type Move, onDrift, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const pair = (more: object = {}, rest: object = {}) => ({
  drift: { face: "numbers", start: "9:00", clocks: [{ gains: 4 }, { loses: 2 }], ...more },
  operations: { hop: {} },
  ...rest,
});
const faces = { times: ["4:28", "3:46"] };

const read = (input: unknown): DriftScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onDrift(r.scene)) throw new Error("no clocks that part, where these tests read them");
  return r.scene;
};
const errorsAt = (input: unknown): string[] => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors.map((error) => error.path);
};
const at = { version: 0, seed: "0" };
const after = (scene: DriftScene, state: unknown, move: unknown) =>
  cycle.play(scene, state as State, move as Move, at);
const proofOf = (input: unknown) => proofJson(prove(cycle, input, "0"));

test("two wrong clocks show their own times and part by both their minutes", () => {
  for (const [first, second] of [
    [4, -2],
    [8, 3],
    [-20, 20],
    [-1, -5],
  ] as const) {
    const way = (by: number) => (by > 0 ? { gains: by } : { loses: -by });
    const { drift } = read(pair({ clocks: [way(first), way(second)] }));
    for (let hours = 0; hours <= 12; hours++) {
      const minutes = [first, second].map((by) => 9 * 60 + hours * 60 + hours * by);
      const texts = minutes.map((m) => {
        const hour = Math.floor(m / 60) % 12;
        return `${hour === 0 ? 12 : hour}:${String(m % 60).padStart(2, "0")}`;
      });
      expect([
        timeText(driftTime(drift, "first", hours)),
        timeText(driftTime(drift, "second", hours)),
      ]).toEqual(texts);
      const [a = 0, b = 0] = minutes;
      expect(driftApart(drift, hours)).toBe(Math.max(a, b) - Math.min(a, b));
    }
  }
});

test("the parts are the two clocks by their order, and the table says the true time and the gap", () => {
  const scene = read(pair({ within: 1 }));
  expect(parts(scene).map((part) => part.id)).toEqual([
    "first",
    "first-short",
    "first-long",
    "second",
    "second-short",
    "second-long",
    "line-0",
    "line-1",
    "back",
    "on",
  ]);
  expect(driftLines(scene.drift, 1)).toEqual([
    { hours: 1, right: [10, 0], first: [10, 4], second: [9, 58], apart: 6 },
  ]);
});

test("a goal asks the true time and the hours by the two faces, and the minutes apart", () => {
  expect(proofOf(pair({}, { goal: { "right-at": faces } }))).toMatchObject({
    key: [4, 0],
    witness: { hours: 7 },
  });
  expect(proofOf(pair({}, { goal: { "hours-gone": faces } }))).toMatchObject({ key: 7 });
  expect(proofOf(pair({ told: true }, { goal: { apart: { minutes: 42 } } }))).toMatchObject({
    key: 7,
  });
  const both = { clocks: [{ gains: 8 }, { gains: 3 }] };
  expect(proofOf(pair(both, { goal: { gap: { hours: 4 } } }))).toMatchObject({ key: 20 });
  // One wrong clock beside a right one is asked how far apart they are as well.
  const one = { face: "numbers", start: "8:00", loses: 5 };
  expect(
    proofOf({ drift: one, operations: { hop: {} }, goal: { gap: { hours: 6 } } }),
  ).toMatchObject({ key: 30 });
});

test("a supposition says how far apart the two are, meets no goal and goes with the next hop", () => {
  const scene = read(
    pair(
      { clocks: [{ gains: 8 }, { gains: 3 }] },
      { operations: { hop: {}, suppose: {} }, goal: { gap: { hours: 4 } } },
    ),
  );
  const claim = { hops: 4, supposed: 44 };
  expect(after(scene, cycle.start(scene), { suppose: { by: 4, apart: 44 } })).toEqual({
    ok: true,
    state: claim,
  });
  expect(cycle.meets(scene, claim)).toBe(false);
  expect(apartFits(scene, claim, 44)).toBe(false);
  expect(apartFits(scene, claim, 20)).toBe(true);
  expect(driftSupposed(scene, { hops: 4, supposed: "1:32" })).toBeNull();
  expect(apartSupposed(scene, { hops: 4, supposed: "1:32" })).toBeNull();
  expect(after(scene, claim, { hop: { by: -1 } })).toEqual({
    ok: true,
    state: { hops: 3, supposed: null },
  });
  for (const suppose of [{ by: 4, time: "1:32" }, { by: 4, apart: maxApart + 1 }, { by: 4 }])
    expect(after(scene, claim, { suppose })).toEqual({ ok: false, reason: "not-a-move" });
});

const refused: readonly (readonly [string, unknown, readonly string[], boolean?])[] = [
  ["two that gain alike", pair({ clocks: [{ gains: 4 }, { gains: 4 }] }), ["/drift/clocks"], true],
  ["one clock alone in the list", pair({ clocks: [{ gains: 4 }] }), ["/drift/clocks"]],
  [
    "a clock of both ways",
    pair({ clocks: [{ gains: 4, loses: 1 }, { gains: 2 }] }),
    ["/drift/clocks/0"],
  ],
  [
    "a clock past the most",
    pair({ clocks: [{ gains: 21 }, { gains: 2 }] }),
    ["/drift/clocks/0/gains"],
  ],
  ["two clocks beside one's minutes", pair({ gains: 3 }), ["/drift/gains"]],
  [
    "the true time told of one wrong clock",
    { drift: { face: "numbers", start: "9:00", gains: 3, told: true } },
    ["/drift/told"],
  ],
  ["the true time not told", pair({ told: false }), ["/drift/told"]],
  [
    "the true time told and asked",
    pair({ told: true }, { goal: { "right-at": faces } }),
    ["/drift/told"],
  ],
  [
    "one clock's time asked of two",
    pair({}, { goal: { "right-at": { time: "4:28" } } }),
    ["/goal/right-at"],
  ],
  [
    "the wrong clock asked of two",
    pair({}, { goal: { "wrong-at": { time: "4:00" } } }),
    ["/goal/wrong-at"],
  ],
  [
    "two times asked of one wrong clock",
    { drift: { face: "numbers", start: "9:00", gains: 3 }, goal: { "hours-gone": faces } },
    ["/goal/hours-gone"],
  ],
  [
    "one time of the two",
    pair({}, { goal: { "hours-gone": { times: ["4:28"] } } }),
    ["/goal/hours-gone/times"],
  ],
  [
    "no time of the two",
    pair({}, { goal: { "hours-gone": { times: ["4:28", "?"] } } }),
    ["/goal/hours-gone/times/1"],
  ],
  [
    "times of two hours",
    pair({}, { goal: { "hours-gone": { times: ["4:28", "2:48"] } } }),
    ["/goal/hours-gone/times"],
    true,
  ],
  [
    "hours past the table",
    pair({ within: 3 }, { goal: { gap: { hours: 4 } } }),
    ["/goal/gap/hours"],
    true,
  ],
  ["no hours", pair({}, { goal: { gap: { hours: 0 } } }), ["/goal/gap/hours"]],
];

describe("a scene", () => {
  test.each(refused)("is refused %s", (_, input, paths) => {
    expect(errorsAt(input)).toEqual(paths);
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  const moveValid = ajv.compile({ $ref: `${schemaId(version)}#/$defs/move` });

  test("takes every pair the kind reads", () => {
    for (const goal of [{ "right-at": faces }, { "hours-gone": faces }, { gap: { hours: 4 } }]) {
      const scene = pair({}, { goal });
      expect(errorsAt(scene)).toEqual([]);
      expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(true);
    }
    expect(sceneValid(pair({ told: true }))).toBe(true);
  });

  test.each(refused.map(([what, input, , unsaid]) => ({ what, input, unsaid })))(
    "refuses $what, but for what no schema can say",
    ({ input, unsaid }) => {
      expect(sceneValid(input)).toBe(unsaid === true);
    },
  );

  test("takes the minutes supposed apart", () => {
    expect(moveValid({ suppose: { by: 4, apart: 44 } })).toBe(true);
    expect(moveValid({ suppose: { by: 4, apart: maxApart + 1 } })).toBe(false);
    expect(moveValid({ suppose: { by: 4, apart: 44, time: "1:32" } })).toBe(false);
  });
});
