// The parts of a scene of dots, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name: each piece of a drawing of lines or of squared paper, "piece-2",
// each point, "point:T", and each stretch of a line between neighbouring points, "seg:T-P"; each
// band, "band-c", and each of its sides, "band-c:2"; each stick and empty place of a lattice of
// sticks by its name, "1.0-2.0", and each cell, "cell-1.0"; each symbol of a text of digits, "s1",
// and each of its places, "s1:top"; a plane figure, "plane", each of its sides, "side-2", each side
// inside it, "inner-1", and each run of sides with one length, "run-1", the part of it the scene
// names, "part", each rectangle inside it, "inside-1", and each strip of the path round one,
// "path-top"; a figure on squared paper, "figure-1", each cell of the sheet, "cell-1.0", and the
// squares its halves are joined into, "joined"; a sheet cut apart, "sheet", its sides, "edge-top", each cut, "cut-1", and the two edges
// it makes, "cut-1:2", its parts, "piece-2", and the button that draws them apart, "button-apart"; each
// triangle in its rectangle, "triangle-1" and "rectangle-1", each place its top slides to, "top:4", the height, "height", and its button,
// "button-height"; each point of a ring, "point:A"; each point of a picture of angles, "point:A", each
// two points of a line of it, neighbours first, "seg:A-B", and each angle marked, "angle:BAC"; of a
// picture of areas its points and lines in the same way, each figure, "area:ABD", and its triangle,
// "triangle-1", the places of the tip, "top:4", and its heights, "height-1"; of a figure with half
// circles the figure, "shape", and each of them, "bulge-1" and "hollow-1"; the line with half
// circles, "line", each of them, "above-1", each dividing point, "dot-above-1", each side's sum,
// "sum-above", and the buttons that move a point, "button-left" and "button-right"; the row of
// options, "box", and each of its things, "box-6" or a sum by its ID; and where the scene keeps
// copies, their line, "copies", and its empty copy, "copy-new". They follow the scene alone, never
// the layout, so a part keeps its ID on an iPad and on a phone. A copy kept, "copy:1.2", comes with
// the state and is the panel's alone.
//
// A lesson's step may hide the row of options whole, by "box", or a thing of it by its own name, so that the
// box comes on one scene from a later step with every other part where it stood; a box whose every
// thing is hidden goes whole. No other part of dots hides.
import { hiddenSection } from "../hidden.js";
import { anglePart, sidesOf } from "./angles.js";
import { insidePart, stripPart, strips } from "./areas.js";
import { bandPart, sidePart } from "./bands.js";
import { copiesPart, newCopyPart } from "./copies.js";
import { ringPart } from "./degrees.js";
import { placePart } from "./digits.js";
import { pointPart, stretchPart } from "./pieces.js";
import { edgePart, innerPart, PLANE_PART, runPart } from "./plane.js";
import { regionParts } from "./regionsParts.js";
import { roundParts } from "./roundsParts.js";
import { PART_PART } from "./scaled.js";
import { boxPart, piecePart, type Scene } from "./scene.js";
import {
  APART_BUTTON,
  cutEdgePart,
  cutPart,
  SHEET_PART,
  sheetPieces,
  sheetSidePart,
  sheetSides,
} from "./sheet.js";
import { figurePart, JOINED_PART } from "./squares.js";
import { cellPart, type Place, placeOf, type Sticks } from "./sticks.js";
import { HEIGHT_BUTTON, HEIGHT_PART, rectanglePart, topPart, trianglePart } from "./triangle.js";

export { pointPart, stretchPart };

export type Part = {
  readonly id: string;
  readonly of:
    | "piece"
    | "point"
    | "stretch"
    | "band"
    | "side"
    | "place"
    | "cell"
    | "symbol"
    | "symbol-place"
    | "plane"
    | "edge"
    | "inner"
    | "run"
    | "part"
    | "inside"
    | "strip"
    | "figure"
    | "square"
    | "joined"
    | "sheet"
    | "cut"
    | "triangle"
    | "rectangle"
    | "top"
    | "height"
    | "angle"
    | "area"
    | "arc"
    | "sum"
    | "button"
    | "box"
    | "item"
    | "copies"
    | "copy";
};

/** The part of the row of options, round its cells. */
export const BOX_PART = "box";

/**
 * The places of a lattice of sticks in the order the panel lays them, a stick given or an empty
 * place alike: by the middle of each from the top down, and on one height from the left.
 */
export function placesInOrder(sticks: Pick<Sticks, "lying" | "empty">): string[] {
  // Twice a middle's steps are whole: a stick across has its middle half a step right of its
  // point, one standing half a step under it.
  const middle = (name: string) => {
    const { x, y, across } = placeOf(name) as Place;
    return across ? { x: 2 * x + 1, y: 2 * y } : { x: 2 * x, y: 2 * y + 1 };
  };
  return [...sticks.lying, ...sticks.empty]
    .map((name) => ({ name, at: middle(name) }))
    .sort((a, b) => a.at.y - b.at.y || a.at.x - b.at.x)
    .map(({ name }) => name);
}

/** The things of the row of options in its order: its sums by their IDs, or its numbers. */
export const boxThings = (scene: Pick<Scene, "box" | "sums">): readonly (number | string)[] =>
  scene.sums.length > 0 ? scene.sums.map((sum) => sum.id) : scene.box;

/** What a lesson's step hides of the row of options: the box whole, or which of its things by their parts. */
export const boxHidden = (scene: Pick<Scene, "box" | "sums">, hidden: readonly string[]) =>
  hiddenSection(BOX_PART, boxThings(scene).map(boxPart), hidden);

/**
 * The parts of a sheet cut apart, of a triangle in its rectangle, of a ring of points, of angles,
 * of areas and of half circles.
 */
function figuredParts({
  sheet,
  triangle,
  ring,
  angles,
  regions,
  rounds,
  goal,
  plays,
}: Pick<
  Scene,
  "sheet" | "triangle" | "ring" | "angles" | "regions" | "rounds" | "goal" | "plays"
>): Part[] {
  return [
    ...(sheet === null
      ? []
      : ([
          { id: SHEET_PART, of: "sheet" },
          ...sheetSides.map((side) => ({ id: sheetSidePart(side), of: "edge" })),
          ...sheet.cuts.flatMap(({ number }) => [
            { id: cutPart(number), of: "cut" },
            { id: cutEdgePart(number, 1), of: "edge" },
            { id: cutEdgePart(number, 2), of: "edge" },
          ]),
          ...sheetPieces(sheet).map(({ number }) => ({ id: piecePart(number), of: "piece" })),
          ...(plays.has("apart") ? [{ id: APART_BUTTON, of: "button" }] : []),
        ] as Part[])),
    ...(triangle?.tops ?? []).flatMap((_, i): Part[] => [
      { id: rectanglePart(i + 1), of: "rectangle" },
      { id: trianglePart(i + 1), of: "triangle" },
    ]),
    ...(plays.has("slide") && triangle !== null
      ? Array.from(
          { length: triangle.base + 1 },
          (_, at): Part => ({
            id: topPart(at),
            of: "top",
          }),
        )
      : []),
    ...(plays.has("height") || (triangle?.dashed && triangle.tops.length === 1)
      ? [{ id: HEIGHT_PART, of: "height" } as Part]
      : []),
    ...(plays.has("height") ? [{ id: HEIGHT_BUTTON, of: "button" } as Part] : []),
    ...(ring?.wants ?? []).map((_, i): Part => ({ id: ringPart(i), of: "point" })),
    ...(angles === null
      ? []
      : [
          ...angles.points.map(({ name }): Part => ({ id: pointPart(name), of: "point" })),
          ...sidesOf(angles).map(
            (side): Part => ({
              id: stretchPart(...(side.split("") as [string, string])),
              of: "stretch",
            }),
          ),
          ...angles.corners.map(({ at }): Part => ({ id: anglePart(at), of: "angle" })),
        ]),
    ...(regions === null
      ? []
      : regionParts(
          regions,
          goal !== null && "regions" in goal ? goal.regions : null,
          plays.has("slide"),
        )),
    ...(rounds === null ? [] : roundParts(rounds, plays.has("shift"))),
  ];
}

/**
 * Every part of the scene, in the order the panel reports them: the pieces, the points and the
 * stretches of a drawing; each band and then its sides, from its first corner; the places of a
 * lattice of sticks and its cells, row by row; each symbol of a text and then its places; a plane
 * figure and then its sides, from its first corner, the sides inside it, the runs of sides, the
 * part of it the scene names, the rectangles inside it and the strips of the path; each figure on
 * squared paper and then the cells of the sheet, row by row, and the squares its halves make, where
 * the scene joins them; a sheet cut apart, its sides, its cuts each with its two edges, its parts
 * and its button; each rectangle and its triangle, the places a top slides to, the height and its button, where the scene draws
 * one; the points of a ring; the points, the sides and the angles of a picture of angles, or the points,
 * the sides, the figures, the triangles, the places of the tip and the heights of a picture of
 * areas; a figure with its half circles, or a line with them, its dividing points, its sums and its
 * buttons; the row of options and its things in the box's order; and the line of copies and its
 * empty copy, where the scene keeps them. The box or a thing of it that the step's hidden parts
 * name is left out; any other name hides nothing, so a module's gate refuses a step whose view
 * names one.
 */
export function parts(
  scene: Pick<
    Scene,
    | "drawing"
    | "bands"
    | "sticks"
    | "digits"
    | "plane"
    | "squares"
    | "sheet"
    | "triangle"
    | "ring"
    | "angles"
    | "regions"
    | "rounds"
    | "goal"
    | "box"
    | "sums"
    | "plays"
  >,
  hidden: readonly string[] = [],
): Part[] {
  const { drawing, sticks, digits } = scene;
  const out: Part[] = [
    ...drawing.pieces.map((piece): Part => ({ id: piecePart(piece.number), of: "piece" })),
    ...drawing.points.map((point): Part => ({ id: pointPart(point.name), of: "point" })),
    ...drawing.stretches.map(
      (stretch): Part => ({ id: stretchPart(stretch.from, stretch.to), of: "stretch" }),
    ),
  ];
  for (const band of scene.bands) {
    out.push({ id: bandPart(band.id), of: "band" });
    for (let side = 1; side <= band.corners.length; side++) {
      out.push({ id: sidePart(band.id, side), of: "side" });
    }
  }
  if (sticks !== null) {
    out.push(...placesInOrder(sticks).map((name): Part => ({ id: name, of: "place" })));
    for (let y = 0; y < sticks.down - 1; y++) {
      for (let x = 0; x < sticks.across - 1; x++) out.push({ id: cellPart(x, y), of: "cell" });
    }
  }
  for (const symbol of digits?.symbols ?? []) {
    out.push({ id: symbol.id, of: "symbol" });
    out.push(
      ...symbol.places.map((place): Part => ({ id: placePart(symbol, place), of: "symbol-place" })),
    );
  }
  if (scene.plane !== null) {
    out.push({ id: PLANE_PART, of: "plane" });
    out.push(...scene.plane.sides.map((side): Part => ({ id: edgePart(side.number), of: "edge" })));
    out.push(
      ...scene.plane.inner.map((side): Part => ({ id: innerPart(side.number), of: "inner" })),
      ...scene.plane.runs.map((run): Part => ({ id: runPart(run.number), of: "run" })),
      ...(scene.plane.part === null ? [] : [{ id: PART_PART, of: "part" } as const]),
      ...scene.plane.inside.map((one): Part => ({ id: insidePart(one.number), of: "inside" })),
      ...(scene.plane.path === null
        ? []
        : strips.map((strip): Part => ({ id: stripPart(strip), of: "strip" }))),
    );
  }
  if (scene.squares !== null) {
    out.push(
      ...scene.squares.figures.map(
        (figure): Part => ({ id: figurePart(figure.number), of: "figure" }),
      ),
    );
    for (let y = 0; y < scene.squares.down; y++) {
      for (let x = 0; x < scene.squares.across; x++) {
        out.push({ id: cellPart(x, y), of: "square" });
      }
    }
    if (scene.plays.has("join")) out.push({ id: JOINED_PART, of: "joined" });
  }
  out.push(...figuredParts(scene));
  const things = boxThings(scene).map(boxPart);
  const box = boxHidden(scene, hidden);
  if (things.length > 0 && !box.whole) {
    out.push({ id: BOX_PART, of: "box" });
    out.push(...things.flatMap((id): Part[] => (box.members.has(id) ? [] : [{ id, of: "item" }])));
  }
  // Copies are of a drawing's pieces: the kind keeps none on a scene that draws no point.
  if (scene.plays.has("keep") && drawing.points.length > 0) {
    out.push({ id: copiesPart, of: "copies" }, { id: newCopyPart, of: "copy" });
  }
  return out;
}

/** The row of options, numbers or sums, that a task's own buttons say already, by their parts. */
export const offered = (scene: Pick<Scene, "box" | "sums">): readonly string[] =>
  boxThings(scene).length > 0 ? [BOX_PART] : [];
