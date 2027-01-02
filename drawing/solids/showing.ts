// What the panel of solids shows of the state where the layout lays each figure, worked out with no
// DOM: the building from the eye, or the plan given in its place, the cubes put on a wall, the
// squares painted, the eye's view with its ring beside the view a look is laid beside, the numbers
// written on the plan and the square chosen there, a supposition's dots and its rings on the dice,
// the cuts taken out of a block and its layers lifted, a painted one sawn apart, the die where it
// has rolled on its track, the squares of a net folded and the cube they make so far, the layer of
// paint laid round the cubes without it, the building a learner builds with what it shows of each
// view told, a tank with its stone and its layer, two blocks whole, apart or filled, and a closed box
// with two of its faces laid flat and the way over them, and over them what a showing of the
// solver's lays; every part with its label, what it shows of the state and, for a part drawn in
// depth, its faces in sight as its outline; and the marks on parts — the thing chosen, a lesson's
// parts and its next tap, the tutor's highlights and the keys' cursor —, each round its part at a
// distance of its own. No part moves with the state but a tower of a wall, which grows by the cubes
// put on it within the room of the whole wall, what a layer lifted takes up with it, the cubes of a
// block sawn apart and a die that rolls.

import { type Block, cutPart, layerPart } from "../../kinds/solids/block.js";
import { offPart } from "../../kinds/solids/build.js";
import { cubesOf } from "../../kinds/solids/count.js";
import { type Laying, layingPart, wayPart } from "../../kinds/solids/cuboid.js";
import { facePart } from "../../kinds/solids/dice.js";
import { eyeView, type Move, type State, squareOf, supposition } from "../../kinds/solids/kind.js";
import { netPart } from "../../kinds/solids/net.js";
import { sawPart, supposesCube, type Tint } from "../../kinds/solids/paint.js";
import { layOffPart, layPart, type PairName, pairPart } from "../../kinds/solids/pair.js";
import { boxPart, type Scene } from "../../kinds/solids/scene.js";
import type { Cube } from "../../kinds/solids/sight.js";
import { layerButton, sinkPart } from "../../kinds/solids/tank.js";
import { dieOn, rollBackPart, rollPart, turnedTo } from "../../kinds/solids/track.js";
import { type Rows, rowName } from "../../kinds/solids/views.js";
import { wrapPart } from "../../kinds/solids/wrap.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
import { allMarks, type Mark } from "../solver.js";
import type { Showing } from "./answer.js";
import { layBlock } from "./block.js";
import { laySite, layStood, standing } from "./build.js";
import { type LaidBuilding, type LaidTower, layBuilding, polygon } from "./building.js";
import { buttonFigures, layButtons } from "./buttons.js";
import { countFigures } from "./counting.js";
import { layCuboid } from "./cuboid.js";
import { type LaidDie, type LaidFlat, layDice, layFlat, outset, ringOff } from "./die.js";
import { captionUnder, layEye, layView, rings } from "./grid.js";
import { type Layout, PANEL } from "./layout.js";
import { type Figure, layFold, layNet } from "./net.js";
import { layPair } from "./pair.js";
import { type LaidPlan, layPlan, planAnswer, planMakers, planPart } from "./plan.js";
import { laySawn } from "./sawn.js";
import { layTank } from "./tank.js";
import {
  arrowLabel,
  blockCubeLabel,
  cubeLabel,
  cubesWords,
  cutLabel,
  dieLabel,
  faceLabel,
  foldedWords,
  foldLabel,
  type Language,
  layerLabel,
  paintWords,
  said,
  squareName,
  supposedSaid,
  supposedWords,
  towerDieLabel,
  towerLabel,
  trackSquareLabel,
  trackWords,
} from "./text.js";
import { layDiceTower } from "./tower.js";
import { layLog, layTrack } from "./track.js";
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
  const { supposed: laidDown = null } = state;
  const tints = laidDown !== null && ("painted" in laidDown || "edges" in laidDown);
  const supposed = tints ? laidDown : null;
  const caption = captionUnder(frame.room, frame.caption, l.sizes).figures;
  const buttons = shownButtons(scene, state, l, lang, outlined);
  if (frame.sawn !== null && state.sawn === true) {
    const own = shownSawn(frame.block, supposed, frame.sawn, l, lang, outlined);
    return {
      figures: [...own.figures, ...caption, ...buttons.figures],
      parts: [...own.parts, ...buttons.parts],
    };
  }
  const wrapped = state.wrapped === true;
  const now = { taken: state.taken ?? [], lifted: state.lifted ?? [], supposed, wrapped };
  // The cubes without paint alone are counted among themselves, as the whole round them is not told.
  const from = frame.block.bare !== null && !wrapped ? 0 : 1;
  const laid = layBlock(frame.block, now, frame.options, frame.at);
  const counted = (cube: Cube) =>
    supposed !== null && supposesCube(frame.block, frame.block.paint, supposed, cube);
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
      label: blockCubeLabel(cube.x + from, cube.y + from, cube.z + from, lang),
      box,
      outline: faces,
      look: counted(cube) ? supposedSaid(lang) : "",
    })),
    ...laid.cuts.map((cut) => ({
      id: cut.id,
      label: cutLabel(cut.label, lang),
      box: cut.box,
      outline: cut.faces,
      look: cut.taken ? w.taken : "",
    })),
    ...buttons.parts,
    ...arrowPart(scene, laid, lang),
  ];
  const outlines = makersOutlined([...laid.layers, ...laid.cubes], outlined);
  return { figures: [...laid.figures, ...outlines, ...caption, ...buttons.figures], parts };
}

/**
 * The block sawn apart: its layers and every cube with its painted faces, those outlined and those
 * supposed.
 */
function shownSawn(
  block: Block,
  supposed: Tint | null,
  { at, width }: { readonly at: Point; readonly width: number },
  l: Layout,
  lang: Language,
  outlined: readonly string[],
): Shown {
  const laid = laySawn(block, supposed, l.sizes, width, at, lang);
  const parts: ShownPart[] = [
    ...laid.layers.map((layer) => ({
      id: layer.id,
      label: layerLabel(layer.level, layer.cubes, lang),
      box: layer.box,
      outline: layer.faces,
      look: "",
    })),
    ...laid.cubes.map(({ id, box, faces, cube, painted }) => {
      const counted = supposed !== null && supposesCube(block, block.paint, supposed, cube);
      const paint = paintWords(painted, lang);
      return {
        id,
        label: blockCubeLabel(cube.x + 1, cube.y + 1, cube.z + 1, lang),
        box,
        outline: faces,
        look: counted ? `${paint}, ${supposedSaid(lang)}` : paint,
      };
    }),
  ];
  return { figures: [...laid.figures, ...makersOutlined(laid.cubes, outlined)], parts };
}

/** The buttons that make a move, one a showing names outlined. */
function shownButtons(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  outlined: readonly string[],
  pressed: string | null = null,
): Shown {
  const laid = layButtons(scene, state, l.buttons, lang, pressed);
  return {
    figures: laid.flatMap((button) => {
      const { x, y, width, height } = button.box;
      const own = buttonFigures(button);
      return outlined.includes(button.id)
        ? [...own, rect("maker", x, y, width, height, height / 2)]
        : own;
    }),
    parts: laid.map((button) => ({
      id: button.id,
      box: button.box,
      label: button.label,
      look: button.pressed ? said(lang).chosen : "",
    })),
  };
}

/**
 * The building a learner builds, the one supposed in its place, and its floor from above, each place
 * with how many cubes stand on it, or as many as a showing's answer has there.
 */
function shownSite(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  pressed: string | null,
  showing: Showing | undefined,
): Shown {
  const { build } = scene;
  if (build === null || l.site === null) return { figures: [], parts: [] };
  const w = said(lang);
  const now = standing(scene, state);
  const laid = laySite(build, now, l.sizes, PANEL[l.device].gap, l.site.at, lang);
  const buttons = shownButtons(scene, state, l, lang, [], pressed);
  const cubes = cubesWords(cubesOf(now.stands), lang);
  return {
    figures: [
      ...laid.figures,
      ...planAnswer({ squares: laid.places }, showing?.plan ?? {}, l.sizes),
      ...buttons.figures,
    ],
    parts: [
      {
        ...laid.stands,
        label: w.stands,
        look: now.supposed ? `${supposedSaid(lang)}: ${cubes}` : cubes,
      },
      ...laid.places.map(({ id, box, label, number }) => ({
        id,
        box,
        label,
        look: cubesWords(number ?? 0, lang),
      })),
      ...buttons.parts,
    ],
  };
}

/** The tank with its stone and the layer lifted out of it, and the buttons that move them. */
function shownTank(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  outlined: readonly string[],
): Shown {
  if (scene.tank === null || l.tank === null) return { figures: [], parts: [] };
  const laid = layTank(scene.tank, scene.goal, state, l.sizes, l.tank.at, lang);
  const buttons = shownButtons(scene, state, l, lang, outlined);
  return {
    figures: [...laid.figures, ...framed(laid.parts, outlined), ...buttons.figures],
    parts: [...laid.parts, ...buttons.parts],
  };
}

/** The two blocks and the buttons that lay a layer of bricks and take it off. */
function shownPair(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  outlined: readonly string[],
): Shown {
  if (scene.pair === null || l.pair === null) return { figures: [], parts: [] };
  const laid = layPair(scene.pair, state, l.sizes, l.pair.width, l.pair.at, lang);
  const buttons = shownButtons(scene, state, l, lang, outlined);
  return {
    figures: [...laid.figures, ...framed(laid.solids, outlined), ...buttons.figures],
    parts: [
      ...laid.solids.map(({ id, box, label, look }) => ({ id, box, label, look })),
      ...buttons.parts,
    ],
  };
}

/** The closed box, its faces laid flat, the pairs of them and the button that draws the line. */
function shownCuboid(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  outlined: readonly string[],
): Shown {
  if (scene.cuboid === null || l.cuboid === null) return { figures: [], parts: [] };
  const { at, width } = l.cuboid;
  const laid = layCuboid(scene.cuboid, state, l.sizes, width, at, lang, l.cuboid);
  const buttons = shownButtons(scene, state, l, lang, outlined);
  return {
    figures: [...laid.figures, ...framed(laid.parts, outlined, 8), ...buttons.figures],
    parts: [...laid.parts, ...buttons.parts],
  };
}

/** The frame round the box of each part a showing outlines. */
const framed = (
  among: readonly { readonly id: string; readonly box: Box }[],
  outlined: readonly string[],
  corner = 0,
): Drawn[] =>
  among
    .filter(({ id }) => outlined.includes(id))
    .map(({ box }) => rect("maker", box.x, box.y, box.width, box.height, corner));

/** A die's parts: itself and its faces in sight, those that break a supposition said. */
function dieParts(die: LaidDie, label: string, breaks: readonly string[], lang: Language) {
  return [
    { id: die.id, label, box: die.shape, outline: die.faces.map((f) => f.outline), look: "" },
    ...die.faces.map((f) => ({
      id: f.id,
      label: f.label,
      box: f.box,
      outline: [f.outline],
      look: breaks.includes(f.id) ? said(lang).breaks : "",
    })),
  ];
}

const flatPart = (flat: LaidFlat, lang: Language): ShownPart => ({
  id: flat.id,
  label: flat.label,
  box: flat.shape,
  look: flat.supposed === null ? "" : supposedWords(flat.supposed, lang),
});

/**
 * The die on its track as the state has it: the track and its squares, the buttons that roll the
 * die, the die and its flat faces, and the row of dice it was.
 */
function shownTrack(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  showing: Showing | undefined,
): Shown {
  const frame = l.track;
  if (frame === null) return { figures: [], parts: [] };
  const s = l.sizes;
  const square = squareOf(state);
  const laidDown = state.supposed ?? null;
  const supposed = laidDown !== null && "top" in laidDown ? laidDown : null;
  const { die, track } = frame;
  const laid = layTrack(die, track, { square, supposed }, s, frame.edge, frame.at, lang);
  const other = supposed === null ? null : turnedTo(track, supposed);
  const buttons = shownButtons(scene, state, l, lang, showing?.makers ?? []);
  const dots = supposition(scene, state);
  const flats = frame.flats.map(({ face, at }) => {
    const on = dots?.face === facePart(face.id) ? dots.dots : null;
    return layFlat(face, dieOn(die, track, square), on, s, at, lang);
  });
  const off = ringOff(s);
  const rung: Figure[] = [];
  if (dots !== null && dots.breaks.length > 0) {
    for (const { id, shape } of flats) {
      if (id !== dots.face) continue;
      const { x, y, width, height } = shape;
      rung.push(rect("ring", x - off, y - off, width + 2 * off, height + 2 * off, 2 * off));
    }
    for (const face of laid.die.faces) {
      if (dots.breaks.includes(face.id)) rung.push(polygon("ring", outset(face.outline, off)));
    }
  }
  const squares = laid.squares.map((q) => ({ ...q, faces: [q.outline] }));
  const log =
    frame.log === null ? [] : layLog(die, track, square, s, frame.log.edge, frame.log.at, lang);
  return {
    figures: [
      ...laid.figures,
      ...makersOutlined(squares, showing?.makers ?? []),
      ...captionUnder(frame.room, die.label, s).figures,
      ...flats.flatMap((flat) => flat.figures),
      ...rung,
      ...log,
      ...buttons.figures,
    ],
    parts: [
      { id: laid.id, label: said(lang).track, box: laid.box, look: "" },
      ...laid.squares.map((q) => ({
        id: q.id,
        label: trackSquareLabel(q.square, lang),
        box: q.box,
        outline: [q.outline],
        look: trackWords(
          {
            here: q.square === square,
            print: q.print,
            supposed: q.square === laid.supposed?.square ? other : null,
          },
          lang,
        ),
      })),
      ...buttons.parts,
      ...dieParts(laid.die, dieLabel(die.label, lang), dots?.breaks ?? [], lang),
      ...flats.map((flat) => flatPart(flat, lang)),
    ],
  };
}

/** The tower of dice, each die of it from the table with its faces in sight. */
function shownDiceTower(l: Layout, lang: Language): Shown {
  const frame = l.tower;
  if (frame === null) return { figures: [], parts: [] };
  const laid = layDiceTower(frame.tower, l.sizes, frame.at);
  return {
    figures: [...laid.figures, ...captionUnder(frame.room, frame.tower.label, l.sizes).figures],
    parts: [
      { id: laid.id, label: said(lang).tower, box: laid.box, look: "" },
      ...laid.dice.flatMap((die) => [
        {
          id: die.id,
          label: towerDieLabel(die.place, lang),
          box: die.box,
          outline: die.faces.map((f) => f.outline),
          look: "",
        },
        ...die.faces.map((f) => ({
          id: f.id,
          label: faceLabel(f.face, f.dots, lang),
          box: f.box,
          outline: [f.outline],
          look: "",
        })),
      ]),
    ],
  };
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
 * the figures where the layout lays them, and every part in order — the building's towers each with
 * its cubes in sight, its arrow, a building beside, or the plan given, its squares and its arrow; a
 * block's layers, cubes and cuts and the button that saws it, or a net, its squares and the cube
 * beside it, a tower of dice, or a track, its squares, its buttons and its die; or the building a
 * learner builds, the places of its floor and its button, a tank, its stone, the layer lifted out
 * and its buttons, two blocks and their buttons, or a closed box, its faces laid flat and the pairs
 * of them; each view and its
 * squares, the eye's view; the plan and its squares; each die and its faces in sight, the flat
 * faces; the row of options and its things. A showing of the solver's, where one is laid, fades the
 * towers a view does not show, outlines the towers that make it over the building, or their squares
 * on the plan given, or a block's layers to lift, paints the squares of an answer faded over their
 * grid, writes the plan's numbers and lays a flat face's dots, brings the hidden cubes out at their
 * building's left and numbers the cubes counted. No showing adds a part or moves one.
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
    shownDiceTower(l, lang),
    shownTrack(scene, state, l, lang, showing),
    shownSite(scene, state, l, lang, square, showing),
    shownTank(scene, state, l, lang, showing?.makers ?? []),
    shownPair(scene, state, l, lang, showing?.makers ?? []),
    shownCuboid(scene, state, l, lang, showing?.makers ?? []),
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
    const now = scene.build === null ? null : standing(scene, state).stands;
    const stood = now === null ? null : layStood(laid, v.view, now, s);
    if (stood !== null) figures.push(...stood.figures);
    parts.push({
      id: laid.id,
      label: laid.label,
      box: laid.box,
      look: stood?.right ? w.right : "",
    });
    for (const q of laid.squares) {
      const look = [q.filled ? w.filled : "", stood?.squares.has(q.id) ? w.stood : ""];
      parts.push({
        id: q.id,
        label: q.label,
        box: q.box,
        look: look.filter((x) => x !== "").join(", "),
      });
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
      parts.push(...dieParts(die, die.label, breaks, lang));
    }
    for (const flat of laid.flats) {
      figures.push(...flat.figures);
      parts.push(flatPart(flat, lang));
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
 * square of the plan it writes on and the card it writes, the tower a cube goes on, the cut it
 * takes, the layer it lifts, the square of a net it folds, the button that saws, wraps, rolls,
 * sinks or lifts, the place a cube is put on or, with its button, taken off, the block it takes
 * apart, the button that lays bricks, and the pair of faces it lays flat or the button that draws
 * the line over them. A look and a supposition are a fork's options, no tap's,
 * and mark no part. The die stands on a square, the first where none is given, from which a roll
 * goes on or back, and so many layers of bricks lie, none where none are given.
 */
export function tapped(stage: { readonly move: Move }, square = 1, laid = 0): readonly string[] {
  const move = stage.move as Readonly<Record<string, unknown>>;
  const fill = move.fill as { readonly at?: unknown; readonly number?: unknown } | undefined;
  if (typeof fill?.at === "string" && typeof fill.number === "number") {
    return [planPart(fill.at), boxPart(String(fill.number))];
  }
  for (const name of ["paint", "add", "put"]) {
    if (typeof move[name] === "string") return [move[name] as string];
  }
  if (typeof move.choose === "string") return [boxPart(move.choose)];
  if (typeof move.take === "string") return [cutPart(move.take)];
  if (typeof move.lift === "number") return [layerPart(move.lift)];
  if (typeof move.fold === "string") return [netPart(move.fold)];
  if (move.saw === true) return [sawPart];
  if (move.wrap === true) return [wrapPart];
  if (move.sink === true) return [sinkPart];
  if (move.layer === true) return [layerButton];
  if (move.way === true) return [wayPart];
  if (typeof move.flat === "string") return [layingPart(move.flat as Laying)];
  if (typeof move.remove === "string") return [offPart, move.remove];
  if (typeof move.apart === "string") return [pairPart(move.apart as PairName)];
  if (typeof move.lay === "number") return [move.lay > laid ? layPart : layOffPart];
  if (typeof move.roll === "number") return [move.roll > square ? rollPart : rollBackPart];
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
    ...allMarks(
      (stage) => tapped(stage, squareOf(state), state.laid),
      lesson,
      undefined,
      highlights,
      cursor,
    ),
  ];
}
