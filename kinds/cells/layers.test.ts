// Sheets laid on each other, by the kind as the registry assembles it: clear cards and what is seen
// through them, a pile and the leaf put down on a place, paper folded and punched with the shape of
// each hole as its layer lay; the signs as a child sees them; and the schema held to the reading by
// Ajv where the vectors leave it.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { cardAs, upright } from "./card.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { overlay } from "./overlay.ts";
import { parts } from "./parts.ts";
import { pile } from "./pile.ts";
import { pileAt, pileProblem } from "./pileAt.ts";
import { paperAs } from "./punch.ts";
import { readSheet, type Sheet, type State, signShown } from "./sheet.ts";

const sheetOf = (value: unknown): Sheet => {
  const found: { path: string; message: string }[] = [];
  const sheet = readSheet(value, "/sheet", found);
  if (sheet === undefined) throw new Error(JSON.stringify(found));
  return sheet;
};

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

describe("signs as a child sees them", () => {
  test("a heart and a star are the same in a mirror, a diamond after a half turn too", () => {
    expect(signShown({})).toBe("");
    expect(signShown({ sign: "heart", mirrored: true })).toBe(signShown({ sign: "heart" }));
    expect(signShown({ sign: "star", turned: 2, mirrored: true })).toBe(
      signShown({ sign: "star", turned: 2 }),
    );
    expect(signShown({ sign: "star", turned: 2 })).not.toBe(signShown({ sign: "star" }));
    expect(signShown({ sign: "diamond", turned: 3, mirrored: true })).toBe(
      signShown({ sign: "diamond", turned: 1 }),
    );
    expect(signShown({ sign: "diamond", turned: 1 })).not.toBe(signShown({ sign: "diamond" }));
    expect(signShown({ sign: "sun", mirrored: true })).not.toBe(signShown({ sign: "sun" }));
    for (const sign of ["square", "cross"] as const) {
      expect(signShown({ sign, turned: 1, mirrored: true })).toBe(signShown({ sign }));
    }
    expect(signShown({ sign: "square" })).not.toBe(signShown({ sign: "cross" }));
  });

  test("a letter is the same in a mirror, H after a half turn too, a Cyrillic O as a Latin one", () => {
    expect(signShown({ letter: "T", mirrored: true })).toBe(signShown({ letter: "T" }));
    expect(signShown({ letter: "T", turned: 2 })).not.toBe(signShown({ letter: "T" }));
    expect(signShown({ letter: "H", turned: 2 })).toBe(signShown({ letter: "H" }));
    expect(signShown({ letter: "Ж", turned: 3 })).toBe(signShown({ letter: "Ж", turned: 1 }));
    expect(signShown({ letter: "О" })).toBe(signShown({ letter: "O" }));
    expect(signShown({ letter: "Т", turned: 1 })).toBe(signShown({ letter: "T", turned: 1 }));
    expect(signShown({ letter: "П" })).not.toBe(signShown({ letter: "T" }));
  });

  test("a card refuses a picture with holes punched", () => {
    const card = sheetOf({ rows: 1, cols: 1 });
    const shown = sheetOf({ rows: 1, cols: 1, punches: { A1: {} } });
    expect(cardAs.fitsSheet?.(card, { lie: upright }, shown)).toEqual({
      refused: "holes punched in the sheet: a card shows colours, numbers, signs and holes",
    });
  });
});

describe("clear cards", () => {
  const sheet = sheetOf({ rows: 1, cols: 2, marks: { A1: { color: "red" } } });
  const card = sheetOf({ rows: 1, cols: 2, marks: { A2: { color: "blue" } } });

  test("refuse a state whose top card is none of the scene's, and list no move from it", () => {
    const options = { cards: [card], lies: [upright] };
    for (const top of [0, 3, "2", null]) {
      expect(overlay.play(sheet, options, { marks: {}, overlay: top }, { card: 2 })).toEqual({
        ok: false,
        reason: "no-overlay",
      });
      expect(overlay.moves(sheet, options, { marks: {}, overlay: top })).toEqual([]);
    }
  });

  test("alone show shapes in squares: an option's picture with one is refused beside no cards", () => {
    const { scene } = JSON.parse(
      readFileSync(
        new URL("./vectors/mirror-and-turn-diagonal-card-half-turn.json", import.meta.url),
        "utf8",
      ),
    );
    scene.options[0].sheet = { rows: 1, cols: 1, signs: { A1: { sign: "star", color: "blue" } } };
    expect(errors(scene)).toContainEqual({
      path: "/options/0/sheet/signs",
      message: "shapes in squares, which only clear cards and their pictures show",
    });
  });
});

describe("a pile", () => {
  const sheet = sheetOf({ rows: 1, cols: 2 });
  const leaf = (id: string) => ({ id, shape: "square", color: "red", from: "A1", to: "A2" });
  const errs: { path: string; message: string }[] = [];
  const options = pile.read({ leaves: [leaf("a"), leaf("b")], on: [["b", "a"]] }, sheet, "", errs);

  test("is a problem of the core: a leaf on another put down after it, two never on one place", () => {
    expect(errs).toEqual([]);
    expect(pileProblem(options as never)).toEqual({
      problem: {
        domains: [
          [1, 2],
          [1, 2],
        ],
        constraints: [
          { kind: "less", a: 0, b: 1 },
          { kind: "distinct", variables: [0, 1] },
        ],
      },
      clues: ["b-on-a", "one-each"],
    });
  });

  test("meets the goal where the leaf chosen is the one on the place, and an ID it lacks is none", () => {
    const goal = pileAt.read({ place: 2 }, sheet, "/goal", errs, new Map([["pile", options]]));
    expect(goal?.answer).toMatchObject({ leaf: 1 });
    const meets = (chosen: unknown) =>
      pileAt.meets(sheet, goal as never, { marks: {}, pile: chosen as never });
    expect(meets("b")).toBe(true);
    expect([meets("a"), meets("z"), meets(null)]).toEqual([false, false, false]);
    expect(pile.play(sheet, options as never, { marks: {}, pile: "z" }, { leaf: "a" })).toEqual({
      ok: true,
      state: { marks: {}, pile: "a" },
    });
    expect(pile.play(sheet, options as never, { marks: {}, pile: null }, "a")).toEqual({
      ok: false,
      reason: "not-a-move",
    });
  });
});

describe("a pile whose lifts fill the row of the order", () => {
  const vector = (name: string) => {
    const file = new URL(`./vectors/${name}.json`, import.meta.url);
    const r = cells.read(JSON.parse(readFileSync(file, "utf8")).scene);
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    return r.scene;
  };
  const play = (scene: Scene, state: State, move: Move) =>
    cells.play(scene, state, move, { version: 0, seed: "0" });
  const played = (scene: Scene, ...moves: Move[]) =>
    moves.reduce((state, move) => {
      const next = play(scene, state, move);
      if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
      return next.state;
    }, cells.start(scene));
  const lifts = (...ids: string[]): Move[] => ids.map((id) => ({ pile: { lift: id } }));
  const lifted = (state: State) => (state as { pile_lifted?: unknown }).pile_lifted;

  test("goes through the lesson's states one way, each step's and each of its wrong ones", () => {
    const key = vector("layers-2-key");
    const down = ["purple", "orange", "blue", "green", "yellow"];
    for (let n = 0; n <= down.length; n++) {
      const off = down.slice(0, n);
      const state = played(key, ...lifts(...off));
      // The whole state a step of the lesson expects, and no row beside it.
      expect(state).toEqual({ marks: {}, pile: null, pile_lifted: off });
      expect(
        cells
          .moves(key, state)
          .map((move) => (move as { pile: { lift: string } }).pile.lift)
          .sort(),
      ).toEqual([...down.slice(Math.max(0, n - 1), n + 1)].sort());
      for (const id of down.slice(n + 1)) {
        expect(play(key, state, { pile: { lift: id } })).toEqual({ ok: false, reason: "covered" });
      }
      for (const id of down.slice(0, Math.max(0, n - 1))) {
        expect(play(key, state, { pile: { lift: id } })).toEqual({ ok: false, reason: "not-last" });
      }
      // The second place from the bottom is filled by the fourth lift.
      expect(cells.meets(key, state)).toBe(n >= 4);
    }
  });

  test("lays the last one back, whose choice went with it, and puts nothing in the row by hand", () => {
    const key = vector("layers-2-key");
    const chose = played(key, { pile: { leaf: "purple" } }, ...lifts("purple"));
    expect(chose).toEqual({ marks: {}, pile: null, pile_lifted: ["purple"] });
    expect(lifted(played(key, ...lifts("purple", "orange", "orange")))).toEqual(["purple"]);
    expect(play(key, chose, { pile: { row: "orange" } })).toEqual({ ok: false, reason: "no-row" });
    expect(play(key, chose, { pile: { leaf: "purple" } })).toEqual({ ok: false, reason: "lifted" });
  });

  test("is not answered by the row while It cannot be told stands chosen", () => {
    const { scene } = JSON.parse(
      readFileSync(new URL("./vectors/layers-2-key.json", import.meta.url), "utf8"),
    );
    scene.operations.pile.untold = true;
    const r = cells.read(scene);
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    const down = lifts("purple", "orange", "blue", "green");
    expect(cells.meets(r.scene, played(r.scene, ...down))).toBe(true);
    const untold: Move = { pile: { leaf: "untold" } };
    expect(cells.meets(r.scene, played(r.scene, untold, ...down))).toBe(false);
    expect(cells.meets(r.scene, played(r.scene, untold, ...down, untold))).toBe(true);
  });

  test("lets the fork's two leaves go either way, and It cannot be told answers alone", () => {
    const fork = vector("layers-2-fork");
    const bare = played(fork, ...lifts("purple", "green", "red"));
    for (const id of ["blue", "yellow"]) {
      const state = played(fork, ...lifts("purple", "green", "red", id));
      expect(lifted(state)).toEqual(["purple", "green", "red", id]);
      expect(cells.meets(fork, state)).toBe(false);
    }
    expect(cells.moves(fork, bare)).toContainEqual({ pile: { leaf: "untold" } });
    expect(cells.meets(fork, played(fork, { pile: { leaf: "untold" } }))).toBe(true);
    expect(parts(fork, ["pile-untold"]).map((p) => p.id)).not.toContain("pile-untold");
    expect(parts(fork).map((p) => p.id)).toEqual([
      ...["blue", "yellow", "red", "green", "purple"].map((id) => `leaf-${id}`),
      ...[1, 2, 3, 4, 5].map((n) => `place-${n}`),
      "pile-untold",
    ]);
  });
});

describe("paper folded and punched", () => {
  /** The holes the goal finds, each by its cell's name with the shape as a child sees it. */
  const holes = (
    rows: number,
    cols: number,
    lines: string[],
    folds: unknown[],
    punches: unknown[],
  ) => {
    const sheet = sheetOf({ rows, cols });
    const found: { path: string; message: string }[] = [];
    const paper = cells.read({ sheet: { rows, cols }, operations: { paper: { lines } } });
    if (!paper.ok) throw new Error(JSON.stringify(paper.errors));
    const options = paper.scene.operations[0]?.options;
    const goal = paperAs.read(
      { folds, punches },
      sheet,
      "/goal",
      found,
      new Map([["paper", options]]),
    );
    expect(found).toEqual([]);
    return Object.fromEntries(
      [...(goal?.holes ?? [])].map(([cell, shape]) => [
        `${"ABCD"[Math.floor(cell / cols)]}${(cell % cols) + 1}`,
        signShown(shape),
      ]),
    );
  };

  test("mirrors each hole's shape as its layer lay: left and right, top and bottom, or both a half turn", () => {
    const star = { sign: "star" as const, turned: 1 };
    expect(
      holes(
        2,
        2,
        ["v1", "h1"],
        [
          { line: "v1", lay: "left" },
          { line: "h1", lay: "top" },
        ],
        [{ cell: "B2", ...star }],
      ),
    ).toEqual({
      // A star pointing right: a mirror top and bottom keeps it so, one left and right turns it
      // to point left, and both together too.
      A1: signShown({ sign: "star", turned: 3 }),
      A2: signShown(star),
      B1: signShown({ sign: "star", turned: 3 }),
      B2: signShown(star),
    });
  });

  test("meets the goal with no options where the paper is punched through every hole, and no more", () => {
    const sheet = sheetOf({ rows: 1, cols: 2 });
    const goal = {
      holes: new Map([
        [0, {}],
        [1, {}],
      ]),
      punches: 1,
      lays: new Map(),
      folds: [],
      cuts: new Map(),
      opens: false,
      count: false,
    };
    const meets = (punched: unknown) =>
      paperAs.meets(sheet, goal, { marks: {}, paper: punched as never });
    expect(meets({ punched: ["A1", "A2"] })).toBe(true);
    expect(meets({ punched: ["A1"] })).toBe(false);
    expect(meets({ folded: {} })).toBe(false);
  });

  test("refuses a statement's folds that are no list, and a fold that is no object", () => {
    const scene = (folds: unknown) => ({
      sheet: { rows: 2, cols: 2 },
      operations: { paper: {} },
      goal: { paper_as: { folds, punches: [{ cell: "A1" }] } },
    });
    expect(errors(scene([]))).toEqual([
      { path: "/goal/paper_as/folds", message: "an array of at least 1 items" },
    ]);
    expect(errors(scene(["v1"]))).toEqual([
      { path: "/goal/paper_as/folds/0", message: "an object" },
    ]);
  });

  test("stands beside options alone where it punches more than once, as paper opens at its first punch", () => {
    expect(
      errors({
        sheet: { rows: 2, cols: 4 },
        operations: { paper: {} },
        goal: {
          paper_as: {
            folds: [{ line: "v2", lay: "right" }],
            punches: [{ cell: "B1" }, { cell: "A2" }],
          },
        },
      }),
    ).toEqual([
      {
        path: "/goal/paper_as",
        message:
          "punches more than one, which only a task's options show: paper opens at its first punch",
      },
    ]);
  });

  test("refuses a picture that shows more than its holes punched, and a scene's own sheet punched", () => {
    const sheet = sheetOf({ rows: 1, cols: 2 });
    const goal = {
      holes: new Map([[0, {}]]),
      punches: 1,
      lays: new Map(),
      folds: [],
      cuts: new Map(),
      opens: false,
      count: false,
    };
    const fits = (picture: unknown) => paperAs.fitsSheet?.(sheet, goal, sheetOf(picture));
    expect(fits({ rows: 1, cols: 2, punches: { A1: {} } })).toEqual({
      fits: true,
      witness: { differs: [] },
    });
    for (const [picture, other] of [
      [{ rows: 1, cols: 2, holes: ["A1"] }, "holes cut out that the paper has not"],
      [{ rows: 1, cols: 2, walls: [["A1", "A2"]] }, "walls"],
      [{ rows: 1, cols: 2, things: { bear: { picture: "bear" } } }, "things"],
      [{ rows: 1, cols: 2, numbers: { first: 1 } }, "a table of numbers"],
      [{ rows: 1, cols: 2, marks: { A2: { color: "red" } } }, "marks of cells"],
      [{ rows: 1, cols: 2, node_marks: { "v0:h0": { sign: "sun" } } }, "marks of nodes or sides"],
      [{ rows: 1, cols: 2, quarter_holes: ["A1:left"] }, "quarters"],
    ] as const) {
      expect(fits(picture), JSON.stringify(picture)).toEqual({
        refused: `${other}: a picture of the paper opened shows its holes punched alone`,
      });
    }
    for (const punches of [{}, { A1: {} }]) {
      expect(
        errors({ sheet: { rows: 1, cols: 2, punches }, operations: { paper: {} } }),
      ).toContainEqual({
        path: "/sheet/punches",
        message: "holes punched, which only an option's picture shows: paper punches the scene's",
      });
    }
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });
  const sheet = { rows: 2, cols: 2, marks: { A1: { color: "red" } } };
  const leaf = { id: "a", shape: "square", color: "brown", from: "A1", to: "B2" };

  test("refuses what it can say, as the reading does", () => {
    const refused = [
      { sheet, operations: { overlay: { cards: [] } } },
      { sheet, operations: { overlay: { cards: [{ marks: { A2: { number: 1 } } }] } } },
      { sheet, operations: { overlay: { cards: [{}] } } },
      {
        sheet,
        operations: { pile: { leaves: [leaf, { ...leaf, shape: "oval" }], on: [["a", "a"]] } },
      },
      { sheet, operations: { pile: { leaves: [leaf], on: [] } } },
      {
        sheet,
        operations: { paper: {} },
        goal: {
          paper_as: { folds: [{ line: "v1", lay: "left" }], punches: [{ cell: "A2", turned: 1 }] },
        },
      },
      {
        sheet,
        operations: { paper: {} },
        goal: { paper_as: { folds: [{ line: "v1", lay: "middle" }], punches: [{ cell: "A2" }] } },
      },
      {
        sheet,
        operations: { card: {}, pile: { leaves: [leaf, { ...leaf, id: "b" }], on: [["b", "a"]] } },
      },
      {
        sheet,
        operations: { pile: { leaves: [leaf, { ...leaf, id: "b-on-c" }], on: [["a", "b-on-c"]] } },
      },
      {
        sheet,
        operations: {
          paint: { color: "red" },
          overlay: { cards: [{ marks: { A2: { color: "blue" } } }] },
        },
      },
      { sheet: { ...sheet, punches: { A1: {} } }, operations: { paper: {} } },
    ];
    for (const scene of refused) {
      expect(sceneValid(scene), JSON.stringify(scene)).toBe(false);
      expect(errors(scene), JSON.stringify(scene)).not.toEqual([]);
    }
    for (const move of [{ overlay: { card: 1 } }, { pile: { leaf: "A" } }]) {
      expect(moveValid(move)).toBe(false);
    }
    expect(stateValid({ marks: {}, overlay: 0 })).toBe(false);
    expect(stateValid({ marks: {}, overlay: 2, pile: null })).toBe(true);
  });
});
