// The strip of an option walked, and the scenes of the lesson of paths of grade 2 that need it and a
// bounded trail, by the kind as the registry assembles it: which option a state holds walked, the
// cell a strip stops before, the errors of the operation's reading and the scene's, the schema held
// to it by Ajv; the solver's answers at a state with an option walked; and the states the lesson's
// steps ask for, each meeting its step's goal and each wrong one not.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./sheet.ts";
import { optionWalked, stopsBefore, type WalkOption, walkOption } from "./walk.ts";

const at = { version: 0, seed: "0" };

const written = (file: string): Record<string, Json> =>
  JSON.parse(readFileSync(new URL(`./vectors/${file}.json`, import.meta.url), "utf8")).scene;

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const play = (scene: Scene, state: State, move: unknown) => {
  const played = cells.play(scene, state, move as Move, at);
  return played.ok ? played.state : played.reason;
};

const walk = (option: string): Move => ({ walk_option: { option } });

/** The operation's parameters as the kind bound them. */
const bound = (scene: Scene): WalkOption =>
  scene.operations.find(({ op }) => op === walkOption)?.options as WalkOption;

const fork = read(written("paths-2-fork"));

/** The fork with its options' strips replaced, on a sheet of two rooms and a wall. */
const asking = (arrows: readonly unknown[], more: Record<string, unknown> = {}) => ({
  sheet: {
    rows: 2,
    cols: 2,
    things: { pear: { picture: "pear" } },
    holds: { B2: "pear" },
    walls: [["A1", "B1"]],
  },
  view: "flat",
  operations: { walk_option: {} },
  options: [
    { id: "a", operations: { strip: { from: "A1", arrows, ...more } } },
    { id: "b", operations: { strip: { from: "A1", arrows: ["right", "down"] } } },
  ],
  goal: { strip_to: { thing: "pear" } },
});

describe("the walk of an option's strip", () => {
  test("keeps the option walked, another in its place, and nothing where the ID is no option's", () => {
    const start = cells.start(fork);
    expect(start).toEqual({ marks: {}, option_walked: null, option: null });
    expect(optionWalked(bound(fork), start)).toBeUndefined();
    const b = play(fork, play(fork, start, walk("a")) as State, walk("b")) as State;
    expect(b).toEqual({ marks: {}, option_walked: "b", option: null });
    expect(optionWalked(bound(fork), b)).toBe("b");
    expect(play(fork, b, walk("b"))).toBe(b);
    expect(optionWalked(bound(fork), { ...b, option_walked: "z" })).toBeUndefined();
    expect(play(fork, b, walk("z"))).toBe("not-an-option");
    for (const move of [{}, null, { option: 1 }, { option: "a", at: 1 }]) {
      expect(play(fork, b, { walk_option: move }), JSON.stringify(move)).toBe("not-a-move");
    }
  });

  test("tells the cell its figure stops before: a stone and the cell past a wall, none at its end", () => {
    const stops = (scene: Scene, id: string) => {
      const strip = bound(scene).strips.get(id);
      return strip === undefined ? "none" : stopsBefore(scene.sheet, strip);
    };
    // B stops on C3 before the rock on C4; A reaches D4.
    expect([stops(fork, "a"), stops(fork, "b")]).toEqual([undefined, 11]);
    expect(stops(read(asking(["down"])), "a")).toBe(2);
  });

  test("meets no goal and is no state of the graph: the solver answers as with none walked", () => {
    const start = cells.start(fork);
    const walked = play(fork, start, walk("a")) as State;
    expect(cells.meets(fork, walked)).toBe(false);
    expect(cells.meets(fork, play(fork, walked, { option: "b" }) as State)).toBe(false);
    expect(cells.meets(fork, play(fork, walked, { option: "a" }) as State)).toBe(true);
    const listed = stateGraph(cells, written("paths-2-fork"), "0");
    if (!listed.ok) throw new Error(listed.undecided);
    const { graph } = listed;
    expect(graph.at(walked)).toEqual(graph.at(start));
    expect(graph.nodes.some((node) => (node.state as State).option_walked === "a")).toBe(false);
  });

  test("is refused beside another operation, with no options, and on an option it cannot walk", () => {
    const path = "/operations/walk_option";
    expect(
      errors({ ...asking(["right"]), operations: { walk_option: {}, step: { cell: "B1" } } }),
    ).toContainEqual({
      path,
      message:
        "the scene allows step beside walk_option: the figure of the options' strips is the one walker, so nothing else is played",
    });
    const { options: _, ...bare } = asking(["right"]);
    expect(errors({ ...bare, goal: undefined })).toContainEqual({
      path,
      message: "the scene gives no options, so there is no strip to walk",
    });
    const [a, b] = asking(["right"]).options;
    const apart = { ...b, operations: { strip: { from: "B1", arrows: ["right"] } } };
    expect(errors({ ...asking(["right"]), options: [a, apart] })).toContainEqual({
      path,
      message:
        "the options' strips start from more than one cell: one figure walks them, so they start where it stands",
    });
    // The copies of a cut, which no figure walks.
    const cuts = written("cutting-key");
    const operations = { walk_option: {} };
    expect(errors({ ...cuts, operations })).toContainEqual({
      path,
      message:
        "the option a sets no strip alone with every arrow given, so there is no way to walk",
    });
    expect(errors({ ...asking(["right"]), operations: { walk_option: { at: 1 } } })).not.toEqual(
      [],
    );
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false });
  const schema = JSON.parse(
    readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"),
  ) as { $id: string };
  ajv.addSchema(schema);
  const move = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const state = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });

  test("the schema takes the moves the kind plays and the states it keeps", () => {
    expect(move(walk("b"))).toBe(true);
    expect([move({ walk_option: {} }), move(walk("B b"))]).toEqual([false, false]);
    expect(state(play(fork, cells.start(fork), walk("b")))).toBe(true);
    expect(state({ marks: {}, option_walked: 1 })).toBe(false);
  });
});

describe("the steps of the lesson of paths of grade 2", () => {
  const key = written("paths-2-key");
  /** The key's board with a step's own goal: the mouse on a cell. */
  const asked = (cell: string): Scene => read({ ...key, goal: { step_on: { cell } } });
  const walked = (scene: Scene, ...cells_: readonly string[]): State =>
    cells_.reduce((state, to) => play(scene, state, { step: { to } }) as State, cells.start(scene));
  const least = (cell: string) =>
    proofJson(prove(cells, { ...key, goal: { step_on: { cell } } }, "0"));

  test("the first: the frame's first run brings the mouse to D3, 3 steps from the scene's start", () => {
    const step = asked("D3");
    expect(least("D3")).toMatchObject({ key: 3 });
    expect(cells.meets(step, walked(step, "E2", "D2", "D3"))).toBe(true);
    // Not moved, the first arrow alone, up before right, a run half done, a run too many.
    for (const wrong of [[], ["E2"], ["D1"], ["E2", "D2"], ["E2", "D2", "D3", "C3"]]) {
      expect(cells.meets(step, walked(step, ...wrong)), wrong.join()).toBe(false);
    }
  });

  test("the second: the frame's three runs bring the mouse to B5, 7 steps from the scene's start", () => {
    const step = asked("B5");
    const [first, two, three] = [
      ["E2", "D2", "D3"],
      ["C3", "C4"],
      ["B4", "B5"],
    ] as const;
    expect(least("B5")).toMatchObject({ key: 7 });
    expect(cells.meets(step, walked(step, ...first, ...two, ...three))).toBe(true);
    // Left where the first step ended, two runs of the three, and the arrow after the frame too.
    for (const wrong of [first, [...first, ...two], [...first, ...two, ...three, "A5"]]) {
      expect(cells.meets(step, walked(step, ...wrong)), wrong.join()).toBe(false);
    }
  });
});
