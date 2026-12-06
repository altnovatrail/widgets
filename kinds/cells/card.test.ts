// The card, the whole sheet turned a quarter clockwise or seen in a mirror at an edge, and the goal
// of the card as a turn or a mirror shows it, by the kind as the registry assembles it: how the
// card lies after each move, what it shows so laid against an option's sheet — its quarters,
// numbers, holes, the marks of its nodes and sides and a sign's own turn and mirror —, the
// refusals, the options told by their sheets, and the schema held to the reading by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { afterMove, cardAs, type Lie, upright } from "./card.ts";
import { cells } from "./index.ts";
import { readSheet, type Sheet } from "./sheet.ts";

const at = { version: 0, seed: "0" };

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as { [m: string]: Json };

const sheetOf = (value: unknown): Sheet => {
  const found: { path: string; message: string }[] = [];
  const sheet = readSheet(value, "/sheet", found);
  if (sheet === undefined) throw new Error(JSON.stringify(found));
  return sheet;
};

/** The card of the task of the sun: yellow and blue corners, a sun at the top, a dot at the bottom left. */
const sun = (
  marks: Record<string, string>,
  sunAt: string,
  sign: Record<string, unknown>,
  dotAt: string,
) => ({
  rows: 2,
  cols: 2,
  marks: Object.fromEntries(Object.entries(marks).map(([cell, color]) => [cell, { color }])),
  node_marks: { [sunAt]: { sign: "sun", ...sign }, [dotAt]: { color: "red" } },
});
const sunCard = sun({ A1: "yellow", B2: "blue" }, "v1:h0", {}, "v0:h2");

/** Whether the card so laid shows the sheet, by the goal's reading of the picture. */
const shows = (card: unknown, lie: Lie, shown: unknown) =>
  cardAs.fitsSheet?.(sheetOf(card), { lie }, sheetOf(shown)) as
    | { readonly fits?: boolean; readonly witness?: Json; readonly refused?: string }
    | undefined;

const scene = (sheet: unknown, goal: unknown = { turn: 1 }, extra: object = {}) => ({
  sheet,
  operations: { card: {} },
  goal: { card_as: goal },
  ...extra,
});

describe("how the card lies", () => {
  test("goes round in four turns, and a mirror twice at one edge is none", () => {
    let lie = upright;
    for (let i = 1; i <= 4; i++) {
      lie = afterMove(lie, { turn: true });
      expect(lie).toEqual({ turn: i % 4, mirrored: false });
    }
    expect(afterMove(afterMove(upright, { mirror: "right" }), { mirror: "left" })).toEqual(upright);
    expect(afterMove(upright, { mirror: "bottom" })).toEqual({ turn: 2, mirrored: true });
  });

  test("makes a half turn of a mirror at the side and one below", () => {
    const side = afterMove(upright, { mirror: "left" });
    expect(afterMove(side, { mirror: "top" })).toEqual({ turn: 2, mirrored: false });
    expect(afterMove({ turn: 1, mirrored: true }, { mirror: "right" })).toEqual({
      turn: 3,
      mirrored: false,
    });
  });
});

describe("what the card shows", () => {
  test("turns its cells, quarters, numbers, holes, nodes and sides with it", () => {
    const card = {
      rows: 2,
      cols: 2,
      holes: ["B1"],
      marks: { A1: { color: "red", number: 3 } },
      quarter_colors: { "A2:top": "blue" },
      quarter_holes: ["B2:left"],
      node_marks: { "v0:h0": { color: "green" } },
      side_marks: { "v1:A": { number: 2 } },
    };
    const turned = {
      rows: 2,
      cols: 2,
      holes: ["A1"],
      marks: { A2: { color: "red", number: 3 } },
      quarter_colors: { "B2:right": "blue" },
      quarter_holes: ["B1:top"],
      node_marks: { "v2:h0": { color: "green" } },
      side_marks: { "h1:2": { number: 2 } },
    };
    expect(shows(card, { turn: 1, mirrored: false }, turned)).toEqual({
      fits: true,
      witness: { differs: [] },
    });
    expect(shows(card, upright, card)?.fits).toBe(true);
    expect(shows(card, upright, turned)?.witness).toEqual({
      differs: [
        // A2's number differs, so the cell is named; B1 a hole beside a cell one quarter of which
        // is cut out, so the three of paper are.
        "A1",
        "A2",
        "B1:right",
        "B1:bottom",
        "B1:left",
        "B2:right",
        "B2:left",
        "v0:h0",
        "v2:h0",
        "v1:A",
        "h1:2",
      ],
    });
  });

  test("turns a sign with the card, and mirrors it in a mirror", () => {
    const once = sun({ A2: "yellow", B1: "blue" }, "v2:h1", { turned: 1 }, "v0:h0");
    const mirrored = sun({ A2: "yellow", B1: "blue" }, "v1:h0", { mirrored: true }, "v2:h2");
    const back = sun({ A2: "blue", B1: "yellow" }, "v0:h1", { turned: 3 }, "v2:h2");
    expect(shows(sunCard, { turn: 1, mirrored: false }, once)?.fits).toBe(true);
    expect(shows(sunCard, afterMove(upright, { mirror: "right" }), mirrored)?.fits).toBe(true);
    expect(shows(sunCard, { turn: 3, mirrored: false }, back)?.fits).toBe(true);
    // The sun on its place, but upright: only the sign's turn tells it apart.
    const upright1 = sun({ A2: "yellow", B1: "blue" }, "v2:h1", {}, "v0:h0");
    expect(shows(sunCard, { turn: 1, mirrored: false }, upright1)?.witness).toEqual({
      differs: ["v2:h1"],
    });
    // A mirrored sign turned and mirrored again: its turn goes the other way.
    const twice = sun({}, "v1:h0", { mirrored: true, turned: 1 }, "v0:h2");
    const twiceMirrored = sun({}, "v1:h0", { turned: 3 }, "v2:h2");
    expect(shows(twice, afterMove(upright, { mirror: "left" }), twiceMirrored)?.fits).toBe(true);
  });
});

describe("the moves of the card", () => {
  test("refuse what is no turn or mirror, and a state with no card", () => {
    const r = cells.read(scene(sunCard));
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    const start = cells.start(r.scene);
    expect(cells.play(r.scene, start, { card: "turn" }, at)).toEqual({
      ok: false,
      reason: "not-a-move",
    });
    expect(
      cells.play(
        r.scene,
        { ...start, card: { turn: 5, mirrored: false } },
        { card: { turn: "clockwise" } },
        at,
      ),
    ).toEqual({ ok: false, reason: "no-card" });
    const malformed: Json[] = [
      null,
      { turn: 1 },
      { turn: 1, mirrored: "no" },
      { turn: 1.5, mirrored: false },
    ];
    for (const card of malformed) {
      expect(cells.moves(r.scene, { ...start, card })).toEqual([]);
      expect(cells.meets(r.scene, { ...start, card })).toBe(false);
    }
    expect(cells.moves(r.scene, start)).toEqual([
      { card: { turn: "clockwise" } },
      { card: { mirror: "right" } },
      { card: { mirror: "bottom" } },
    ]);
  });

  test("lay the card as the goal asks in the fewest moves", () => {
    expect(proof(scene(sunCard, { turn: 2 })).key).toBe(2);
    expect(proof(scene(sunCard, { mirror: "top" })).key).toBe(1);
    expect(proof(scene(sunCard, { turn: 3 })).key).toBe(3);
  });

  test("refuse a card with walls or a table of numbers", () => {
    expect(errors(scene({ rows: 2, cols: 2, walls: [["A1", "A2"]] }))).toEqual([
      {
        path: "/operations/card",
        message: "walls on the sheet: a card shows colours, numbers, signs and holes",
      },
    ]);
    expect(errors(scene({ rows: 2, cols: 2, numbers: { first: 1 } }))).toEqual([
      {
        path: "/operations/card",
        message: "a table of numbers: a turn would lay its numbers out of order",
      },
    ]);
    expect(errors(scene(sunCard, "half"))).toEqual([
      { path: "/goal/card_as", message: "an object" },
    ]);
  });
});

describe("the options of a card", () => {
  const option = (id: string, sheet: unknown) => ({ id, sheet });
  const once = sun({ A2: "yellow", B1: "blue" }, "v2:h1", { turned: 1 }, "v0:h0");

  test("are told by the sheet each shows, the one the card shows so laid the key", () => {
    const options = [option("a", sunCard), option("b", once)];
    expect(proof(scene(sunCard, { turn: 1 }, { options }))).toMatchObject({
      key: ["option-b"],
      asks: "parts",
    });
  });

  test("refuse none or two that show the card so laid", () => {
    expect(
      errors(
        scene(sunCard, { turn: 1 }, { options: [option("a", sunCard), option("b", sunCard)] }),
      ),
    ).toEqual([
      { path: "/options", message: "no option leads to the goal, so the key would be none" },
    ]);
    expect(
      errors(scene(sunCard, { turn: 1 }, { options: [option("a", once), option("b", once)] })),
    ).toEqual([
      { path: "/options", message: "the options a, b lead to the goal: the key is one option" },
    ]);
  });

  test("shows a sheet that does not read by its own errors", () => {
    expect(
      errors(
        scene(
          sunCard,
          { turn: 1 },
          { options: [option("a", once), option("b", { rows: 0, cols: 2 })] },
        ),
      ),
    ).toEqual([{ path: "/options/1/sheet/rows", message: "a whole number from 1 to 26" }]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });
  const withMarks = (mark: unknown) => scene({ rows: 1, cols: 1, node_marks: { "v0:h0": mark } });

  test("takes the card, its goal, its signs and the options of sheets", () => {
    expect(sceneValid(scene(sunCard))).toBe(true);
    expect(sceneValid(scene(sunCard, { mirror: "left" }))).toBe(true);
    expect(
      sceneValid(
        scene(
          sunCard,
          { turn: 1 },
          {
            options: [
              { id: "a", sheet: sunCard },
              { id: "b", sheet: sunCard },
            ],
          },
        ),
      ),
    ).toBe(true);
    expect(sceneValid(withMarks({ sign: "sun", turned: 3, mirrored: true }))).toBe(true);
    expect(sceneValid(withMarks({ color: "red", number: 1 }))).toBe(true);
  });

  test("refuses what it can say, as the reading does", () => {
    for (const goal of [
      {},
      { turn: 0 },
      { turn: 4 },
      { mirror: "middle" },
      { turn: 1, mirror: "left" },
    ]) {
      expect(sceneValid(scene(sunCard, goal))).toBe(false);
      expect(errors(scene(sunCard, goal))).not.toEqual([]);
    }
    for (const mark of [
      {},
      { sign: "moon" },
      { color: "red", turned: 1 },
      { sign: "sun", mirrored: "yes" },
      { sign: "sun", turned: 4 },
    ]) {
      expect(sceneValid(withMarks(mark))).toBe(false);
      expect(errors(withMarks(mark))).not.toEqual([]);
    }
    expect(
      sceneValid(
        scene(sunCard, { turn: 1 }, { options: [{ id: "a" }, { id: "b", sheet: sunCard }] }),
      ),
    ).toBe(false);
    expect(sceneValid({ ...scene(sunCard), operations: { card: { turn: true } } })).toBe(false);
    expect(
      sceneValid({ sheet: { rows: 1, cols: 1, marks: { A1: { sign: "sun" } } }, operations: {} }),
    ).toBe(false);
  });

  test("takes the card's moves and its member of the state", () => {
    expect(moveValid({ card: { turn: "clockwise" } })).toBe(true);
    expect(moveValid({ card: { mirror: "bottom" } })).toBe(true);
    expect(moveValid({ card: { turn: "anticlockwise" } })).toBe(false);
    expect(moveValid({ card: { turn: "clockwise", mirror: "top" } })).toBe(false);
    expect(stateValid({ marks: {}, card: { turn: 3, mirrored: true } })).toBe(true);
    expect(stateValid({ marks: {}, card: { turn: 4, mirrored: true } })).toBe(false);
  });
});

describe("what the kind refuses beside a card", () => {
  const plain = { rows: 2, cols: 2, marks: { A1: { color: "red" } } };
  const turned = { rows: 2, cols: 2, marks: { A2: { color: "red" } } };

  test("an option's sheet that no card shows, and operations beside a sheet", () => {
    const walled = { ...turned, walls: [["A1", "A2"]] };
    expect(
      errors(
        scene(
          plain,
          { turn: 1 },
          {
            options: [
              { id: "a", sheet: walled },
              { id: "b", sheet: plain },
            ],
          },
        ),
      ),
    ).toEqual([
      {
        path: "/options/0/sheet",
        message: "walls on the sheet: a card shows colours, numbers, signs and holes",
      },
    ]);
    expect(
      errors(
        scene(
          plain,
          { turn: 1 },
          {
            options: [
              { id: "a", sheet: turned, operations: { card: {} } },
              { id: "b", sheet: plain },
            ],
          },
        ),
      ),
    ).toEqual([
      {
        path: "/options/0/operations",
        message:
          "the goal card_as tells an option by the sheet it shows, and plays none of its operations",
      },
    ]);
  });

  test("the goal's own errors beside options of the other form", () => {
    const ops = { operations: { card: {} } };
    expect(
      errors(
        scene(
          plain,
          { turn: 7 },
          {
            options: [
              { id: "a", ...ops },
              { id: "b", ...ops },
            ],
          },
        ),
      ),
    ).toEqual([
      {
        path: "/options/0",
        message: "the goal card_as tells an option by the sheet it shows, and this one shows none",
      },
      {
        path: "/options/1",
        message: "the goal card_as tells an option by the sheet it shows, and this one shows none",
      },
      { path: "/goal/card_as/turn", message: "1, 2 or 3 quarter turns" },
    ]);
  });

  test("an operation that plays on the cells beside the card", () => {
    expect(errors({ ...scene(plain), operations: { card: {}, paint: { color: "blue" } } })).toEqual(
      [
        {
          path: "/operations/card",
          message:
            "the scene allows paint beside card: it plays on the cells by the names they have upright, and a card turned would lay them elsewhere than its moves and its member of the state say",
        },
      ],
    );
  });
});
