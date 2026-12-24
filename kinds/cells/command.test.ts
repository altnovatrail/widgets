// A strip of commands, whose figure faces a way and turns: where it stands and faces at each place,
// that a turn keeps its cell, its two forms kept apart by the reading and by the schema alike, the
// goals of what it faces at its end and of so many commands done, the options' strips of one cell
// facing one way, and the states the steps of the lesson of paths of grade 3 ask for, each meeting its
// step's goal and each wrong one not.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./sheet.ts";
import { cellsGone, nextToward, type StripOptions, stripWalk, turnedBy } from "./strip.ts";

const at = { version: 0, seed: "0" };
const robot = { picture: "robot" };

/** A board of 3 by 3, a cup on A1, a rock on C3 and a wall between B1 and C1. */
const board = {
  rows: 3,
  cols: 3,
  walls: [["B1", "C1"]],
  things: { cup: { picture: "cup" }, rock: { picture: "rock", blocks: true } },
  holds: { A1: "cup", C3: "rock" },
};
const scene = (strip: unknown, goal?: unknown) => ({
  sheet: board,
  view: "flat",
  operations: { strip },
  ...(goal === undefined ? {} : { goal }),
});
const program = (from: string, faces: string, arrows: unknown) => ({
  from,
  faces,
  arrows,
  figure: robot,
});

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}
const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};
const optionsOf = (s: Scene) => s.operations[0]?.options as StripOptions;
const reason = (s: Scene, state: State) => {
  const played = cells.play(s, state, { strip: {} } as Move, at);
  return played.ok ? undefined : played.reason;
};

const schema = JSON.parse(readFileSync(new URL("cells.schema.json", import.meta.url), "utf8"));
const valid = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);

describe("the way a figure faces", () => {
  test("goes round a quarter by a turn and stays by a step", () => {
    const right = ["up", "right", "down", "left"] as const;
    right.forEach((way, i) => {
      expect(turnedBy(way, "turn-right")).toBe(right[(i + 1) % 4]);
      expect(turnedBy(way, "turn-left")).toBe(right[(i + 3) % 4]);
      expect(turnedBy(way, "step")).toBe(way);
    });
  });

  test("follows from the place on the strip, a turn's cell the one it turns on", () => {
    const options = optionsOf(read(scene(program("C2", "up", ["step", "turn-left", "step"]))));
    expect(options.way).toEqual([7, 4, 4, 3]);
    expect(options.faces).toEqual(["up", "up", "left", "left"]);
    expect(cellsGone(options.way)).toEqual([7, 4, 3]);
    expect(nextToward(options)).toBeUndefined();
  });

  test("leads the step to what stops it, and says the side it stops at", () => {
    const from = (cell: string, faces: string, arrows: string[]) =>
      optionsOf(read(scene(program(cell, faces, arrows))));
    const wall = from("B2", "up", ["turn-left", "step", "turn-left", "step", "step"]);
    expect([wall.blocked, nextToward(wall)]).toEqual(["wall", "down"]);
    expect(from("C2", "right", ["step"]).blocked).toBe("stone");
    const off = from("A2", "up", ["step"]);
    expect([off.blocked, nextToward(off)]).toEqual(["off-sheet", "up"]);
  });

  test("is taken from the start again on a strip filled, and none is refused or done past its end", () => {
    const s = read(
      scene({ ...program("C2", "up", [null, "step"]), box: ["turn-left", "turn-right"] }),
    );
    expect(optionsOf(s).faces).toEqual(["up"]);
    const start = cells.start(s);
    expect(reason(s, start)).toBe("empty");
    const filled = { ...start, strip_filled: { 1: "turn-left" } } as State;
    expect(stripWalk(s.sheet, optionsOf(s), filled)).toMatchObject({
      way: [7, 7, 6],
      faces: ["up", "left", "left"],
    });
    expect(reason(s, { ...filled, strip_at: 2 })).toBe("done");
  });
});

describe("the two forms of a strip", () => {
  test.each([
    ["a side of the page on a strip of commands", program("C2", "up", ["step", "right"])],
    ["a side of the page in its frame", program("C2", "up", [{ repeat: 2, arrows: ["up"] }])],
    [
      "a side of the page in its box",
      { ...program("C2", "up", [null]), box: ["turn-left", "left"] },
    ],
    ["a command on a strip that faces no way", { from: "C2", arrows: ["up", "step"] }],
    ["a command in its frame", { from: "C2", arrows: [{ repeat: 2, arrows: ["turn-left"] }] }],
    ["a command in its box", { from: "C2", arrows: [null], box: ["turn-left"] }],
    ["a way with no figure", { from: "C2", faces: "up", arrows: ["step"] }],
    ["a way that is none", program("C2", "back", ["step"])],
  ])("never mix: %s is refused by the reading and by the schema", (_what, strip) => {
    expect(errors(scene(strip)).length).toBeGreaterThan(0);
    expect(valid(scene(strip))).toBe(false);
  });

  test("stand each alone", () => {
    for (const strip of [
      program("C2", "up", ["step", { repeat: 2, arrows: ["turn-left"] }]),
      { ...program("C2", "up", [null, "step"]), box: ["turn-left", "step"] },
      { from: "C2", arrows: ["up", { repeat: 2, arrows: ["left"] }] },
    ]) {
      expect(errors(scene(strip))).toEqual([]);
      expect(valid(scene(strip)), JSON.stringify(valid.errors)).toBe(true);
    }
  });
});

describe("the goal of what a figure faces", () => {
  const faces = (strip: unknown) => scene(strip, { strip_faces: {} });
  const key = (strip: unknown) => proofJson(prove(cells, faces(strip), "0"));

  test("is the thing on the next cell the way it faces, a rock too, met once every command is done", () => {
    expect(key(program("C1", "up", ["turn-right", "step"]))).toMatchObject({
      key: ["thing-rock"],
      witness: { at: "C2", way: ["C1"], faces: "right", ahead: "C3" },
    });
    const s = read(faces(program("B2", "up", ["step", "turn-left"])));
    expect(cells.meets(s, cells.start(s))).toBe(false);
    expect(cells.meets(s, { ...cells.start(s), strip_at: 2 })).toBe(true);
    const shown = read(faces({ ...program("B2", "up", ["step", "turn-left"]), shown: true }));
    expect(cells.meets(shown, { ...cells.start(shown), strip_at: 2 })).toBe(false);
  });

  test("is the first thing straight ahead, over free cells, and never the one it stands on", () => {
    // On C1 facing up it looks over B1 to the cup; on A1 itself the cup is under it.
    const open = { ...board, walls: [] };
    const from = (cell: string, faces: string) => ({
      ...scene(program(cell, faces, ["turn-left"]), { strip_faces: {} }),
      sheet: open,
    });
    expect(proofJson(prove(cells, from("C1", "right"), "0"))).toMatchObject({
      key: ["thing-cup"],
      witness: { at: "C1", faces: "up", ahead: "A1" },
    });
    expect(errors(from("A1", "down")).map((e) => e.path)).toEqual(["/goal/strip_faces"]);
    // A wall two cells away stops the look as one beside it does, and so does a hole.
    const walled = { ...from("C1", "right"), sheet: { ...open, walls: [["A1", "B1"]] } };
    const holed = { ...from("C1", "right"), sheet: { ...open, holes: ["B1"] } };
    for (const refused of [walled, holed]) {
      expect(errors(refused).map((e) => e.path)).toEqual(["/goal/strip_faces"]);
    }
  });

  test.each([
    ["no thing ahead", program("C2", "up", ["step"])],
    ["the sheet's side ahead", program("B2", "up", ["step"])],
    ["a wall before it", program("B2", "left", ["step", "turn-left"])],
    ["a program it cannot do", program("A2", "up", ["step"])],
    ["a strip with a command to write", { ...program("C2", "up", [null]), box: ["step"] }],
    ["a strip that faces no way", { from: "C2", figure: robot, arrows: ["up"] }],
  ])("refuses the scene with %s", (_what, strip) => {
    expect(errors(faces(strip)).map((e) => e.path)).toEqual(["/goal/strip_faces"]);
  });

  test("asks a strip, and takes no parameter", () => {
    const none = { sheet: board, view: "flat", operations: {}, goal: { strip_faces: {} } };
    expect(errors(none)).toEqual([
      {
        path: "/goal/strip_faces",
        message: "the scene allows no operation strip, so no figure moves",
      },
    ]);
    const more = scene(program("B2", "up", ["step"]), { strip_faces: { thing: "cup" } });
    expect(errors(more).map((e) => e.path)).toEqual(["/goal/strip_faces/thing"]);
    // A strip that fails refuses the scene with its own errors alone.
    const bad = faces(program("Z9", "up", ["step"]));
    expect(errors(bad).every((e) => e.path.startsWith("/operations/strip"))).toBe(true);
  });
});

describe("the goal of so many commands done", () => {
  const done = (arrows: unknown, strip: unknown = program("B2", "up", ["step", "turn-left"])) =>
    scene(strip, { strip_done: { arrows } });

  test("is met at that place on the strip and at no other, and asks that many moves", () => {
    const s = read(done(1));
    const at_ = (n: number) => cells.meets(s, { ...cells.start(s), strip_at: n });
    expect([0, 1, 2].map(at_)).toEqual([false, true, false]);
    expect(proofJson(prove(cells, done(2), "0"))).toMatchObject({ key: 2 });
    expect(valid(done(2))).toBe(true);
    // The arrows of the page are counted alike.
    expect(errors(done(2, { from: "C2", arrows: [{ repeat: 2, arrows: ["up"] }] }))).toEqual([]);
  });

  test("refuses more than the figure can do, a strip no move does, and no strip", () => {
    const paths = (input: unknown) => errors(input).map((e) => e.path);
    expect(paths(done(3))).toEqual(["/goal/strip_done/arrows"]);
    // The rock on C3 stops the second step.
    expect(errors(done(2, program("C1", "right", ["step", "step"])))).toEqual([
      {
        path: "/goal/strip_done/arrows",
        message: "2 arrows done, and the figure can do 1 of the strip",
      },
    ]);
    expect(paths(done(0))).toEqual(["/goal/strip_done/arrows"]);
    expect(valid(done(0))).toBe(false);
    expect(paths(done(1, { ...program("B2", "up", ["step"]), shown: true }))).toEqual([
      "/goal/strip_done",
    ]);
    expect(paths(done(1, { ...program("B2", "up", [null]), box: ["step"] }))).toEqual([
      "/goal/strip_done",
    ]);
    const none = {
      sheet: board,
      view: "flat",
      operations: {},
      goal: { strip_done: { arrows: 1 } },
    };
    expect(paths(none)).toEqual(["/goal/strip_done"]);
    // A strip that fails refuses the scene with its own errors alone.
    const bad = errors(done(1, program("Z9", "up", ["step"])));
    expect(bad.every((e) => e.path.startsWith("/operations/strip"))).toBe(true);
  });
});

describe("the steps of the lesson of paths of grade 3", () => {
  const key = JSON.parse(
    readFileSync(new URL("./vectors/paths-3-key.json", import.meta.url), "utf8"),
  ).scene;
  const places = [0, 1, 2, 3, 4, 5, 6, 7];

  test.each([
    ["the first run of the frame", 3, "B4", "right"],
    ["the second", 6, "C5", "down"],
  ])(
    "%s ends at its place alone, every other place a wrong state",
    (_what, arrows, cell, faces) => {
      const step = read({ ...key, goal: { strip_done: { arrows } } });
      const met = places.filter((n) => cells.meets(step, { ...cells.start(step), strip_at: n }));
      expect(met).toEqual([arrows]);
      const options = optionsOf(step);
      expect(options.way[arrows]).toBe((cell.charCodeAt(0) - 65) * 5 + Number(cell[1]) - 1);
      expect(options.faces?.[arrows]).toBe(faces);
    },
  );

  test("the next step after the first run leads right, not up the page", () => {
    const { way } = optionsOf(read(key));
    // B5 beside B4; A4 is up the page, where a reader who forgets the turn steps.
    expect([way[3], way[4]]).toEqual([8, 9]);
  });

  test("the wrong things lie where the lesson says each mistake ends", () => {
    const ends = (arrows: unknown) => {
      const scene = read({
        ...key,
        goal: undefined,
        operations: { strip: { ...key.operations.strip, arrows } },
      });
      const { way } = optionsOf(scene);
      return scene.sheet.holds?.get(way[way.length - 1] as number);
    };
    const run = (turn: string) => ["step", turn, "step"];
    expect(ends([{ repeat: 2, arrows: run("turn-right") }])).toBe("cup");
    expect(ends([{ repeat: 3, arrows: run("turn-right") }, "step"])).toBe("umbrella");
    expect(ends([{ repeat: 2, arrows: run("turn-left") }, "step"])).toBe("book");
  });
});

test("options' strips from one cell face one way, and from two cells each its own", () => {
  const two = (from: readonly [string, string], faces: readonly [string, string]) => ({
    sheet: board,
    view: "flat",
    operations: {},
    options: from.map((cell, i) => ({
      id: `o${i}`,
      operations: {
        strip: program(cell, faces[i] as string, i === 0 ? ["step", "step"] : ["step"]),
      },
    })),
    goal: { strip_to: { thing: "cup" } },
  });
  expect(errors(two(["B2", "B2"], ["up", "left"])).map((e) => e.path)).toContain(
    "/options/1/operations/strip/faces",
  );
  const apart = errors(two(["B2", "A2"], ["up", "left"])).map((e) => e.path);
  expect(apart.filter((path) => path.endsWith("/faces"))).toEqual([]);
});

test("a program has a state for each place on it and no more, the frame's commands as often as it repeats them", () => {
  const long = scene(
    program("B2", "up", [{ repeat: 9, arrows: ["turn-left", "turn-left"] }, "turn-right"]),
    { strip_faces: {} },
  );
  // It ends on B2 facing left, before the cup.
  const sheet = { ...board, holds: { B1: "cup", C3: "rock" } };
  const graph = stateGraph(cells, { ...long, sheet }, "0");
  expect(graph.ok ? graph.graph.nodes.length : graph).toBe(20);
});
