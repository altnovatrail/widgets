// The walkers of the flat panel of cells, worked out with no DOM: the figure of the strip a scene
// plays, on the cell the state's walk gives; the piece that steps, on the cell the state puts it
// on; and the figure of the strips of a task's options, on the cell they start from, which no
// state moves but the walk of an option's strip, which lays it at the strip's end or before what
// stops it, or as far as the walk's motion has come. The strip's figure and the piece that steps
// glide to the next cell, their parts there from the start. A walker is drawn as the look the scene
// gives it — a thing's, in the middle of a cell that holds none and in the corner of one that holds
// a thing, so that the thing still shows —, and with none as the finger, the strip's, or as a disc
// with the table's glyph, the piece's. A strip's figure that faces a way takes the middle of its cell
// or a larger corner, a pointer at the side it faces and its look, never turned, against the other,
// so that a robot still stands upright; a turn swings the pointer round it. The thing of a cell it
// shares goes smaller to the corner across from it, for the pointer would hide it in the middle.
// Its part is "figure"; where a scene has more than one walker, each has a part of its own. The finger's
// way, the operation path, is the finger on its last cell over a band from the middle of each cell
// to the next and a dot on its first, which the state draws under the things; the trail the piece
// that steps leaves is drawn the same, and the way of the option walked, with the cell it could not
// enter ringed.
import type { Scene } from "../../kinds/cells/kind.js";
import { FIGURE_PART, optionFigurePart, STEP_PART } from "../../kinds/cells/parts.js";
import { type Direction, type PathOptions, pathOf } from "../../kinds/cells/path.js";
import type { Start } from "../../kinds/cells/piece.js";
import {
  cellAt,
  cellName,
  isStone,
  type Sheet,
  type State,
  sideBySide,
} from "../../kinds/cells/sheet.js";
import { cellsGone, type StripOptions } from "../../kinds/cells/strip.js";
import type { CellThing } from "../../kinds/cells/things.js";
import { optionWalked, stopsBefore, WALK_OPTION, type WalkOption } from "../../kinds/cells/walk.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { optionStrips } from "./flatOptions.js";
import { stripAt, stripOf } from "./flatStrip.js";
import { between, cellThingFigures, inMiddle, type Stamp } from "./flatThings.js";
import { flatThingName, flatWords, type Language, pieceName } from "./text.js";

export { FIGURE_PART, optionFigurePart, STEP_PART };

/** The share of its cell's side a walker takes in the cell's corner, over a thing or as the finger. */
export const FINGER_SHARE = 0.55;

/** The piece a scene steps by its own operation, or undefined where it plays none. */
export const stepOf = (scene: Scene): Start | undefined =>
  scene.operations.find(({ op }) => op.name === "step")?.options as Start | undefined;

/** The path a scene draws its way by, where it allows one. */
export const pathOptionsOf = (scene: Scene): PathOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "path")?.options as PathOptions | undefined;

/**
 * The cells of the finger's way in a state, by index, from its first: undefined where the scene allows no
 * path; the first cell alone where the state holds a way the rules never draw.
 */
export function pathWayOf(scene: Scene, state: State): readonly number[] | undefined {
  const options = pathOptionsOf(scene);
  if (options === undefined) return undefined;
  return pathOf(scene.sheet, options, state) ?? [options.from];
}

/** The trail of the piece that steps in a state, by index, where the scene keeps one; see wayOf. */
function trailOn(scene: Scene, state: State): readonly number[] | undefined {
  const step = stepOf(scene);
  if (step?.trail !== true) return undefined;
  const held = state.step_trail;
  const cells = Array.isArray(held)
    ? held.map((name) => (typeof name === "string" ? cellAt(scene.sheet, name) : undefined))
    : [];
  return cells.length > 0 && cells.every((cell) => cell !== undefined)
    ? (cells as number[])
    : [step.cell];
}

/** An option's strip walked: the option, its strip, and the cells its figure has stood on so far. */
export interface OptionWalk {
  readonly id: string;
  readonly strip: StripOptions;
  /** The cells by index, from the one the strip starts on, a turn's the cell it turns on. */
  readonly way: readonly number[];
  /** The cell the figure could not enter, once the walk is over. */
  readonly stop?: number;
  /** Whether the walk, once over, stopped at the sheet's edge, where there is no cell to ring. */
  readonly off?: true;
}

/** How long the figure stands on each cell of an option's walk, and the longest walk, in ms. */
export const WALK_MS = { cell: 250, most: 6000 } as const;

/**
 * The walk of an option's strip a state holds, or the share of it a motion has run, 0 to 1: the
 * cells reached by then, and with the whole of it the cell the figure could not enter. Undefined
 * where the scene plays no option's strip or the state holds none walked.
 */
export function optionWalk(scene: Scene, state: State, share = 1): OptionWalk | undefined {
  const options = scene.operations.find(({ op }) => op.name === WALK_OPTION)?.options as
    | WalkOption
    | undefined;
  const id = options === undefined ? undefined : optionWalked(options, state);
  const strip = id === undefined ? undefined : options?.strips.get(id);
  if (id === undefined || strip === undefined) return undefined;
  if (share < 1) return { id, strip, way: strip.way.slice(0, 1 + share * strip.way.length) };
  const stop = stopsBefore(scene.sheet, strip);
  return {
    id,
    strip,
    way: strip.way,
    ...(stop === undefined ? {} : { stop }),
    ...(strip.blocked === "off-sheet" ? { off: true as const } : {}),
  };
}

/**
 * How long the walk to a state from the one before runs, in ms: none where the state holds the
 * walk that stood, or none.
 */
export function walkMs(scene: Scene, before: State, state: State): number {
  const walk = optionWalk(scene, state);
  return walk === undefined || walk.id === optionWalk(scene, before)?.id
    ? 0
    : Math.min(WALK_MS.most, walk.way.length * WALK_MS.cell);
}

/** A walker that goes over to the next cell. */
export interface Glide {
  readonly part: string;
  /** The cell it leaves and the one it goes to, by index. */
  readonly from: number;
  readonly to: number;
  /** Whether the way laid on the cells is the trail it leaves, which grows or shortens with it. */
  readonly trail: boolean;
  /** The way it faced before, where it faces one: a turn leaves its cell and changes this alone. */
  readonly faced?: Direction;
}

/** A glide under way: the share of it run, 0 to 1. */
export interface Gliding extends Glide {
  readonly share: number;
}

/**
 * The glide from the state before to a state of the same scene: the strip's figure one arrow on or
 * back along the same arrows, or the piece one step on or back. Undefined where no walker goes just
 * one cell: a reset after several, a fill that sends the figure to its start and a state laid whole
 * put the walker in its place at once.
 */
export function glideOf(scene: Scene, before: State, state: State): Glide | undefined {
  const { sheet } = scene;
  const strip = stripOf(scene);
  if (strip !== undefined && before.strip_at !== state.strip_at) {
    const [was, is] = [stripAt(sheet, strip, before), stripAt(sheet, strip, state)];
    const same = [...was.put].join() === [...is.put].join();
    return same && Math.abs(Number(state.strip_at) - Number(before.strip_at)) === 1
      ? {
          part: FIGURE_PART,
          from: was.cell,
          to: is.cell,
          trail: false,
          ...(was.faces === undefined ? {} : { faced: was.faces }),
        }
      : undefined;
  }
  const from = typeof before.step_at === "string" ? cellAt(sheet, before.step_at) : undefined;
  const piece = walkersOf(scene, state).find(({ bare }) => bare === "piece");
  if (from === undefined || piece === undefined || !sideBySide(sheet, from, piece.cell)) {
    return undefined;
  }
  const [was, is] = [trailOn(scene, before), trailOn(scene, state)];
  const trail = was !== undefined && is !== undefined;
  return trail && Math.abs(is.length - was.length) !== 1
    ? undefined
    : { part: piece.part, from, to: piece.cell, trail };
}

/** The ring inside the cell the figure of an option's walk could not enter; none while it walks. */
export function stopFigures(walk: OptionWalk | undefined, cells: readonly Box[]): readonly Drawn[] {
  const box = walk?.stop === undefined ? undefined : cells[walk.stop];
  if (box === undefined) return [];
  const { inset, r } = STOP;
  return [
    rect(
      "flat-stop",
      box.x + inset,
      box.y + inset,
      box.width - 2 * inset,
      box.height - 2 * inset,
      r,
    ),
  ];
}

/** How far the ring of the cell a walk stops before stands in from its sides, and its corners. */
export const STOP = { inset: 2, r: 6 } as const;

/**
 * The cells of the way a state lays on the cells, by index, from its first: the finger's way, the
 * trail the piece that steps leaves, or the way of the option walked, as far as the walk's share;
 * undefined where the scene keeps none.
 */
export const wayOf = (scene: Scene, state: State, walked = 1): readonly number[] | undefined =>
  pathWayOf(scene, state) ?? trailOn(scene, state) ?? goneOf(optionWalk(scene, state, walked)?.way);

const goneOf = (way: readonly number[] | undefined): readonly number[] | undefined =>
  way === undefined ? undefined : cellsGone(way);

/**
 * The member of the state that keeps the way a tap's move walks, and the cell it walks onto: the finger's
 * way for a step of the path, the trail for a step of the piece that keeps one; undefined for any
 * other move.
 */
function walkOf(
  scene: Scene,
  move: { readonly [name: string]: unknown },
): { readonly member: string; readonly to: unknown } | undefined {
  const to = (named: string) => (move[named] as { readonly to?: unknown } | undefined)?.to;
  if (move.path !== undefined && pathOptionsOf(scene) !== undefined) {
    return { member: "path", to: to("path") };
  }
  if (move.step !== undefined && stepOf(scene)?.trail === true) {
    return { member: "step_trail", to: to("step") };
  }
  return undefined;
}

/**
 * Whether a tap's move would take the finger's way or the piece's trail back past the way the lesson's
 * step laid, the floor of the step: a step never undoes an earlier one. Never outside a lesson,
 * and never for a move but the path's or the step's.
 */
export function belowFloor(
  scene: Scene,
  state: State,
  laid: State | undefined,
  move: { readonly [name: string]: unknown },
): boolean {
  const walk = walkOf(scene, move);
  if (walk === undefined || typeof walk.to !== "string") return false;
  const trail = onFloor(state, laid, walk.member);
  return trail !== undefined && trail[trail.length - 2] === walk.to;
}

/**
 * The way a state keeps, while it is the one the lesson's step laid: one walked otherwise after a
 * reset is the learner's own. Undefined where it is not, or there is none.
 */
function onFloor(
  state: State,
  laid: State | undefined,
  member: string,
): readonly unknown[] | undefined {
  const [way, floor] = [state[member], laid?.[member]];
  if (!Array.isArray(way) || !Array.isArray(floor)) return undefined;
  const stands = way.length === floor.length && floor.every((cell, i) => way[i] === cell);
  return stands ? way : undefined;
}

/**
 * Whether the lesson's step laid the piece's trail to the last step the scene lets it make, so that
 * neither a step on nor a step back is left to say.
 */
export function walkedOut(scene: Scene, state: State, laid: State | undefined): boolean {
  const most = stepOf(scene)?.most;
  return most !== undefined && (onFloor(state, laid, "step_trail")?.length ?? 0) > most;
}

/**
 * Whether the piece that steps is the one walker beside a strip only shown from its cell, which
 * then lays no figure of its own, so that one square never holds two.
 */
export function stepAlone(scene: Scene): boolean {
  const strip = stripOf(scene);
  const step = stepOf(scene);
  return strip?.shown === true && step !== undefined && strip.from === step.cell;
}

/** The width of the way's band and the radius of its first cell's dot, as shares of a cell. */
export const WAY = { band: 0.16, dot: 0.12 } as const;

/**
 * What a state lays of the finger's way, under the things: the band from the middle of each cell to the
 * next, where the way has a step, and a dot on its first cell. While the piece that leaves it
 * glides, the band ends where the piece has come.
 */
export function wayFigures(
  scene: Scene,
  state: State,
  cells: readonly Box[],
  walked = 1,
  gliding?: Gliding,
): readonly Drawn[] {
  const way = wayOf(scene, state, walked) ?? [];
  const laid = (indices: readonly number[]) =>
    indices.flatMap((cell) => {
      const box = cells[cell];
      return box === undefined ? [] : [box];
    });
  // A step on ends the way on the cell it goes to; a step back has taken off the cell it leaves.
  const on = way[way.length - 2] === gliding?.from;
  const [from, to] = gliding?.trail ? laid([gliding.from, gliding.to]) : [];
  const boxes =
    gliding === undefined || from === undefined || to === undefined
      ? laid(way)
      : [...laid(on ? way.slice(0, -1) : way), between(from, to, gliding.share)];
  const [first] = boxes;
  if (first === undefined) return [];
  const mid = (box: Box) => [box.x + box.width / 2, box.y + box.height / 2] as const;
  const band = boxes
    .map((box, i) => {
      const [x, y] = mid(box);
      return `${i === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");
  const [x, y] = mid(first);
  return [
    ...(boxes.length > 1 ? [path("flat-way", band)] : []),
    circle("flat-way-start", x, y, Math.round(first.width * WAY.dot)),
  ];
}

/** A walker where it stands. */
export interface Walker {
  readonly part: string;
  /** The cell it stands on, by its index. */
  readonly cell: number;
  /** How the scene draws it, where it says. */
  readonly look?: CellThing;
  /** What it is with no look: the finger on a strip, the disc of a piece that steps. */
  readonly bare: "finger" | "piece";
  /** The way it faces, where its strip says which way it starts. */
  readonly faces?: Direction;
}

const withFaces = (faces: Direction | undefined): { readonly faces?: Direction } =>
  faces === undefined ? {} : { faces };

const withLook = (look: CellThing | undefined): { readonly look?: CellThing } =>
  look === undefined ? {} : { look };

/**
 * The figures of the strips of a task's options, each on the cell its strips start from, in the
 * options' order: one figure for the options that start from one cell, as a task's do, with the
 * look of the first of them; the part "figure" where every option starts there and the scene has
 * no walker of its own, else a part by the first option that does. The figure of the option walked
 * stands where its walk has come.
 */
function optionWalkers(
  scene: Scene,
  alone: boolean,
  walk: OptionWalk | undefined,
): readonly Walker[] {
  const strips = optionStrips(scene) ?? [];
  const starts = new Map<number, { readonly id: string; readonly strip: StripOptions }>();
  for (const { id, strip } of strips)
    if (!starts.has(strip.from)) starts.set(strip.from, { id, strip });
  return [...starts.values()].map(({ id, strip }) => {
    const walked = walk?.strip.from === strip.from ? walk : undefined;
    return {
      part: alone && starts.size === 1 ? FIGURE_PART : optionFigurePart(id),
      cell: walked?.way[walked.way.length - 1] ?? strip.from,
      ...withLook((walked?.strip ?? strip).figure),
      ...withFaces((walked?.strip ?? strip).faces?.[(walked?.way.length ?? 1) - 1]),
      bare: "finger",
    };
  });
}

/**
 * The walkers of a scene in a state, in the order they are laid: the strip's figure, the finger
 * at the end of his way, the piece that steps — none where the state puts it on no cell a piece stands on —, then the figures of the
 * options' strips, but one on a cell where a walker of the scene's own stands, which would lie
 * under it in the same square. The piece's part is "figure", and "step", its operation's name,
 * beside a strip but one only shown from its cell, which lays no figure then. An option's strip
 * walked is laid as far as the walk's share.
 */
export function walkersOf(scene: Scene, state: State, walked = 1): readonly Walker[] {
  const { sheet } = scene;
  const strip = stripOf(scene);
  const step = stepOf(scene);
  const alone = stepAlone(scene);
  const found: Walker[] = [];
  if (strip !== undefined && !alone) {
    const at = stripAt(sheet, strip, state);
    found.push({
      part: FIGURE_PART,
      cell: at.cell,
      ...withLook(strip.figure),
      ...withFaces(at.faces),
      bare: "finger",
    });
  }
  const way = pathWayOf(scene, state);
  const last = way?.[way.length - 1];
  if (last !== undefined) found.push({ part: FIGURE_PART, cell: last, bare: "finger" });
  const held = state.step_at;
  const on = step === undefined || typeof held !== "string" ? undefined : cellAt(sheet, held);
  if (step !== undefined && on !== undefined && !sheet.holes.has(on) && !isStone(sheet, on)) {
    found.push({
      part: strip === undefined || alone ? FIGURE_PART : STEP_PART,
      cell: on,
      ...withLook(step.figure),
      bare: "piece",
    });
  }
  const taken = new Set(found.map((walker) => walker.cell));
  return [
    ...found,
    ...optionWalkers(scene, found.length === 0, optionWalk(scene, state, walked)).filter(
      (walker) => !taken.has(walker.cell),
    ),
  ];
}

// The finger in the square of 100 by 100: a hand that points up, one outline, and two knuckles.
const FINGER: readonly Drawn[] = [
  path(
    "finger",
    "M40 17 A11 11 0 0 1 62 17 L62 44 L66 44 Q78 44 78 56 L78 80 Q78 94 64 94 L40 94 Q26 94 26 80 L26 68 L19 60 Q13 52 21 48 Q28 45 34 52 L40 58 Z",
  ),
  path("finger-line", "M62 46 L62 60 M51 62 L51 70"),
];

// The piece that steps in the square of 100 by 100, as the table draws it: a disc with its glyph, a
// dot a fifth of the disc across.
const PIECE: readonly Drawn[] = [circle("piece", 50, 50, 40), circle("piece-glyph", 50, 50, 16)];

/**
 * What a walker that faces a way takes: how far its square stands in from its cell's sides, in CSS
 * px, the share of the cell it takes in the corner, over a thing, and the share of its square its
 * look takes, the pointer in the rest.
 */
export const FACED = { inset: 2, corner: 0.72, look: 0.72 } as const;

// The pointer in the square of 100 by 100 of a walker that faces up.
const POINTER: readonly Drawn[] = [path("facing", "M50 2 L76 26 L24 26 Z")];

/** The quarter turns from up of each way a walker faces, as clock hands go. */
const QUARTERS: Readonly<Record<Direction, number>> = { up: 0, right: 1, down: 2, left: 3 };

/** The angle a walker faces at, in degrees from up; between two ways, by the turn's short side. */
function facedAngle(faces: Direction, before: Direction, share: number): number {
  const from = QUARTERS[before] * 90;
  const by = ((QUARTERS[faces] * 90 - from + 540) % 360) - 180;
  return from + by * share;
}

/**
 * The stamps of a walker that faces a way in its square: the pointer at the side it faces, turned
 * about the square's middle, and its look upright in the square's rest, against the side behind it.
 */
function facedStamps(look: CellThing, box: Box, angle: number): readonly Stamp[] {
  const side = box.width * FACED.look;
  const back = (box.width - side) / 2;
  const at = (angle * Math.PI) / 180;
  const middle = inMiddle(box, side);
  return [
    {
      look: "flat-figure",
      box,
      figures: POINTER,
      ...(angle % 360 === 0 ? {} : { within: `rotate(${angle} 50 50)` }),
    },
    {
      look: "thing flat-figure",
      box: {
        ...middle,
        x: middle.x - Math.sin(at) * back,
        y: middle.y + Math.cos(at) * back,
      },
      figures: cellThingFigures(look),
    },
  ];
}

/**
 * Whether a figure of the scene faces a way, so that the things it may stand on give way to it: the
 * state then lays them, each by where the figure stands.
 */
export const facesWay = (scene: Scene): boolean =>
  stripOf(scene)?.faces !== undefined ||
  (optionStrips(scene) ?? []).some(({ strip }) => strip.faces !== undefined);

/**
 * The cells a walker that faces a way stands on, each by its index with how far the cell's thing has
 * given way to it, 1 all the way: a walker that glides takes one cell as it leaves the other.
 */
export function givenWay(
  walkers: readonly Walker[],
  gliding?: Gliding,
): ReadonlyMap<number, number> {
  const given = new Map<number, number>();
  for (const walker of walkers) {
    if (walker.faces === undefined) continue;
    const from = gliding?.part === walker.part ? gliding.from : walker.cell;
    const share = from === walker.cell ? 1 : (gliding?.share ?? 1);
    given.set(walker.cell, share);
    if (from !== walker.cell) given.set(from, 1 - share);
  }
  return given;
}

/**
 * The square a walker takes in its cell: a thing's, in the middle, where the scene gives it a look
 * and the cell holds no thing, and the disc of a piece there too; else the cell's bottom right
 * corner, so that the thing shows. One that faces a way takes more of either, for its pointer.
 */
export function walkerBox(sheet: Sheet, walker: Walker, cell: Box, thing: number): Box {
  const free = !sheet.holds?.has(walker.cell);
  const faced = walker.faces !== undefined;
  if (free && faced) return inMiddle(cell, Math.max(1, cell.width - 2 * FACED.inset));
  if (free && (walker.look !== undefined || walker.bare === "piece")) return inMiddle(cell, thing);
  const side = Math.round(cell.width * (faced ? FACED.corner : FINGER_SHARE));
  return {
    x: cell.x + cell.width - side - 1,
    y: cell.y + cell.height - side - 1,
    width: side,
    height: side,
  };
}

const bare = (walker: Walker): readonly Drawn[] => (walker.bare === "finger" ? FINGER : PIECE);

/**
 * The stamp of each walker in its cell, at a thing's side, in the order given; the one that glides
 * on its way between the squares it takes in the two cells.
 */
export function walkerStamps(
  sheet: Sheet,
  walkers: readonly Walker[],
  cells: readonly Box[],
  thing: number,
  gliding?: Gliding,
): readonly Stamp[] {
  return walkers.flatMap((walker) => {
    const cell = cells[walker.cell];
    if (cell === undefined) return [];
    const own = walkerBox(sheet, walker, cell, thing);
    const left = gliding?.part === walker.part ? cells[gliding.from] : undefined;
    const box =
      gliding === undefined || left === undefined
        ? own
        : between(
            walkerBox(sheet, { ...walker, cell: gliding.from }, left, thing),
            own,
            gliding.share,
          );
    if (walker.faces !== undefined && walker.look !== undefined) {
      const before = left === undefined ? undefined : gliding?.faced;
      const angle = facedAngle(walker.faces, before ?? walker.faces, gliding?.share ?? 1);
      return facedStamps(walker.look, box, angle);
    }
    return [
      {
        look: walker.look === undefined ? "flat-figure" : "thing flat-figure",
        box,
        figures: walker.look === undefined ? bare(walker) : cellThingFigures(walker.look),
      },
    ];
  });
}

/**
 * The walkers' parts: each by its part, its label the name of its look, or of what it is with
 * none, its look the cell it stands on and the way it faces, its box the square it takes there.
 */
export function walkerParts(
  sheet: Sheet,
  walkers: readonly Walker[],
  cells: readonly Box[],
  thing: number,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  return walkers.flatMap((walker): StagePart[] => {
    const cell = cells[walker.cell];
    if (cell === undefined) return [];
    const named = walker.bare === "finger" ? w.finger : pieceName(STEP_PART, lang);
    return [
      {
        id: walker.part,
        label: walker.look === undefined ? named : flatThingName(walker.look, lang),
        look: [
          cellName(sheet, walker.cell),
          ...(walker.faces === undefined ? [] : [w.facing(w.arrows[walker.faces])]),
        ].join(", "),
        box: walkerBox(sheet, walker, cell, thing),
      },
    ];
  });
}
