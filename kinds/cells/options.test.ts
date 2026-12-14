// A task's options, the rooms with doors, the stones, the thing a step reaches and the strip that
// lands on a thing, by the kind as the registry assembles it: what the scene vectors hold case by
// case, here rule by rule, with the schema held to the reading by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { chosenOption, isOptionId, optionPart, playOption } from "./options.ts";
import { registry } from "./registry.ts";
import { stepReachThing } from "./step.ts";
import { type StripToOptions, stripTo } from "./strip.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const rock = { picture: "rock", blocks: true };
const star = { picture: "sun" };

/** A row of 1 by 4: the star on A4, the rock on A2. */
const row = { rows: 1, cols: 4, things: { star, rock }, holds: { A4: "star", A2: "rock" } };

const strip = (from: string, arrows: string[]) => ({ strip: { from, arrows } });

describe("the kind", () => {
  test("has the goals of the thing a step reaches and of a strip that lands on a thing", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["step_reach_thing", "strip_to"]),
    );
  });
});

describe("options", () => {
  const scene = {
    sheet: { rows: 2, cols: 4, things: { star, rock }, holds: { A4: "star", B2: "rock" } },
    operations: {},
    options: [
      { id: "short", operations: strip("A1", ["right", "right"]) },
      { id: "long", operations: strip("A1", ["right", "right", "right"]) },
      { id: "rock", operations: strip("B1", ["right"]) },
    ],
    goal: { strip_to: { thing: "star" } },
  };

  test("take a tap on an option, and the one that lands on the thing is the key", () => {
    const s = read(scene);
    const start = cells.start(s);
    expect(start).toEqual({ marks: {}, option: null });
    expect(cells.moves(s, start)).toEqual([
      { option: "short" },
      { option: "long" },
      { option: "rock" },
    ]);
    const tap = (state: typeof start, id: unknown) => {
      const played = cells.play(s, state, { option: id } as Move, at);
      return played.ok ? played.state : played.reason;
    };
    const long = tap(start, "long") as typeof start;
    expect(cells.meets(s, long)).toBe(true);
    expect(tap(long, "long")).toEqual({ marks: {}, option: null });
    expect(cells.meets(s, tap(start, "short") as typeof start)).toBe(false);
    expect(tap(start, "far")).toBe("not-an-option");
    expect(tap(start, null)).toBe("not-a-move");
    expect(proofJson(prove(cells, scene, "0"))).toEqual({
      key: ["option-long"],
      asks: "parts",
      witness: {
        options: [
          { option: "short", fits: false, at: "A3", way: ["A1", "A2"] },
          { option: "long", fits: true, at: "A4", way: ["A1", "A2", "A3"] },
          { option: "rock", fits: false, at: "B1", way: [], stops: "stone" },
        ],
      },
    });
  });

  test("keep what each option sets, by its ID and the operation's name, as read", () => {
    const s = read(scene);
    expect([...(s.options?.sets.keys() ?? [])]).toEqual(["short", "long", "rock"]);
    expect([...(s.options?.sets.get("rock")?.keys() ?? [])]).toEqual(["strip"]);
    // The strip as the operation reads it: its start a cell's index, its arrows its items.
    expect(s.options?.sets.get("rock")?.get("strip")).toMatchObject({ from: 4, items: ["right"] });
    expect(s.options?.sets.get("long")?.get("strip")).toMatchObject({ from: 0 });
  });

  test("count a state's option that no option has as none, and meet nothing with no goal", () => {
    const s = read(scene);
    expect(cells.meets(s, { marks: {}, option: "far" })).toBe(false);
    const options = s.options ?? { ids: [], sets: new Map() };
    expect(chosenOption(options, { marks: {}, option: "far" })).toBeUndefined();
    expect(playOption(options, { marks: {}, option: "far" }, "short")).toEqual({
      ok: true,
      state: { marks: {}, option: "short" },
    });
    const open = read({ ...scene, goal: undefined });
    expect(cells.hasGoal(open)).toBe(false);
    expect(cells.meets(open, { marks: {}, option: "long" })).toBe(false);
    expect(cells.asks?.(open)).toEqual({ key: "fewest" });
  });

  test("have IDs in kebab-case, short, each once, and a part of their own", () => {
    expect(["a", "far-away", "e2"].every(isOptionId)).toBe(true);
    expect(["A", "far_away", "-a", "a-very-long-name"].some(isOptionId)).toBe(false);
    expect(optionPart("e")).toBe("option-e");
  });

  test("refuse a scene whose options are no list, or whose goal's errors tell the options apart", () => {
    expect(errors({ ...scene, options: {} })).toEqual([
      { path: "/options", message: "an array of 2 to 10 items" },
    ]);
    expect(errors({ ...scene, options: [...scene.options, "d"] })).toEqual([
      { path: "/options/3", message: "an object" },
    ]);
    // Where one option does not read, the other's goal error is its own, named with it.
    expect(
      errors({
        ...scene,
        options: [
          { id: "bad", operations: strip("Z9", ["right"]) },
          { id: "bare", operations: {} },
        ],
      }),
    ).toEqual([
      { path: "/options/0/operations/strip/from", message: "no cell Z9 on a sheet of 2 × 4" },
      {
        path: "/goal/strip_to",
        message: "with the option bare, the scene allows no operation strip, so no figure moves",
      },
    ]);
    // An unknown goal's error is every option's, named once.
    expect(errors({ ...scene, goal: { fly: {} } })).toEqual([
      { path: "/goal/fly", message: "no goal of the kind has this name" },
    ]);
  });
  test("take no tap where the scene says so, its goal and key unchanged, and refuse the member anywhere else", () => {
    const untapped = read({ ...scene, options_tap: false });
    const start = cells.start(untapped);
    expect(start).toEqual({ marks: {}, option: null });
    expect(cells.moves(untapped, start)).toEqual([]);
    expect(cells.play(untapped, start, { option: "long" } as Move, at)).toEqual({
      ok: false,
      reason: "no-tap",
    });
    expect(cells.asks?.(untapped)).toMatchObject({ key: "parts", parts: ["option-long"] });
    expect(errors({ ...scene, options_tap: true })).toEqual([
      { path: "/options_tap", message: "false, its one value: the options take no tap" },
    ]);
    expect(errors({ sheet: row, operations: strip("A1", ["right"]), options_tap: false })).toEqual([
      { path: "/options_tap", message: "options that take no tap, and the scene gives none" },
    ]);
  });
});

describe("rooms with doors", () => {
  const rooms = {
    rows: 2,
    cols: 2,
    doors: [
      ["A1", "A2"],
      ["A2", "B2"],
    ],
  };

  test("stand a wall on every side between two cells but a door", () => {
    const s = read({ sheet: rooms, operations: {} });
    expect([...s.sheet.walls].sort()).toEqual(["0|2", "2|3"]);
    const holed = read({ sheet: { ...rooms, cols: 3, holes: ["B3"] }, operations: {} });
    expect([...holed.sheet.walls].sort()).toEqual(["0|3", "1|2", "3|4"]);
  });

  test("refuse no door at all", () => {
    expect(errors({ sheet: { ...rooms, doors: [] }, operations: {} })).toEqual([
      { path: "/sheet/doors", message: "an array of at least 1 items" },
    ]);
  });
});

describe("stones", () => {
  test("are the cells that hold a thing that blocks", () => {
    const s = read({ sheet: row, operations: {} });
    expect([...(s.sheet.stones ?? [])]).toEqual([1]);
    expect(
      read({ sheet: { ...row, things: { star, rock: { picture: "rock" } } }, operations: {} }).sheet
        .stones,
    ).toBeUndefined();
  });

  test("put a piece a state puts on one nowhere", () => {
    const s = read({ sheet: row, operations: { step: { cell: "A1" } } });
    expect(cells.moves(s, { marks: {}, step_at: "A2" })).toEqual([]);
    expect(cells.play(s, { marks: {}, step_at: "A2" }, { step: { to: "A3" } }, at)).toEqual({
      ok: false,
      reason: "no-piece",
    });
  });

  test("are no end of a path, no cell it passes and no thing a strip lands on", () => {
    const path = { path: { from: "A1" } };
    for (const goal of ["path_to", "path_count"]) {
      expect(
        errors({ sheet: row, operations: path, goal: { [goal]: { cell: "A2", through: ["A2"] } } }),
      ).toEqual([
        { path: `/goal/${goal}/cell`, message: "a stone: no path ends on it" },
        { path: `/goal/${goal}/through/0`, message: "a stone: no path passes it" },
      ]);
    }
    expect(
      errors({
        sheet: row,
        operations: strip("A3", ["right"]),
        goal: { strip_to: { thing: "rock" } },
      }),
    ).toEqual([{ path: "/goal/strip_to/thing", message: "a stone: no figure lands on it" }]);
    // A cell beside the stone stays an end like any other.
    expect(errors({ sheet: row, operations: path, goal: { path_to: { cell: "A3" } } })).toEqual([]);
  });
});

describe("the thing a step reaches", () => {
  test("is the one thing on a cell the step reaches, its way the fewest steps", () => {
    const scene = {
      sheet: { ...row, holds: { A4: "star", A1: "rock" } },
      operations: { step: { cell: "A2" } },
      goal: { step_reach_thing: {} },
    };
    expect(proofJson(prove(cells, scene, "0"))).toEqual({
      key: ["thing-star"],
      asks: "parts",
      witness: { at: "A4", way: ["A2", "A3"] },
    });
    const s = read(scene);
    expect(cells.meets(s, { marks: {}, step_at: "A4" })).toBe(true);
    expect(cells.meets(s, { marks: {}, step_at: "A3" })).toBe(false);
    expect(cells.meets(s, { marks: {}, step_at: "A1" })).toBe(false);
  });

  test("leads the way to the nearest cell of a thing on two", () => {
    const scene = {
      sheet: { rows: 1, cols: 5, things: { star }, holds: { A1: "star", A4: "star" } },
      operations: { step: { cell: "A3" } },
      goal: { step_reach_thing: {} },
    };
    expect(proofJson(prove(cells, scene, "0"))).toMatchObject({
      key: ["thing-star"],
      witness: { at: "A4", way: ["A3"] },
    });
  });

  test("leaves out the thing on the cell the step starts on", () => {
    const scene = {
      sheet: {
        rows: 1,
        cols: 2,
        things: { star, moon: { picture: "moon" } },
        holds: { A1: "moon", A2: "star" },
      },
      operations: { step: { cell: "A1" } },
      goal: { step_reach_thing: {} },
    };
    expect(proofJson(prove(cells, scene, "0"))).toMatchObject({ key: ["thing-star"] });
  });

  test("names its errors alone where the step's own parameters fail", () => {
    expect(
      errors({ sheet: row, operations: { step: { cell: "Z9" } }, goal: { step_reach_thing: {} } }),
    ).toEqual([{ path: "/operations/step/cell", message: "no cell Z9 on a sheet of 1 × 4" }]);
    // Asked with nothing reached, as the kind never asks it, it asks the fewest and meets nothing.
    const s = read({ sheet: row, operations: { step: { cell: "A1" } } });
    expect(stepReachThing.asks?.(s.sheet, {})).toEqual({ key: "fewest" });
    expect(stepReachThing.meets(s.sheet, {}, { marks: {}, step_at: "A1" })).toBe(false);
  });
});

describe("a strip that lands on a thing", () => {
  test("is met where every arrow is done on the thing, and tells off the scene whether it fits", () => {
    const scene = {
      sheet: row,
      operations: strip("A3", ["right"]),
      goal: { strip_to: { thing: "star" } },
    };
    const s = read(scene);
    expect(cells.meets(s, { marks: {}, strip_at: 1 })).toBe(true);
    expect(cells.meets(s, { marks: {}, strip_at: 0 })).toBe(false);
    const goal = s.goal?.options as StripToOptions;
    expect(stripTo.fits?.(s.sheet, goal)).toEqual({
      fits: true,
      witness: { at: "A4", way: ["A3"] },
    });
    expect(stripTo.fits?.(s.sheet, { id: "star" })).toEqual({ fits: false, witness: {} });
    const elsewhere = read({ ...scene, operations: strip("A3", ["left"]) });
    expect(cells.meets(elsewhere, { marks: {}, strip_at: 1 })).toBe(false);
  });

  test("refuses a thing's ID that is no string", () => {
    expect(
      errors({ sheet: row, operations: strip("A3", ["right"]), goal: { strip_to: { thing: 1 } } }),
    ).toEqual([
      { path: "/goal/strip_to/thing", message: "the ID of a thing of the sheet's things" },
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });
  const keyValid = ajv.compile({ $ref: `${schema.$id}#/$defs/key` });
  const options = [
    { id: "a", operations: strip("A1", ["right"]) },
    { id: "b", operations: strip("A3", ["right"]) },
  ];
  const scene = { sheet: row, operations: {}, options, goal: { strip_to: { thing: "star" } } };

  test("takes options, doors and a thing that blocks, as the kind does", () => {
    expect(sceneValid(scene)).toBe(true);
    expect(errors(scene)).toEqual([]);
    const rooms = { rows: 1, cols: 2, doors: [["A1", "A2"]] };
    expect(sceneValid({ sheet: rooms, operations: {} })).toBe(true);
    expect(moveValid({ option: "a" })).toBe(true);
    expect(stateValid({ marks: {}, option: null })).toBe(true);
    expect(stateValid({ marks: {}, option: "a" })).toBe(true);
    expect(keyValid(["option-a"])).toBe(true);
  });

  test("refuses what the reading refuses by its form", () => {
    for (const bad of [
      { ...scene, options: [options[0]] },
      { ...scene, options: [{ ...options[0], id: "A" }, options[1]] },
      { ...scene, options: [{ ...options[0], also: 1 }, options[1]] },
      { ...scene, options: [{ id: "a" }, options[1]] },
      { ...scene, options: [{ id: "a", operations: { fly: {} } }, options[1]] },
      { ...scene, goal: { strip_to: {} } },
      { sheet: { rows: 1, cols: 2, walls: [["A1", "A2"]], doors: [["A1", "A2"]] }, operations: {} },
      { sheet: { rows: 1, cols: 2, doors: [] }, operations: {} },
      {
        sheet: { ...row, things: { star, rock: { picture: "rock", blocks: false } } },
        operations: {},
      },
    ]) {
      expect(sceneValid(bad), JSON.stringify(bad)).toBe(false);
      expect(errors(bad), JSON.stringify(bad)).not.toEqual([]);
    }
    expect(moveValid({ option: 1 })).toBe(false);
    expect(stateValid({ marks: {}, option: "A" })).toBe(false);
    expect(keyValid(["option-A"])).toBe(false);
  });
});
