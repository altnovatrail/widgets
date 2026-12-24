import { describe, expect, test } from "vitest";
import { fraction } from "../../cores/arith.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { things as bars } from "./index.ts";
import type { Scene } from "./kind.ts";

const read = (input: unknown): Scene => {
  const r = bars.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = bars.read(input);
  return r.ok ? [] : r.errors;
};

const keyOf = (input: unknown) => proofJson(prove(bars, input, "0"));

// Pond A of three ducks and a swan, pond B of five ducks, laid as rows.
const ponds = {
  bars: {
    things: { duck: { picture: "duck" }, swan: { picture: "swan" } },
    groups: [
      { id: "a", holder: "pond", label: "A", items: { duck: 3, swan: 1 } },
      { id: "b", holder: "pond", label: "B", items: { duck: 5 } },
    ],
    rows: "aligned",
  },
};

const withRows = (members: object, goal?: unknown) => ({
  bars: { ...ponds.bars, ...members },
  ...(goal === undefined ? {} : { goal }),
});

const asking = (goal: unknown) => withRows({}, goal);

describe("the mode of rows", () => {
  test("reads how the rows lie, what a row is, and a spread row's span, the whole where left out", () => {
    const aligned = read(ponds);
    expect(aligned.rows).toBe("aligned");
    expect(aligned.by).toBe("group");
    expect(aligned.groups.map((group) => group.span)).toEqual([null, null]);
    const spread = read(
      withRows({
        rows: "spread",
        groups: [{ ...ponds.bars.groups[0], span: "1/2" }, ponds.bars.groups[1]],
      }),
    );
    expect(spread.groups.map((group) => group.span)).toEqual([fraction(1, 2), fraction(1)]);
    expect(read(withRows({ by: "kind" })).by).toBe("kind");
    const parts = read({ bars: { ...ponds.bars, rows: undefined } });
    expect(parts.rows).toBeNull();
    expect(parts.by).toBe("group");
  });

  test("takes a span of 3/10 and of the whole, and refuses one past them or of no fraction", () => {
    const span = (value: unknown) =>
      errorsOf(
        withRows({
          rows: "spread",
          groups: [{ ...ponds.bars.groups[0], span: value }, ponds.bars.groups[1]],
        }),
      );
    expect(span("3/10")).toEqual([]);
    expect(span("1")).toEqual([]);
    for (const value of ["1/4", "2", "0"]) {
      expect(span(value), value).toEqual([
        { path: "/bars/groups/0/span", message: 'a part of the width from "3/10" to "1"' },
      ]);
    }
    for (const value of ["2/4", "0.5", 0.5]) {
      expect(span(value), String(value)).toEqual([
        {
          path: "/bars/groups/0/span",
          message: 'a number as "0", "-3" or "7/2": an integer, or a fraction in lowest terms',
        },
      ]);
    }
  });

  test("refuses a bar, a thing with parts, rows of kinds not aligned or past six, and a span not spread", () => {
    expect(errorsOf(withRows({ rows: "across" }))).toEqual([
      { path: "/bars/rows", message: "one of aligned, spread, bands" },
    ]);
    expect(errorsOf(withRows({ by: "colour" }))).toEqual([
      { path: "/bars/by", message: "one of group, kind" },
    ]);
    expect(errorsOf(withRows({ whole: 8 }))).toEqual([
      { path: "/bars/whole", message: "no bar beside rows" },
    ]);
    const legs = { picture: "duck", parts: 2, part: "leg" };
    expect(errorsOf(withRows({ things: { ...ponds.bars.things, duck: legs } }))).toEqual([
      { path: "/bars/things/duck", message: "a thing of a row, no parts" },
    ]);
    for (const rows of ["spread", "bands"]) {
      expect(errorsOf(withRows({ rows, by: "kind" }))).toEqual([
        { path: "/bars/rows", message: "rows of kinds aligned" },
      ]);
    }
    const five = Object.fromEntries(
      ["a", "b", "c", "d", "e"].map((id) => [id, { picture: "duck" }]),
    );
    expect(
      errorsOf(
        withRows({
          things: five,
          by: "kind",
          groups: [
            { id: "x", items: { a: 1, b: 1 } },
            { id: "y", items: { c: 1, d: 1 } },
          ],
        }),
      ),
    ).toEqual([]);
    expect(
      errorsOf({
        ...withRows({
          things: five,
          by: "kind",
          groups: [
            { id: "x", items: { a: 1, b: 1 } },
            { id: "y", items: { c: 1, d: 1 } },
          ],
        }),
        operations: { add: [{ to: "y", thing: "e" }] },
      }),
    ).toEqual([
      {
        path: "/operations/add",
        message: "at most 2 kinds of things in a group, those added among them",
      },
    ]);
    expect(
      errorsOf({
        ...withRows({
          things: five,
          by: "kind",
          groups: [
            { id: "x", items: { a: 1, b: 1 } },
            { id: "y", items: { c: 1, d: 1 } },
            { id: "z", items: { e: 1, f: 1 } },
            { id: "w", items: {} },
          ],
        }),
        bars: {
          ...withRows({}).bars,
          things: { ...five, f: { picture: "duck" }, g: { picture: "duck" } },
          by: "kind",
          groups: [
            { id: "x", items: { a: 1, b: 1 } },
            { id: "y", items: { c: 1, d: 1 } },
            { id: "z", items: { e: 1, f: 1 } },
            { id: "w", items: {} },
          ],
        },
        operations: { add: [{ to: "w", thing: "g" }] },
      }),
    ).toEqual([{ path: "/bars/by", message: "at most 6 kinds, a row each" }]);
    expect(
      errorsOf(
        withRows({ groups: [{ ...ponds.bars.groups[0], span: "1" }, ponds.bars.groups[1]] }),
      ),
    ).toEqual([{ path: "/bars/groups/0/span", message: "a span of a spread row" }]);
    expect(errorsOf({ bars: { ...ponds.bars, rows: undefined, by: "kind" } })).toEqual([
      { path: "/bars/by", message: "rows to lay" },
    ]);
  });

  test("tells what is wrong of the rows beside the errors of the things and the groups", () => {
    expect(
      errorsOf(
        withRows({ whole: 8, things: { ...ponds.bars.things, swan: { picture: "spider" } } }),
      ),
    ).toEqual([
      { path: "/bars/things/swan/picture", message: "a picture of the set" },
      { path: "/bars/whole", message: "no bar beside rows" },
    ]);
    expect(
      errorsOf(withRows({ rows: "spread", by: "kind", groups: [{ id: "A", items: {} }] })),
    ).toEqual([
      {
        path: "/bars/groups/0/id",
        message:
          "a group's ID: 1 to 12 small letters and digits from a letter, and no word of a part",
      },
      { path: "/bars/rows", message: "rows of kinds aligned" },
    ]);
  });

  test("plays add and the choice as the mode of parts does", () => {
    const scene = read({
      ...withRows({
        options: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
      }),
      operations: { add: [{ to: "a", thing: "swan" }] },
      goal: { most: {} },
    });
    const start = bars.start(scene);
    expect(start).toEqual({ counts: { a: { duck: 3, swan: 1 }, b: { duck: 5 } }, chosen: null });
    const played = bars.play(
      scene,
      start,
      { add: { to: "a", thing: "swan", count: 2 } },
      {
        version: 0,
        seed: "0",
      },
    );
    expect(played).toEqual({
      ok: true,
      state: { counts: { a: { duck: 3, swan: 3 }, b: { duck: 5 } }, chosen: null },
    });
    // The answer is read off the scene as it gives the groups, whatever a move adds.
    expect(scene.answering).toBe("b");
    expect(bars.meets(scene, { chosen: "b" })).toBe(true);
    expect(bars.meets(scene, { chosen: "a" })).toBe(false);
  });
});

describe("difference", () => {
  test("gives by how many a outnumbers b, with the things each takes in the order they stand", () => {
    expect(keyOf(asking({ difference: { a: { in: "b" }, b: { in: "a" } } }))).toEqual({
      key: 1,
      asks: "value",
      witness: { a: ["b-1", "b-2", "b-3", "b-4", "b-5"], b: ["a-1", "a-2", "a-3", "a-4"] },
    });
    expect(keyOf(asking({ difference: { a: { of: "duck" }, b: { of: "swan" } } }))).toMatchObject({
      key: 7,
    });
    expect(
      keyOf(asking({ difference: { a: { of: "duck", in: "a" }, b: { of: "swan" } } })),
    ).toMatchObject({ key: 2, witness: { a: ["a-1", "a-2", "a-3"], b: ["a-4"] } });
  });

  test("is met by the option of its number alone", () => {
    const scene = read({
      bars: {
        ...ponds.bars,
        options: [
          { id: "1", label: "1" },
          { id: "4", label: "4" },
        ],
      },
      goal: { difference: { a: { in: "b" }, b: { in: "a" } } },
    });
    expect(bars.meets(scene, { chosen: "1" })).toBe(true);
    expect(bars.meets(scene, { chosen: "4" })).toBe(false);
    expect(bars.meets(scene, { chosen: null })).toBe(false);
  });

  test("refuses a selection of no thing, a shared thing, a not outnumbering b, and a head", () => {
    expect(
      errorsOf(asking({ difference: { a: { of: "swan", in: "b" }, b: { in: "a" } } })),
    ).toEqual([{ path: "/goal/difference/a", message: "a selection that takes a thing" }]);
    expect(
      errorsOf(asking({ difference: { a: { in: "b" }, b: { of: "swan", in: "b" } } })),
    ).toEqual([{ path: "/goal/difference/b", message: "a selection that takes a thing" }]);
    expect(errorsOf(asking({ difference: { a: {}, b: { in: "a" } } }))).toEqual([
      { path: "/goal/difference", message: "two selections that share no thing" },
    ]);
    expect(errorsOf(asking({ difference: { a: { in: "a" }, b: { in: "b" } } }))).toEqual([
      { path: "/goal/difference", message: "a selection a that outnumbers b" },
    ]);
    expect(
      errorsOf(asking({ difference: { a: { in: "a" }, b: { in: "a", of: "duck" } } })),
    ).toEqual([{ path: "/goal/difference", message: "two selections that share no thing" }]);
    expect(errorsOf(asking({ difference: { a: { in: "a" } } }))).toEqual([
      { path: "/goal/difference", message: 'the member "b" is missing' },
    ]);
    expect(errorsOf(asking({ difference: { a: { in: "pond" }, b: { of: "hen" } } }))).toEqual([
      { path: "/goal/difference/a/in", message: "a group of the scene" },
      { path: "/goal/difference/b/of", message: "a thing of the scene" },
    ]);
    // Heads over a fence, whose kinds are unknown, in the mode of parts.
    const heads = {
      bars: {
        things: {
          hen: { picture: "hen", parts: 2, part: "leg" },
          cat: { picture: "cat", parts: 4, part: "leg" },
        },
        groups: [
          { id: "yard", items: { hen: 1 } },
          { id: "fence", holder: "fence", items: {}, heads: { count: 3, kinds: ["hen", "cat"] } },
        ],
      },
    };
    expect(
      errorsOf({ ...heads, goal: { difference: { a: { in: "fence" }, b: { in: "yard" } } } }),
    ).toEqual([
      {
        path: "/goal/difference/a",
        message: "a selection that takes no head, whose kind is unknown",
      },
    ]);
    expect(
      errorsOf({ ...heads, goal: { difference: { a: { in: "yard" }, b: { in: "fence" } } } }),
    ).toEqual([
      {
        path: "/goal/difference/b",
        message: "a selection that takes no head, whose kind is unknown",
      },
    ]);
    expect(errorsOf({ ...heads, goal: { most: {} } })).toEqual([
      { path: "/goal/most", message: "groups that show no heads, whose kinds are unknown" },
    ]);
  });
});

describe("most and fewest", () => {
  test("give the group that holds the most or the fewest things, of a kind where named", () => {
    expect(keyOf(asking({ most: {} }))).toEqual({
      key: ["b"],
      asks: "parts",
      witness: { groups: ["a", "b"], counts: [4, 5] },
    });
    expect(keyOf(asking({ fewest: {} }))).toMatchObject({ key: ["a"] });
    expect(keyOf(asking({ most: { of: "swan" } }))).toEqual({
      key: ["a"],
      asks: "parts",
      witness: { groups: ["a", "b"], counts: [1, 0] },
    });
    expect(keyOf(asking({ fewest: { of: "duck" } }))).toMatchObject({ key: ["a"] });
  });

  test("count the things of the mode of parts as well, whatever their parts", () => {
    const parts = {
      bars: {
        things: {
          cow: { picture: "cow", parts: 4, part: "leg" },
          hen: { picture: "hen", parts: 2, part: "leg" },
        },
        groups: [
          { id: "a", items: { cow: 2 } },
          { id: "b", items: { hen: 3 } },
        ],
      },
    };
    expect(keyOf({ ...parts, goal: { most: {} } })).toMatchObject({ key: ["b"] });
  });

  test("refuse fewer than two groups, a tie, and a kind the scene lacks", () => {
    expect(
      errorsOf({ bars: { ...ponds.bars, groups: [ponds.bars.groups[0]] }, goal: { fewest: {} } }),
    ).toEqual([{ path: "/goal/fewest", message: "two groups or more" }]);
    expect(
      errorsOf(
        withRows(
          { groups: [ponds.bars.groups[0], { id: "b", items: { duck: 4 } }] },
          { fewest: {} },
        ),
      ),
    ).toEqual([{ path: "/goal/fewest", message: "one group with the fewest things, and no tie" }]);
    expect(errorsOf(asking({ most: { of: "hen" } }))).toEqual([
      { path: "/goal/most/of", message: "a thing of the scene" },
    ]);
    expect(errorsOf(asking({ most: { in: "a" } }))).toEqual([
      { path: "/goal/most/in", message: "no member of this name is allowed here" },
    ]);
  });
});
