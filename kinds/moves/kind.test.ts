import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { limit, moves, workLimit } from "./index.ts";
import { flow, type Jug, linesOf, signOf, type Water } from "./jugs.ts";
import { chosenOf, laidOf, lineOf, type Move, minuteOf, type State, waterFrom } from "./kind.ts";
import handles from "./moves.handles.json" with { type: "json" };
import schema from "./moves.schema.json" with { type: "json" };
import { columns, parts, wayLines } from "./parts.ts";
import { gapAt, metAt, placeAt, type Road, run } from "./road.ts";
import { type JugScene, movers, type RoadScene, type Scene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = moves.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const jugsOf = (input: unknown): JugScene => read(input) as JugScene;
const roadOf = (input: unknown): RoadScene => read(input) as RoadScene;

const errorsOf = (input: unknown) => {
  const r = moves.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...played: Move[]) =>
  played.reduce((s, move) => {
    const r = moves.play(scene, s, move, at);
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const r = moves.play(scene, state, move as Move, at);
  return r.ok ? null : r.reason;
};

const without = (o: object, ...names: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([name]) => !names.includes(name)));

const jug = (id: string, capacity: number, more: object = {}) => ({ id, capacity, ...more });
const pour = (from: string, to: string): Water => ({ pour: { from, to } });
const every = ["fill", "empty", "pour"];

// The lesson's jugs of the key: 3 and 8 litres, a tap, 2 litres in the fewest moves.
const key = {
  jugs: [jug("small", 3), jug("big", 8)],
  tap: true,
  moves: every,
  goal: { amount: { litres: 2 } },
};
const told: Water[] = [{ fill: "big" }, pour("big", "small"), { empty: "small" }];
const ways = {
  jugs: key.jugs,
  tap: true,
  ways: [
    { id: "one", label: "Start with the big jug", moves: told },
    { id: "two", label: "Start with the small jug", moves: [{ fill: "small" }] },
  ],
};
const none = { jugs: [jug("a", 9, { holds: 9 }), jug("b", 5), jug("c", 4)], moves: ["pour"] };

const mover = (id: string, from: number, speed: number, goes: string, more: object = {}) => ({
  id,
  picture: "dog",
  at: from,
  speed,
  goes,
  ...more,
});
// The lesson's road of the key: 84 metres apart, 7 and 5 metres a minute towards each other.
const key84 = {
  road: { length: 84, movers: [mover("dog", 0, 7, "right"), mover("cat", 84, 5, "left")] },
  moves: ["minute"],
  goal: { meet: true },
};
// The road of a riddle: after how many minutes they meet, a guess among four numbers.
const riddle = { road: key84.road, box: [4, 6, 12, 90] };
const roadWith = (...two: object[]) => ({ ...key84, road: { length: 84, movers: two } });

describe("the scene", () => {
  test("reads the jugs, the tap, what a tap plays and the goal", () => {
    const scene = jugsOf(key);
    expect(scene).toMatchObject({
      mode: "jugs",
      jugs: [
        { id: "small", capacity: 3, holds: 0, label: null },
        { id: "big", capacity: 8, holds: 0, label: null },
      ],
      tap: true,
      moves: every,
      ways: null,
      log: 6,
      goal: { asks: "amount", litres: 2, in: null },
    });
    expect(jugsOf({ jugs: key.jugs })).toMatchObject({ tap: false, moves: [], goal: null });
    // The moves stand in the kind's order, whatever the scene's.
    expect(jugsOf({ ...key, moves: ["pour", "fill"] }).moves).toEqual(["fill", "pour"]);
  });

  test("plays the moves it is told, and keeps the log room for them", () => {
    const scene = jugsOf({ ...key, goal: { after: { moves: told, of: "big" } } });
    expect(scene.goal).toEqual({
      asks: "after",
      of: "big",
      moves: told,
      lines: [
        [0, 0],
        [0, 8],
        [3, 5],
        [0, 5],
      ],
    });
    const eight = Array.from({ length: 8 }, (_, i) => (i % 2 === 0 ? told[0] : { empty: "big" }));
    const long = { ...key, goal: { after: { moves: eight, of: "big" } } };
    expect(jugsOf(long).log).toBe(8);
    expect(errorsOf({ ...long, log: 7 })).toEqual([
      { path: "/log", message: "room for every move the goal tells" },
    ]);
    const two = jugsOf(ways);
    expect(two.ways?.map((way) => way.lines.at(-1))).toEqual([
      [0, 5],
      [3, 0],
    ]);
    expect(wayLines(two)).toBe(4);
  });

  test("reads the road, its two, a late start and how far apart they are asked", () => {
    const scene = roadOf({
      ...roadWith(
        mover("dog", 0, 7, "right", { name: "Rex", waits: 2 }),
        mover("cat", 84, 5, "left"),
      ),
      goal: { apart: { at: 3 } },
      log: 3,
    });
    expect(scene).toMatchObject({ mode: "road", minute: true, log: 3 });
    expect(scene.road.movers[0]).toEqual({
      ...{ id: "dog", picture: "dog", name: "Rex", at: 0, speed: 7, goes: "right", waits: 2 },
    });
    expect(scene.road.movers[1]).toMatchObject({ name: null, waits: 0 });
    expect(scene.goal).toEqual({ asks: "apart", at: 3 });
    expect(roadOf(without(key84, "moves", "goal"))).toMatchObject({ minute: false, goal: null });
  });

  test("refuses with a path for each error", () => {
    const one = (input: unknown, path: string, message: string) =>
      expect(errorsOf(input), `${path}: ${message}`).toEqual([{ path, message }]);
    one(null, "", "an object");
    one(
      {},
      "",
      "one mode, jugs or road or boat or things or train or board or counters or days or stream",
    );
    one(
      { ...key, ...key84 },
      "",
      "one mode, jugs or road or boat or things or train or board or counters or days or stream",
    );
    one({ ...key, shown: 1 }, "/shown", "no member of this name is allowed here");
    one({ ...key, tap: 1, moves: ["pour"] }, "/tap", "true or false");
    one({ ...key, jugs: [jug("a", 1)] }, "/jugs", "an array of 2 to 3 items");
    one(
      { ...key, jugs: [jug("A", 1), jug("b", 2)] },
      "/jugs/0/id",
      "an ID in kebab-case of 1 to 12 characters",
    );
    one({ ...key, jugs: [jug("a", 1), jug("a", 2)] }, "/jugs/1/id", "an ID of its own");
    const alike = "jugs that differ by their litres or by the first two letters of their labels";
    one({ ...key, jugs: [jug("a", 4), jug("b", 4)] }, "/jugs", alike);
    const named = { label: "Синий" };
    one({ ...key, jugs: [jug("a", 4, named), jug("b", 4, named)] }, "/jugs", alike);
    one({ ...key, jugs: [jug("a", 4), jug("b", 3, { label: "4" })] }, "/jugs", alike);
    one(
      { ...key, jugs: [jug("a", 21), jug("b", 2)] },
      "/jugs/0/capacity",
      "a whole number from 1 to 20",
    );
    one(
      { ...key, jugs: [jug("a", 4, { holds: 5 }), jug("b", 2)] },
      "/jugs/0/holds",
      "a whole number from 0 to 4",
    );
    one(
      { ...key, jugs: [jug("a", 4, { label: "" }), jug("b", 2)] },
      "/jugs/0/label",
      "a text of 1 to 8 characters",
    );
    one(
      { ...key, jugs: [{ id: "a" }, jug("b", 2)] },
      "/jugs/0",
      'the member "capacity" is missing',
    );
    one({ ...key, moves: ["pour", "pour"] }, "/moves/1", "a move named once");
    one({ ...key, moves: ["fly"] }, "/moves/0", "one of fill, empty, pour");
    one({ ...key, tap: false }, "/moves", "fill and empty only beside a tap");
    one({ ...without(key, "moves") }, "/goal/amount", "amount only where the scene plays moves");
    one({ ...key, goal: {} }, "/goal", "one goal, amount or after or comes or never");
    one(
      { ...key, goal: { amount: { litres: 0 } } },
      "/goal/amount/litres",
      "a whole number from 1 to 20",
    );
    one(
      { ...key, goal: { amount: { litres: 2, in: "jar" } } },
      "/goal/amount/in",
      "the ID of a jug of the scene",
    );
    one({ ...key, goal: { amount: 2 } }, "/goal/amount", "an object");
    one({ ...key, goal: { after: 2 } }, "/goal/after", "an object");
    const asked = (...list: unknown[]) => ({ ...key, goal: { after: { moves: list, of: "big" } } });
    const step = "/goal/after/moves";
    one(asked({ pour: "big" }), `${step}/0`, "a move, fill, empty or pour");
    one(asked({ fill: "big" }, { fill: "big" }), `${step}/1`, "a move into a jug with room");
    one(asked({ empty: "big" }), `${step}/0`, "a move out of a jug that holds some water");
    one(asked({ fill: "jar" }), `${step}/0`, "a jug of the scene");
    one(asked({ fill: "big" }, pour("big", "big")), `${step}/1`, "a move from a jug into another");
    one(
      { ...asked({ fill: "big" }), tap: false, moves: ["pour"] },
      `${step}/0`,
      "fill and empty only beside a tap",
    );
    one({ ...ways, moves: every }, "/moves", "no moves beside two ways");
  });

  test("refuses two ways beside what they take the place of, and on three jugs", () => {
    expect(errorsOf({ ...ways, moves: every, goal: key.goal, log: 3 }).map((e) => e.path)).toEqual([
      "/moves",
      "/goal",
      "/log",
    ]);
    expect(errorsOf({ ...ways, jugs: [...key.jugs, jug("cup", 1)] })).toEqual([
      { path: "/ways", message: "two ways only of 2 jugs" },
    ]);
    const [one, two] = ways.ways;
    expect(errorsOf({ ...ways, ways: [one] }).map((e) => e.path)).toEqual(["/ways"]);
    expect(errorsOf({ ...ways, ways: [one, { ...two, id: "one" }] }).map((e) => e.path)).toEqual([
      "/ways/1/id",
    ]);
    expect(errorsOf({ ...ways, ways: [one, without(two as object, "label")] })).toHaveLength(1);
  });

  test("reads a road told in metres where it says nothing, or in kilometres", () => {
    expect(roadOf(key84)).toMatchObject({ unit: "m", box: null });
    const far = roadOf({ ...key84, road: { ...key84.road, unit: "km" } });
    expect(far.unit).toBe("km");
    expect(far.road).toEqual(roadOf(key84).road);
    expect(errorsOf({ ...key84, road: { ...key84.road, unit: "mile" } })).toEqual([
      { path: "/road/unit", message: "one of m, km" },
    ]);
  });

  test("reads a riddle's row of numbers in the order shown, beside no minute, log or goal", () => {
    expect(roadOf({ ...riddle, box: [90, 4] })).toMatchObject({
      ...{ box: [90, 4], minute: false, goal: null },
    });
    const paths = (more: object) => errorsOf({ ...riddle, ...more }).map((e) => e.path);
    expect(paths({ moves: ["minute"], log: 3, goal: { meet: true } })).toEqual([
      ...["/moves", "/log", "/goal"],
    ]);
    expect(paths({ box: [4] })).toEqual(["/box"]);
    expect(paths({ box: [1, 2, 3, 4, 5, 6, 7] })).toEqual(["/box"]);
    expect(paths({ box: [4, 4] })).toEqual(["/box/1"]);
    expect(paths({ box: [4, 10001, "6"] })).toEqual(["/box/1", "/box/2"]);
    expect(errorsOf({ ...key, box: [4, 6] }).map((e) => e.path)).toEqual(["/box"]);
  });

  test("refuses a road with a mover off it, a goal it does not run to and members of no road", () => {
    const paths = (input: unknown) => errorsOf(input).map((e) => e.path);
    expect(paths(roadWith(mover("dog", 90, 7, "right"), mover("cat", 84, 5, "left")))).toEqual([
      "/road/movers/0/at",
    ]);
    expect(paths(roadWith(mover("gap", 0, 7, "right"), mover("cat", 84, 5, "left")))).toEqual([
      "/road/movers/0/id",
    ]);
    expect(
      paths(
        roadWith({ ...mover("dog", 0, 0, "up"), picture: "kite" }, mover("cat", 84, 5, "left")),
      ),
    ).toEqual(["/road/movers/0/picture", "/road/movers/0/goes", "/road/movers/0/speed"]);
    expect(paths(roadWith(mover("dog", 0, 7, "right")))).toEqual(["/road/movers"]);
    expect(paths(roadWith({ id: "dog" }, mover("cat", 84, 5, "left")))).toHaveLength(4);
    expect(paths({ ...key84, road: { movers: key84.road.movers } })).toEqual(["/road"]);
    expect(paths({ ...key84, tap: true })).toEqual(["/tap"]);
    expect(paths({ ...key84, goal: { meet: false } })).toEqual(["/goal/meet"]);
    expect(paths(without(key84, "moves"))).toEqual(["/goal/meet"]);
    expect(paths({ ...key84, goal: { apart: {} } })).toEqual(["/goal/apart"]);
    expect(paths({ ...key84, goal: { apart: { at: 8 } } })).toEqual(["/goal/apart/at"]);
    expect(paths({ ...key84, goal: { apart: { at: 61 } } })).toEqual(["/goal/apart/at"]);
  });
});

describe("water", () => {
  const jugs: readonly Jug[] = jugsOf(key).jugs;

  test("flows until the one is empty or the other full, and says why none does", () => {
    expect(flow(jugs, [0, 8], pour("big", "small"))).toEqual([3, 5]);
    expect(flow(jugs, [0, 2], pour("big", "small"))).toEqual([2, 0]);
    expect(flow(jugs, [1, 8], { fill: "small" })).toEqual([3, 8]);
    expect(flow(jugs, [1, 8], { empty: "big" })).toEqual([1, 0]);
    expect(flow(jugs, [0, 8], pour("small", "big"))).toBe("empty");
    expect(flow(jugs, [3, 8], pour("small", "big"))).toBe("full");
    expect(flow(jugs, [0, 8], pour("big", "big"))).toBe("same-jug");
    expect(flow(jugs, [0, 8], pour("big", "jar"))).toBe("no-jug");
    expect(flow(jugs, [0, 8], { fill: "jar" })).toBe("no-jug");
    expect(flow(jugs, [0, 8], { fill: "big" })).toBe("full");
    expect(flow(jugs, [0, 8], { empty: "small" })).toBe("empty");
    expect(linesOf(jugs, [{ fill: "big" }, { fill: "big" }])).toEqual({ stuck: 1, reason: "full" });
  });

  test("is every move that moves some, in the kind's order, and each way not laid yet", () => {
    const scene = jugsOf(key);
    const start = moves.start(scene);
    expect(moves.moves(scene, start)).toEqual([{ fill: "small" }, { fill: "big" }]);
    const one = play(scene, start, { fill: "big" });
    expect(moves.moves(scene, one)).toEqual([
      { fill: "small" },
      { empty: "big" },
      pour("big", "small"),
    ]);
    expect(waterFrom(jugsOf(none), moves.start(read(none)))).toEqual([
      pour("a", "b"),
      pour("a", "c"),
    ]);
    const two = read(ways);
    const laid = play(two, moves.start(two), { lay: "two" });
    expect(laid).toEqual({ holds: { small: 3, big: 0 }, laid: ["two"] });
    expect(moves.moves(two, laid)).toEqual([{ lay: "one" }]);
    expect(play(two, laid, { lay: "one" })).toEqual({
      holds: { small: 0, big: 5 },
      laid: ["two", "one"],
    });
  });

  test("comes back to a line of before by a move the rules take", () => {
    const scene = read(key);
    const once = play(scene, moves.start(scene), { fill: "big" });
    const back = play(scene, once, { empty: "big" });
    expect(back).toEqual(moves.start(scene));
  });

  test("refuses what is no move and what the scene does not play", () => {
    const scene = read(key);
    const start = moves.start(scene);
    for (const move of [
      null,
      {},
      { fill: 1 },
      { fill: "big", empty: "big" },
      { pour: { from: "big" } },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { lay: "one" })).toBe("op-not-in-scene");
    expect(refusal(read(none), moves.start(read(none)), { fill: "a" })).toBe("op-not-in-scene");
    const two = read(ways);
    expect(refusal(two, moves.start(two), { lay: "three" })).toBe("no-way");
    expect(refusal(two, play(two, moves.start(two), { lay: "one" }), { lay: "one" })).toBe("laid");
  });

  test("reads a state from outside: jugs no scene has as the start, ways it lacks as none laid", () => {
    const scene = jugsOf(none);
    expect(lineOf(scene, { holds: { a: 1, b: 4, c: 4 } })).toEqual([1, 4, 4]);
    for (const holds of [{ a: 10, b: 0, c: 0 }, { a: 1 }, { a: "1", b: 0, c: 0 }, null, 3]) {
      expect(lineOf(scene, { holds } as never)).toEqual([9, 0, 0]);
    }
    expect(lineOf(scene, null as never)).toEqual([9, 0, 0]);
    const two = jugsOf(ways);
    expect(laidOf(two, { laid: ["two", "one"] })).toEqual(["two", "one"]);
    expect(laidOf(two, { laid: ["three"] })).toEqual([]);
    expect(laidOf(two, null as never)).toEqual([]);
    expect(laidOf(scene, { laid: ["one"] })).toEqual([]);
  });

  test("meets an amount in any jug, or in the one named, and a told way at its last line", () => {
    const scene = read(key);
    const any = { holds: { small: 2, big: 8 } };
    expect(moves.meets(scene, any)).toBe(true);
    const big = read({ ...key, goal: { amount: { litres: 2, in: "big" } } });
    expect(moves.meets(big, any)).toBe(false);
    expect(
      proofJson(prove(moves, { ...key, goal: { amount: { litres: 2, in: "big" } } }, "0")),
    ).toMatchObject({ key: 4 });
    const followed = { ...key, goal: { after: { moves: told, of: "big" } } };
    const after = read(followed);
    expect(moves.meets(after, play(after, moves.start(after), ...told))).toBe(true);
    expect(proofJson(prove(moves, followed, "0"))).toEqual({
      ...{ key: 5, asks: "value", witness: { holds: { small: 0, big: 5 } } },
    });
    const bare = read(without(key, "goal"));
    expect([moves.hasGoal(bare), moves.meets(bare, any)]).toEqual([false, false]);
  });
});

describe("the road", () => {
  const { road } = roadOf(key84);

  test("moves both every minute, and closes the gap until they meet", () => {
    expect([0, 1, 2, 7].map((minute) => gapAt(road, minute))).toEqual([84, 72, 60, 0]);
    expect(placeAt(road.movers[1], 7)).toBe(49);
    expect([metAt(road, 6), metAt(road, 7)]).toEqual([false, true]);
    expect(run(road, 0, 7)).toBe(7);
    expect(run(road, 0, 8)).toBe("met");
  });

  test("keeps a late mover in its place, and counts a shared start as no meeting", () => {
    const late = roadOf({
      ...key84,
      road: {
        length: 640,
        movers: [mover("boy", 0, 60, "right"), mover("bike", 0, 100, "right", { waits: 4 })],
      },
    }).road;
    expect([0, 4, 5, 10].map((minute) => gapAt(late, minute))).toEqual([0, 240, 200, 0]);
    expect(metAt(late, 0)).toBe(false);
    expect(run(late, 0, 10)).toBe(10);
  });

  test("is ten kilometres long at most, and a car goes a kilometre of it a minute", () => {
    const far = {
      ...key84,
      road: {
        length: 9600,
        movers: [mover("car", 0, 1000, "right"), mover("bike", 9600, 200, "left")],
      },
      goal: { meet: true },
    };
    expect(metAt(roadOf(far).road, 8)).toBe(true);
    const refused = (length: number, speed: number) =>
      errorsOf({
        ...far,
        road: { length, movers: [mover("car", 0, speed, "right"), far.road.movers[1]] },
      }).map((e) => e.path);
    expect(refused(10_000, 1001)).toContain("/road/movers/0/speed");
    expect(refused(10_001, 1000)).toContain("/road/length");
  });

  test("ends at the road's end and at an hour", () => {
    const short: Road = { ...road, movers: [road.movers[0], { ...road.movers[1], goes: "right" }] };
    expect(run(short, 0, 1)).toBe("road-ends");
    const slow = roadOf({
      road: { length: 1000, movers: [mover("a", 0, 1, "right"), mover("b", 0, 2, "right")] },
      moves: ["minute"],
    });
    const hour = play(slow, moves.start(slow), { minute: 60 });
    expect(refusal(slow, hour, { minute: 1 })).toBe("too-long");
    expect(moves.moves(slow, hour)).toEqual([]);
  });

  test("runs a minute a move or several, and refuses what is no minute", () => {
    const scene = roadOf(key84);
    const start = moves.start(scene);
    expect(moves.moves(scene, start)).toEqual([{ minute: 1 }]);
    expect(play(scene, start, { minute: 3 }, { minute: 1 })).toEqual({ minute: 4 });
    for (const minute of [0, -1, 1.5, "1"]) {
      expect(refusal(scene, start, { minute })).toBe("not-a-move");
    }
    const look = roadOf(without(key84, "moves", "goal"));
    expect(refusal(look, start, { minute: 1 })).toBe("op-not-in-scene");
    expect(moves.meets(look, { minute: 7 })).toBe(false);
    for (const minute of [8, -1, 1.5, "1", null]) {
      expect(minuteOf(scene, { minute } as never)).toBe(0);
    }
    expect(minuteOf(scene, null as never)).toBe(0);
  });

  test("asks how far apart they are with no search, met at that minute alone", () => {
    const scene = roadOf({ ...key84, goal: { apart: { at: 2 } } });
    expect([1, 2, 3].map((minute) => moves.meets(scene, { minute }))).toEqual([false, true, false]);
  });

  test("takes a guess of a riddle's row, moved by another tap and let go by the same", () => {
    const scene = roadOf(riddle);
    const start = moves.start(scene);
    expect(start).toEqual({ chosen: null });
    expect(moves.moves(scene, start)).toEqual([4, 6, 12, 90].map((choose) => ({ choose })));
    expect(play(scene, start, { choose: 6 })).toEqual({ chosen: 6 });
    expect(play(scene, start, { choose: 6 }, { choose: 4 })).toEqual({ chosen: 4 });
    expect(play(scene, start, { choose: 6 }, { choose: 6 })).toEqual({ chosen: null });
    expect(refusal(scene, start, { choose: 5 })).toBe("no-number");
    expect(refusal(scene, start, { choose: "6" })).toBe("not-a-move");
    expect(refusal(scene, start, { minute: 1 })).toBe("op-not-in-scene");
    expect(refusal(roadOf(key84), { minute: 0 }, { choose: 6 })).toBe("op-not-in-scene");
    expect(moves.hasGoal(scene) || moves.meets(scene, { chosen: 4 })).toBe(false);
    expect(chosenOf(scene, { chosen: 5 })).toBeNull();
    expect(chosenOf(scene, null as never)).toBeNull();
    expect(chosenOf(roadOf(key84), { chosen: 6 })).toBeNull();
  });
});

describe("the parts", () => {
  test("of jugs are the tap, each jug with its number, the sink and the log's lines", () => {
    const scene = read({ ...key, log: 1 });
    expect(columns(scene)).toEqual(["small", "big"]);
    expect(parts(scene).map((p) => p.id)).toEqual([
      ...["tap", "jug-small", "level-small", "jug-big", "level-big", "sink", "log"],
      ...["log.0", "log.0.small", "log.0.big", "log.1", "log.1.small", "log.1.big"],
    ]);
    expect(parts(read({ ...none, log: 1 })).map((p) => p.id)).not.toContain("tap");
  });

  test("of two ways are each way with its lines, the shorter as long as the longer", () => {
    const ids = parts(read(ways)).map((p) => p.id);
    expect(ids.slice(-10)).toEqual([
      ...["way-one", "way-one.0", "way-one.1", "way-one.2", "way-one.3"],
      ...["way-two", "way-two.0", "way-two.1", "way-two.2", "way-two.3"],
    ]);
    expect(ids).not.toContain("log");
  });

  test("of a road are the two, the gap, the button and the log's lines", () => {
    const ids = parts(read({ ...key84, log: 1 })).map((p) => p.id);
    expect(ids).toEqual([
      ...["mover-dog", "mover-cat", "gap", "minute", "log"],
      ...["log.0", "log.0.dog", "log.0.cat", "log.0.gap"],
      ...["log.1", "log.1.dog", "log.1.cat", "log.1.gap"],
    ]);
    expect(wayLines(read(key84))).toBe(0);
  });

  test("of a riddle's road are the numbers of its row in place of the button and the log", () => {
    expect(parts(read(riddle)).map((p) => p.id)).toEqual([
      ...["mover-dog", "mover-cat", "gap", "number-4", "number-6", "number-12", "number-90"],
    ]);
  });

  test("leave out the numbers a step hides: of a jug, of a line, of the gap", () => {
    const scene = read({ ...key, log: 2 });
    const ids = parts(scene, ["level-big", "log.1", "log.2.big", "jug-small"]).map((p) => p.id);
    expect(ids).toEqual([
      ...["tap", "jug-small", "level-small", "jug-big", "sink", "log"],
      ...["log.0", "log.0.small", "log.0.big", "log.1", "log.2", "log.2.small"],
    ]);
    expect(parts(read(key84), ["gap"]).map((p) => p.id)).not.toContain("gap");
  });
});

describe("the sign of a jug", () => {
  const signs = (...jugs: readonly [number, string | null][]): string[] => {
    const all = jugs.map(([capacity, label], i) => ({
      id: "abc"[i] ?? "",
      capacity,
      holds: 0,
      label,
    }));
    return all.map((each) => signOf(all, each));
  };

  test("is its label of a letter or two, else its litres", () => {
    expect(signs([3, null], [8, "B"], [5, "Большой"])).toEqual(["3", "B", "5"]);
  });

  test("is the first letters of its label that begin no other's, where the litres are another's too", () => {
    expect(signs([20, "Большая"], [20, "Вторая"], [19, "Меньшая"])).toEqual(["Б", "В", "19"]);
    expect(signs([20, "Синий"], [20, "Серый"])).toEqual(["Си", "Се"]);
    expect(signs([20, "Синий"], [20, null])).toEqual(["С", "20"]);
    expect(signs([20, "Синий"], [20, "Синий"])).toEqual(["20", "20"]);
  });
});

describe("the limits", () => {
  test("hold the largest scenes of three jugs, within half the work", { timeout: 60_000 }, () => {
    for (const holds of [0, 7]) {
      const jugs = [jug("a", 20, { holds, label: "A" }), jug("b", 20), jug("c", 19)];
      const graph = stateGraph(moves, { ...key, jugs, goal: { amount: { litres: 18 } } }, "0");
      expect(graph.ok && graph.graph.nodes.length).toBeGreaterThan(2_000);
      expect(graph.ok && graph.graph.nodes.length).toBeLessThan(limit / 2);
      expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
    }
  });
});

describe("the schema", () => {
  test("is the file kinds/moves/moves.schema.json", async () => {
    const text = `${JSON.stringify(movesSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./moves.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(movesSchema().$id).toBe(schemaId(version));
    expect(conventions(movesSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const asked = (list: readonly unknown[], of = "big") => ({
    ...key,
    goal: { after: { moves: list, of } },
  });
  const [dog, cat] = key84.road.movers;

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some that
  // the schema takes, for what a schema cannot say, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of jugs", key, true, true],
    ["jugs to look at", { jugs: key.jugs }, true, true],
    ["three jugs with no tap", none, true, true],
    ["moves told", asked(told), true, true],
    ["two ways", ways, true, true],
    ["the key of a road", key84, true, true],
    ["a road to look at", { road: key84.road }, true, true],
    ["how far apart", { ...key84, goal: { apart: { at: 2 } } }, true, true],
    ["how far apart with no minute", { road: key84.road, goal: { apart: { at: 2 } } }, true, true],
    ["no mode", { moves: ["pour"] }, false, false],
    ["both modes", { ...key, road: key84.road }, false, false],
    ["one jug", { ...key, jugs: [jug("a", 1)] }, false, false],
    ["a jug of nothing", { ...key, jugs: [jug("a", 0), jug("b", 1)] }, false, false],
    ["a long name", { jugs: [jug("a", 1, { label: "a long name" }), jug("b", 1)] }, false, false],
    ["a tap that is a word", { ...key, tap: "yes" }, false, false],
    ["fill with no tap", without(key, "tap"), false, false],
    ["empty with the tap false", { ...key, tap: false, moves: ["empty", "pour"] }, false, false],
    ["pour with no tap", { ...key, tap: false, moves: ["pour"] }, true, true],
    ["an amount with no moves", without(key, "moves"), false, false],
    ["a meeting with no minute", { road: key84.road, goal: { meet: true } }, false, false],
    ["minutes on jugs", { ...key, moves: ["minute"] }, false, false],
    ["water on a road", { ...key84, moves: ["pour"] }, false, false],
    ["a meeting of jugs", { ...key, goal: { meet: true } }, false, false],
    ["an amount on a road", { ...key84, goal: { amount: { litres: 2 } } }, false, false],
    ["a tap by a road", { ...key84, tap: true }, false, false],
    ["two goals", { ...key, goal: { ...key.goal, ...asked(told).goal } }, false, false],
    ["no goal named", { ...key, goal: {} }, false, false],
    ["two ways beside moves", { ...ways, moves: every }, false, false],
    ["two ways beside a goal", { ...ways, goal: asked(told).goal }, false, false],
    ["two ways beside a log", { ...ways, log: 4 }, false, false],
    ["one way", { ...ways, ways: ways.ways.slice(1) }, false, false],
    ["a told move of two kinds", asked([{ fill: "big", empty: "big" }]), false, false],
    ["thirteen moves told", asked(Array(13).fill({ fill: "big" })), false, false],
    ["a log of 13", { ...key, log: 13 }, false, false],
    ["a riddle's row", riddle, true, true],
    ["a road in kilometres", { ...key84, road: { ...key84.road, unit: "km" } }, true, true],
    ["a riddle's row beside the minutes", { ...riddle, moves: ["minute"] }, false, false],
    ["a riddle's row beside a log", { ...riddle, log: 3 }, false, false],
    ["a riddle's row beside a goal", { ...riddle, goal: { apart: { at: 2 } } }, false, false],
    ["a riddle's row on jugs", { ...without(key, "goal"), box: [4, 6] }, false, false],
    ["a riddle's row of one number", { ...riddle, box: [4] }, false, false],
    ["a number twice in a riddle's row", { ...riddle, box: [4, 4] }, false, false],
    ["one mover", { road: { length: 9, movers: [dog] } }, false, false],
    [
      "a mover named as the gap",
      roadWith(mover("gap", 0, 7, "right"), cat as object),
      false,
      false,
    ],
    [
      "a picture that goes nowhere",
      roadWith({ ...dog, picture: "tree" }, cat as object),
      false,
      false,
    ],
    ["two jugs of one ID", { ...key, jugs: [jug("a", 1), jug("a", 2)] }, true, false],
    ["a jug that holds too much", { jugs: [jug("a", 1, { holds: 2 }), jug("b", 1)] }, true, false],
    ["a told move that moves no water", asked([{ empty: "big" }]), true, false],
    ["a jug asked the scene has not", asked(told, "jar"), true, false],
    ["a mover off the road", roadWith({ ...dog, at: 90 }, cat as object), true, false],
    ["a minute past the meeting", { ...key84, goal: { apart: { at: 9 } } }, true, false],
    ["two ways on three jugs", { ...ways, jugs: [...key.jugs, jug("cup", 1)] }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, inSchema, inKind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(inSchema);
    expect(moves.read(scene).ok).toBe(inKind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    for (const input of [key, none, ways, key84, riddle]) {
      const scene = read(input);
      expect(stateValid(moves.start(scene))).toBe(true);
      for (const move of moves.moves(scene, moves.start(scene))) {
        expect(moveValid(move), JSON.stringify(move)).toBe(true);
        expect(stateValid(play(scene, moves.start(scene), move))).toBe(true);
      }
    }
    expect(stateValid({ holds: { a: 21, b: 0 } })).toBe(false);
    expect(stateValid({ minute: 61 })).toBe(false);
    for (const move of [
      { minute: 0 },
      { minute: 61 },
      { fill: "big", empty: "big" },
      { pour: { from: "a" } },
      { choose: 10001 },
      { choose: 6, minute: 1 },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect([keyValid(6), keyValid("unreachable"), keyValid(-1)]).toEqual([true, true, false]);
  });

  test("lays every picture a mover may be", () => {
    const { picture } = schema.properties.road.properties.movers.items.properties;
    expect(picture.enum).toEqual([...movers]);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});

test("the handles name an ID and count minutes as the kind's schema does", () => {
  const props = (name: string): Record<string, unknown> =>
    handles.handles.find((h) => h.name === name)?.inputSchema.properties ?? {};
  const { pattern, maxLength } = schema.$defs.id;
  for (const [name, args] of Object.entries({
    fill: ["jug"],
    empty: ["jug"],
    pour: ["from", "to"],
    lay: ["way"],
  })) {
    for (const arg of args) expect(props(name)[arg], name).toMatchObject({ pattern, maxLength });
  }
  const minutes = schema.$defs.move.oneOf.find((m) => m.properties?.minute !== undefined);
  expect(props("minute").minutes).toMatchObject({
    minimum: minutes?.properties?.minute?.minimum,
    maximum: minutes?.properties?.minute?.maximum,
  });
  const { minimum, maximum } = schema.properties.box.items;
  expect(props("choose").number).toMatchObject({ minimum, maximum });
  // A move of a river counts a sort's riders as the state does, and one of things as many as a row.
  const { cross } = schema.$defs.aboard.properties;
  const { minimum: least, maximum: most } = cross.additionalProperties;
  expect(props("cross").riders).toMatchObject({
    propertyNames: { pattern, maxLength },
    additionalProperties: { minimum: least, maximum: most },
  });
  const { up, down } = schema.$defs.turned.properties.turn.properties;
  for (const [name, side] of Object.entries({ up, down })) {
    expect(props("turn")[name], name).toMatchObject({
      minimum: side.minimum,
      maximum: side.maximum,
    });
  }
});
