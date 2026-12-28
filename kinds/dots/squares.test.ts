// Figures on squared paper: what each cell holds of a figure, its area by its corners, two figures
// compared, the halves joined two by two with every refusal, how many states they make, and the
// readings an option lays over a figure on squared paper, a plane figure and a text.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { dots } from "./index.ts";
import { joinedOf, type Move, type Scene, type State, supposedOf } from "./kind.ts";
import { parts } from "./parts.ts";
import { dotsSchema, schemaId, version } from "./schema.ts";
import { allHalves, halvesOf, isCell, maxHalves, type SquaresFigure } from "./squares.ts";

const read = (input: unknown): Scene => {
  const r = dots.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = dots.read(input);
  return r.ok ? [] : r.errors;
};

const vector = (name: string) =>
  JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8"))
    .scene as Record<string, unknown>;

const at = { version: 0, seed: "0" };
const played = (scene: Scene, state: State, move: unknown) =>
  dots.play(scene, state, move as Move, at);
const reasonOf = (scene: Scene, state: State, move: unknown) => {
  const p = played(scene, state, move);
  return p.ok ? "done" : p.reason;
};

type Corners = readonly (readonly [number, number])[];
const sheet = (corners: Corners, across = 6, down = 5) => ({
  across,
  down,
  figures: [{ corners }],
});
const asked = (squares: unknown, area: unknown = {}, box = [1, 2, 3, 4, 5, 6]) => ({
  squares,
  box,
  operations: { choose: {} },
  goal: { area },
});
const figureOf = (corners: Corners): SquaresFigure =>
  read({ squares: sheet(corners), operations: {} }).squares?.figures[0] as SquaresFigure;

const boat = vector("area-3-key-pairs");
const slant = vector("area-3-fork");

describe("a figure on squared paper", () => {
  test("parts the sheet's cells into whole ones, halves and those a side cuts otherwise", () => {
    const figure = figureOf([
      [1, 1],
      [3, 1],
      [4, 2],
      [4, 4],
      [1, 4],
    ]);
    expect(figure.wholes).toEqual([
      "cell-1.1",
      "cell-2.1",
      "cell-1.2",
      "cell-2.2",
      "cell-3.2",
      "cell-1.3",
      "cell-2.3",
      "cell-3.3",
    ]);
    expect(figure.halves).toEqual([
      {
        cell: "cell-3.1",
        corners: [
          { x: 3, y: 1 },
          { x: 4, y: 2 },
          { x: 3, y: 2 },
        ],
      },
    ]);
    expect(figure.rest).toEqual([]);
    // A side of another slope cuts its cells elsewhere than from corner to corner.
    const sloped = figureOf([
      [0, 0],
      [4, 3],
      [0, 3],
    ]);
    expect([sloped.wholes.length, sloped.halves.length, sloped.twice]).toEqual([3, 0, 12]);
    expect(sloped.rest).toHaveLength(6);
  });

  test("takes a half of a cell by any of its four corners, and two sides through one cell as neither", () => {
    const diamond = figureOf([
      [2, 1],
      [3, 2],
      [2, 3],
      [1, 2],
    ]);
    expect(diamond.wholes).toEqual([]);
    expect(diamond.halves.map((half) => half.cell)).toEqual([
      "cell-1.1",
      "cell-2.1",
      "cell-1.2",
      "cell-2.2",
    ]);
    expect(diamond.twice).toBe(4);
    const sliver = figureOf([
      [0, 0],
      [2, 1],
      [1, 1],
    ]);
    expect(sliver.rest).toContain("cell-0.0");
  });

  test("has its area by its corners, the whole squares and the halves two by two as its witness", () => {
    expect(proofJson(prove(dots, vector("area-3-key"), "0"))).toEqual({
      key: 12,
      asks: "value",
      witness: { figures: [{ figure: 1, twice: 24, wholes: 9, halves: 6 }] },
    });
    // A corner cut off a rectangle of 1 by 2 is half of it.
    const cut = asked(
      sheet([
        [0, 0],
        [2, 0],
        [4, 1],
        [4, 2],
        [0, 2],
      ]),
      {},
      [7, 8],
    );
    expect(proofJson(prove(dots, cut, "0"))).toMatchObject({ key: 7 });
  });

  test("is one of two, by its number, or compared with the other", () => {
    const two = vector("area-3-two");
    expect(proofJson(prove(dots, two, "0"))).toMatchObject({ key: 2 });
    const areas = [
      [{ of: 1 }, 12],
      [{ of: 2 }, 14],
      [{ more: 2, than: 1 }, 2],
    ] as const;
    for (const [area, key] of areas) {
      const scene = { ...two, box: [2, 12, 14], goal: { area } };
      expect(proofJson(prove(dots, scene, "0")), JSON.stringify(area)).toMatchObject({ key });
    }
    expect(
      parts(read(two))
        .map((part) => part.id)
        .filter((id) => id.startsWith("figure-")),
    ).toEqual(["figure-1", "figure-2"]);
  });

  test("is refused where the scene cannot ask its area", () => {
    const square: Corners = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ];
    const pathsOf = (input: unknown) => errorsOf(input).map((e) => e.path);
    expect(pathsOf(asked(sheet(square), { of: 2 }, [4, 5]))).toEqual(["/goal/area"]);
    expect(pathsOf(asked(sheet(square), { more: 1 }, [4, 5]))).toEqual(["/goal/area"]);
    expect(pathsOf(asked(sheet(square), { of: 3 }, [4, 5]))).toEqual(["/goal/area/of"]);
    expect(pathsOf(asked(sheet(square), { more: 1, than: 1 }, [4, 5]))).toEqual(["/goal/area"]);
    expect(pathsOf(asked(sheet(square), { more: 1, than: 3 }, [4, 5]))).toEqual([
      "/goal/area/than",
    ]);
    expect(pathsOf(asked("no sheet"))).toEqual(["/squares"]);
    expect(pathsOf(asked({ ...sheet(square), across: 1 }))).toEqual(["/squares/across"]);
    expect(pathsOf(asked({ across: 4, down: 4, figures: [{}] }))).toEqual(["/squares/figures/0"]);
    expect(pathsOf(asked({ across: 4, down: 4, figures: [7] }))).toEqual(["/squares/figures/0"]);
    expect(
      pathsOf(asked({ across: 4, down: 4, figures: [{ label: "ab", corners: square }] }, {}, [4])),
    ).toContain("/squares/figures/0/label");
    const painted = (color: string) => ({
      squares: { across: 4, down: 4, figures: [{ corners: square, color }] },
    });
    expect(pathsOf(painted("silver"))).toEqual(["/squares/figures/0/color"]);
    expect(pathsOf(painted("gray"))).toEqual([]);
    // Sides that cross make no figure.
    expect(
      pathsOf(
        asked(
          sheet([
            [0, 0],
            [2, 2],
            [2, 0],
            [0, 2],
          ]),
          {},
          [4, 5],
        ),
      ),
    ).toEqual(["/squares/figures/0/corners"]);
    expect(
      pathsOf({ squares: sheet(square), operations: {}, goal: { count: { of: "square" } } }),
    ).toEqual(["/goal/count"]);
  });
});

describe("the halves joined", () => {
  const scene = read(boat);
  const start = dots.start(scene);

  test("are two at a time, whichever two, and stay joined", () => {
    const one = played(scene, start, { join: ["cell-6.4", "cell-1.4"] });
    expect(one).toMatchObject({ ok: true, state: { joined: ["cell-1.4", "cell-6.4"] } });
    const state = one.ok ? one.state : start;
    expect(reasonOf(scene, state, { join: ["cell-1.4", "cell-2.5"] })).toBe("joined");
    expect(reasonOf(scene, start, { join: ["cell-1.4", "cell-3.3"] })).toBe("no-half");
    expect(reasonOf(scene, start, { join: ["cell-1.4", "cell-8.0"] })).toBe("no-cell");
    expect(reasonOf(scene, start, { join: ["cell-1.4", "cell-1.4"] })).toBe("not-a-move");
    expect(reasonOf(scene, start, { join: "cell-1.4" })).toBe("not-a-move");
    expect(reasonOf(read(slant), dots.start(read(slant)), { join: [] })).toBe("op-not-in-scene");
  });

  test("meet the goal once none is left, any two of them one square", () => {
    const joined = [...allHalves(scene.squares as NonNullable<Scene["squares"]>)];
    expect(dots.meets(scene, { joined } as State)).toBe(true);
    expect(dots.meets(scene, { joined: joined.slice(0, 4) } as State)).toBe(false);
  });

  test("are read from a state from outside: no half counts as none, and an odd one is joined to none", () => {
    expect(joinedOf(scene, { joined: ["cell-6.4", "cell-0.0", "cell-1.4", 7] } as never)).toEqual([
      "cell-1.4",
      "cell-6.4",
    ]);
    expect(joinedOf(scene, { joined: ["cell-6.4"] } as never)).toEqual([]);
    expect(joinedOf(scene, { joined: "cell-6.4" } as never)).toEqual([]);
    expect(joinedOf(read(slant), { joined: ["cell-1.2"] } as never)).toEqual([]);
    const squares = scene.squares as NonNullable<Scene["squares"]>;
    expect(isCell(squares, "cell-7.6")).toBe(true);
    expect(isCell(squares, "cell-8.6")).toBe(false);
    expect(halvesOf(squares, ["cell-3.2"])).toEqual([]);
  });

  test("make a state for each set of them, not for each way to pair them", () => {
    const most = vector("area-3-eight-halves");
    expect(allHalves(read(most).squares as NonNullable<Scene["squares"]>)).toHaveLength(maxHalves);
    const graph = stateGraph(dots, most, "0");
    // The even sets of eight: 1 + 28 + 70 + 28 + 1.
    expect(graph.ok && graph.graph.nodes.length).toBe(128);
  });
});

describe("a reading of the picture supposed", () => {
  test("takes the halves of a figure one of three ways, in place of the one before", () => {
    const scene = read(slant);
    const start = dots.start(scene);
    const as = (halves: string) => ({ suppose: { halves } });
    const wholes = played(scene, start, as("as-wholes"));
    expect(wholes).toMatchObject({ ok: true, state: { supposed: { halves: "as-wholes" } } });
    const state = wholes.ok ? wholes.state : start;
    expect(played(scene, state, as("left-out"))).toMatchObject({
      state: { supposed: { halves: "left-out" } },
    });
    expect(played(scene, state, as("as-wholes"))).toMatchObject({ state: { supposed: null } });
    expect(reasonOf(scene, start, as("in-threes"))).toBe("not-a-move");
    expect(dots.meets(scene, state)).toBe(false);
  });

  test("counts sides of a plane figure, in the figure's order, each once", () => {
    const scene = read(vector("lengths-3-fork"));
    const start = dots.start(scene);
    expect(played(scene, start, { suppose: { sides: ["inner-1", "side-6", "side-1"] } })).toEqual({
      ok: true,
      state: { ...start, supposed: { sides: ["side-1", "side-6", "inner-1"] } },
    });
    expect(reasonOf(scene, start, { suppose: { sides: ["side-1", "side-1"] } })).toBe("not-a-move");
    expect(reasonOf(scene, start, { suppose: { sides: ["inner-2"] } })).toBe("no-side");
  });

  test("moves sticks of a text one after another from the text as given", () => {
    const scene = read(vector("matchsticks-3-fork"));
    const start = dots.start(scene);
    const sticks = [
      { from: "s1:upper-right", to: "s1:middle" },
      { from: "s1:lower-left", to: "s2:upright" },
    ];
    const laid = played(scene, start, { suppose: { sticks } });
    expect(laid).toMatchObject({ ok: true, state: { supposed: { sticks } } });
    // What it lays is no stick moved: the choice alone meets the goal.
    expect(laid.ok && dots.meets(scene, laid.state)).toBe(false);
    expect(
      reasonOf(scene, start, { suppose: { sticks: [{ from: "s4:upper", to: "s1:middle" }] } }),
    ).toBe("equals-stays");
    expect(reasonOf(scene, start, { suppose: { sticks: [{ from: "s1:top" }] } })).toBe(
      "not-a-move",
    );
  });

  test("is read from a state from outside, and is none where it is no reading of the picture", () => {
    const scene = read(slant);
    expect(supposedOf(scene, { supposed: { halves: "in-twos" } } as never)).toEqual({
      halves: "in-twos",
    });
    expect(supposedOf(scene, { supposed: { sides: ["side-1"] } } as never)).toBeNull();
    expect(supposedOf(read(boat), { supposed: { halves: "in-twos" } } as never)).toBeNull();
  });

  test("stands on a picture it can read", () => {
    const messages = (input: unknown) => errorsOf(input).map((e) => e.path);
    // Three halves make no whole count two by two.
    const odd = sheet([
      [1, 1],
      [3, 1],
      [4, 2],
      [4, 3],
      [1, 3],
      [0, 2],
    ]);
    expect(messages({ squares: odd, operations: { suppose: {} } })).toEqual([
      "/operations/suppose",
    ]);
    const text = vector("matchsticks-3-fork");
    expect(
      messages({ ...text, operations: { suppose: {}, choose: {}, move: { across: true } } }),
    ).toEqual(["/operations/suppose"]);
    expect(messages({ text: "5+3=7", operations: { join: {} } })).toEqual(["/operations/join"]);
  });
});

describe("the schema of squared paper", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(dotsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const two = vector("area-3-two") as { squares: { figures: object[] } };

  test("takes the scenes, moves and states of it, and no other", () => {
    expect(sceneValid(two)).toBe(true);
    expect(sceneValid({ ...two, goal: { area: { of: 1, more: 2, than: 1 } } })).toBe(false);
    expect(sceneValid({ ...two, goal: { area: { more: 2 } } })).toBe(false);
    expect(
      sceneValid({
        ...two,
        squares: { ...two.squares, figures: [...two.squares.figures, two.squares.figures[0]] },
      }),
    ).toBe(false);
    expect(moveValid({ join: ["cell-1.0", "cell-11.11"] })).toBe(true);
    expect(moveValid({ join: ["cell-1.0"] })).toBe(false);
    expect(moveValid({ suppose: { halves: "in-twos" } })).toBe(true);
    expect(moveValid({ suppose: { halves: "in-twos", sides: ["side-1"] } })).toBe(false);
    expect(moveValid({ suppose: { sides: ["inner-3"] } })).toBe(true);
    expect(stateValid({ joined: ["cell-1.4", "cell-6.4"], chosen: null })).toBe(true);
    expect(stateValid({ supposed: null })).toBe(true);
    expect(stateValid({ supposed: { halves: "in-threes" } })).toBe(false);
  });
});
