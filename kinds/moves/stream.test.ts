// The rules of a river whose stream carries all that is on it: a boat is back at what floats after
// as many minutes as it rowed away, whatever the stream does, and from the bank both are carried
// along, each against the two gone through minute by minute; what the scene and the rules refuse;
// and the keys of grade 6's lesson on chases.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { moves } from "./index.ts";
import type { Move, State } from "./kind.ts";
import type { Scene, StreamScene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";
import { carried, maxRun, meetingOf, rowed, split } from "./stream.ts";
import { foundOf } from "./streamScene.ts";

const HAT = { pace: 30, floats: "hat", boats: [{ id: "boat", speed: 90, goes: "up" }], turns: 15 };
const TWO = [
  { id: "up", speed: 120, goes: "up", at: 1200 },
  { id: "down", speed: 120, goes: "down" },
];
const plays = (stream: object, goal?: object) => ({
  stream,
  moves: ["minute", "view"],
  ...(goal === undefined ? {} : { goal }),
});
const keyOf = (scene: unknown) => (proofJson(prove(moves, scene, "0")) as { key?: unknown }).key;
const readOf = (input: unknown): Scene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const play = (input: unknown, ...made: readonly unknown[]): State | string => {
  const scene = readOf(input);
  let state = moves.start(scene);
  for (const move of made) {
    const next = moves.play(scene, state, move as Move, { version: 0, seed: "0" });
    if (!next.ok) return next.reason;
    state = next.state;
  }
  return state;
};

test("a boat is back after as long as it was away, whatever the stream and the boat do", () => {
  for (const pace of [1, 30, 50]) {
    for (const speed of [60, 90, 200]) {
      for (const goes of ["up", "down"] as const) {
        for (const turns of [1, 5, 15, 30]) {
          const boat = { at: 0, speed, goes };
          const stream = { pace, floats: true, boats: [boat], turns };
          expect(meetingOf(stream)).toBe(2 * turns);
          // The same seen from the bank: the boat's way over the ground, a minute after another.
          let ground = 0;
          for (let minute = 1; minute <= 2 * turns; minute++) {
            const up = (goes === "up") === minute <= turns;
            ground += up ? pace - speed : pace + speed;
            expect(carried(stream, minute) + rowed(boat, turns, minute)).toBe(ground);
          }
          expect(ground).toBe(pace * 2 * turns);
        }
      }
    }
  }
  expect(split(15, 10)).toEqual([10, 0]);
  expect(split(15, 25)).toEqual([15, 10]);
  expect(split(null, 5)).toEqual([5, 0]);
});

test("two that row to each other meet as on a lake", () => {
  for (const pace of [1, 30, 100]) {
    const scene = readOf(plays({ pace, boats: TWO })) as StreamScene;
    expect(scene.meeting).toBe(5);
  }
});

test("the keys of the lesson on chases", () => {
  const key = (stream: object, finds: string) => keyOf({ stream, goal: { finds } });
  expect(key(HAT, "back")).toBe(15);
  expect(key(HAT, "all")).toBe(30);
  expect(key(HAT, "metres")).toBe(900);
  expect(key(HAT, "pace")).toBe(30);
  const raft = {
    ...HAT,
    floats: "raft",
    turns: 10,
    boats: [HAT.boats[0], { ...TWO[1], speed: 90 }],
  };
  expect(key(raft, "all")).toBe(20);
  expect(key({ ...HAT, pace: 50, turns: 8 }, "metres")).toBe(800);
  expect(key({ ...HAT, turns: 5 }, "back")).toBe(5);
  expect(keyOf(plays({ pace: 30, boats: TWO }, { meet: true }))).toBe(5);
  expect(keyOf(plays({ ...HAT, step: 5 }, { meet: true }))).toBe(6);
  expect(keyOf(plays({ ...HAT, step: 5 }, { seen: { view: "water" } }))).toBe(1);
  expect(keyOf(plays({ ...HAT, step: 5 }, { seen: { view: "water", minute: 15 } }))).toBe(4);
  const scene = readOf({ stream: HAT }) as StreamScene;
  expect(["back", "all", "metres", "pace"].map((of) => foundOf(scene, of as "back"))).toEqual([
    15, 30, 900, 30,
  ]);
});

test("a tap runs the scene's step, or what is left to the turn or the meeting", () => {
  const scene = readOf(plays({ ...HAT, step: 10 }));
  const taps: unknown[] = [];
  let state = moves.start(scene);
  for (;;) {
    const [move] = moves.moves(scene, state).filter((one) => "minute" in one);
    if (move === undefined) break;
    taps.push((move as { minute: number }).minute);
    const next = moves.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    state = next.state;
  }
  expect(taps).toEqual([10, 5, 10, 5]);
});

test("the rules refuse what runs past the meeting or looks from where it is seen", () => {
  const scene = plays(HAT);
  expect(play(scene, { minute: 30 })).toEqual({ minute: 30, view: "bank" });
  expect(play(scene, { minute: 31 })).toBe("met");
  expect(play(scene, { view: "bank" })).toBe("same");
  expect(play(scene, { view: "sky" })).toBe("not-a-move");
  for (const minute of [0, 1.5, "1"]) expect(play(scene, { minute })).toBe("not-a-move");
  expect(play({ stream: HAT }, { minute: 1 })).toBe("op-not-in-scene");
  expect(play({ stream: HAT }, { view: "water" })).toBe("op-not-in-scene");
  const row = { stream: HAT, box: [3, 5] };
  expect(play(row, { choose: 5 })).toEqual({ chosen: 5 });
  expect(play(row, { choose: 4 })).toBe("no-number");
  const read = readOf(scene);
  const after = moves.play(
    read,
    { minute: 99, view: "sky" } as never,
    { minute: 1 },
    { version: 0, seed: "0" },
  );
  expect(after).toEqual({ ok: true, state: { minute: 1, view: "bank" } });
  expect(moves.meets(read, { minute: 30, view: "bank" })).toBe(false);
});

describe("a scene of a stream", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const boat = HAT.boats[0];
  const with_ = (more: object) => ({ stream: { ...HAT, ...more } });
  const asks = (stream: object, finds: string) => ({ stream, goal: { finds } });

  // A scene, where the kind refuses it or null where it reads, and whether the schema takes it.
  test.each<[string, unknown, string | null, boolean]>([
    ["of a hat and a boat", { stream: HAT }, null, true],
    ["of what floats and is no picture", with_({ floats: "shark" }), "/stream/floats", false],
    [
      "of one boat and nothing that floats",
      { stream: { pace: 30, boats: TWO.slice(1) } },
      "/stream/boats",
      true,
    ],
    [
      "of three boats",
      with_({ boats: [boat, { ...boat, id: "b" }, { ...boat, id: "c" }] }),
      "/stream/boats",
      false,
    ],
    ["of two boats of one ID", with_({ boats: [boat, boat] }), "/stream/boats/1/id", true],
    ["of a boat no faster than the stream", with_({ pace: 90 }), "/stream/boats/0/speed", true],
    ["that never brings them together", with_({ turns: undefined }), "/stream/boats", true],
    ["that turns past half an hour", with_({ turns: 31 }), "/stream/turns", false],
    ["that begins past the meeting", with_({ turns: 5, minute: 11 }), "/stream/minute", true],
    ["of a number told twice", with_({ told: ["pace", "pace"] }), "/stream/told", false],
    ["of a number that is none", with_({ told: ["speed"] }), "/stream/told/0", false],
    ["seen from no such place", with_({ view: "sky" }), "/stream/view", false],
    [
      "with the way back asked and no turn",
      asks({ pace: 30, boats: TWO }, "back"),
      "/goal/finds",
      true,
    ],
    [
      "with metres asked and no bridge",
      asks({ pace: 30, boats: TWO }, "metres"),
      "/goal/finds",
      true,
    ],
    ["with something else asked", asks(HAT, "speed"), "/goal/finds", false],
    [
      "with the meeting asked and no minutes",
      { stream: HAT, goal: { meet: true } },
      "/goal/meet",
      false,
    ],
    [
      "with a view asked and none played",
      { stream: HAT, moves: ["minute"], goal: { seen: { view: "water" } } },
      "/goal/seen",
      true,
    ],
    [
      "with a view asked past the meeting",
      plays(HAT, { seen: { view: "water", minute: 31 } }),
      "/goal/seen/minute",
      true,
    ],
    ["with a meeting that is no goal", plays(HAT, { meet: false }), "/goal/meet", false],
  ])("%s", (_, scene, path, takes) => {
    const given = JSON.parse(JSON.stringify(scene));
    const read = moves.read(given);
    expect(read.ok ? [] : read.errors.map((error) => error.path)).toEqual(
      path === null ? [] : [path],
    );
    expect(valid(given)).toBe(takes);
  });
});

test("the longest run has a state for each minute and view", () => {
  const graph = stateGraph(moves, plays({ ...HAT, turns: maxRun / 2 }), "0");
  expect(graph.ok && graph.graph.nodes.length).toBe(2 * (maxRun + 1));
});
