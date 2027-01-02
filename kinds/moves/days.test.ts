// The rules of a usual day and today: a minute the car did not drive is won there and back; where
// they met by every time told, each against the two days gone through minute by minute; what the
// scene and the rules refuse; and the keys of grade 6's lesson on motion.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { hourOf, readTime, timeWritten } from "./clock.ts";
import { metAt, soonerAt, walkedAt, wonOf } from "./days.ts";
import { moves } from "./index.ts";
import type { Move, State } from "./kind.ts";
import type { Scene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";

const KEY = { way: 20, usual: "14:00", walks: "13:20", sooner: 12 };
const FORK = { way: 20, usual: "8:00", walks: "8:00", late: 24, sooner: -10 };
const meets = (days: object, goal: object = { meet: true }) => ({ days, moves: ["meet"], goal });

const proofOf = (scene: unknown) => proofJson(prove(moves, scene, "0")) as { key?: unknown };
const keyOf = (scene: unknown) => proofOf(scene).key;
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

/** How much sooner they are home where they meet so far short, the two days driven through. */
function drivenSooner(way: number, late: number, meet: number): number {
  const usually = { out: way, back: way };
  const today = { out: way - meet, back: way - meet };
  const home = (start: number, { out, back }: typeof usually) => start + out + back;
  return home(0, usually) - home(late, today);
}

test("a minute short of the school is won there and back", () => {
  for (const late of [0, 5, 24]) {
    const days = { usual: 480, walks: null, late, sooner: null, way: 20 };
    for (let meet = 0; meet < 20; meet++) {
      expect(soonerAt(days, meet)).toBe(drivenSooner(20, late, meet));
      // The car is so far short of the school so much before it would be there.
      expect(metAt(days, meet)).toBe(480 + late - meet);
    }
  }
  expect(wonOf({ late: 24, sooner: -10, usual: null, walks: null, way: 20 })).toBe(14);
  expect(walkedAt({ late: 0, sooner: 12, usual: null, walks: null, way: 20 }, 6)).toBeNull();
});

test("the keys of the lesson on motion", () => {
  expect(keyOf(meets(KEY))).toBe(6);
  expect(keyOf({ days: KEY, goal: { clock: true } })).toEqual([13, 54]);
  expect(keyOf({ days: KEY, goal: { foot: true } })).toBe(34);
  expect(keyOf({ days: FORK, goal: { won: true } })).toBe(14);
  expect(keyOf(meets(FORK))).toBe(7);
  expect(keyOf({ days: FORK, goal: { clock: true } })).toEqual([8, 17]);
  expect(keyOf({ days: FORK, goal: { foot: true } })).toBe(17);
  const hour = { way: 20, usual: "15:00", walks: "14:00", sooner: 16 };
  expect(keyOf({ days: hour, goal: { foot: true } })).toBe(52);
  expect(proofOf({ days: KEY, goal: { foot: true } })).toMatchObject({
    witness: { meet: 6, sooner: 12, clock: "13:54" },
  });
  // A goal of no time has a witness with none.
  expect(proofOf({ days: { way: 20, sooner: 8 }, goal: { won: true } })).toMatchObject({
    witness: { meet: 4, sooner: 8 },
  });
});

test("the place they meet is moved along the road, and no further", () => {
  const scene = meets(KEY);
  expect(play(scene, { meet: 6 })).toEqual({ meet: 6 });
  expect(play(scene, { meet: 20 })).toBe("road-ends");
  expect(play(meets({ ...KEY, walks: "13:50", sooner: 8 }), { meet: 10 })).toBe("not-out");
  expect(play(scene, { meet: 0 })).toBe("same");
  for (const meet of [-1, 1.5, "6", null]) expect(play(scene, { meet })).toBe("not-a-move");
  expect(play({ days: KEY }, { meet: 6 })).toBe("op-not-in-scene");
  const read = readOf(scene);
  expect(moves.meets(read, { meet: 6 })).toBe(true);
  expect(moves.meets(read, { meet: 5 })).toBe(false);
  expect(moves.moves(read, { meet: 0 })).toEqual([{ meet: 1 }]);
  expect(moves.moves(read, { meet: 19 })).toEqual([{ meet: 18 }]);
  expect(moves.moves(read, { meet: 40 })).toEqual([{ meet: 1 }]);
  const graph = stateGraph(moves, meets({ ...KEY, way: 60, walks: "12:00" }), "0");
  expect(graph.ok && graph.graph.nodes.length).toBe(60);
});

test("a riddle's row takes a guess nothing judges", () => {
  const scene = { days: { way: 20, meet: 5 }, box: [5, 10] };
  expect(play(scene, { choose: 10 })).toEqual({ chosen: 10 });
  expect(play(scene, { choose: 10 }, { choose: 10 })).toEqual({ chosen: null });
  expect(play(scene, { choose: 7 })).toBe("no-number");
  expect(play(scene, { choose: "5" })).toBe("not-a-move");
  expect(play(scene, { meet: 6 })).toBe("op-not-in-scene");
  expect(play({ days: { way: 20 } }, { choose: 5 })).toBe("op-not-in-scene");
});

describe("a scene of two days", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const with_ = (more: object) => ({ days: { ...KEY, ...more } });

  // A scene, where the kind refuses it or null where it reads, and whether the schema takes it.
  test.each<[string, unknown, string | null, boolean]>([
    ["of a road alone", { days: { way: 20 } }, null, true],
    ["of two ends named", with_({ ends: ["home", "club"] }), null, true],
    ["of one end named", with_({ ends: ["home"] }), "/days/ends", false],
    ["of an end of no name", with_({ ends: ["home", ""] }), "/days/ends/1", false],
    ["with no road", { days: {} }, "/days", false],
    ["of a short road", with_({ way: 3 }), "/days/way", false],
    ["with a time of no day", with_({ usual: "24:00" }), "/days/usual", false],
    ["with a time of a nought too many", with_({ walks: "08:00" }), "/days/walks", false],
    [
      "of a walk past midnight",
      with_({ usual: "23:50", walks: "23:20", late: 20, sooner: -8 }),
      "/days/usual",
      true,
    ],
    [
      "of a road before midnight",
      { days: { way: 20, usual: "0:05", sooner: 8 } },
      "/days/usual",
      true,
    ],
    ["of the first minutes of a day", { days: { way: 20, usual: "0:19", sooner: 8 } }, null, true],
    ["of the last minute of a day", { days: { way: 20, usual: "23:39", late: 20 } }, null, true],
    ["with an odd number won", with_({ sooner: 11 }), "/days/sooner", true],
    ["with nothing won", with_({ sooner: 0 }), "/days/sooner", true],
    ["with a meeting past the home", with_({ sooner: 40 }), "/days/sooner", true],
    ["with a meeting before the walk", with_({ walks: "13:56" }), "/days/sooner", true],
    ["with a walk after the car", with_({ walks: "14:00" }), "/days/walks", true],
    ["with a walk and no usual time", { days: { way: 20, walks: "13:20" } }, "/days/walks", true],
    [
      "that begins before the walk",
      with_({ walks: "13:50", sooner: 8, meet: 10 }),
      "/days/meet",
      true,
    ],
    ["that begins past the road", with_({ meet: 20 }), "/days/meet", true],
    ["with a picture that goes nowhere", with_({ car: "tree" }), "/days/car", false],
    [
      "with the meeting asked and not moved",
      { days: KEY, goal: { meet: true } },
      "/goal/meet",
      false,
    ],
    [
      "with the clock asked and no time",
      { days: { way: 20, sooner: 8 }, goal: { clock: true } },
      "/goal/clock",
      true,
    ],
    [
      "with the walk asked and no start",
      { days: { way: 20, usual: "8:00", sooner: 8 }, goal: { foot: true } },
      "/goal/foot",
      true,
    ],
    [
      "with a goal and no minutes sooner",
      { days: { way: 20 }, goal: { won: true } },
      "/goal/won",
      true,
    ],
    ["with a goal that is no goal", { days: KEY, goal: { won: false } }, "/goal/won", false],
  ])("%s", (_, scene, path, takes) => {
    const read = moves.read(scene);
    expect(read.ok ? [] : read.errors.map((error) => error.path)).toEqual(
      path === null ? [] : [path],
    );
    expect(valid(scene)).toBe(takes);
  });
});

test("a time is read and written with no nought before its hour", () => {
  const errors: { path: string; message: string }[] = [];
  expect(readTime("8:05", "", errors)).toBe(485);
  expect(hourOf(485)).toEqual([8, 5]);
  expect(timeWritten(485)).toBe("8:05");
  expect(readTime(8, "/at", errors)).toBeUndefined();
  expect(errors.map(({ path }) => path)).toEqual(["/at"]);
});
