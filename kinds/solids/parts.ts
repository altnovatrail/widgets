// The parts of a scene of solids at its start, the eye at the front, each with its ID, which the
// widget's parts carry and a handle, a mark and a lesson's step name: a tower that holds a cube in
// sight by its row and place, "back-1", "middle-1" between the back and the front on a building of
// three rows, the row "front" alone on a building of one row, and each cube in sight by its level
// from the table, "back-2-1", a building beside's after its ID and a dash, "leo-front-2"; a place
// of a wall, "front-4", a tower of none before a cube is put on it; the arrow, "arrow"; a view,
// "view-<id>", and each square of its grid, "view-<id>-<column>-<level>", none for a view asked;
// the plan, "plan", and each square of the floor, "plan-back-2", the plan to fill and the plan
// given in place of the building, whose towers are then no parts; a die by its ID, each face in
// sight, "<die>-top", and a flat face, "face-<id>"; a layer of a block of cubes that shows a cube,
// "layer-2", each cube of it in sight by its place, its row from the back and its level,
// "cube-1-3-2", each cut the scene names, "cut-<id>", and the button that saws a painted one,
// "saw"; a tower of dice, "tower", each die of it from the table, "tower-1", and its faces in
// sight, "tower-1-front"; a track, "track", each square of it, "track-1", and the buttons that roll
// the die, "roll" and "roll-back"; a net, "net", each square of it by its face's ID, "net-star",
// and, where a learner folds it, the cube it makes, "folded"; cubes told without paint, their layer
// put round by the button "wrap"; what a learner builds by the views told, "stands", each square of
// it, "place-<place>-<row>" from the left and the front, and the button "take-off"; a tank, "tank",
// the stone beside it or in it, "stone", the water it moved, "water-layer", and the buttons "sink"
// and "lift-out"; two blocks, "block-first" and "block-second", a tap on either taking it apart, and
// the buttons "lay" and "lay-off" of copies of the first laid in the second; a closed box,
// "cuboid", each pair of its faces to lay flat, "flat-front-top", with the numbers a pair laid flat
// writes, its short sides "sides-front-top" and the square of its way "squares-front-top", the two
// faces laid flat, "flat", while a pair is, and the button "way"; the row of options, "box", and
// each thing, "box-<id>". They follow the scene, never the layout: which cubes are in sight is the
// small triangles of the drawing in depth that sight.ts works out. A state adds the layers and cubes
// of the whole once the layer is laid round the cubes without paint, and every cube of a block sawn
// apart, as a step that starts there names them. The eye's view, "eye", comes with a look's state
// and is the drawing's alone, and so are the cubes a cut taken out or a layer lifted brings in sight.
//
// A lesson's step may hide the row of options, "box", with its things, or a thing by its own name,
// so that the things come on one scene from a later step with every other part where it stood: a
// hidden thing keeps its cell, and the box goes whole, its own part with it, where every thing is
// hidden. A button, whatever it does, hides by its own part, "saw", its room kept; and so do the
// numbers of a pair of a box's faces, and the pair itself, its numbers with it, so that a step asks
// for what a later one writes. No other part hides.
import { hiddenSection } from "../hidden.js";
import { blockCube, cubesAtStart, cutPart, layerPart } from "./block.js";
import { offPart, placePart, standsPart } from "./build.js";
import { cubePart, floorOf, wallPart } from "./count.js";
import {
  cuboidPart,
  flatPart,
  isLaying,
  type Laying,
  layingPart,
  layings,
  sidesPart,
  squaresPart,
  wayPart,
} from "./cuboid.js";
import { facePart, inSight, inView, sidePart } from "./dice.js";
import type { State } from "./kind.js";
import { netPart } from "./net.js";
import { sawPart } from "./paint.js";
import { layOffPart, layPart, pairNames, pairPart } from "./pair.js";
import { boxPart, type Scene, type View } from "./scene.js";
import { cubesDrawn, sight } from "./sight.js";
import { layerButton, sinkPart, stonePart, tankPart, waterLayerPart } from "./tank.js";
import { towerDie, towerFace, towerFaces, towerWhole } from "./tower.js";
import { rollBackPart, rollPart, trackPart, trackSquare } from "./track.js";
import { gridOf, type Rows, squareName, towerPart } from "./views.js";
import { wrapPart } from "./wrap.js";

export type Part = {
  readonly id: string;
  readonly of:
    | "tower"
    | "cube"
    | "arrow"
    | "view"
    | "square"
    | "plan"
    | "floor"
    | "die"
    | "die-face"
    | "flat"
    | "layer"
    | "cut"
    | "net"
    | "net-square"
    | "folded"
    | "tower-die"
    | "track"
    | "track-square"
    | "stands"
    | "place"
    | "tank"
    | "stone"
    | "water"
    | "block"
    | "cuboid"
    | "flat-faces"
    | "pair"
    | "numbers"
    | "button"
    | "box"
    | "thing";
};

/** The part of a view, "view-<id>", and of a square of its grid by its column and level. */
export const viewPart = (view: string): string => `view-${view}`;
export const squarePart = (view: string, column: number, level: number): string =>
  `${viewPart(view)}-${squareName(column, level)}`;

/** What a lesson's step hides of the row of options: the box whole, or which of its things by their parts. */
export const boxHidden = (scene: Pick<Scene, "box">, hidden: readonly string[]) =>
  hiddenSection(
    "box",
    scene.box.map((thing) => boxPart(thing.id)),
    hidden,
  );

/** Whether a button that makes a move is laid on a step, which hides it by its own part. */
export const buttonLaid = (button: string, hidden: readonly string[]): boolean =>
  !hidden.includes(button);

/** The part of a square of the plan: "plan-" and its tower's part, "plan-back-2". */
export const planPart = (square: string): string => `plan-${square}`;

/**
 * How many levels high a view given from a side is laid: where the scene looks beside it, at least
 * as high as the building's tallest tower, so that the eye's view from any side stands on one
 * ground with it; else as its own columns ask.
 */
export function lookLevels(scene: Pick<Scene, "look" | "rows">, view: View): number {
  if (scene.look !== view.id || scene.rows === null) return 0;
  return Math.max(1, ...scene.rows.flat(), ...("shows" in view ? view.shows : []));
}

/**
 * The columns and levels of a view's grid: a picture's own columns, at least `levels` high; a
 * picture from above, a row of squares for each row; a grid to paint or a view asked, the
 * building's from its side.
 */
export function viewGrid(
  view: View,
  rows: Rows | null,
  levels = 0,
): { readonly columns: number; readonly levels: number } {
  if ("shows" in view)
    return { columns: view.shows.length, levels: Math.max(1, levels, ...view.shows) };
  if ("top" in view) return { columns: view.top[0]?.length ?? 0, levels: view.top.length };
  return gridOf(rows ?? [[0]], view.from);
}

/** A tower that holds a cube, with its part and the parts of it in sight from the front. */
interface Tower {
  readonly place: number;
  readonly parts: readonly Part[];
}

/**
 * The towers of a building that hold a cube, in the order the rows are written: each with the
 * tower's part, where a cube of it is in sight, and each cube in sight from the table up.
 */
function towers(rows: Rows, prefix = ""): Tower[] {
  const cubes = cubesDrawn(rows);
  const seen = new Set<number>();
  for (const { cube } of sight(cubes).values()) seen.add(cube);
  const out: Tower[] = [];
  let i = 0;
  rows.forEach((row, r) => {
    row.forEach((count, p) => {
      const inSightNow: Part[] = [];
      for (let level = 1; level <= count; level++, i++) {
        if (seen.has(i)) inSightNow.push({ id: prefix + cubePart(rows, r, p, level), of: "cube" });
      }
      if (count === 0) return;
      const tower: Part[] =
        inSightNow.length === 0 ? [] : [{ id: prefix + towerPart(rows, r, p), of: "tower" }];
      out.push({ place: p, parts: [...tower, ...inSightNow] });
    });
  });
  return out;
}

/**
 * What of the state adds parts or takes them off: the layer laid round a block, it sawn apart, a
 * layer of water lifted out, two faces of a box laid flat.
 */
type PartsState = Pick<State, "wrapped" | "sawn" | "out" | "shown" | "supposed">;

/** The cubes of a block in sight, layer by layer from the table, and the cuts it names. */
function blockParts(block: NonNullable<Scene["block"]>, { wrapped, sawn }: PartsState): Part[] {
  const bare = block.bare !== null && wrapped !== true;
  const cubes = bare ? cubesAtStart(block) : block.cubes;
  const seen = new Set([...sight(cubes).values()].map(({ cube }) => cube));
  const shown = sawn === true ? cubes : cubes.filter((_, i) => seen.has(i));
  // A layer is what it shows beside the cuts, which are parts of their own.
  const levels = Array.from({ length: block.high }, (_, z) => z).filter((z) =>
    shown.some((c) => c.z === z && !block.cuts.some((cut) => cut.cubes.includes(c))),
  );
  // The cubes without paint tell no layer of the whole, whose size a learner is to find.
  const layers = bare ? [] : levels;
  return [
    ...layers.map((z): Part => ({ id: layerPart(z + 1), of: "layer" })),
    ...shown.map((c): Part => ({ id: blockCube(c), of: "cube" })),
    ...block.cuts.map((cut): Part => ({ id: cutPart(cut.id), of: "cut" })),
    ...(block.bare === null ? [] : [{ id: wrapPart, of: "button" } as const]),
    ...(block.saw ? [{ id: sawPart, of: "button" } as const] : []),
  ];
}

/** What a learner builds, each place of its floor, and the button that has a tap take a cube off. */
const buildParts = ({ rows, places }: NonNullable<Scene["build"]>): Part[] => [
  { id: standsPart, of: "stands" },
  ...Array.from({ length: rows * places }, (_, i): Part => {
    return { id: placePart(i % places, Math.floor(i / places)), of: "place" };
  }),
  { id: offPart, of: "button" },
];

/** The tank, its stone, the layer of water lifted out, and the buttons that move the two. */
const tankParts = ({ after }: NonNullable<Scene["tank"]>, { out }: PartsState): Part[] => [
  { id: tankPart, of: "tank" },
  ...(after === null ? [] : [{ id: stonePart, of: "stone" } as const]),
  ...(out === true ? [{ id: waterLayerPart, of: "water" } as const] : []),
  ...(after === null ? [] : [{ id: sinkPart, of: "button" } as const]),
  { id: layerButton, of: "button" },
];

/** The two blocks, and the buttons that lay a layer of bricks and take it off. */
const pairParts = ({ brick }: NonNullable<Scene["pair"]>): Part[] => [
  ...pairNames.map((name): Part => ({ id: pairPart(name), of: "block" })),
  ...(brick ? [layOffPart, layPart].map((id): Part => ({ id, of: "button" })) : []),
];

/** What of a pair of a box's faces a step hides: the pair whole, its short sides, its square. */
export const layingHidden = (laying: Laying, hidden: readonly string[]) => {
  const whole = hidden.includes(layingPart(laying));
  return {
    whole,
    sides: whole || hidden.includes(sidesPart(laying)),
    squares: whole || hidden.includes(squaresPart(laying)),
  };
};

/** The closed box, and, where a learner lays its faces flat, the pairs of them and the button. */
function cuboidParts(
  { flat }: NonNullable<Scene["cuboid"]>,
  { shown, supposed }: PartsState,
  hidden: readonly string[],
): Part[] {
  const own: Part = { id: cuboidPart, of: "cuboid" };
  if (!flat) return [own];
  // A supposition that lays a pair flat lays it in place of the state's own.
  const laid = supposed && "along" in supposed && isLaying(supposed.along) ? true : shown;
  return [
    own,
    ...((laid ?? null) === null ? [] : [{ id: flatPart, of: "flat-faces" } as const]),
    ...layings.flatMap((laying): Part[] => {
      const out = layingHidden(laying, hidden);
      return [
        ...(out.whole ? [] : [{ id: layingPart(laying), of: "pair" } as const]),
        ...(out.sides ? [] : [{ id: sidesPart(laying), of: "numbers" } as const]),
        ...(out.squares ? [] : [{ id: squaresPart(laying), of: "numbers" } as const]),
      ];
    }),
    { id: wayPart, of: "button" },
  ];
}

/** The tower of dice, each die of it from the table up with its faces in sight. */
const towerParts = (tower: NonNullable<Scene["tower"]>): Part[] => [
  { id: towerWhole, of: "tower" },
  ...tower.dice.flatMap((_, i): Part[] => [
    { id: towerDie(i + 1), of: "tower-die" },
    ...towerFaces(tower, i + 1).map(
      (face): Part => ({ id: towerFace(i + 1, face), of: "die-face" }),
    ),
  ]),
];

/** The track, each square of it from the first, and the buttons that roll the die. */
const trackParts = (track: NonNullable<Scene["track"]>): Part[] => [
  { id: trackPart, of: "track" },
  ...track.squares.map((_, i): Part => ({ id: trackSquare(i + 1), of: "track-square" })),
  ...[rollBackPart, rollPart].map((id): Part => ({ id, of: "button" })),
];

/** The plan and each square of its floor, rows from the back, places from the left. */
const planParts = (rows: Rows): Part[] => [
  { id: "plan", of: "plan" },
  ...floorOf(rows).map((square): Part => ({ id: planPart(square), of: "floor" })),
];

/** The parts of a view: the view, and each square of its grid by column, then level; none asked. */
function viewParts(scene: Scene, view: View): Part[] {
  const own: Part = { id: viewPart(view.id), of: "view" };
  if ("ask" in view) return [own];
  const grid = viewGrid(view, scene.rows, lookLevels(scene, view));
  const squares: Part[] = [];
  for (let column = 1; column <= grid.columns; column++)
    for (let level = 1; level <= grid.levels; level++)
      squares.push({ id: squarePart(view.id, column, level), of: "square" });
  return [own, ...squares];
}

/**
 * Every part of the scene at its start, in the order the panel reports them: the building's towers
 * each followed by its cubes in sight, the wall's places, or the plan given and its squares, and
 * the arrow; each building beside's towers; each view and its squares; the plan and its squares;
 * the tower of dice; the track, its squares and its buttons; each die and its faces in sight, then
 * the flat faces; the row of options and its things. A button, the row of options or a thing the
 * step's hidden parts name is left out, the box where every thing is hidden too; any other name
 * hides nothing. A state with the layer laid round the cubes without paint, or a block sawn apart,
 * gives the block's layers and cubes as the panel then lays them, sawn with no arrow; one with a
 * layer of water lifted out gives that layer, and one with two faces of a box laid flat those.
 */
export function parts(
  scene: Scene,
  hidden: readonly string[] = [],
  state: PartsState = {},
): Part[] {
  const out: Part[] = [];
  const rows = scene.rows;
  const arrow: Part[] = scene.words.arrow === undefined ? [] : [{ id: "arrow", of: "arrow" }];
  if (rows !== null && scene.wall !== null) {
    const now = [Array.from({ length: scene.wall.length }, (_, p) => rows[0]?.[p] ?? 0)];
    const laid = new Map(towers(now).map((t) => [t.place, t.parts]));
    for (let p = 0; p < scene.wall.length; p++) {
      out.push(...(laid.get(p) ?? [{ id: wallPart(p + 1), of: "tower" }]));
    }
    out.push(...arrow);
  } else if (rows !== null && scene.planGiven) {
    out.push(...planParts(rows), ...arrow);
  } else if (rows !== null) {
    out.push(...towers(rows).flatMap((t) => t.parts), ...arrow);
  }
  for (const other of scene.beside)
    out.push(...towers(other.rows, `${other.id}-`).flatMap((t) => t.parts));
  if (scene.build !== null) out.push(...buildParts(scene.build));
  for (const view of scene.views) out.push(...viewParts(scene, view));
  if (rows !== null && scene.plan) out.push(...planParts(rows));
  if (scene.block !== null)
    out.push(...blockParts(scene.block, state), ...(state.sawn === true ? [] : arrow));
  if (scene.net !== null) {
    out.push({ id: "net", of: "net" });
    out.push(...scene.net.squares.map(({ id }): Part => ({ id: netPart(id), of: "net-square" })));
    if (scene.net.bottom !== null) out.push({ id: "folded", of: "folded" });
  }
  if (scene.tower !== null) out.push(...towerParts(scene.tower));
  if (scene.track !== null) out.push(...trackParts(scene.track));
  if (scene.tank !== null) out.push(...tankParts(scene.tank, state));
  if (scene.pair !== null) out.push(...pairParts(scene.pair));
  if (scene.cuboid !== null) out.push(...cuboidParts(scene.cuboid, state, hidden));
  for (const die of scene.dice) {
    out.push({ id: die.id, of: "die" });
    const faces = inView(die) ? inSight : (["top"] as const);
    out.push(...faces.map((face): Part => ({ id: sidePart(die.id, face), of: "die-face" })));
  }
  for (const die of scene.dice) {
    for (const face of scene.faces.filter((f) => f.of === die.id))
      out.push({ id: facePart(face.id), of: "flat" });
  }
  const box = boxHidden(scene, hidden);
  if (scene.box.length > 0 && !box.whole) {
    out.push({ id: "box", of: "box" });
    for (const thing of scene.box) {
      const id = boxPart(thing.id);
      if (!box.members.has(id)) out.push({ id, of: "thing" });
    }
  }
  return out.filter((part) => part.of !== "button" || buttonLaid(part.id, hidden));
}

/**
 * The row of options where its things are numbers or sides in words, that a task's own buttons say
 * already, or squares of the net the panel lays, by their parts; a picture, a building, a shape or
 * a cube is one that only the row shows, and it stays whole for it.
 */
export const offered = (scene: Pick<Scene, "box">): readonly string[] =>
  scene.box.length > 0 &&
  scene.box.every((thing) => "number" in thing || "side" in thing || "face" in thing)
    ? ["box"]
    : [];
