// A shape of six squares of paper joined edge to edge, and the cube it folds into. One square lies
// on the table, the bottom; a square turned up from its neighbour toward the bottom stands on the
// face its place on the page rolls it to: above the bottom the back, below it the front, at its
// sides the left and the right, a square further on over the top. A shape is a net where its
// squares land on six faces; where two land on one it is none. Three faces round a corner go one
// way alone, so the cube a net makes with its colours outside is told from its mirror image. The
// cube a learner folds turns the squares up from the table, what they show inside: it is the mirror
// image of the one with its pictures outside, and what is across from a square is the same in both.
import { array, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Color, colors, type Picture, pictures } from "../line/things.js";
import { readId, readName } from "./read.js";

/** The squares of a shape, and the most columns and rows it lies in: a net's row is five at most. */
export const squaresInNet = 6;
export const maxNetSide = 5;

/** The faces of a cube, from the one on the table round its walls to the top. */
export const cubeFaces = ["bottom", "back", "right", "front", "left", "top"] as const;
export type CubeFace = (typeof cubeFaces)[number];

/** A square of a shape by its column from the left and its row from the top of the page, from 0. */
export interface PageSquare {
  readonly column: number;
  readonly row: number;
}

/** A shape on the page: its columns and rows, and its squares in reading order. */
export interface Shape {
  readonly columns: number;
  readonly rows: number;
  readonly squares: readonly PageSquare[];
}

/** What a square of a net shows: a picture, a colour, or nothing. */
export type SquareLook = { readonly picture: Picture } | { readonly color: Color } | null;

/** A face of a net by an ID of its own, what it shows and where it lies on the page. */
export interface NetSquare extends PageSquare {
  readonly id: string;
  readonly look: SquareLook;
}

export interface Net extends Shape {
  readonly squares: readonly NetSquare[];
  /** The square on the table, from which a learner folds the others; null where none is folded. */
  readonly bottom: string | null;
}

/** The three faces of a cube in sight, by their colours. */
export interface Painted {
  readonly top: Color;
  readonly front: Color;
  readonly right: Color;
}

/** The part of a square of a net, "net-<id>". */
export const netPart = (id: string) => `net-${id}`;

type Vector = readonly [number, number, number];
const negative = ([x, y, z]: Vector): Vector => [-x, -y, -z];

/** Each face by the way it looks: right, back and up are 1. */
const ways: Readonly<Record<CubeFace, Vector>> = {
  bottom: [0, 0, -1],
  back: [0, 1, 0],
  right: [1, 0, 0],
  front: [0, -1, 0],
  left: [-1, 0, 0],
  top: [0, 0, 1],
};
const faceOf = (v: Vector): CubeFace =>
  cubeFaces.find((face) => ways[face].every((n, i) => n === v[i])) as CubeFace;

/** The way a square looks once folded, and the ways its right and its lower edge on the page go. */
interface Rolled {
  readonly looks: Vector;
  readonly right: Vector;
  readonly down: Vector;
}

/** The squares next to one on the page, by their indexes, with the frame the fold gives each. */
function neighbours(squares: readonly PageSquare[], index: number, from: Rolled) {
  const { column, row } = squares[index] as PageSquare;
  const { looks, right, down } = from;
  const steps: readonly (readonly [number, number, Rolled])[] = [
    [0, -1, { looks: negative(down), right, down: looks }],
    [1, 0, { looks: right, right: negative(looks), down }],
    [0, 1, { looks: down, right, down: negative(looks) }],
    [-1, 0, { looks: negative(right), right: looks, down }],
  ];
  return steps.flatMap(([dc, dr, rolled]) => {
    const next = squares.findIndex((s) => s.column === column + dc && s.row === row + dr);
    return next === -1 ? [] : [{ next, rolled }];
  });
}

/** A shape rolled up from one of its squares, laid on a face. */
export interface Folding {
  /** The face each square lands on, in the order of the squares. */
  readonly faces: readonly CubeFace[];
  /** The square each hangs from, toward the one it is folded from; -1 for that one. */
  readonly from: readonly number[];
}

export function rolled(shape: Shape, first: number, on: "bottom" | "top" = "bottom"): Folding {
  const { squares } = shape;
  const start: Rolled = { looks: ways[on], right: ways.right, down: ways.front };
  const laid = new Map<number, { readonly rolled: Rolled; readonly from: number }>([
    [first, { rolled: start, from: -1 }],
  ]);
  // A map's own order is the order its squares are reached in, so the walk goes on as it grows.
  for (const [index, at] of laid) {
    for (const { next, rolled } of neighbours(squares, index, at.rolled)) {
      if (!laid.has(next)) laid.set(next, { rolled, from: index });
    }
  }
  return {
    faces: squares.map((_, i) => faceOf(laid.get(i)?.rolled.looks ?? ways[on])),
    from: squares.map((_, i) => laid.get(i)?.from ?? -1),
  };
}

/** Whether every square is reached from the first edge by edge. */
const joined = (squares: readonly PageSquare[]): boolean => {
  const reached = new Set([0]);
  for (const i of reached) {
    const at = squares[i] as PageSquare;
    squares.forEach((s, n) => {
      if (Math.abs(s.column - at.column) + Math.abs(s.row - at.row) === 1) reached.add(n);
    });
  }
  return reached.size === squares.length;
};

/** Whether four squares meet at a corner: paper that cannot bend there. */
const meetsFour = (squares: readonly PageSquare[]): boolean => {
  const has = (column: number, row: number) =>
    squares.some((s) => s.column === column && s.row === row);
  return squares.some(
    ({ column: c, row: r }) => has(c + 1, r) && has(c, r + 1) && has(c + 1, r + 1),
  );
};

/** The first two squares, by their indexes, that land on one face; null where the shape is a net. */
export function doubled(shape: Shape): readonly [number, number] | null {
  const { faces } = rolled(shape, 0);
  const second = faces.findIndex((face, i) => faces.indexOf(face) !== i);
  return second === -1 ? null : [faces.indexOf(faces[second] as CubeFace), second];
}

/** A shape's rows on the page, "#" a square and "." none, with nothing empty round it. */
export function readShape(value: unknown, path: string, errors: SceneError[]): Shape | undefined {
  const before = errors.length;
  const rows = (array(value, path, errors, 1, maxNetSide) ?? []).map(
    (row, i) =>
      string(
        row,
        pointer(path, i),
        errors,
        new RegExp(`^[.#]{1,${maxNetSide}}$`),
        `1 to ${maxNetSide} of "#" and "."`,
      ) ?? "",
  );
  if (errors.length > before) return undefined;
  const columns = rows[0]?.length ?? 0;
  if (rows.some((row) => row.length !== columns)) {
    errors.push({ path, message: "rows of as many places each" });
    return undefined;
  }
  const squares = rows.flatMap((line, row) =>
    [...line].flatMap((mark, column) => (mark === "#" ? [{ column, row }] : [])),
  );
  if (squares.length !== squaresInNet) {
    errors.push({ path, message: `${squaresInNet} squares` });
    return undefined;
  }
  const edges = [
    squares.some((s) => s.column === 0),
    squares.some((s) => s.column === columns - 1),
    squares.some((s) => s.row === 0),
    squares.some((s) => s.row === rows.length - 1),
  ];
  if (edges.includes(false)) errors.push({ path, message: "no empty row or column round it" });
  if (!joined(squares)) errors.push({ path, message: "squares joined edge to edge" });
  return errors.length > before ? undefined : { columns, rows: rows.length, squares };
}

const readColor = (value: unknown, path: string, errors: SceneError[]) =>
  string(value, path, errors, colors, `a colour: ${colors.join(", ")}`) as Color | undefined;

/** What each square of a net shows, all six alike in kind and no two alike in look. */
function readFaces(
  value: unknown,
  errors: SceneError[],
): { readonly id: string; readonly look: SquareLook }[] | undefined {
  const path = "/net/faces";
  const items = array(value, path, errors, squaresInNet, squaresInNet);
  if (items === undefined) return undefined;
  const before = errors.length;
  const taken = new Set<string>();
  const looks = new Set<string>();
  const faces = items.flatMap((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["id"], ["picture", "color"]);
    if (o === undefined) return [];
    const id = readId(o.id, pointer(at, "id"), errors, taken) ?? "";
    let look: SquareLook = null;
    if (o.picture !== undefined && o.color !== undefined) {
      errors.push({ path: at, message: "a picture or a colour, not both" });
    } else if (o.picture !== undefined) {
      const picture = string(
        o.picture,
        pointer(at, "picture"),
        errors,
        pictures,
        "a picture of the vocabulary",
      );
      if (picture !== undefined) look = { picture: picture as Picture };
    } else if (o.color !== undefined) {
      const color = readColor(o.color, pointer(at, "color"), errors);
      if (color !== undefined) look = { color };
    }
    const text = JSON.stringify(look);
    if (look !== null && looks.has(text)) {
      errors.push({ path: at, message: "a face unlike every other" });
    }
    looks.add(text);
    return [{ id, look }];
  });
  if (errors.length > before) return undefined;
  const kind = (look: SquareLook) => (look === null ? "" : Object.keys(look)[0]);
  if (faces.some((face) => kind(face.look) !== kind(faces[0]?.look ?? null))) {
    errors.push({ path, message: "six pictures, six colours or six plain faces" });
    return undefined;
  }
  return faces;
}

export function readNet(value: unknown, errors: SceneError[]): Net | undefined {
  const o = object(value, "/net", errors, ["rows", "faces"], ["bottom"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const shape = readShape(o.rows, "/net/rows", errors);
  if (shape !== undefined && meetsFour(shape.squares)) {
    errors.push({
      path: "/net/rows",
      message: "no four squares round a corner, which cannot fold",
    });
  }
  const faces = readFaces(o.faces, errors);
  const bottom = o.bottom === undefined ? null : readName(o.bottom, "/net/bottom", errors);
  if (typeof bottom === "string" && faces !== undefined && !faces.some((f) => f.id === bottom)) {
    errors.push({ path: "/net/bottom", message: "a face of the net" });
  }
  if (shape === undefined || faces === undefined || errors.length > before) return undefined;
  const squares = shape.squares.map((s, i) => ({
    ...s,
    ...(faces[i] as { id: string; look: SquareLook }),
  }));
  return { ...shape, squares, bottom: bottom ?? null };
}

/** A cube's three faces in sight, of three colours. */
export function readPainted(
  value: unknown,
  path: string,
  errors: SceneError[],
): Painted | undefined {
  const o = object(value, path, errors, ["top", "front", "right"]);
  if (o === undefined) return undefined;
  const [top, front, right] = ["top", "front", "right"].map((face) =>
    readColor(o[face], pointer(path, face), errors),
  );
  if (top === undefined || front === undefined || right === undefined) return undefined;
  if (new Set([top, front, right]).size < 3) {
    errors.push({ path, message: "three colours, no two alike" });
    return undefined;
  }
  return { top, front, right };
}

/** A cube's corner in sight, its three colours in one order whichever way the cube is turned. */
export function cornerText({ top, front, right }: Painted): string {
  const round = [top, front, right];
  const first = round.indexOf([...round].sort((a, b) => (a < b ? -1 : 1))[0] as Color);
  return [...round.slice(first), ...round.slice(0, first)].join(" ");
}

/** The colour of a square of a net, or null where it shows none. */
export const colorOf = (square: NetSquare | undefined): Color | null =>
  square?.look != null && "color" in square.look ? square.look.color : null;

/** Whether a net whose colours stay outside makes a cube that shows these three, turned some way. */
export function makes(net: Net, painted: Painted): boolean {
  // Its first square laid on the top, the paper folds down round the cube, the side in sight out.
  const { faces } = rolled(net, 0, "top");
  const [a, b, c] = [painted.top, painted.front, painted.right].map((color) => {
    const at = net.squares.findIndex((s) => colorOf(s) === color);
    return at === -1 ? null : ways[faces[at] as CubeFace];
  });
  if (a == null || b == null || c == null) return false;
  // The three meet at a corner and go round it as top, front and right do.
  const turn =
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0]);
  return turn === 1;
}

/**
 * Why a square cannot be folded, or null where it can: a square of no net, no-square; the bottom,
 * which lies on the table, bottom; one whose neighbour toward the bottom is not folded yet,
 * not-joined.
 */
export function foldRefusal(net: Net, folded: readonly string[], id: string): string | null {
  const at = net.squares.findIndex((s) => s.id === id);
  if (at === -1) return "no-square";
  if (id === net.bottom) return "bottom";
  const from = net.squares[foldingOf(net)?.from[at] ?? -1]?.id;
  return from === net.bottom || (from !== undefined && folded.includes(from)) ? null : "not-joined";
}

/** The net rolled from its bottom, or null where the scene folds none. */
export function foldingOf(net: Net): Folding | null {
  const first = net.squares.findIndex((s) => s.id === net.bottom);
  return first === -1 ? null : rolled(net, first);
}

/** The squares folded once one is folded, or unfolded with those that hang from it, in reading order. */
export function foldedNext(net: Net, folded: readonly string[], id: string): string[] {
  if (!folded.includes(id)) {
    return net.squares.map((s) => s.id).filter((s) => s === id || folded.includes(s));
  }
  const from = foldingOf(net)?.from ?? [];
  const hangs = (at: number): boolean =>
    at !== -1 && (net.squares[at]?.id === id || hangs(from[at] ?? -1));
  return net.squares.flatMap((s, i) => (folded.includes(s.id) && !hangs(i) ? [s.id] : []));
}

/** Whether squares are folded as moves fold them: in reading order, each from one that stands. */
export function isFolded(net: Net, value: unknown): value is readonly string[] {
  if (!Array.isArray(value)) return false;
  const kept = net.squares.map((s) => s.id).filter((id) => value.includes(id));
  return (
    JSON.stringify(kept) === JSON.stringify(value) &&
    kept.every((id) => foldRefusal(net, kept, id) === null)
  );
}

/** What a step of a lesson asks of a net's squares: these folded up from the bottom and no other. */
export type FoldedGoal = { readonly folded: readonly string[] };

/** Faces of a net, by their IDs; what the net makes of them is for its own check. */
export function readFolded(value: unknown, errors: SceneError[]): FoldedGoal | undefined {
  const path = "/goal/folded";
  const before = errors.length;
  const folded = (array(value, path, errors, 1, squaresInNet - 1) ?? []).map(
    (id, i) => readName(id, pointer(path, i), errors) ?? "",
  );
  return errors.length > before ? undefined : { folded };
}

/** What a goal of squares folded lacks in its net, or null: a bottom, and folds that lead to it. */
export function foldedError({ folded }: FoldedGoal, net: Net): SceneError | null {
  if (net.bottom === null) {
    return {
      path: "/net",
      message: 'the member "bottom" is missing: the goal folded folds from it',
    };
  }
  return isFolded(net, folded)
    ? null
    : {
        path: "/goal/folded",
        message: "faces of the net in reading order, each folded from one that stands",
      };
}

/** The square across from another once the net is folded. */
export function acrossFrom(net: Net, id: string): NetSquare | undefined {
  const { faces } = rolled(net, 0);
  const at = faces[net.squares.findIndex((s) => s.id === id)];
  const way = at === undefined ? null : faceOf(negative(ways[at]));
  return net.squares.find((_, i) => faces[i] === way);
}
