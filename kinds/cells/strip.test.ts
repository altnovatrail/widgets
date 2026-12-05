// The strip of arrows a figure follows and the goal of where it lands, by the kind as the registry
// assembles it: what the scene vectors hold case by case, here rule by rule, with the errors of
// their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import { maxArrows, maxFramed, maxItems, maxRepeat, type StripOptions, strip } from "./strip.ts";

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

const proof = (input: unknown) => proofJson(prove(cells, input, "0"));

const play = (scene: Scene, state: State, move: unknown) => {
  const played = cells.play(scene, state, { strip: move } as Move, at);
  return played.ok ? played.state : played.reason;
};

/** A board of 3 by 3, a cat on C3, a hole on B2 and a wall between A3 and B3. */
const board = {
  rows: 3,
  cols: 3,
  holes: ["B2"],
  walls: [["A3", "B3"]],
  things: { cat: { picture: "cat" }, owl: { picture: "owl" } },
  holds: { C3: "cat", A2: "owl" },
};

const scene = (options: unknown, goal: unknown = { strip_end: {} }, sheet: unknown = board) => ({
  sheet,
  operations: { strip: options },
  ...(goal === null ? {} : { goal }),
});

const optionsOf = (s: Scene) => s.operations[0]?.options as StripOptions;

describe("the kind", () => {
  test("has the strip and the goal of where its figure lands in its registry, at the schema 3.8", () => {
    expect(registry.operations.map((op) => op.name)).toContain("strip");
    expect(registry.goals.map((goal) => goal.name)).toContain("strip_end");
    expect(registry.version).toBe("3.8");
  });
});

describe("the strip", () => {
  test("is read with its frames repeated, in the order the arrows are done", () => {
    const s = read(
      scene(
        {
          from: "C1",
          figure: { picture: "bee" },
          arrows: ["up", { repeat: 2, arrows: ["right", "down"] }],
        },
        null,
        { rows: 3, cols: 4 },
      ),
    );
    const options = optionsOf(s);
    expect(options.arrows).toEqual(["up", "right", "down", "right", "down"]);
    expect(options.items).toEqual(["up", { repeat: 2, arrows: ["right", "down"] }]);
    expect(options.figure).toEqual({ picture: "bee" });
    expect(options.way).toEqual([8, 4, 5, 9, 10]);
    expect(options.blocked).toBe("off-sheet");
  });

  test("does the next arrow on each move, up to its end, and keeps the place on the strip", () => {
    const s = read(scene({ from: "A1", arrows: ["down", "down", "right", "right"] }));
    let state = cells.start(s);
    expect(state).toEqual({ marks: {}, strip_at: 0 });
    for (const place of [1, 2, 3, 4]) {
      expect(cells.moves(s, state)).toEqual([{ strip: {} }]);
      expect(cells.meets(s, state)).toBe(false);
      state = play(s, state, {}) as State;
      expect(state.strip_at).toBe(place);
    }
    expect(cells.meets(s, state)).toBe(true);
    expect(cells.moves(s, state)).toEqual([]);
    expect(play(s, state, {})).toBe("done");
  });

  test("refuses an arrow off the sheet, onto a hole or across a wall, and the figure stays", () => {
    const refusal = (from: string, arrows: string[]) => {
      const s = read(scene({ from, arrows }, null));
      return play(s, { marks: {}, strip_at: 0 }, {});
    };
    expect(refusal("A1", ["up"])).toBe("off-sheet");
    expect(refusal("A1", ["left"])).toBe("off-sheet");
    expect(refusal("C3", ["right"])).toBe("off-sheet");
    expect(refusal("C3", ["down"])).toBe("off-sheet");
    expect(refusal("A2", ["down"])).toBe("hole");
    expect(refusal("A3", ["down"])).toBe("wall");
    expect(refusal("B3", ["up"])).toBe("wall");
    const s = read(scene({ from: "A3", arrows: ["down"] }, null));
    expect(cells.moves(s, cells.start(s))).toEqual([]);
  });

  test("refuses a move with a member, and a state whose place the rules never reach", () => {
    const s = read(scene({ from: "A1", arrows: ["right", "right", "down"] }, null));
    expect(play(s, { marks: {}, strip_at: 0 }, { arrow: 1 })).toBe("not-a-move");
    expect(play(s, { marks: {}, strip_at: 0 }, 1)).toBe("not-a-move");
    // The third arrow crosses the wall, so a place past the second is never reached.
    for (const place of [3, -1, 1.5, "1", null]) {
      expect(play(s, { marks: {}, strip_at: place }, {})).toBe("no-strip");
      expect(cells.moves(s, { marks: {}, strip_at: place })).toEqual([]);
    }
    expect(play(s, { marks: {} }, {})).toBe("no-strip");
  });

  test("has a graph of one state for each place its figure reaches", () => {
    const graph = stateGraph(cells, scene({ from: "C1", arrows: ["right", "right"] }), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(3);
    // The longest strip, every frame full and done the most times, back and forth on two cells.
    const frame = {
      repeat: maxRepeat,
      arrows: Array(maxFramed / 2)
        .fill(["right", "left"])
        .flat(),
    };
    const longest = stateGraph(
      cells,
      scene({ from: "A1", arrows: Array(maxItems).fill(frame) }, null, { rows: 1, cols: 2 }),
      "0",
    );
    expect(longest.ok && longest.graph.nodes.length).toBe(maxArrows + 1);
  });

  test("names what it cannot read", () => {
    const at = "/operations/strip";
    expect(errors(scene({ from: "B2", arrows: ["up"] }, null))).toEqual([
      { path: `${at}/from`, message: "a cell that is not a hole" },
    ]);
    expect(errors(scene({ from: "Z9", arrows: [] }, null))).toEqual([
      { path: `${at}/from`, message: expect.any(String) },
      { path: `${at}/arrows`, message: `an array of 1 to ${maxItems} items` },
    ]);
    expect(errors(scene({ arrows: ["up"] }, null))).toEqual([
      { path: at, message: 'the member "from" is missing' },
    ]);
    expect(
      errors(
        scene(
          {
            from: "A1",
            figure: { picture: "dragon", faces: "us" },
            arrows: [{ repeat: maxRepeat + 1, arrows: ["up"] }, { arrows: ["up"] }, 3],
            color: "red",
          },
          null,
        ),
      ),
    ).toEqual([
      { path: `${at}/color`, message: "no member of this name is allowed here" },
      { path: `${at}/figure/faces`, message: "no member of this name is allowed here" },
      { path: `${at}/figure/picture`, message: expect.any(String) },
      { path: `${at}/arrows/0/repeat`, message: `a whole number from 2 to ${maxRepeat}` },
      { path: `${at}/arrows/1`, message: 'the member "repeat" is missing' },
      { path: `${at}/arrows/2`, message: "one of up, left, right, down" },
    ]);
    expect(
      errors(
        scene(
          {
            from: "A1",
            figure: { picture: "dragon" },
            arrows: [
              { repeat: 2, arrows: Array(maxFramed + 1).fill("up") },
              { repeat: 2, arrows: ["up", "north"] },
            ],
          },
          null,
        ),
      ),
    ).toEqual([
      { path: `${at}/figure/picture`, message: expect.any(String) },
      { path: `${at}/arrows/0/arrows`, message: `an array of 1 to ${maxFramed} items` },
      { path: `${at}/arrows/1/arrows/1`, message: "one of up, left, right, down" },
    ]);
  });
});

describe("the goal of where the figure lands", () => {
  test("asks the thing on the cell after the last arrow, its witness the cells the figure leaves", () => {
    expect(proof(scene({ from: "A1", arrows: ["down", "down", "right", "right"] }))).toEqual({
      key: ["thing-cat"],
      asks: "parts",
      witness: { at: "C3", way: ["A1", "B1", "C1", "C2"] },
    });
  });

  test("may land on the thing it starts on, after a way back", () => {
    expect(proof(scene({ from: "A2", arrows: ["left", "right"] }))).toEqual({
      key: ["thing-owl"],
      asks: "parts",
      witness: { at: "A2", way: ["A2", "A1"] },
    });
  });

  test("refuses a strip the figure cannot do to its end, or one that lands on no thing", () => {
    const at = "/goal/strip_end";
    expect(errors(scene({ from: "C3", arrows: ["up", "up"] }))).toEqual([
      {
        path: at,
        message:
          "the arrow at item 2 of the strip leads the figure across a wall from B3, so it never lands",
      },
    ]);
    expect(errors(scene({ from: "A2", arrows: ["down"] }))).toEqual([
      {
        path: at,
        message:
          "the arrow at item 1 of the strip leads the figure onto a hole from A2, so it never lands",
      },
    ]);
    // Named as the author writes it: the frame's second arrow, done the third time round.
    const framed = { from: "C1", arrows: ["right", { repeat: 3, arrows: ["right", "up"] }] };
    expect(errors(scene(framed, { strip_end: {} }, { rows: 3, cols: 9 }))).toEqual([
      {
        path: at,
        message:
          "arrow 2 of the frame at item 2 of the strip, round 3, leads the figure off the sheet from A5, so it never lands",
      },
    ]);
    expect(errors(scene({ from: "A1", arrows: ["right", "right"] }))).toEqual([
      {
        path: at,
        message: "the figure lands on A3, which holds no thing, so the goal has no answer",
      },
    ]);
  });

  test("refuses a scene with no strip, a goal with a member, and adds nothing to a strip's errors", () => {
    expect(errors({ sheet: board, operations: {}, goal: { strip_end: {} } })).toEqual([
      {
        path: "/goal/strip_end",
        message: "the scene allows no operation strip, so no figure moves",
      },
    ]);
    expect(
      errors(
        scene(
          { from: "A1", arrows: ["down", "down", "right", "right"] },
          { strip_end: { to: "C3" } },
        ),
      ),
    ).toEqual([{ path: "/goal/strip_end/to", message: "no member of this name is allowed here" }]);
    expect(errors(scene({ from: "B2", arrows: ["up"] }))).toEqual([
      { path: "/operations/strip/from", message: "a cell that is not a hole" },
    ]);
  });

  test("is met nowhere but at the strip's end, with the tap or the paint beside it", () => {
    const s = read({
      sheet: board,
      operations: {
        paint: { color: "red" },
        choose: {},
        strip: { from: "A1", arrows: ["down", "down", "right", "right"] },
      },
      goal: { strip_end: {} },
    });
    expect(cells.meets(s, { marks: {}, chosen: "C3", strip_at: 3 })).toBe(false);
    expect(cells.meets(s, { marks: { A1: { color: "red" } }, chosen: null, strip_at: 4 })).toBe(
      true,
    );
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });

  test("takes a strip with frames and a figure, and refuses what the reading refuses by its form", () => {
    for (const options of [
      { from: "A1", arrows: ["down"] },
      {
        from: "A1",
        figure: { picture: "ladybird" },
        arrows: [{ repeat: 3, arrows: ["up", "right"] }, "right"],
      },
      { from: "A1", figure: { letter: "R" }, arrows: ["right"] },
    ]) {
      expect(sceneValid(scene(options)), JSON.stringify(options)).toBe(true);
    }
    for (const options of [
      { arrows: ["down"] },
      { from: "A1" },
      { from: "A1", arrows: [] },
      { from: "A1", arrows: Array(maxItems + 1).fill("up") },
      { from: "A1", arrows: ["north"] },
      { from: "A1", arrows: [{ repeat: 1, arrows: ["up"] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: [] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: [{ repeat: 2, arrows: ["up"] }] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: ["up"], color: "red" }] },
      { from: "A1", figure: { picture: "bee", faces: "us" }, arrows: ["up"] },
      { from: "A1", arrows: ["up"], color: "red" },
    ]) {
      expect(sceneValid(scene(options)), JSON.stringify(options)).toBe(false);
    }
    expect(sceneValid(scene({ from: "A1", arrows: ["up"] }, { strip_end: { to: "A1" } }))).toBe(
      false,
    );
  });

  test("takes the move and the place on the strip", () => {
    expect(moveValid({ strip: {} })).toBe(true);
    expect(moveValid({ strip: { arrow: 1 } })).toBe(false);
    expect(stateValid({ marks: {}, strip_at: 0 })).toBe(true);
    expect(stateValid({ marks: {}, strip_at: maxArrows })).toBe(true);
    expect(stateValid({ marks: {}, strip_at: -1 })).toBe(false);
    expect(stateValid({ marks: {}, strip_at: maxArrows + 1 })).toBe(false);
  });

  test("has the schema's parts of the operation as the operation gives them", () => {
    expect(schema.properties.operations.properties.strip).toEqual(strip.schema.options);
  });
});
