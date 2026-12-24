// A net folded by its squares' places: the faces each lands on, on nets and on shapes that are
// none; that eleven shapes of six squares and no other fold into a cube, turned or mirrored alike;
// the square across from another; the three colours round a corner, against a cube turned by hand;
// the squares folded and unfolded by the moves, and how many states they make; the squares folded as
// a goal, on the states the steps of a lesson wait for; and what the reading refuses.
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { type Color, colors } from "../line/things.ts";
import { solids } from "./index.ts";
import type { State } from "./kind.ts";
import {
  acrossFrom,
  cornerText,
  doubled,
  foldedNext,
  isFolded,
  makes,
  type Net,
  readShape,
  rolled,
  type Shape,
} from "./net.ts";

const ids = ["star", "apple", "sun", "cloud", "moon", "tulip"];
const rows = ["#...", "####", "..#."];
const pictured = (bottom?: string) => ({
  rows,
  faces: ids.map((id) => ({ id, picture: id })),
  ...(bottom === undefined ? {} : { bottom }),
});
const read = (scene: unknown) => {
  const r = solids.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const netOf = (net: unknown): Net => read({ net }).net as Net;
const errorsOf = (scene: unknown) => {
  const r = solids.read(scene);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
const shapeOf = (of: string[]): Shape => {
  const shape = readShape(of, "", []);
  if (shape === undefined) throw new Error(of.join("/"));
  return shape;
};

/** Every shape of n squares joined edge to edge, one for each way it lies turned or mirrored. */
function shapes(n: number): [number, number][][] {
  const key = (cells: readonly (readonly [number, number])[]) => {
    const x0 = Math.min(...cells.map(([x]) => x));
    const y0 = Math.min(...cells.map(([, y]) => y));
    return cells
      .map(([x, y]) => `${x - x0},${y - y0}`)
      .sort()
      .join(" ");
  };
  const alike = (cells: [number, number][]) => {
    const ways = [cells, cells.map(([x, y]): [number, number] => [-x, y])].flatMap((from) => {
      const turned = [from];
      for (let i = 0; i < 3; i++) {
        turned.push((turned.at(-1) as [number, number][]).map(([x, y]) => [-y, x]));
      }
      return turned;
    });
    return ways.map(key).sort()[0] as string;
  };
  let found = new Map<string, [number, number][]>([["0,0", [[0, 0]]]]);
  for (let size = 1; size < n; size++) {
    const next = new Map<string, [number, number][]>();
    for (const cells of found.values())
      for (const [x, y] of cells)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const cell: [number, number] = [x + dx, y + dy];
          if (cells.some(([a, b]) => a === cell[0] && b === cell[1])) continue;
          next.set(alike([...cells, cell]), [...cells, cell]);
        }
    found = next;
  }
  return [...found.values()];
}

describe("a shape of six squares", () => {
  test("stands by its place on the page: above the bottom the back, over a side the top", () => {
    const { faces, from } = rolled(shapeOf(rows), 1);
    expect(faces).toEqual(["back", "bottom", "right", "top", "left", "front"]);
    expect(from).toEqual([1, -1, 1, 2, 3, 3]);
  });

  test("folds into a cube in eleven shapes of the 35, whichever square is the bottom", () => {
    const all = shapes(6);
    expect(all).toHaveLength(35);
    let nets = 0;
    for (const cells of all) {
      const x0 = Math.min(...cells.map(([x]) => x));
      const y0 = Math.min(...cells.map(([, y]) => y));
      const squares = cells.map(([x, y]) => ({ column: x - x0, row: y - y0 }));
      const shape = { columns: 6, rows: 6, squares };
      const folds = doubled(shape) === null;
      if (folds) nets += 1;
      // A shape four squares of which meet at a corner is no net from any square either.
      for (let first = 0; first < 6; first++) {
        const faces = new Set(rolled(shape, first).faces);
        if (folds) expect(faces.size, JSON.stringify(cells)).toBe(6);
        else expect(faces.size, JSON.stringify(cells)).toBeLessThan(6);
      }
    }
    expect(nets).toBe(11);
  });

  test("names the two squares that land on one face", () => {
    expect(doubled(shapeOf(["#..#", "####"]))).toEqual([0, 1]);
    expect(doubled(shapeOf(["##..", ".##.", "..##"]))).toBeNull();
  });
});

describe("a net", () => {
  test("has across from a square the one two on in a straight line, or round a bend", () => {
    const net = netOf(pictured());
    const across = Object.fromEntries(ids.map((id) => [id, acrossFrom(net, id)?.id]));
    expect(across).toEqual({
      star: "tulip",
      tulip: "star",
      apple: "cloud",
      cloud: "apple",
      sun: "moon",
      moon: "sun",
    });
  });

  test("makes the cubes that go round a corner its way, however turned, and no mirror image", () => {
    const names = ["red", "blue", "yellow", "green", "orange", "purple"];
    const net = netOf({
      rows: [".#..", "####", "...#"],
      faces: names.map((id) => ({ id, color: id })),
    });
    const cube = (top: Color, front: Color, right: Color) => ({ top, front, right });
    // Laid with yellow on the table and folded away from the reader: red stands behind it, blue at
    // its left, green at its right; orange lies across from it, purple across from red.
    expect(makes(net, cube("orange", "red", "green"))).toBe(true);
    expect(makes(net, cube("red", "green", "orange"))).toBe(true);
    expect(makes(net, cube("orange", "green", "red"))).toBe(false);
    expect(makes(net, cube("orange", "yellow", "red"))).toBe(false);
    expect(makes(net, cube("pink", "yellow", "red"))).toBe(false);
    // Eight corners, each seen three ways round; a mirror image is none of them.
    const some = names as Color[];
    const all = some.flatMap((a) =>
      some.flatMap((b) =>
        some.flatMap((c) => (new Set([a, b, c]).size === 3 ? [cube(a, b, c)] : [])),
      ),
    );
    const made = all.filter((c) => makes(net, c));
    expect(made).toHaveLength(24);
    expect(new Set(made.map(cornerText)).size).toBe(8);
    for (const { top, front, right } of made) {
      expect(makes(net, cube(top, right, front))).toBe(false);
    }
  });

  test("folds a square from one that stands, and unfolds it with those that hang from it", () => {
    const net = netOf(pictured("apple"));
    let folded: readonly string[] = [];
    for (const id of ["sun", "cloud", "tulip", "star"]) folded = foldedNext(net, folded, id);
    expect(folded).toEqual(["star", "sun", "cloud", "tulip"]);
    expect(foldedNext(net, folded, "sun")).toEqual(["star"]);
    expect(isFolded(net, folded)).toBe(true);
    expect(isFolded(net, ["sun", "star"])).toBe(false);
    expect(isFolded(net, ["cloud"])).toBe(false);
    expect(isFolded(net, ["apple"])).toBe(false);
    expect(isFolded(net, "sun")).toBe(false);
  });

  test("makes 24 states at most, every shape from every square, and seven times as many beside six things", () => {
    let most = 0;
    for (const cells of shapes(6)) {
      const x0 = Math.min(...cells.map(([x]) => x));
      const y0 = Math.min(...cells.map(([, y]) => y));
      const page = Array.from({ length: 6 }, (_, y) =>
        Array.from({ length: 6 }, (_, x) =>
          cells.some(([a, b]) => a - x0 === x && b - y0 === y) ? "#" : ".",
        ).join(""),
      ).filter((line) => line.includes("#"));
      const width = Math.max(...page.map((line) => line.lastIndexOf("#"))) + 1;
      const net = {
        rows: page.map((line) => line.slice(0, width)),
        faces: ids.map((id) => ({ id })),
      };
      for (const bottom of ids) {
        const graph = stateGraph(solids, { net: { ...net, bottom } }, "0");
        if (graph.ok) most = Math.max(most, graph.graph.nodes.length);
      }
    }
    // The cross: four squares round the bottom fold each on its own, the fifth from one of them.
    expect(most).toBe(24);
    const box = ids.map((face) => ({ face }));
    const graph = stateGraph(solids, { net: pictured("apple"), box }, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(12 * 7);
  }, 60_000);
});

describe("the squares folded as a goal", () => {
  const net = {
    rows: ["..#.", "####", ".#.."],
    faces: ["rocket", "owl", "boat", "house", "cat", "umbrella"].map((id) => ({ id, picture: id })),
    bottom: "house",
  };
  const box = [{ face: "umbrella" }, { face: "owl" }];
  const asks = (folded: unknown, of: object = net) => ({ net: of, box, goal: { folded } });
  const walls = ["rocket", "boat", "cat"];
  const closed = ["rocket", "owl", "boat", "cat", "umbrella"];

  test("is met by those squares alone, whatever is chosen, in the fewest folds", () => {
    for (const folded of [walls, closed]) {
      const scene = read(asks(folded));
      expect(scene.answer).toBeNull();
      expect(proofJson(prove(solids, asks(folded), "0"))).toMatchObject({ key: folded.length });
      const graph = stateGraph(solids, asks(folded), "0");
      if (!graph.ok) throw new Error("no graph");
      const states = graph.graph.nodes.map((node) => node.state as State);
      // Three walls each folded or not, two squares more from one of them, beside three choices.
      expect(states).toHaveLength(20 * 3);
      const met = states.filter((state) => solids.meets(scene, state));
      expect(met.map((state) => state.folded)).toEqual([folded, folded, folded]);
      expect(new Set(met.map((state) => state.chosen))).toEqual(new Set([null, "owl", "umbrella"]));
    }
  });

  test("is no goal where no folds lead, with no bottom or with no net", () => {
    const lacks = [
      "/goal/folded: faces of the net in reading order, each folded from one that stands",
    ];
    expect(errorsOf(asks(["boat", "owl"]))).toEqual(lacks);
    expect(errorsOf(asks(["owl", "cat"]))).toEqual(lacks);
    expect(errorsOf(asks(["house"]))).toEqual(lacks);
    expect(errorsOf(asks(["leaf"]))).toEqual(lacks);
    expect(errorsOf(asks(["cat", "cat"]))).toEqual(lacks);
    expect(errorsOf(asks(["Cat"]))).toHaveLength(1);
    expect(errorsOf(asks([]))).toHaveLength(1);
    expect(errorsOf(asks([...closed, "house"]))).toHaveLength(1);
    const { bottom: _, ...flat } = net;
    expect(errorsOf(asks(walls, flat))).toEqual([
      '/net: the member "bottom" is missing: the goal folded folds from it',
    ]);
    expect(
      errorsOf({ building: { rows: [[1]] }, box: [{ number: 1 }], goal: { folded: walls } }),
    ).toEqual([': the member "net" is missing: the goal folded asks of it']);
  });
});

describe("the reading of a net", () => {
  test("names faces of two kinds, a bottom of none, and a colour or a picture it lacks", () => {
    const faces = ids.map((id, i) => (i === 0 ? { id } : { id, picture: id }));
    expect(errorsOf({ net: { rows, faces } })).toEqual([
      "/net/faces: six pictures, six colours or six plain faces",
    ]);
    expect(errorsOf({ net: pictured("leaf") })).toEqual(["/net/bottom: a face of the net"]);
    const odd = (face: object) =>
      errorsOf({ net: { rows, faces: [face, ...pictured().faces.slice(1)] } });
    expect(odd({ id: "star", picture: "nothing" })).toEqual([
      "/net/faces/0/picture: a picture of the vocabulary",
    ]);
    expect(odd({ id: "star", color: "grey" })).toEqual([
      `/net/faces/0/color: a colour: ${colors.join(", ")}`,
    ]);
    expect(errorsOf({ net: { rows: ["#a", "##"], faces: [] } })).toHaveLength(2);
  });

  test("names what its goals lack", () => {
    const box = ids.map((face) => ({ face })).slice(1);
    expect(errorsOf({ net: pictured(), box, goal: { opposite: "star" } })).toEqual([]);
    expect(errorsOf({ net: pictured(), box, goal: { opposite: "leaf" } })).toEqual([
      "/goal/opposite: a face of the net",
    ]);
    expect(errorsOf({ net: pictured(), box, goal: { opposite: "tulip" } })).toEqual([
      "/box: the face across from the one asked",
    ]);
    const cube = { top: "red", front: "blue", right: "green" };
    const painted = { ...pictured(), faces: colors.slice(0, 6).map((id) => ({ id, color: id })) };
    const asks = (net: unknown, ...cubes: object[]) =>
      errorsOf({
        net,
        box: cubes.map((c, i) => ({ id: "abc"[i], cube: c })),
        goal: { cube: true },
      });
    expect(asks({ ...painted, bottom: "red" }, cube)).toEqual([
      "/net/bottom: none: the cube is told from the net alone",
    ]);
    expect(asks(painted, { ...cube, right: "red" })).toEqual([
      "/box/0/cube: three colours, no two alike",
    ]);
    // The same corner turned is the same cube, and two alike are refused.
    expect(asks(painted, cube, { top: "blue", front: "green", right: "red" })).toEqual([
      "/box/1: a thing unlike every other of the box",
    ]);
    const plain = { rows, faces: ids.map((id) => ({ id })) };
    expect(errorsOf({ net: plain, box: [{ number: 1 }], goal: { cube: true } })).toEqual([
      "/net/faces: six colours, for the goal cube",
    ]);
    // Five squares that show nothing are no options to tell apart.
    const blank = errorsOf({ net: plain, box: [{ face: "star" }], goal: { opposite: "tulip" } });
    expect(blank).toEqual(["/box: no face of a net whose squares show nothing"]);
  });

  test("names what stands beside a net or shapes, and a square with no net", () => {
    expect(errorsOf({ net: pictured(), views: [], dice: [] })).toEqual([
      "/views: none: the scene lays a net alone",
      "/dice: none: the scene lays a net alone",
    ]);
    const shape = { id: "a", net: rows };
    expect(errorsOf({ box: [shape], goal: { net: true }, room: ["top"] })).toEqual([
      "/room: none: the scene lays shapes to choose among alone",
    ]);
    expect(errorsOf({ box: [shape], goal: { net: true } })).toEqual([]);
    expect(errorsOf({ building: { rows: [[1]] }, box: [{ face: "star" }] })).toEqual([
      '/box: a face of the net, not "star"',
    ]);
  });
});
