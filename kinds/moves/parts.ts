// The parts of a scene of moves, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name. Of jugs: the tap, each jug with the number of litres
// under it, the sink. Of a road: each mover, the gap between them and the button of a minute. Of
// both the log, its lines counted from the top, the first the state before any move, and in each
// line its numbers; or, where the scene tells two ways, the log of each. Of a road with a riddle's
// row the numbers of the row stand in place of the button and the log. They follow the scene alone,
// never the state or the layout. A lesson's step may hide a number, so that a child finds it: of a
// jug, of the gap, of a line, or a line's every number.
import { GAP, type Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "tap" | "sink" | "gap" | "minute" | "log" }
  | { readonly id: string; readonly of: "jug" | "level"; readonly jug: string }
  | { readonly id: string; readonly of: "mover"; readonly mover: string }
  | { readonly id: string; readonly of: "way"; readonly way: string }
  | { readonly id: string; readonly of: "option"; readonly number: number }
  | {
      readonly id: string;
      readonly of: "line";
      readonly line: number;
      readonly way: string | null;
    }
  | {
      readonly id: string;
      readonly of: "number";
      readonly line: number;
      /** The jug or the mover whose number it is, or `gap`. */
      readonly column: string;
    };

export const TAP = "tap";
export const SINK = "sink";
export { GAP };
export const MINUTE = "minute";
export const LOG = "log";
export const jugPart = (id: string): string => `jug-${id}`;
export const levelPart = (id: string): string => `level-${id}`;
export const moverPart = (id: string): string => `mover-${id}`;
export const wayPart = (id: string): string => `way-${id}`;
/** A number of a riddle's row. */
export const optionPart = (n: number): string => `number-${n}`;
/** A line of the log, or of a way's, counted from 0 at the top. */
export const linePart = (line: number, way: string | null = null): string =>
  `${way === null ? LOG : wayPart(way)}.${line}`;
/** A number of a line of the log, by its column: a jug's or a mover's, or the gap's. */
export const numberPart = (line: number, column: string): string => `${linePart(line)}.${column}`;

/** The columns of a scene's log, from the left: a jug or a mover by its ID, and the gap, `GAP`. */
export const columns = (scene: Scene): readonly string[] =>
  scene.mode === "jugs"
    ? scene.jugs.map(({ id }) => id)
    : [...scene.road.movers.map(({ id }) => id), GAP];

/** The lines of a way's log: as many as the longer way needs, so that both logs are of one height. */
export const wayLines = (scene: Scene): number =>
  scene.mode === "jugs" ? Math.max(0, ...(scene.ways ?? []).map(({ lines }) => lines.length)) : 0;

/** Whether a step hides a number of a line: it alone, or its line whole. */
export const numberHidden = (hidden: ReadonlySet<string>, line: number, column: string): boolean =>
  hidden.has(linePart(line)) || hidden.has(numberPart(line, column));

const pictured = (scene: Scene): Part[] => {
  if (scene.mode === "road") {
    return [
      ...scene.road.movers.map(({ id }): Part => ({ id: moverPart(id), of: "mover", mover: id })),
      { id: GAP, of: "gap" },
      ...(scene.box ?? []).map((n): Part => ({ id: optionPart(n), of: "option", number: n })),
      ...(scene.minute ? [{ id: MINUTE, of: "minute" } as const] : []),
    ];
  }
  const jugs = scene.jugs.flatMap(({ id }): Part[] => [
    { id: jugPart(id), of: "jug", jug: id },
    { id: levelPart(id), of: "level", jug: id },
  ]);
  return scene.tap ? [{ id: TAP, of: "tap" }, ...jugs, { id: SINK, of: "sink" }] : jugs;
};

function logged(scene: Scene): Part[] {
  if (scene.mode === "jugs" && scene.ways !== null) {
    return scene.ways.flatMap(({ id: way }): Part[] => [
      { id: wayPart(way), of: "way", way },
      ...Array.from(
        { length: wayLines(scene) },
        (_, line): Part => ({ id: linePart(line, way), of: "line", line, way }),
      ),
    ]);
  }
  if (scene.mode === "road" && scene.box !== null) return [];
  const all: Part[] = [{ id: LOG, of: "log" }];
  for (let line = 0; line <= scene.log; line++) {
    all.push({ id: linePart(line), of: "line", line, way: null });
    for (const column of columns(scene)) {
      all.push({ id: numberPart(line, column), of: "number", line, column });
    }
  }
  return all;
}

/**
 * Every part of the scene, in its order: the picture's from the left, then the log's from the top,
 * but the numbers the step's hidden parts hide. Any other ID hides nothing: a line hidden is there
 * with its numbers asked.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  const gone = new Set(hidden);
  return [...pictured(scene), ...logged(scene)].filter((part) => {
    if (part.of === "number") return !numberHidden(gone, part.line, part.column);
    return !((part.of === "level" || part.of === "gap") && gone.has(part.id));
  });
}
