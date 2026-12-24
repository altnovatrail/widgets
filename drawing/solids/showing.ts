// What the panel of solids shows of the state where the layout lays each figure, worked out with no
// DOM: the building from the eye, or the plan given in its place, the cubes put on a wall, the
// squares painted, the eye's view with
// its ring beside the view a look is laid beside, the numbers written on the plan and the square
// chosen there, a supposition's dots and its rings on the dice, the cuts taken out of a block and
// its layers lifted, the squares of a net folded and the cube they make so far, and over them what
// a showing of the solver's lays; every part with its label, what it
// shows of the state and, for a part drawn in depth, its faces in sight as its outline; and the
// marks on parts — the thing chosen, a lesson's parts and its next tap, the tutor's highlights and
// the keys' cursor —, each round its part at a distance of its own. No part moves with the state but
// a tower of a wall, which grows by the cubes put on it within the room of the whole wall, and what
// a layer lifted takes up with it.

import { cutPart, layerPart } from "../../kinds/solids/block.js";
import { eyeView, type Move, type State, supposition } from "../../kinds/solids/kind.js";
import { netPart } from "../../kinds/solids/net.js";
import { boxPart, type Scene } from "../../kinds/solids/scene.js";
import { type Rows, rowName } from "../../kinds/solids/views.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
import { allMarks, type Mark } from "../solver.js";
import type { Showing } from "./answer.js";
import { layBlock } from "./block.js";
import { type LaidBuilding, type LaidTower, layBuilding, polygon } from "./building.js";
import { countFigures } from "./counting.js";
import { layDice } from "./die.js";
import { captionUnder, layEye, layView, rings } from "./grid.js";
import { type Layout, PANEL } from "./layout.js";
import { type Figure, layFold, layNet } from "./net.js";
import { type LaidPlan, layPlan, planAnswer, planMakers, planPart } from "./plan.js";
import {
  arrowLabel,
  blockCubeLabel,
  cubeLabel,
  cubesWords,
  cutLabel,
  foldedWords,
  foldLabel,
  type Language,
  layerLabel,
  said,
  squareName,
  supposedWords,
  towerLabel,
} from "./text.js";
import { layWall } from "./wall.js";

export { inPanel, markBox } from "../expr/showing.js";

/** A part as the panel reports it, before the camera puts it on the screen. */
export interface ShownPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
  /** Its faces in sight, where it is drawn in depth: polygons within its box. */
  readonly outline?: readonly (readonly Point[])[];
  /** What it shows of the state, as text. */
  readonly look: string;
}

/** What the panel lays for a state: its figures, back to front, and its parts in order. */
export interface Shown {
  readonly figures: readonly Figure[];
  readonly parts: readonly ShownPart[];
}

/** A building's towers and their cubes in sight as parts, each with its faces as its outline. */
function towerParts(
  rows: Rows,
  laid: LaidBuilding,
  lang: Language,
  wall = false,
): Map<string, ShownPart[]> {
  const out = new Map<string, ShownPart[]>();
  for (const tower of laid.towers) out.set(tower.id, partsOfTower(rows, tower, lang, wall));
  return out;
}

function partsOfTower(rows: Rows, t: LaidTower, lang: Language, wall: boolean): ShownPart[] {
  if (t.box === null) return [];
  const row = rowName(rows.length, t.row - 1);
  const parts: ShownPart[] = [
    {
      id: t.id,
      label: towerLabel(row, t.place, t.cubes.length, lang),
      box: t.box,
      outline: t.faces,
      look: wall ? cubesWords(t.cubes.length, lang) : "",
    },
  ];
  for (const c of t.cubes) {
    if (c.box === null) continue;
    parts.push({
      id: c.id,
      label: cubeLabel(row, t.place, c.level, lang, c.added),
      box: c.box,
      outline: c.faces,
      look: c.added ? said(lang).added : "",
    });
  }
  return parts;
}

/**
 * The block as the state has it, its layers a showing outlines: its layers, its cubes in sight and
 * its cuts, then its arrow.
 */
function shownBlock(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  outlined: readonly string[],
): Shown {
  const frame = l.block;
  if (frame === null) return { figures: [], parts: [] };
  const w = said(lang);
  const now = { taken: state.taken ?? [], lifted: state.lifted ?? [] };
  const laid = layBlock(frame.block, now, frame.options, frame.at);
  const parts: ShownPart[] = [
    ...laid.layers.map((layer) => ({
      id: layer.id,
      label: layerLabel(layer.level, layer.cubes, lang),
      box: layer.box,
      outline: layer.faces,
      look: layer.lifted ? w.lifted : "",
    })),
    ...laid.cubes.map(({ id, box, faces, cube }) => ({
      id,
      label: blockCubeLabel(cube.x + 1, cube.y + 1, cube.z + 1, lang),
      box,
      outline: faces,
      look: "",
    })),
    ...laid.cuts.map((cut) => ({
      id: cut.id,
      label: cutLabel(cut.label, lang),
      box: cut.box,
      outline: cut.faces,
      look: cut.taken ? w.taken : "",
    })),
    ...arrowPart(scene, laid, lang),
  ];
  const caption = captionUnder(frame.laid.box, frame.caption, l.sizes).figures;
  const outlines = makersOutlined(laid.layers, outlined);
  return { figures: [...laid.figures, ...outlines, ...caption], parts };
}

/** The net as the state has it, its squares a showing outlines, and the cube beside it. */
function shownNet(state: State, l: Layout, lang: Language, outlined: readonly string[]): Shown {
  const frame = l.net;
  if (frame === null) return { figures: [], parts: [] };
  const w = said(lang);
  const { squares: own } = frame.net;
  const name = (id: string) => {
    const at = own.findIndex((q) => q.id === id);
    return squareName(own[at]?.look ?? null, at + 1, lang);
  };
  const laid = layNet(frame.net, state.folded ?? [], l.sizes, frame.at);
  const figures: Figure[] = [...laid.figures];
  for (const { id, box } of laid.squares) {
    if (outlined.includes(id)) figures.push(rect("maker", box.x, box.y, box.width, box.height));
  }
  const parts: ShownPart[] = [
    { id: "net", label: w.net, box: laid.box, look: "" },
    ...laid.squares.map(({ id, square, box, face, twice }) => ({
      id,
      label: name(square.id),
      box,
      look: [face === null ? "" : w.side[face], twice ? w.twice : ""]
        .filter((x) => x !== "")
        .join(", "),
    })),
  ];
  if (frame.fold !== null) {
    const cube = layFold(laid, l.sizes, frame.fold);
    figures.push(...cube.figures);
    const faces = cube.faces.map(({ face, squares }) => ({
      face,
      names: squares.map((q) => name(q.id)),
    }));
    parts.push({
      id: "folded",
      label: foldLabel(lang),
      box: cube.box,
      look: foldedWords(faces, lang),
    });
  }
  return { figures, parts };
}

/** The arrow at a building's front as a part, where it is drawn. */
const arrowPart = (
  scene: Scene,
  laid: { readonly arrow: Box | null },
  lang: Language,
): ShownPart[] =>
  laid.arrow === null
    ? []
    : [{ id: "arrow", label: arrowLabel(scene.words.arrow, lang), box: laid.arrow, look: "" }];

/**
 * The panel as the state shows it, the square of the plan chosen by a tap before a card, or none:
 * the figures where the layout lays them, and every part in order — the building's towers each
 * with its cubes in sight, its arrow, a building beside, or the plan given, its squares and its
 * arrow; a block's layers, cubes and cuts, or a net, its squares and the cube beside it; each view
 * and its squares, the eye's view; the plan and its squares; each die and its
 * faces in sight, the flat faces; the row of options and its things. A showing of the solver's,
 * where one is laid, fades the towers a view does not show, outlines the towers that make it over
 * the building, or their squares on the plan given, or a block's layers to lift, paints the squares of an answer faded over
 * their grid, writes the plan's numbers and lays a flat face's dots, brings the hidden cubes out
 * at their building's left and numbers the cubes counted. No showing adds a part or moves one.
 */
export function shown(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  square: string | null,
  showing?: Showing,
): Shown {
  const s = l.sizes;
  const w = said(lang);
  const figures: Figure[] = [];
  const parts: ShownPart[] = [];
  for (const own of [
    shownBlock(scene, state, l, lang, showing?.makers ?? []),
    shownNet(state, l, lang, showing?.makers ?? []),
  ]) {
    figures.push(...own.figures);
    parts.push(...own.parts);
  }
  // What a showing of the count lays over a building: none where no showing is laid.
  const counted = (laid: LaidBuilding): Drawn[] =>
    showing === undefined ? [] : countFigures(laid, showing, s, PANEL[l.device].side);
  const b = l.building;
  if (b !== null) {
    const faded = new Set(showing?.faded ?? []);
    const laid = layBuilding(b.rows, { ...b.options, eye: state.eye ?? "front", faded }, b.at);
    figures.push(...laid.figures);
    figures.push(...makersOutlined(laid.towers, showing?.makers ?? []));
    figures.push(...counted(laid));
    for (const list of towerParts(b.rows, laid, lang).values()) parts.push(...list);
    parts.push(...arrowPart(scene, laid, lang));
  }
  const wall = l.wall;
  if (wall !== null && scene.wall !== null) {
    const laid = layWall(wall.rows, scene.wall, state.added ?? {}, wall.options, wall.at);
    figures.push(...laid.figures);
    const towers = towerParts(wall.rows, laid, lang, true);
    for (const [i, place] of laid.places.entries()) {
      parts.push(
        ...(towers.get(place.id) ?? [
          {
            id: place.id,
            label: towerLabel("front", i + 1, 0, lang),
            box: place.box,
            look: cubesWords(0, lang),
          },
        ]),
      );
    }
    parts.push(...arrowPart(scene, laid, lang));
  }
  for (const other of l.beside) {
    const laid = layBuilding(other.rows, other.options, other.at);
    figures.push(...laid.figures);
    figures.push(...counted(laid));
    for (const list of towerParts(other.rows, laid, lang).values()) parts.push(...list);
  }
  for (const frame of [b, wall, ...l.beside]) {
    if (frame !== null) figures.push(...captionUnder(frame.laid.box, frame.caption, s).figures);
  }
  const givenPlan = l.given;
  if (givenPlan !== null) {
    figures.push(...givenPlan.figures);
    figures.push(...planMakers(givenPlan, showing?.makers ?? [], showing?.faded ?? [], s));
    figures.push(...captionUnder(givenPlan.room, givenPlan.caption, s).figures);
    parts.push(...planParts(givenPlan, null));
    if (givenPlan.arrow !== null) {
      const label = arrowLabel(scene.words.arrow, lang);
      parts.push({ id: "arrow", label, box: givenPlan.arrow, look: "" });
    }
  }
  const rows = scene.rows;
  for (const v of l.views) {
    const laid = layView(
      v.view,
      rows,
      v.caption,
      state.painted[v.view.id] ?? [],
      s,
      v.at,
      lang,
      v.levels,
    );
    figures.push(...laid.figures);
    figures.push(...answerSquares(laid.grid, showing?.squares[v.view.id] ?? [], s.square));
    parts.push({ id: laid.id, label: laid.label, box: laid.box, look: "" });
    for (const q of laid.squares) {
      parts.push({ id: q.id, label: q.label, box: q.box, look: q.filled ? w.filled : "" });
    }
  }
  const eye = eyeView(scene, state);
  const given = l.views.find((v) => v.view.id === eye?.view);
  if (eye !== null && l.eye !== null && given !== undefined && "shows" in given.view) {
    const laid = layEye(eye.shows, l.eye.levels, s, l.eye.at, lang);
    figures.push(...laid.figures);
    figures.push(
      ...rings(
        eye.shows,
        given.view.shows,
        eye.ring,
        { eye: laid.grid, given: given.laid.grid },
        s,
      ),
    );
    parts.push({ id: laid.id, label: laid.label, box: laid.box, look: "" });
  }
  if (l.plan !== null && rows !== null) {
    const at = { x: l.plan.box.x, y: l.plan.box.y };
    const laid = layPlan(rows, scene.ground, state.filled ?? {}, square, s, at, lang);
    figures.push(...laid.figures);
    figures.push(...planAnswer(laid, showing?.plan ?? {}, s));
    parts.push(...planParts(laid, square, w.chosen));
  }
  if (l.dice !== null) {
    const laid = layDice(scene, state, s, l.width, l.dice, lang, showing?.dots);
    const breaks = supposition(scene, state)?.breaks ?? [];
    for (const die of laid.dice) {
      figures.push(...die.figures);
      parts.push({
        id: die.id,
        label: die.label,
        box: die.shape,
        outline: die.faces.map((f) => f.outline),
        look: "",
      });
      for (const f of die.faces) {
        parts.push({
          id: f.id,
          label: f.label,
          box: f.box,
          outline: [f.outline],
          look: breaks.includes(f.id) ? w.breaks : "",
        });
      }
    }
    for (const flat of laid.flats) {
      figures.push(...flat.figures);
      parts.push({
        id: flat.id,
        label: flat.label,
        box: flat.shape,
        look: flat.supposed === null ? "" : supposedWords(flat.supposed, lang),
      });
    }
    // The rings lie over the dice and the flat faces they ring.
    figures.push(...laid.figures);
  }
  if (l.box !== null) {
    figures.push(...l.box.figures);
    parts.push({ id: l.box.id, label: l.box.label, box: l.box.box, look: "" });
    for (const t of l.box.things) {
      figures.push(...t.figures);
      parts.push({
        id: t.id,
        label: t.label,
        box: t.box,
        look: state.chosen === t.thing ? w.chosen : "",
      });
    }
  }
  return { figures, parts };
}

/**
 * The plan and its squares as parts, each square with the number on it and, where a tap chose it
 * before a card, that it is chosen.
 */
function planParts(laid: LaidPlan, square: string | null, chosen = ""): ShownPart[] {
  return [
    { id: laid.id, label: laid.label, box: laid.box, look: "" },
    ...laid.squares.map((q): ShownPart => {
      const look = [q.number === null ? "" : String(q.number), q.square === square ? chosen : ""];
      return {
        id: q.id,
        label: q.label,
        box: q.box,
        look: look.filter((x) => x !== "").join(", "),
      };
    }),
  ];
}

/** The outline of each tower that makes a view, or layer to lift, along its faces in sight, where any is. */
const makersOutlined = (
  among: readonly { readonly id: string; readonly faces: readonly (readonly Point[])[] }[],
  makers: readonly string[],
): Drawn[] =>
  among
    .filter((t) => makers.includes(t.id))
    .flatMap((t) => t.faces.map((face) => polygon("maker", face)));

/**
 * The squares of an answer painted faded over a grid, each "<column>-<level>" at its place: the
 * grid's columns from its left, its levels from its foot.
 */
function answerSquares(grid: Box, squares: readonly string[], side: number): Drawn[] {
  const levels = Math.round(grid.height / side);
  return squares.map((name) => {
    const [column = 1, level = 1] = name.split("-").map(Number);
    const x = grid.x + (column - 1) * side;
    const y = grid.y + (levels - level) * side;
    return rect("answer-square", x, y, side, side);
  });
}

/**
 * The parts a move acts on, as a tap makes it: the square it paints, the thing it chooses, the
 * square of the plan it writes on and the card it writes, the tower a cube goes on, the cut it takes,
 * the layer it lifts and the square of a net it folds. A look and a
 * supposition are a fork's options, no tap's, and mark no part.
 */
export function tapped(stage: { readonly move: Move }): readonly string[] {
  const move = stage.move as Readonly<Record<string, unknown>>;
  const fill = move.fill as { readonly at?: unknown; readonly number?: unknown } | undefined;
  if (typeof fill?.at === "string" && typeof fill.number === "number") {
    return [planPart(fill.at), boxPart(String(fill.number))];
  }
  for (const name of ["paint", "add"]) {
    if (typeof move[name] === "string") return [move[name] as string];
  }
  if (typeof move.choose === "string") return [boxPart(move.choose)];
  if (typeof move.take === "string") return [cutPart(move.take)];
  if (typeof move.lift === "number") return [layerPart(move.lift)];
  if (typeof move.fold === "string") return [netPart(move.fold)];
  return [];
}

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the thing chosen;
 * a lesson's parts, its next tap where the step shows the best path, the tutor's highlights and the
 * keys' cursor.
 */
export function panelMarks(
  state: State,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...(state.chosen === null ? [] : [{ id: boxPart(state.chosen), kind: "chosen" }]),
    ...allMarks(tapped, lesson, undefined, highlights, cursor),
  ];
}
