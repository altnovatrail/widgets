// A building told by its views: the most and the fewest cubes against a count of every building of
// the floor, which knows nothing of how the kind works them out; what the views may not be; and the
// moves that build one.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { givesAll, readBuild } from "./build.ts";
import { solids } from "./index.ts";
import type { State } from "./kind.ts";
import { errorsOf, played, read } from "./play.fixture.ts";
import { type Rows, sideView, topView } from "./views.ts";

const words = { front: "Front", back: "Back", left: "Left", right: "Right", top: "Above" };
const told = (rows: Rows, froms: readonly ("front" | "back" | "left" | "right" | "top")[]) =>
  froms.map((from) =>
    from === "top"
      ? { id: from, top: topView(rows) }
      : { id: from, from, shows: sideView(rows, from) },
  );
const scene = (views: readonly object[], more: object = {}) => ({
  views,
  build: true,
  words,
  ...more,
});
const cubes = (rows: Rows) => rows.flat().reduce((sum, n) => sum + n, 0);

/** Every building of a floor of so many rows and places, no tower over a height. */
function* every(rows: number, places: number, high: number): Generator<number[][]> {
  const all = (high + 1) ** (rows * places);
  for (let n = 0; n < all; n++) {
    let left = n;
    yield Array.from({ length: rows }, () =>
      Array.from({ length: places }, () => {
        const cubes = left % (high + 1);
        left = Math.floor(left / (high + 1));
        return cubes;
      }),
    );
  }
}

describe("the most and the fewest cubes of a building's views", () => {
  test.each([
    { rows: 2, places: 3, high: 3, froms: ["front", "left"] as const },
    { rows: 3, places: 2, high: 3, froms: ["back", "right"] as const },
    { rows: 2, places: 3, high: 2, froms: ["front", "right", "top"] as const },
    { rows: 3, places: 3, high: 1, froms: ["back", "left"] as const },
    { rows: 2, places: 2, high: 4, froms: ["front", "left", "top"] as const },
    { rows: 2, places: 4, high: 1, froms: ["front", "left"] as const },
  ])(
    "are those of every building of $rows rows by $places, $high high, from $froms",
    ({ rows, places, high, froms }) => {
      const found = new Map<string, { views: object[]; most: number; few: number; ways: number }>();
      for (const building of every(rows, places, high)) {
        if (cubes(building) === 0) continue;
        const views = told(building, froms);
        const key = JSON.stringify(views);
        const n = cubes(building);
        const was = found.get(key);
        if (was === undefined) {
          found.set(key, { views, most: n, few: n, ways: 1 });
          continue;
        }
        was.most = Math.max(was.most, n);
        was.ways = n < was.few ? 1 : was.ways + (n === was.few ? 1 : 0);
        was.few = Math.min(was.few, n);
      }
      expect(found.size).toBeGreaterThan(20);
      for (const { views, most, few, ways } of found.values()) {
        const at = JSON.stringify(views);
        const build = readBuild(read(scene(views)).views);
        if ("path" in build) throw new Error(at);
        expect(cubes(build.most), at).toBe(most);
        expect(build.fewest.map(cubes), at).toEqual(Array.from({ length: ways }, () => few));
        expect(new Set(build.fewest.map((b) => JSON.stringify(b))).size, at).toBe(ways);
        const { views: laid } = read(scene(views));
        expect([build.most, ...build.fewest].every((b) => givesAll(b, laid))).toBe(true);
      }
    },
  );

  test("stay few on the largest floor, whatever its views, and so do the states of a scene", () => {
    const own = [...every(1, 4, 4)].flatMap((rows) =>
      rows.filter((line) => line.at(-1) === 4 && line.every((n, i) => n >= (line[i - 1] ?? 0))),
    );
    const side = (from: string, shows: readonly number[]) => ({ id: from, from, shows });
    let ways = 0;
    let most = 0;
    for (const front of own) {
      for (const left of own) {
        const build = readBuild(read(scene([side("front", front), side("left", left)])).views);
        if ("path" in build) throw new Error(build.message);
        ways = Math.max(ways, build.fewest.length);
        most = Math.max(most, cubes(build.fewest[0] ?? []));
      }
    }
    expect(own).toHaveLength(35);
    expect({ ways, most }).toEqual({ ways: 224, most: 25 });
    const views = [side("front", [4, 4, 4, 4]), side("left", [3, 3, 3, 4])];
    const box = [4, 16, 20, 25, 28, 64].map((number) => ({ number }));
    const graph = stateGraph(solids, scene(views, { box, goal: { fewest: true } }), "0");
    // An empty floor and one state more a cube, each with no card chosen or one of six.
    expect(graph.ok && graph.graph.nodes.length).toBe(26 * 7);
  });
});

describe("the views told", () => {
  const front = { id: "front", from: "front", shows: [3, 1] };
  const left = { id: "left", from: "left", shows: [1, 3] };
  const why = (views: readonly object[], more?: object) => errorsOf(scene(views, more));
  const two =
    "/views: two or three views of one building, one from the front or the back, one from the left or the right, no two from one side";

  test("are two or three of one building, from the front or the back and from a side", () => {
    expect(why([front, left])).toEqual([]);
    expect(why([front])).toEqual([two]);
    expect(why([front, { ...front, id: "again" }, left])).toEqual([two]);
    expect(why([front, { id: "back", from: "back", shows: [1, 3] }])).toEqual([two]);
    expect(why([front, { ...left, shows: [1, 2] }])).toEqual([
      "/views: views that one building gives, all of them",
    ]);
    expect(why([front, left, { id: "right", from: "right", shows: [1, 3] }])).toEqual([
      "/views: views that one building gives, all of them",
    ]);
    expect(
      why([
        front,
        left,
        {
          id: "top",
          top: [
            [1, 1],
            [0, 1],
          ],
        },
      ]),
    ).toEqual(["/views: views that one building gives, all of them"]);
    expect(
      why([
        { ...front, shows: [0, 0] },
        { ...left, shows: [0] },
      ]),
    ).toHaveLength(1);
  });

  test("tell a floor of 4 by 4 and towers of 4 at most, four rows from above here alone", () => {
    const shows = (...columns: number[]) => ({ shows: columns });
    expect(
      why([
        { ...front, ...shows(1, 1, 1, 1, 1) },
        { ...left, ...shows(1) },
      ]),
    ).toEqual(["/views: a floor of 4 places by 4 rows at most"]);
    expect(
      why([
        { ...front, ...shows(5) },
        { ...left, ...shows(5) },
      ]),
    ).toEqual(["/views: towers of 4 cubes at most"]);
    const top = { id: "top", top: [[1], [1], [1], [1]] };
    const deep = [{ ...front, ...shows(1) }, { ...left, ...shows(1, 1, 1, 1) }, top];
    expect(why(deep)).toEqual([]);
    const { build: _, ...most } = scene(deep, { box: [{ number: 4 }], goal: { most: true } });
    expect(errorsOf(most).join(" ")).toContain("/views/2/top");
  });

  test("are given and named, with no building, no other goal and nothing else to suppose", () => {
    expect(why([front, { id: "left", from: "left", paint: true }])).toEqual([
      "/views/1: a view given from a side named or from above",
    ]);
    expect(why([front, left], { building: { rows: [[1]] } })).toEqual([
      "/building: no building: the views tell it",
    ]);
    expect(why([front, left], { build: 1 })).toEqual(["/build: true"]);
    const box = [{ number: 1 }];
    expect(why([front, left], { box, goal: { building: true } })).toEqual([
      "/goal: a goal of what is built: most, fewest, built",
    ]);
    const { build: _, ...none } = scene([front, left], { box, goal: { fewest: true } });
    expect(errorsOf(none)).toEqual([': the member "build" is missing: the goal fewest asks of it']);
    expect(why([front, left], { box, goal: { fewest: true } })).toEqual([
      "/box: a card of the fewest cubes, 4",
    ]);
  });
});

describe("a building built", () => {
  const views = told(
    [
      [3, 0],
      [0, 1],
    ],
    ["front", "left"],
  );
  const fewest = scene(views, { box: [{ number: 4 }, { number: 6 }], goal: { fewest: true } });

  test("meets the fewest by a building of so many that gives every view, or by the card", () => {
    const at = (stands: Rows, goal: object = { fewest: true }) => {
      const s = read({ ...fewest, goal });
      return solids.meets(s, { ...solids.start(s), stands } as State);
    };
    expect(
      at([
        [3, 0],
        [0, 1],
      ]),
    ).toBe(true);
    expect(
      at([
        [3, 1],
        [0, 1],
      ]),
    ).toBe(false);
    expect(
      at(
        [
          [3, 1],
          [0, 1],
        ],
        { built: true },
      ),
    ).toBe(true);
    expect(
      at(
        [
          [3, 1],
          [1, 1],
        ],
        { most: true },
      ),
    ).toBe(true);
    expect(
      at(
        [
          [3, 1],
          [0, 1],
        ],
        { most: true },
      ),
    ).toBe(false);
    expect(
      at([
        [4, 0],
        [0, 1],
      ]),
    ).toBe(false);
    expect(at([[3, 0]])).toBe(false);
    expect(played(fewest, [{ choose: "4" }])).toMatchObject({ chosen: "4" });
  });

  test("lists the next cube on the way to the nearest one, and one too many off", () => {
    const s = read(fewest);
    const moves = (stands: Rows) =>
      solids.moves(s, { ...solids.start(s), stands }).filter((m) => !("choose" in m));
    expect(
      moves([
        [0, 0],
        [0, 0],
      ]),
    ).toEqual([{ put: "place-1-1" }]);
    expect(
      moves([
        [3, 1],
        [0, 1],
      ]),
    ).toEqual([{ remove: "place-2-1" }]);
    expect(
      moves([
        [3, 0],
        [0, 1],
      ]),
    ).toEqual([]);
    const none: object = { ...fewest, goal: undefined };
    expect(solids.moves(read(none), solids.start(read(none)))).toHaveLength(2);
  });

  test("refuses a cube on no building's scene and a supposition of another floor", () => {
    const front = { building: { rows: [[1]] } };
    expect(played(front, [{ put: "place-1-1" }])).toBe("op-not-in-scene");
    const supposes = { ...fewest, suppose: true };
    const suppose = (stands: Rows) => played(supposes, [{ suppose: { stands } }]);
    expect(
      suppose([
        [1, 1],
        [1, 1],
      ]),
    ).toMatchObject({
      supposed: {
        stands: [
          [1, 1],
          [1, 1],
        ],
      },
    });
    expect(suppose([[1, 1]])).toBe("not-a-building");
    expect(played(supposes, [{ suppose: { copies: 1 } }])).toBe("op-not-in-scene");
    expect(played(supposes, [{ suppose: { edges: true } }])).toBe("op-not-in-scene");
    expect(played(fewest, [{ suppose: { stands: [[1]] } }])).toBe("op-not-in-scene");
  });
});
