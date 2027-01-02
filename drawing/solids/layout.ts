// Where the panel of solids lays each figure, in CSS pixels, from the scene and the width alone:
// the building in depth, or the plan given in its place with its arrow, a building beside it, and
// right of them a column of the views, the eye's room beside the view a look is laid beside, the
// room the scene keeps for a grid another step lays, and the plan or its room; or the dice and
// their flat faces in centred lines; or a die on its track, its flat faces beside it and the row of
// dice it was under them; or a tower of dice; or a block of cubes; or a net and beside it the cube
// it folds into; or the views told abreast and under them the building a learner builds beside its
// floor; or a tank and the column right of it; or two blocks; or a closed box, its faces laid flat
// beside it and the pairs of them under both; under them the buttons that make a move, but on a
// child's task whose touches the host takes; and past a hairline, the row of options. The figures
// stand in lines, each centred in the panel, a line broken before a figure that would pass it, the
// figures of a line standing on one middle. The state changes no place here: a grid painted, a plan
// written on, a cube put on or a look lays its figures where the scene does, so no part moves under
// a mark; what a state paints is showing.ts's. A building whose drawing hides a cube keeps room at
// its left for the cube a showing brings out, so the showing moves nothing either. A layer lifted
// off a block alone moves, within the block's room, and so does a die within its track's; a block
// sawn apart lies in the room it had whole, the larger of the two kept. Nothing here names the DOM.

import type { Block } from "../../kinds/solids/block.js";
import type { Die, Face } from "../../kinds/solids/dice.js";
import { solids } from "../../kinds/solids/index.js";
import type { Net } from "../../kinds/solids/net.js";
import { buttonLaid, lookLevels } from "../../kinds/solids/parts.js";
import type { Scene, View } from "../../kinds/solids/scene.js";
import { sides } from "../../kinds/solids/scene.js";
import type { Tower } from "../../kinds/solids/tower.js";
import type { Track } from "../../kinds/solids/track.js";
import { type From, gridOf, type Rows } from "../../kinds/solids/views.js";
import type { Box, Point } from "../frame.js";
import { type BlockOptions, blockEdge, type LaidBlock, layBlock } from "./block.js";
import { type LaidBox, layBox } from "./box.js";
import { laySite, standing } from "./build.js";
import { type BuildingOptions, type LaidBuilding, layBuilding } from "./building.js";
import { buttonsOf, type PlacedButton, placeButtons } from "./buttons.js";
import { outRoom } from "./counting.js";
import { type CuboidKept, layCuboid } from "./cuboid.js";
import { layDice, layFlat, ringOff } from "./die.js";
import { captionUnder, type LaidView, layView } from "./grid.js";
import { foldSize, type LaidNet, layNet, netSize } from "./net.js";
import { layPair } from "./pair.js";
import { type LaidGivenPlan, type LaidPlan, layGivenPlan, layPlan } from "./plan.js";
import { laySawn } from "./sawn.js";
import {
  BUILD,
  BUILD_LARGE,
  COMPACT,
  COMPACT_LOOK,
  type Device,
  device,
  pairSizes,
  SIZES,
  type Sizes,
  tankSizes,
} from "./sizes.js";
import { layTank } from "./tank.js";
import type { Language } from "./text.js";
import { layDiceTower } from "./tower.js";
import { logSize, trackEdge, trackSize } from "./track.js";
import { type LaidWall, layWall } from "./wall.js";

/** The panel's room above, beside and below its figures, between figures in a line and between lines. */
export interface PanelSizes {
  readonly top: number;
  readonly side: number;
  readonly bottom: number;
  /** Between two figures of a line, and between the lines. */
  readonly gap: number;
  /** Between the figures of the column, and above the hairline of the row of options. */
  readonly row: number;
}

/** On a phone, whose panel is 298 wide, 4 CSS px at each side; on an iPad 16. */
export const PANEL: Readonly<Record<Device, PanelSizes>> = {
  phone: { top: 8, side: 4, bottom: 8, gap: 16, row: 12 },
  ipad: { top: 16, side: 16, bottom: 14, gap: 24, row: 18 },
};

/** A phone's panel at the compact sizes, and at those of a look: the figures nearer each other. */
const COMPACT_PANEL: PanelSizes = { ...PANEL.phone, gap: 12 };
const LOOK_PANEL: PanelSizes = { ...PANEL.phone, gap: 8 };

/** A building's place: where it is laid from, how, and the box it takes with its caption. */
export interface BuildingFrame {
  readonly rows: Rows;
  readonly at: Point;
  readonly options: BuildingOptions;
  readonly caption: string | null;
  /** The building as the scene lays it, from the front, nothing put on: its room and its parts. */
  readonly laid: LaidBuilding;
}

/** A view of the scene in the column: where it is laid from, at how many levels, and as laid empty. */
export interface ViewFrame {
  readonly view: View;
  readonly caption: string;
  readonly at: Point;
  readonly levels: number;
  readonly laid: LaidView;
}

/** The eye's room beside the view a look is laid beside: its top left corner and its levels. */
export interface EyeFrame {
  readonly at: Point;
  readonly levels: number;
  readonly box: Box;
}

/** A block's place: where it is laid from, how, its caption, and as the scene lays it at the start. */
export interface BlockFrame {
  readonly block: Block;
  readonly at: Point;
  readonly options: BlockOptions;
  readonly caption: string | null;
  readonly laid: LaidBlock;
  /**
   * The room of the block and its caption's place under it: the larger of the block whole and sawn
   * apart.
   */
  readonly room: Box;
  /** Where the block sawn apart lies, and the width it has, where a learner saws it. */
  readonly sawn: { readonly at: Point; readonly width: number } | null;
}

/** A track's place: its die, where it is laid from, at which edge, and the row of dice under it. */
export interface TrackFrame {
  readonly die: Die;
  readonly track: Track;
  readonly at: Point;
  readonly edge: number;
  readonly room: Box;
  readonly log: { readonly at: Point; readonly edge: number } | null;
  /** The die's flat faces, each where it is laid from. */
  readonly flats: readonly { readonly face: Face; readonly at: Point }[];
}

/** A tower of dice's place. */
export interface TowerFrame {
  readonly tower: Tower;
  readonly at: Point;
  readonly room: Box;
}

/** A net's place, as laid with nothing folded, and the cube's beside it where a learner folds it. */
export interface NetFrame {
  readonly net: Net;
  readonly at: Point;
  readonly laid: LaidNet;
  readonly fold: Point | null;
}

/** Where a figure that the state is laid in anew stands: its corner and its width. */
export interface PlacedFigure {
  readonly at: Point;
  readonly width: number;
}

/** A closed box's place, and what is kept off it. */
export interface CuboidFrame extends PlacedFigure, CuboidKept {}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly sizes: Sizes;
  readonly building: BuildingFrame | null;
  /** The building's row made into a wall, where the goal asks one, in place of the building. */
  readonly wall: (BuildingFrame & { readonly laid: LaidWall }) | null;
  readonly beside: readonly BuildingFrame[];
  readonly views: readonly ViewFrame[];
  readonly eye: EyeFrame | null;
  /** The plan, as laid with nothing written, where the scene lays it. */
  readonly plan: LaidPlan | null;
  /** The plan given in place of the building, with its caption, where the scene gives it. */
  readonly given: (LaidGivenPlan & { readonly caption: string | null }) | null;
  /** The block of cubes or the net the scene lays in place of a building. */
  readonly block: BlockFrame | null;
  readonly net: NetFrame | null;
  /** The die on its track, or the tower of dice. */
  readonly track: TrackFrame | null;
  readonly tower: TowerFrame | null;
  /** The building a learner builds beside its floor, the tank, or the two blocks. */
  readonly site: PlacedFigure | null;
  readonly tank: PlacedFigure | null;
  readonly pair: PlacedFigure | null;
  readonly cuboid: CuboidFrame | null;
  /** The buttons that make a move, but those a step hides; none on a child's task whose touches the host takes. */
  readonly buttons: readonly PlacedButton[];
  /** The top of the dice's lines, where the scene lays dice that stand still. */
  readonly dice: number | null;
  readonly box: LaidBox | null;
}

/** A figure of a line: its box from its top left corner at the origin, and where it is laid. */
interface Figure {
  readonly width: number;
  readonly height: number;
  /** The room kept free at its left, past the gap between figures: none where it is not given. */
  readonly lead?: number;
  readonly place: (at: Point) => void;
}

/** A view's caption: its label, else the scene's words for its side, a picture from above's too. */
export function captionOf(scene: Scene, view: View): string {
  const from = view.from ?? ("top" in view ? "top" : null);
  return view.label ?? (from === null ? "" : (scene.words[from] ?? from));
}

/**
 * The width a figure of the column takes for a grid: the grid with its ground, or the least a
 * caption takes, whichever is wider, so that its captions never move what lies round it.
 */
const slotWidth = (columns: number, top: boolean, s: Sizes): number =>
  Math.max(columns * s.square + (top ? 0 : 2 * s.groundOver), s.captionLeast);

/** How many columns a view's grid has: a picture's own, else the building's from its side. */
function columnsOf(view: View, rows: Rows | null): number {
  if ("shows" in view) return view.shows.length;
  if ("top" in view) return view.top[0]?.length ?? 0;
  return rows === null ? 0 : gridOf(rows, view.from as From).columns;
}

/** The sides the eye's view may be laid from beside a view, and the most columns any of them has. */
const eyeColumns = (rows: Rows): number =>
  Math.max(...sides.map((side) => gridOf(rows, side).columns));

/**
 * The column right of the building: each view in the scene's order, the eye's room beside the view
 * a look is laid beside, then a room for each grid the scene keeps room for that no view lays, then
 * the plan or its room; each figure centred in the column's width, one under another. Abreast, the
 * same figures stand side by side with their tops on one line, so their grids stand on one ground.
 */
function column(
  scene: Scene,
  s: Sizes,
  p: PanelSizes,
  lang: Language,
  abreast: boolean,
  out: { views: ViewFrame[]; eye: EyeFrame | null; plan: LaidPlan | null },
): Figure | null {
  const rows = scene.rows;
  type Slot = { width: number; height: number; place: (at: Point) => void };
  const slots: Slot[] = [];
  for (const view of scene.views) {
    const caption = captionOf(scene, view);
    const looked = scene.look === view.id && rows !== null;
    // A view a look is laid beside stands at the building's tallest, so the eye's view from any
    // side stands on one ground with it and neither grid grows when the eye moves.
    const levels = lookLevels(scene, view);
    const top = view.from === "top" || "top" in view;
    const columns = columnsOf(view, rows);
    const empty = (at: Point) => layView(view, rows, caption, [], s, at, lang, levels);
    const own = empty({ x: 0, y: 0 });
    const width = Math.max(slotWidth(columns, top || "ask" in view, s), own.box.width);
    const eyeWidth = looked && rows !== null ? eyeColumns(rows) * s.square + 2 * s.groundOver : 0;
    const eyeHeight = looked ? levels * s.square + s.ground / 2 : 0;
    slots.push({
      width: width + (looked ? p.gap / 2 + eyeWidth : 0),
      height: Math.max(own.box.height, eyeHeight),
      place: (at) => {
        const viewAt = { x: at.x + (width - own.box.width) / 2, y: at.y };
        out.views.push({ view, caption, at: viewAt, levels, laid: empty(viewAt) });
        if (looked) {
          const eyeAt = { x: at.x + width + p.gap / 2, y: at.y };
          out.eye = {
            at: eyeAt,
            levels,
            box: { ...eyeAt, width: eyeWidth, height: eyeHeight },
          };
        }
      },
    });
  }
  if (rows !== null && scene.look === null) {
    const laidFrom = new Set(scene.views.flatMap((v) => (v.from === null ? [] : [v.from])));
    for (const name of scene.room) {
      if (name === "plan" || laidFrom.has(name)) continue;
      // The room of the grid another step lays, under the caption the scene's words give its side.
      const view: View = { id: name, from: name, paint: true, label: null };
      const { box } = layView(view, rows, captionOf(scene, view), [], s, { x: 0, y: 0 }, lang);
      const width = slotWidth(gridOf(rows, name).columns, name === "top", s);
      slots.push({
        width: Math.max(width, box.width),
        height: box.height,
        place: () => undefined,
      });
    }
  }
  if (rows !== null && (scene.plan || scene.room.includes("plan"))) {
    const places = rows[0]?.length ?? 0;
    slots.push({
      width: places * s.planSquare,
      height: rows.length * s.planSquare,
      place: (at) => {
        if (scene.plan) out.plan = layPlan(rows, scene.ground, {}, null, s, at, lang);
      },
    });
  }
  if (slots.length === 0) return null;
  if (abreast) {
    return {
      width: slots.reduce((sum, slot) => sum + slot.width, 0) + (slots.length - 1) * p.gap,
      height: Math.max(...slots.map((slot) => slot.height)),
      place: (at) => {
        let x = at.x;
        for (const slot of slots) {
          slot.place({ x, y: at.y });
          x += slot.width + p.gap;
        }
      },
    };
  }
  const width = Math.max(...slots.map((slot) => slot.width));
  const height = slots.reduce((sum, slot) => sum + slot.height, 0) + (slots.length - 1) * p.row;
  return {
    width,
    height,
    place: (at) => {
      let y = at.y;
      for (const slot of slots) {
        slot.place({ x: at.x + (width - slot.width) / 2, y });
        y += slot.height + p.row;
      }
    },
  };
}

/** The plan given as a figure of a line, with its arrow and its caption under it. */
function givenFigure(
  rows: Rows,
  arrow: Parameters<typeof layGivenPlan>[1],
  caption: string | null,
  s: Sizes,
  lang: Language,
  done: (laid: LaidGivenPlan) => void,
): Figure {
  const room = layGivenPlan(rows, arrow, s, { x: 0, y: 0 }, lang).room;
  const captioned = captionUnder(room, caption, s).box;
  return {
    width: captioned.width,
    height: captioned.height,
    place: (at) => {
      const x = at.x + (captioned.width - room.width) / 2 - room.x;
      done(layGivenPlan(rows, arrow, s, { x, y: at.y - room.y }, lang));
    },
  };
}

/** A building as a figure of a line, with its caption under it. */
function buildingFigure(
  rows: Rows,
  options: BuildingOptions,
  caption: string | null,
  s: Sizes,
  lay: (rows: Rows, options: BuildingOptions, at: Point) => LaidBuilding,
  done: (frame: BuildingFrame) => void,
): Figure {
  const sized = lay(rows, options, { x: 0, y: 0 });
  const room = sized.box;
  const captioned = captionUnder(room, caption, s).box;
  return {
    width: captioned.width,
    height: captioned.height,
    // The widest of every side the eye may look from, as a showing brings out what that side hides.
    lead: Math.max(
      outRoom(sized, s),
      ...(options.room ?? []).map((eye) =>
        outRoom(lay(rows, { ...options, eye }, { x: 0, y: 0 }), s),
      ),
    ),
    place: (at) => {
      const buildingAt = { x: at.x + (captioned.width - room.width) / 2, y: at.y };
      done({ rows, at: buildingAt, options, caption, laid: lay(rows, options, buildingAt) });
    },
  };
}

/** How far a figure stands off the one before it in a line: the gap, or the room at its left. */
const before = (figure: Figure, p: PanelSizes): number => Math.max(p.gap, figure.lead ?? 0);

/** The figures in lines, a line broken before a figure that would pass the width less the sides. */
function linesOf(figures: readonly Figure[], width: number, p: PanelSizes): Figure[][] {
  const room = width - 2 * p.side;
  const lines: Figure[][] = [];
  let used = 0;
  for (const figure of figures) {
    const line = lines.at(-1);
    if (line === undefined || used + before(figure, p) + figure.width > room) {
      lines.push([figure]);
      used = (figure.lead ?? 0) + figure.width;
    } else {
      line.push(figure);
      used += before(figure, p) + figure.width;
    }
  }
  return lines;
}

/**
 * The figures in their lines from a top, each line centred in the width less the panel's sides,
 * the figures of a line on one middle. A figure that keeps room at its left stands that far off the
 * figure before it, where the gap is less, and off the panel's side where it leads its line, the
 * line then as far right of the middle as the room asks. Gives where they end.
 */
function inLines(figures: readonly Figure[], width: number, top: number, p: PanelSizes): number {
  const lines = linesOf(figures, width, p);
  let y = top;
  for (const line of lines) {
    const [first, ...rest] = line as [Figure, ...Figure[]];
    const lineWidth = first.width + rest.reduce((sum, f) => sum + before(f, p) + f.width, 0);
    const height = Math.max(...line.map((f) => f.height));
    let x = Math.max((width - lineWidth) / 2, p.side + (first.lead ?? 0));
    for (const [i, figure] of line.entries()) {
      if (i > 0) x += before(figure, p);
      figure.place({ x, y: y + (height - figure.height) / 2 });
      x += figure.width;
    }
    y += height + p.gap;
  }
  return lines.length === 0 ? top : y - p.gap;
}

/** What the figures of a panel lay as they are placed. */
type Laid = {
  -readonly [part in
    | "building"
    | "wall"
    | "beside"
    | "views"
    | "eye"
    | "plan"
    | "given"
    | "block"
    | "net"
    | "track"
    | "tower"
    | "site"
    | "tank"
    | "pair"
    | "cuboid"]: Layout[part];
} & { readonly beside: BuildingFrame[]; readonly views: ViewFrame[] };

/** One way to lay the figures: the sizes, the panel's room and whether the views stand abreast. */
interface Way {
  readonly s: Sizes;
  readonly p: PanelSizes;
  readonly abreast: boolean;
}

/** Whether a building is larger than two rows of three places with towers of four. */
const isLarge = (rows: Rows): boolean =>
  rows.length > 2 || (rows[0]?.length ?? 0) > 3 || Math.max(...rows.flat()) > 4;

/**
 * The ways to lay a scene's figures, the first that keeps them on one line taken, else the last.
 * Beside a plan given the views stand abreast, two grids five squares high one under the other
 * passing a tablet's sheet; on a phone a plan given and a large building take the compact sizes
 * where the phone's break the line, but never a wall, whose places take the taps.
 */
function waysOf(scene: Scene, on: Device, width: number): [Way, ...Way[]] {
  const usual = { s: SIZES[on], p: PANEL[on], abreast: false };
  if (scene.build !== null) {
    const way = { s: BUILD[on], p: PANEL[on], abreast: true };
    // Two views on a phone have the room for a caption in one line.
    if (on === "phone" && scene.views.length === 2) {
      return [{ ...way, s: { ...BUILD.phone, captionLeast: SIZES.phone.captionLeast } }];
    }
    return on === "phone" ? [way] : [way, { ...way, s: BUILD_LARGE }];
  }
  if (scene.pair !== null) return [{ ...usual, s: pairSizes(on) }];
  if (scene.tank !== null) return [{ ...usual, s: tankSizes(on, width) }];
  const { rows, planGiven, wall } = scene;
  if (rows === null || wall !== null || !(planGiven || (on === "phone" && isLarge(rows)))) {
    return [usual];
  }
  const first = { ...usual, abreast: planGiven };
  if (on !== "phone") return [first, usual];
  const looks = scene.look !== null && !scene.views.some((view) => "paint" in view);
  const compact = looks ? { s: COMPACT_LOOK, p: LOOK_PANEL } : { s: COMPACT, p: COMPACT_PANEL };
  return [first, { ...compact, abreast: planGiven }, usual];
}

/**
 * A block of cubes as a figure of a line, with its caption under it, its cubes as large as fit. Of
 * one a learner saws, whose layers side by side need the room, the whole block is drawn larger too.
 */
function blockFigure(
  block: Block,
  { s, p }: Way,
  width: number,
  arrow: BlockOptions["arrow"],
  lang: Language,
  out: Laid,
): Figure {
  const start = { taken: [], lifted: [] };
  const across = width - 2 * p.side;
  const none = { x: 0, y: 0 };
  const sawn = block.saw ? laySawn(block, null, s, across, none, lang).box : null;
  const most = block.saw ? { ...s, cube: s.sawCube } : s;
  const options = { cube: blockEdge(block, most, across), arrow };
  const whole = layBlock(block, start, options, none).box;
  const room = {
    width: Math.max(whole.width, sawn?.width ?? 0),
    height: Math.max(whole.height, sawn?.height ?? 0),
  };
  const captioned = captionUnder({ ...none, ...room }, block.label, s).box;
  return {
    width: captioned.width,
    height: captioned.height,
    place: (to) => {
      const own = { x: to.x + (captioned.width - room.width) / 2, y: to.y, ...room };
      const within = (box: { readonly width: number; readonly height: number }): Point => ({
        x: own.x + (room.width - box.width) / 2,
        y: own.y + (room.height - box.height) / 2,
      });
      const from = within(whole);
      const at = { x: from.x - whole.x, y: from.y - whole.y };
      out.block = {
        block,
        at,
        options,
        caption: block.label,
        laid: layBlock(block, start, options, at),
        room: own,
        sawn: sawn === null ? null : { at: within(sawn), width: across },
      };
    },
  };
}

/** A figure with a caption under it: its room's size, and the room where it is placed. */
function captionedFigure(
  size: { readonly width: number; readonly height: number },
  caption: string | null,
  s: Sizes,
  done: (room: Box) => void,
): Figure {
  const { width, height } = captionUnder({ x: 0, y: 0, ...size }, caption, s).box;
  return {
    width,
    height,
    place: (at) => done({ x: at.x + (width - size.width) / 2, y: at.y, ...size }),
  };
}

/** The die on its track, and each of its flat faces beside it. */
function trackFigures(scene: Scene, track: Track, way: Way, width: number, out: Laid): Figure[] {
  const { s, p } = way;
  const die = scene.dice[0] as Die;
  const edge = trackEdge(track, s, width - 2 * p.side);
  const flats: { face: Face; at: Point }[] = [];
  const own = captionedFigure(trackSize(track, edge), die.label, s, (room) => {
    out.track = { die, track, at: { x: room.x, y: room.y }, edge, room, log: null, flats };
  });
  const off = ringOff(s);
  const faces = scene.faces.map((face): Figure => {
    const { box, shape } = layFlat(face, die, null, s, { x: 0, y: 0 }, "en");
    return {
      width: box.width + 2 * off,
      height: box.height + 2 * off,
      place: (at) => {
        flats.push({ face, at: { x: at.x + off + shape.x - box.x, y: at.y + off } });
      },
    };
  });
  return [own, ...faces];
}

/** A net and the cube beside it as figures of a line; the net alone where a learner folds none. */
function netFigures(net: Net, s: Sizes, out: Laid): Figure[] {
  const sheet: Figure = {
    ...netSize(net, s),
    place: (at) => {
      out.net = { net, at, laid: layNet(net, [], s, at), fold: null };
    },
  };
  const cube: Figure = {
    ...foldSize(s),
    place: (at) => {
      if (out.net !== null) out.net = { ...out.net, fold: at };
    },
  };
  return net.bottom === null ? [sheet] : [sheet, cube];
}

/**
 * The building a learner builds, a tank, two blocks or a closed box as one figure, its room the
 * state's never.
 */
function modeFigure(
  scene: Scene,
  { s, p }: Way,
  width: number,
  lang: Language,
  kept: CuboidKept,
  out: Laid,
): Figure[] {
  const start = solids.start(scene);
  const across = width - 2 * p.side;
  const none = { x: 0, y: 0 };
  const { build, tank, pair, cuboid } = scene;
  if (cuboid !== null) {
    const { box } = layCuboid(cuboid, start, s, across, none, lang, kept);
    return [
      {
        width: box.width,
        height: box.height,
        // A caption wider than the box stands out at its left too.
        place: (at) => {
          out.cuboid = { at: { x: at.x - box.x, y: at.y }, width: across, ...kept };
        },
      },
    ];
  }
  const own: ["site" | "tank" | "pair", Box] | null =
    build !== null
      ? ["site", laySite(build, standing(scene, start), s, p.gap, none, lang).box]
      : tank !== null
        ? ["tank", layTank(tank, scene.goal, start, s, none, lang).box]
        : pair !== null
          ? ["pair", layPair(pair, start, s, across, none, lang).box]
          : null;
  if (own === null) return [];
  const [name, box] = own;
  const place = (at: Point) => {
    out[name] = { at, width: across };
  };
  return [{ width: box.width, height: box.height, place }];
}

/** The figures of a scene laid one way, in the order they stand; what they lay goes to `out`. */
function figuresOf(
  scene: Scene,
  way: Way,
  width: number,
  lang: Language,
  kept: CuboidKept,
  out: Laid,
): Figure[] {
  const { s, p, abreast } = way;
  const arrow =
    scene.words.arrow === undefined ? null : { sizes: s.arrow, word: scene.words.arrow };
  const figures: Figure[] = [];
  const rows = scene.rows;
  if (scene.block !== null) return [blockFigure(scene.block, way, width, arrow, lang, out)];
  if (scene.track !== null) return trackFigures(scene, scene.track, way, width, out);
  if (scene.tower !== null) {
    const { tower } = scene;
    const { width: across, height } = layDiceTower(tower, s, { x: 0, y: 0 }).box;
    return [
      captionedFigure({ width: across, height }, tower.label, s, (room) => {
        out.tower = { tower, at: { x: room.x, y: room.y }, room };
      }),
    ];
  }
  if (scene.net !== null) return netFigures(scene.net, s, out);
  if (rows !== null && scene.wall !== null) {
    const wall = scene.wall;
    const options = { cube: s.cube, eye: "front" as const, arrow };
    figures.push(
      buildingFigure(
        rows,
        options,
        scene.label,
        s,
        (r, _o, at) => layWall(r, wall, {}, { cube: s.cube, arrow }, at),
        (frame) => {
          out.wall = { ...frame, laid: frame.laid as LaidWall };
        },
      ),
    );
  } else if (rows !== null && scene.planGiven) {
    figures.push(
      givenFigure(rows, arrow, scene.label, s, lang, (laid) => {
        out.given = { ...laid, caption: scene.label };
      }),
    );
  } else if (rows !== null) {
    const options: BuildingOptions = {
      cube: s.cube,
      eye: "front",
      arrow,
      ...(scene.look === null ? {} : { room: sides }),
    };
    figures.push(
      buildingFigure(rows, options, scene.label, s, layBuilding, (frame) => {
        out.building = frame;
      }),
    );
  }
  for (const other of scene.beside) {
    const options = { cube: s.cube, eye: "front" as const, arrow, prefix: `${other.id}-` };
    figures.push(
      buildingFigure(other.rows, options, other.label, s, layBuilding, (frame) => {
        out.beside.push(frame);
      }),
    );
  }
  const col = column(scene, s, p, lang, abreast, out);
  if (col !== null) figures.push(col);
  return [...figures, ...modeFigure(scene, way, width, lang, kept, out)];
}

/**
 * The panel laid for the scene at a width, its words in the text language, with the row of options
 * or its things that a lesson's step hides, by their parts, left out: where the box goes whole the
 * panel ends above it. A button the step hides is not laid either, its room kept. `hosted`, on a
 * child's task whose touches the host takes, the buttons that make a move are not laid, nor their
 * room.
 */
export function layout(
  scene: Scene,
  width: number,
  lang: Language,
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  const on = device(width);
  const out: Laid = {
    building: null,
    wall: null,
    beside: [],
    views: [],
    eye: null,
    plan: null,
    given: null,
    block: null,
    net: null,
    track: null,
    tower: null,
    site: null,
    tank: null,
    pair: null,
    cuboid: null,
  };
  const kept = { hidden, hosted };
  let [way, ...others] = waysOf(scene, on, width);
  let figures = figuresOf(scene, way, width, lang, kept, out);
  for (const other of others) {
    if (linesOf(figures, width, way.p).length <= 1) break;
    way = other;
    figures = figuresOf(scene, way, width, lang, kept, out);
  }
  const { s, p } = way;
  let bottom = inLines(figures, width, p.top, p);
  if (out.track?.track.log) {
    const { edge, width: across, height } = logSize(out.track.track, s, width - 2 * p.side);
    const at = { x: (width - across) / 2, y: bottom + p.row };
    out.track = { ...out.track, log: { at, edge } };
    bottom = at.y + height;
  }
  const buttons = hosted ? [] : placeButtons(buttonsOf(scene), s, width, bottom + p.row, lang);
  if (buttons.length > 0) bottom += p.row + s.button.height;
  let dice: number | null = null;
  if (scene.dice.length > 0 && scene.track === null) {
    dice = p.top;
    const laid = layDice(scene, { painted: {}, chosen: null, eye: null }, s, width, dice, lang);
    bottom = laid.box.y + laid.box.height;
  }
  const box = layBox(scene, width, bottom + p.row, s, lang, hidden);
  return {
    device: on,
    width,
    height: box === null ? bottom + p.bottom : box.bottom,
    sizes: s,
    building: out.building,
    wall: out.wall,
    beside: out.beside,
    views: out.views,
    eye: out.eye,
    plan: out.plan,
    given: out.given,
    block: out.block,
    net: out.net,
    track: out.track,
    tower: out.tower,
    site: out.site,
    tank: out.tank,
    pair: out.pair,
    cuboid: out.cuboid,
    buttons: buttons.filter(({ id }) => buttonLaid(id, hidden)),
    dice,
    box,
  };
}
